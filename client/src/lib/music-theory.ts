// Music Theory Helper Functions

// Define note names in the chromatic scale
const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// Define scale patterns (sequence of whole and half steps)
const SCALE_PATTERNS = {
  major: [2, 2, 1, 2, 2, 2, 1], // Whole, Whole, Half, Whole, Whole, Whole, Half
  minor: [2, 1, 2, 2, 1, 2, 2], // Whole, Half, Whole, Whole, Half, Whole, Whole
  // Add more scale patterns as needed
};

// Define chord patterns (intervals from the root)
const CHORD_PATTERNS = {
  major: [0, 4, 7], // Root, Major 3rd, Perfect 5th
  minor: [0, 3, 7], // Root, Minor 3rd, Perfect 5th
  diminished: [0, 3, 6], // Root, Minor 3rd, Diminished 5th
  augmented: [0, 4, 8], // Root, Major 3rd, Augmented 5th
  major7: [0, 4, 7, 11], // Root, Major 3rd, Perfect 5th, Major 7th
  dominant7: [0, 4, 7, 10], // Root, Major 3rd, Perfect 5th, Minor 7th
  minor7: [0, 3, 7, 10], // Root, Minor 3rd, Perfect 5th, Minor 7th
  // Add more chord patterns as needed
};

/**
 * Get the notes in a scale
 * @param root Root note (e.g., 'C')
 * @param type Scale type (e.g., 'major', 'minor')
 * @returns Array of notes in the scale
 */
export function getScale(root: string, type: keyof typeof SCALE_PATTERNS): string[] {
  if (!SCALE_PATTERNS[type]) {
    throw new Error(`Unknown scale type: ${type}`);
  }
  
  const rootIndex = NOTES.indexOf(root);
  if (rootIndex === -1) {
    throw new Error(`Unknown root note: ${root}`);
  }
  
  const pattern = SCALE_PATTERNS[type];
  const scale = [root];
  
  let currentIndex = rootIndex;
  for (const interval of pattern.slice(0, -1)) { // Exclude the last step to avoid duplicate root
    currentIndex = (currentIndex + interval) % 12;
    scale.push(NOTES[currentIndex]);
  }
  
  return scale;
}

/**
 * Get the notes in a chord
 * @param root Root note (e.g., 'C')
 * @param type Chord type (e.g., 'major', 'minor7')
 * @returns Array of notes in the chord
 */
export function getChord(root: string, type: keyof typeof CHORD_PATTERNS): string[] {
  if (!CHORD_PATTERNS[type]) {
    throw new Error(`Unknown chord type: ${type}`);
  }
  
  const rootIndex = NOTES.indexOf(root);
  if (rootIndex === -1) {
    throw new Error(`Unknown root note: ${root}`);
  }
  
  const intervals = CHORD_PATTERNS[type];
  return intervals.map(interval => NOTES[(rootIndex + interval) % 12]);
}

/**
 * Get the interval name between two notes
 * @param note1 First note
 * @param note2 Second note
 * @returns Interval name
 */
export function getInterval(note1: string, note2: string): string {
  const index1 = NOTES.indexOf(note1);
  const index2 = NOTES.indexOf(note2);
  
  if (index1 === -1 || index2 === -1) {
    throw new Error('Invalid note(s)');
  }
  
  const semitones = (index2 - index1 + 12) % 12;
  
  const intervalNames = [
    'Unison',
    'Minor 2nd',
    'Major 2nd',
    'Minor 3rd',
    'Major 3rd',
    'Perfect 4th',
    'Tritone',
    'Perfect 5th',
    'Minor 6th',
    'Major 6th',
    'Minor 7th',
    'Major 7th'
  ];
  
  return intervalNames[semitones];
}

/**
 * Convert a frequency to a note name
 * @param frequency Frequency in Hz
 * @returns Note name with octave
 */
export function frequencyToNote(frequency: number): string {
  // A4 is 440Hz
  const A4 = 440;
  // A4 is the 69th key on a standard piano
  const A4_KEY = 69;
  
  // Calculate how many half steps away from A4
  const halfStepsFromA4 = Math.round(12 * Math.log2(frequency / A4));
  
  // Calculate the key number
  const keyNumber = A4_KEY + halfStepsFromA4;
  
  // Calculate note and octave
  const octave = Math.floor((keyNumber - 12) / 12);
  const noteIndex = (keyNumber - 12) % 12;
  
  return `${NOTES[noteIndex]}${octave}`;
}

/**
 * Convert a note name to a frequency
 * @param note Note name with octave (e.g., 'A4')
 * @returns Frequency in Hz
 */
export function noteToFrequency(note: string): number {
  const noteMatch = note.match(/^([A-G][#b]?)(\d+)$/);
  if (!noteMatch) {
    throw new Error(`Invalid note format: ${note}. Expected format: C4, D#5, etc.`);
  }
  
  const [, noteName, octave] = noteMatch;
  const noteIndex = NOTES.indexOf(noteName);
  
  if (noteIndex === -1) {
    throw new Error(`Unknown note: ${noteName}`);
  }
  
  // A4 is 440Hz
  const A4 = 440;
  // A4 is the 69th key on a standard piano
  const A4_KEY = 69;
  
  // Calculate the key number
  const keyNumber = noteIndex + 12 * (parseInt(octave) + 1);
  
  // Calculate the frequency
  return A4 * Math.pow(2, (keyNumber - A4_KEY) / 12);
}

// Cache for AudioContext to prevent multiple instantiations
let audioContextInstance: AudioContext | null = null;

/**
 * Get or create a singleton AudioContext
 * @returns AudioContext instance
 */
function getAudioContext(): AudioContext {
  if (!audioContextInstance) {
    try {
      // Use window for broader browser compatibility
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      audioContextInstance = new AudioContextClass();
    } catch (e) {
      console.error('Web Audio API is not supported in this browser', e);
      throw new Error('Audio playback not supported in this browser');
    }
  }
  
  // If AudioContext is suspended (e.g., browser needs user interaction), attempt to resume it
  if (audioContextInstance.state === 'suspended') {
    audioContextInstance.resume();
  }
  
  return audioContextInstance;
}

/**
 * Play a musical note with given parameters
 * @param note Note name with octave (e.g., 'C4')
 * @param duration Duration in seconds
 * @param volume Volume from 0 to 1
 * @param waveform Oscillator type ('sine', 'square', 'sawtooth', 'triangle')
 * @returns Promise that resolves when the note finishes playing
 */
export function playNote(
  note: string, 
  duration: number = 1, 
  volume: number = 0.5,
  waveform: OscillatorType = 'sine'
): Promise<void> {
  return new Promise((resolve) => {
    try {
      const frequency = noteToFrequency(note);
      const audioContext = getAudioContext();
      
      // Create oscillator
      const oscillator = audioContext.createOscillator();
      oscillator.type = waveform;
      oscillator.frequency.value = frequency;
      
      // Create gain node for volume control
      const gainNode = audioContext.createGain();
      gainNode.gain.value = volume;
      
      // Smooth attack and release to avoid clicks
      const now = audioContext.currentTime;
      const attackTime = 0.05;
      const releaseTime = 0.1;
      
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(volume, now + attackTime);
      gainNode.gain.setValueAtTime(volume, now + duration - releaseTime);
      gainNode.gain.linearRampToValueAtTime(0, now + duration);
      
      // Connect nodes: oscillator -> gain -> output
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      // Schedule oscillator
      oscillator.start();
      oscillator.stop(now + duration);
      
      // Resolve the promise when the note finishes
      oscillator.onended = () => {
        resolve();
      };
      
    } catch (error) {
      console.error('Error playing note:', error);
      resolve(); // Still resolve to prevent hanging promises
    }
  });
}

/**
 * Play a sequence of notes with a delay between them
 * @param notes Array of note names with octaves
 * @param noteDuration Duration of each note in seconds
 * @param delayBetweenNotes Delay between notes in seconds
 * @returns Promise that resolves when all notes finish playing
 */
export async function playNoteSequence(
  notes: string[], 
  noteDuration: number = 0.5, 
  delayBetweenNotes: number = 0.1
): Promise<void> {
  for (const note of notes) {
    await playNote(note, noteDuration);
    
    if (delayBetweenNotes > 0 && notes.indexOf(note) < notes.length - 1) {
      await new Promise(resolve => setTimeout(resolve, delayBetweenNotes * 1000));
    }
  }
}

/**
 * Format a chord name
 * @param root Root note
 * @param type Chord type
 * @returns Formatted chord name
 */
export function formatChordName(root: string, type: string): string {
  const typeSymbols: Record<string, string> = {
    'major': '',
    'minor': 'm',
    'diminished': 'dim',
    'augmented': 'aug',
    'major7': 'maj7',
    'dominant7': '7',
    'minor7': 'm7'
  };
  
  return `${root}${typeSymbols[type] || type}`;
}
