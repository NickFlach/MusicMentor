// Simple audio analyzer for pitch detection

// Map of musical notes to their corresponding frequencies (in Hz)
const NOTE_FREQUENCIES: Record<string, number> = {
  'C3': 130.81,
  'C#3/Db3': 138.59,
  'D3': 146.83,
  'D#3/Eb3': 155.56,
  'E3': 164.81,
  'F3': 174.61,
  'F#3/Gb3': 185.00,
  'G3': 196.00,
  'G#3/Ab3': 207.65,
  'A3': 220.00,
  'A#3/Bb3': 233.08,
  'B3': 246.94,
  'C4': 261.63, // Middle C
  'C#4/Db4': 277.18,
  'D4': 293.66,
  'D#4/Eb4': 311.13,
  'E4': 329.63,
  'F4': 349.23,
  'F#4/Gb4': 369.99,
  'G4': 392.00,
  'G#4/Ab4': 415.30,
  'A4': 440.00, // A440, concert pitch
  'A#4/Bb4': 466.16,
  'B4': 493.88,
  'C5': 523.25,
};

/**
 * Simple frequency to note conversion
 * @param frequency Frequency in Hz
 * @returns Musical note name
 */
function findClosestNote(frequency: number): string {
  let closestNote = 'Unknown';
  let closestDistance = Infinity;
  
  for (const [note, noteFreq] of Object.entries(NOTE_FREQUENCIES)) {
    const distance = Math.abs(frequency - noteFreq);
    if (distance < closestDistance) {
      closestDistance = distance;
      closestNote = note;
    }
  }
  
  return closestNote;
}

/**
 * Calculate accuracy as a percentage between detected frequency and target frequency
 * @param detectedFreq Detected frequency
 * @param targetFreq Target frequency
 * @returns Accuracy as a percentage
 */
function calculateAccuracy(detectedFreq: number, targetFreq: number): number {
  // Allow for a 5% margin of error to be 100% accurate
  const maxAcceptableDeviation = targetFreq * 0.05;
  const deviation = Math.abs(detectedFreq - targetFreq);
  
  if (deviation <= maxAcceptableDeviation) {
    return 100;
  }
  
  // Linear falloff up to 30% deviation (which would be 0% accuracy)
  const maxDeviation = targetFreq * 0.3;
  return Math.max(0, 100 * (1 - deviation / maxDeviation));
}

/**
 * Generate feedback based on detected pitch and accuracy
 * @param targetNote Target note
 * @param detectedNote Detected note
 * @param accuracy Accuracy percentage
 * @returns Feedback message
 */
function generateFeedback(targetNote: string, detectedNote: string, accuracy: number): string {
  if (targetNote === detectedNote || accuracy > 90) {
    return "Excellent! Your pitch is spot on.";
  }
  
  if (accuracy > 70) {
    return "Good! You're very close to the target pitch.";
  }
  
  if (accuracy > 50) {
    return "Almost there. Try adjusting your pitch slightly.";
  }
  
  // Determine if the detected pitch is higher or lower than the target
  const targetFreq = NOTE_FREQUENCIES[targetNote] || 0;
  const detectedFreq = NOTE_FREQUENCIES[detectedNote] || 0;
  
  if (detectedFreq > targetFreq) {
    return "Your pitch is too high. Try lowering it.";
  } else {
    return "Your pitch is too low. Try raising it.";
  }
}

/**
 * Analyze audio data to detect pitch
 * @param audioData Audio frequency data
 * @param targetNote Optional target note to compare against
 * @returns Analysis results
 */
export async function analyzeAudio(audioData: Uint8Array, targetNote?: string) {
  // In a real implementation, this would use a proper pitch detection algorithm
  // For this demo, we'll use a simplified approach
  
  // Find the peak frequency bin
  let maxValue = 0;
  let maxIndex = 0;
  
  for (let i = 0; i < audioData.length; i++) {
    if (audioData[i] > maxValue) {
      maxValue = audioData[i];
      maxIndex = i;
    }
  }
  
  // Convert bin index to frequency (simplified)
  // This is just a demonstration and would be replaced with actual pitch detection
  const sampleRate = 44100; // Standard sample rate
  const fftSize = audioData.length * 2; // FFT size is typically 2x the array length
  const estimatedFrequency = maxIndex * sampleRate / fftSize;
  
  // Find the closest musical note
  const detectedNote = findClosestNote(estimatedFrequency);
  
  // Calculate accuracy if target note is provided
  let accuracy = 100; // Default to 100% if no target
  let feedback = "Your pitch is being analyzed.";
  
  if (targetNote && NOTE_FREQUENCIES[targetNote]) {
    const targetFreq = NOTE_FREQUENCIES[targetNote];
    accuracy = calculateAccuracy(estimatedFrequency, targetFreq);
    feedback = generateFeedback(targetNote, detectedNote, accuracy);
  }
  
  return {
    detectedPitch: detectedNote,
    accuracy,
    feedback
  };
}
