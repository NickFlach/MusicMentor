// Declare global interfaces for window
declare global {
  interface Window {
    selectedVoiceCache?: SpeechSynthesisVoice;
  }
}

import { useEffect, useState } from "react";
import { useRoute } from "wouter";
import { useLesson } from "@/contexts/LessonContext";
import { useAudio } from "@/contexts/AudioContext";
import Character from "@/components/character/Character";
import MusicStaff from "@/components/music/MusicStaff";
import TipSection from "@/components/wallet/TipSection";
import MicrophoneInput from "@/components/audio/MicrophoneInput";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, Play, MusicIcon, Clock, Mic } from "lucide-react";
import NotationDisplay from "@/components/music/NotationDisplay";
import { useQuery } from "@tanstack/react-query";
import type { Lesson as LessonType, Progress as ProgressType } from "@shared/schema";
import { playNote, playNoteSequence } from "@/lib/music-theory";

export default function Lesson() {
  const [, params] = useRoute('/lesson/:id');
  const { 
    currentLesson, 
    exitLesson, 
    updateProgress, 
    lessonProgress,
    studentLevel 
  } = useLesson();
  const { isRecording, startRecording, stopRecording, analyzePitch } = useAudio();
  const [currentSection, setCurrentSection] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(true);
  const [feedback, setFeedback] = useState("");
  const [targetNote, setTargetNote] = useState("C4");
  const [activeNote, setActiveNote] = useState<string | null>(null);
  
  // Fetching all lessons for navigation
  const { data: lessons = [] } = useQuery<LessonType[]>({
    queryKey: ['/api/lessons'],
  });
  
  // Get lesson content sections
  const lessonContent = currentLesson ? JSON.parse(currentLesson.contentJson) : { sections: [] };
  const sections = lessonContent.sections || [];
  
  // Track voice loading state and selected voice
  const [voicesLoaded, setVoicesLoaded] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  
  // Load and cache voices when component mounts
  useEffect(() => {
    // Function to select the best voice
    const selectBestVoice = () => {
      try {
        if (!window.speechSynthesis) return;
        
        const voices = window.speechSynthesis.getVoices();
        if (!voices || voices.length === 0) return;
        
        console.log('Available voices count:', voices.length);
        
        // Preferred voices in order
        const preferredVoices = [
          'Google UK English Female',
          'Microsoft Zira Desktop',
          'Samantha',
          'Victoria',
          'Karen',
          'Moira',
          'Tessa',
          'Veena',
          'Fiona'
        ];
        
        // Try to find a preferred voice
        let voice = null;
        for (const voiceName of preferredVoices) {
          const foundVoice = voices.find(v => v.name === voiceName);
          if (foundVoice) {
            voice = foundVoice;
            console.log(`Selected voice: ${voiceName}`);
            break;
          }
        }
        
        // If no preferred voice found, try general female voices
        if (!voice) {
          const femaleVoice = voices.find(v => 
            v.name?.includes('female') || 
            v.name?.includes('woman') || 
            v.name?.includes('girl') ||
            v.name?.includes('Samantha') || 
            v.name?.includes('Victoria') ||
            v.name?.includes('Karen')
          );
          
          if (femaleVoice) {
            voice = femaleVoice;
            console.log(`Selected female voice: ${voice.name}`);
          }
        }
        
        // Still no voice? Try English voices
        if (!voice) {
          const englishVoice = voices.find(v => v.lang?.includes('en'));
          if (englishVoice) {
            voice = englishVoice;
            console.log(`Selected English voice: ${voice.name}`);
          }
        }
        
        // Last resort - use first available voice
        if (!voice && voices.length > 0) {
          voice = voices[0];
          console.log(`Using default voice: ${voice.name}`);
        }
        
        // Store the selected voice if we found one
        if (voice) {
          setSelectedVoice(voice);
          // Also store in a global variable for easy access
          (window as any).selectedVoiceCache = voice;
        }
        
        return voice;
      } catch (error) {
        console.error('Error selecting voice:', error);
        return null;
      }
    };
    
    // Try to load voices immediately
    if ('speechSynthesis' in window) {
      const voices = window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        selectBestVoice();
        setVoicesLoaded(true);
        console.log('Voices immediately available:', voices.length);
      }
      
      // Set up event handler for voices becoming available
      const handleVoicesChanged = () => {
        try {
          selectBestVoice();
          setVoicesLoaded(true);
        } catch (error) {
          console.error('Error in voice change handler:', error);
        }
      };
      
      window.speechSynthesis.onvoiceschanged = handleVoicesChanged;
      
      // Safety timeout - if voices don't load in 3 seconds, continue anyway
      const safetyTimeout = setTimeout(() => {
        if (!voicesLoaded) {
          console.log('Voice loading timeout - proceeding anyway');
          setVoicesLoaded(true);
        }
      }, 3000);
      
      // Cleanup
      return () => {
        clearTimeout(safetyTimeout);
        window.speechSynthesis.onvoiceschanged = null;
      };
    } else {
      // Speech synthesis not supported, but we should still render the UI
      console.warn('Speech synthesis not supported in this browser');
      setVoicesLoaded(true);
    }
  }, []);
  
  // Get progress for current lesson and play introduction
  useEffect(() => {
    if (currentLesson && voicesLoaded) {
      // Start introduction with a short delay to ensure UI is ready
      const introTimer = setTimeout(() => {
        const introText = `Hello there! I'm Harmonia Vélaquira, your personal music teacher. Welcome to ${currentLesson.title}. ${currentLesson.description} I'm so excited to guide you through this journey of musical discovery. Let's begin our lesson together.`;
        speak(introText);
      }, 800);
      
      return () => clearTimeout(introTimer);
    }
  }, [currentLesson?.id, voicesLoaded]);
  
  // Update progress as user navigates through sections
  useEffect(() => {
    if (currentLesson) {
      const percentComplete = Math.round((currentSection / sections.length) * 100);
      updateProgress(currentLesson.id, percentComplete);
    }
  }, [currentSection, currentLesson, sections.length]);
  
  // Handle recording start
  const handleStartRecording = async () => {
    const startMsg = `I'm listening carefully now. Please play or sing the ${targetNote} note with confidence. Take a deep breath, and when you're ready, let the music flow from your heart. I'm excited to hear your beautiful interpretation!`;
    speak(startMsg);
    startRecording();
    
    // Analyze after speech ends and a short recording period
    setTimeout(async () => {
      const analysis = await analyzePitch(targetNote);
      
      // Enhance the feedback with more encouraging and detailed guidance
      let enhancedFeedback = analysis.feedback;
      if (analysis.accuracy > 80) {
        enhancedFeedback = `Wonderful! ${analysis.feedback} Your pitch is excellent. I can hear the passion in your music!`;
      } else if (analysis.accuracy > 50) {
        enhancedFeedback = `That's good progress! ${analysis.feedback} With a little more practice, your sound will be truly magnificent.`;
      } else {
        enhancedFeedback = `I appreciate your effort! ${analysis.feedback} Remember that every great musician started somewhere. Let's try again - I know you can do this!`;
      }
      
      setFeedback(enhancedFeedback);
      
      // Speak the enhanced feedback
      speak(enhancedFeedback);
    }, 3000);
  };
  
  // Handle recording stop
  const handleStopRecording = () => {
    stopRecording();
  };
  
  // Text-to-speech utility function with enhanced voice quality and stability
  const speak = (text: string, callback?: () => void) => {
    try {
      if ('speechSynthesis' in window) {
        // Safety check - if we're already speaking, don't try to speak again
        if (window.speechSynthesis.speaking) {
          console.log('Speech already in progress, waiting...');
          window.speechSynthesis.cancel(); // Cancel current speech first
          
          // Wait a moment before starting new speech
          setTimeout(() => {
            setIsSpeaking(false);
            speak(text, callback); // Try again after a short delay
          }, 300);
          return;
        }
        
        setIsSpeaking(true);
        const speech = new SpeechSynthesisUtterance(text);
        speech.lang = 'en-US';
        speech.rate = 0.85; // Slightly slower rate for better clarity
        speech.pitch = 1.05; // Slightly higher pitch for a sweet feminine voice
        speech.volume = 1;
        
        // Try to use the cached voice first (from previous successful speech)
        const cachedVoice = window.selectedVoiceCache;
        if (cachedVoice) {
          speech.voice = cachedVoice;
        } else {
          // If no cached voice, get available voices and select one
          const voices = window.speechSynthesis.getVoices();
          
          // Preferred voices in order (based on commonly available high-quality feminine voices)
          const preferredVoices = [
            'Google UK English Female',
            'Microsoft Zira Desktop',
            'Samantha',
            'Victoria',
            'Karen',
            'Moira',
            'Tessa',
            'Veena',
            'Fiona'
          ];
          
          // Try to find one of our preferred high-quality female voices
          let selectedVoice = null;
          for (const voiceName of preferredVoices) {
            const voice = voices.find(v => v.name === voiceName);
            if (voice) {
              selectedVoice = voice;
              console.log(`Using preferred voice: ${voiceName}`);
              break;
            }
          }
          
          // If no preferred voice found, try general female voices
          if (!selectedVoice) {
            selectedVoice = voices.find(voice => 
              voice.name?.includes('female') || 
              voice.name?.includes('woman') || 
              voice.name?.includes('girl') ||
              voice.name?.includes('Samantha') || 
              voice.name?.includes('Victoria') ||
              voice.name?.includes('Karen')
            );
          }
          
          // Apply voice if found
          if (selectedVoice) {
            speech.voice = selectedVoice;
            // Cache this voice for future use
            window.selectedVoiceCache = selectedVoice;
          } else {
            console.log("Using default voice - no female voice found");
          }
        }
        
        // Set up listeners for speech events
        let safetyTimeout: ReturnType<typeof setTimeout>;
        let resumeInterval: ReturnType<typeof setInterval>;
        
        const cleanupSpeech = () => {
          setIsSpeaking(false);
          clearTimeout(safetyTimeout);
          clearInterval(resumeInterval);
          if (callback) callback();
        };
        
        // Handle both successful completion and errors
        speech.onend = () => {
          cleanupSpeech();
        };
        
        speech.onerror = (event) => {
          console.log('Speech synthesis error, recovering gracefully');
          cleanupSpeech();
        };
        
        // Add a safety timeout in case the onend event doesn't fire
        safetyTimeout = setTimeout(() => {
          if (window.speechSynthesis.speaking) {
            console.log('Speech safety timeout triggered');
            window.speechSynthesis.cancel();
            cleanupSpeech();
          }
        }, 12000); // 12 seconds max for speech
        
        // Attempt to speak
        window.speechSynthesis.speak(speech);
        
        // Chrome and some browsers have an issue where speech gets cut off
        // This is a workaround to keep the speech synthesis active
        if (text.length > 50) {
          resumeInterval = setInterval(() => {
            if (!window.speechSynthesis.speaking) {
              clearInterval(resumeInterval);
            } else {
              try {
                window.speechSynthesis.pause();
                window.speechSynthesis.resume();
              } catch (e) {
                // Ignore errors from pause/resume
                clearInterval(resumeInterval);
              }
            }
          }, 5000);
        }
      } else {
        // Fallback for browsers without speech synthesis
        console.warn('Text-to-speech not supported in this browser');
        setIsSpeaking(true);
        setTimeout(() => {
          setIsSpeaking(false);
          if (callback) callback();
        }, 2000);
      }
    } catch (error) {
      // Catch any unexpected errors
      console.error('Speech synthesis error, recovering:', error);
      setIsSpeaking(false);
      if (callback) callback();
    }
  };

  // Handle play example - includes both speech and actual note playback
  const handlePlayExample = async () => {
    // First, have Harmonia introduce the note
    const exampleText = `Let me demonstrate the beautiful ${targetNote} note for you. Listen carefully to the tone and pitch. Try to feel the vibration and resonance as I play it.`;
    
    // Speak and wait for the speech to finish before playing the note
    speak(exampleText, async () => {
      try {
        console.log(`Playing note: ${targetNote}`);
        
        // Play the note with a good duration and gentle attack/decay
        await playNote(targetNote, 2.0, 0.6, 'sine');
        
        // After playing the single note, play a small arpeggio to demonstrate the note in context
        if (targetNote.match(/^[A-G][#b]?\d$/)) {
          const noteBase = targetNote.replace(/\d+$/, ''); // Get the note without octave
          const octave = parseInt(targetNote.match(/\d+$/)?.[0] || '4');
          
          // Create a simple triad based on the selected note
          const triad = [`${noteBase}${octave}`, `${noteBase}${octave + 1}`, `${noteBase}${octave + 2}`];
          await playNoteSequence(triad, 0.5, 0.2);
        }
        
        // Optional follow-up comment after playing
        speak("That's how it should sound. Now you try!");
      } catch (error) {
        console.error("Error playing note:", error);
        speak("I'm sorry, there was an issue playing the note. Let's continue with our lesson.");
      }
    });
  };
  
  // Handle note click on staff - includes visual update, speech, and brief note playback
  const handleNoteClick = (note: string) => {
    // Update UI state
    setActiveNote(note);
    setTargetNote(note);
    
    // Play a brief sound of the selected note for immediate feedback
    playNote(note, 0.7, 0.4, 'sine').catch(error => {
      console.error("Error playing note preview:", error);
    });
    
    // After a brief delay to let the note sound, have Harmonia speak about it
    setTimeout(() => {
      const feedbackText = `Wonderful! You've selected the ${note} note. This note has a lovely resonance to it. Try playing or singing this note with a gentle, sustained breath. Feel free to experiment with different dynamics.`;
      setFeedback(feedbackText);
      speak(feedbackText);
    }, 800);
  };
  
  // Navigate to next section
  const goToNextSection = () => {
    if (currentSection < sections.length - 1) {
      setCurrentSection(currentSection + 1);
    } else {
      // Complete the lesson if on last section
      if (currentLesson) {
        updateProgress(currentLesson.id, 100, true);
      }
    }
  };
  
  // Navigate to previous section
  const goToPrevSection = () => {
    if (currentSection > 0) {
      setCurrentSection(currentSection - 1);
    }
  };
  
  if (!currentLesson) {
    return <div className="flex items-center justify-center h-screen">Loading lesson...</div>;
  }
  
  return (
    <div className="min-h-screen pb-16">
      {/* Header */}
      <header className="relative z-10 px-4 py-3 sm:px-6 md:px-8 flex items-center justify-between">
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="icon"
            onClick={exitLesson}
            className="mr-2 text-secondary-light"
          >
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <h1 className="text-xl md:text-2xl font-display tracking-wider">Harmonia</h1>
        </div>
      </header>
      
      <div className="container mx-auto px-4 py-2">
        <div className="hidden md:grid md:grid-cols-3 gap-6 h-[calc(100vh-160px)]">
          {/* Sidebar - Lesson Navigation */}
          <div className="md:col-span-1 bg-dark-dark/80 rounded-2xl p-4 border border-primary/20 flex flex-col h-full">
            {/* Profile Summary */}
            <div className="flex items-center mb-6 pb-4 border-b border-primary/20">
              <div className="w-12 h-12 rounded-full bg-primary-dark border border-secondary/40 flex items-center justify-center mr-3">
                <MusicIcon className="h-6 w-6 text-secondary" />
              </div>
              <div className="flex-1">
                <p className="text-secondary-light text-sm">Student</p>
                <p className="text-white font-medium">Anonymous</p>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-xs text-gray-400">Level</span>
                <span className="text-secondary">{studentLevel}</span>
              </div>
            </div>
            
            {/* Lesson Navigator */}
            <h3 className="font-display text-lg mb-3 text-secondary-light">Your Curriculum</h3>
            <div className="overflow-y-auto hide-scrollbar flex-1 pr-2">
              {lessons.map((lesson) => {
                const progress = lessonProgress.find(p => p.lessonId === lesson.id);
                const isActive = currentLesson?.id === lesson.id;
                
                return (
                  <div key={lesson.id} className="lesson-item mb-3 last:mb-0">
                    <div 
                      className={`p-3 rounded-lg cursor-pointer transition-all duration-300 ${
                        isActive 
                          ? 'bg-dark-lighter/50 border border-secondary/30' 
                          : 'bg-dark hover:bg-dark-lighter/30 border border-primary/10 hover:border-primary/20'
                      }`}
                      onClick={() => !isActive && exitLesson()}
                    >
                      <div className="flex items-center mb-2">
                        <MusicIcon className={`mr-2 h-4 w-4 ${isActive ? 'text-secondary' : 'text-accent/70'}`} />
                        <p className={`font-medium ${isActive ? '' : 'text-gray-300'}`}>{lesson.title}</p>
                        {isActive && (
                          <div className="ml-auto">
                            <span className="text-xs py-1 px-2 rounded-full bg-primary text-white">Active</span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-xs text-gray-400">
                        <span>Progress: {progress?.percentComplete || 0}%</span>
                        <span>{lesson.durationMinutes} min</span>
                      </div>
                      <div className="w-full h-1 bg-dark-dark rounded-full mt-2 overflow-hidden">
                        <div 
                          className="h-full bg-secondary"
                          style={{ width: `${progress?.percentComplete || 0}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {/* Tip Section */}
            <div className="mt-4 pt-4 border-t border-primary/20">
              <TipSection />
            </div>
          </div>
          
          {/* Main Content Area - Current Lesson */}
          <div className="md:col-span-2 flex flex-col h-full">
            {/* Lesson Header */}
            <div className="bg-primary-dark rounded-t-2xl p-4 border-t border-l border-r border-primary/20">
              <h2 className="font-display text-xl mb-1 text-secondary-light">{currentLesson.title}</h2>
              <div className="flex items-center text-sm text-gray-400">
                <span className="mr-4">
                  Lesson {currentLesson.order} of {lessons.length}
                </span>
                <span className="flex items-center">
                  <Clock className="mr-1 h-4 w-4" /> {currentLesson.durationMinutes} minutes
                </span>
              </div>
            </div>
            
            {/* Lesson Content */}
            <div className="flex-1 bg-dark/90 rounded-b-2xl p-6 border-b border-l border-r border-primary/20 overflow-y-auto hide-scrollbar">
              {/* Character Interaction Area */}
              <div className="flex mb-6">
                <Character 
                  isSpeaking={isSpeaking} 
                  small={true} 
                  className="mr-3 flex-shrink-0" 
                />
                
                <div className="bg-dark-lighter/60 rounded-lg rounded-tl-none p-4 max-w-2xl">
                  <p className="text-gray-200 mb-2">
                    {sections[currentSection]?.title && `${sections[currentSection].title}: `}
                    {sections[currentSection]?.content || currentLesson.description}
                  </p>
                  {feedback && (
                    <p className="text-gray-300 text-sm">{feedback}</p>
                  )}
                </div>
              </div>
              
              {/* Interactive Music Notation Display */}
              <div className="bg-dark-dark rounded-xl p-4 mb-6 border border-primary/20">
                <h3 className="font-medium text-secondary mb-3">
                  {sections[currentSection]?.title || "Interactive Practice"}
                </h3>
                
                {/* Staff Visualization */}
                <div className="w-full h-40 bg-dark-lighter/30 rounded-lg p-4 flex items-center justify-center mb-3">
                  <NotationDisplay 
                    activeNote={activeNote}
                    onNoteClick={handleNoteClick}
                  />
                </div>
                
                <p className="text-sm text-gray-300 mb-3">
                  Click on the staff to place a note. I'll tell you which note you've selected.
                </p>
                
                <div className="flex justify-between">
                  <Button
                    onClick={handlePlayExample}
                    className="bg-primary hover:bg-primary-light rounded-lg text-sm transition-colors duration-300 flex items-center"
                  >
                    <Play className="mr-1 h-4 w-4" /> Play Example
                  </Button>
                  
                  <div className="flex gap-2">
                    {currentSection > 0 && (
                      <Button
                        onClick={goToPrevSection}
                        variant="outline"
                        className="rounded-lg text-sm"
                      >
                        Previous
                      </Button>
                    )}
                    
                    <Button
                      onClick={goToNextSection}
                      className="bg-secondary hover:bg-secondary-dark text-dark-dark rounded-lg text-sm transition-colors duration-300"
                    >
                      {currentSection < sections.length - 1 ? "Next" : "Complete Lesson"}
                    </Button>
                  </div>
                </div>
              </div>
              
              {/* Microphone Input Area */}
              <MicrophoneInput
                isRecording={isRecording}
                onStartRecording={handleStartRecording}
                onStopRecording={handleStopRecording}
                targetNote={targetNote}
              />
            </div>
          </div>
        </div>
        
        {/* Mobile View */}
        <div className="md:hidden flex flex-col">
          <Button
            variant="ghost"
            onClick={exitLesson}
            className="self-start mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Home
          </Button>
          
          <h2 className="font-display text-xl mb-4 text-secondary-light">{currentLesson.title}</h2>
          
          <div className="mb-4">
            <div className="flex justify-between text-sm text-gray-400 mb-2">
              <span>Progress</span>
              <span>{lessonProgress.find(p => p.lessonId === currentLesson.id)?.percentComplete || 0}%</span>
            </div>
            <Progress value={lessonProgress.find(p => p.lessonId === currentLesson.id)?.percentComplete || 0} />
          </div>
          
          <div className="bg-dark-dark/80 rounded-xl p-4 mb-6 border border-primary/20">
            <Character isSpeaking={isSpeaking} className="mb-4" />
            
            <div className="bg-dark-lighter/60 rounded-lg p-4 mb-4">
              <p className="text-gray-200 mb-2">
                {sections[currentSection]?.title && `${sections[currentSection].title}: `}
                {sections[currentSection]?.content || currentLesson.description}
              </p>
              {feedback && (
                <p className="text-gray-300 text-sm">{feedback}</p>
              )}
            </div>
            
            <NotationDisplay 
              activeNote={activeNote}
              onNoteClick={handleNoteClick}
              small={true}
            />
            
            <div className="flex justify-between mt-4">
              <Button
                onClick={handlePlayExample}
                size="sm"
                className="bg-primary hover:bg-primary-light"
              >
                <Play className="mr-1 h-4 w-4" /> Play
              </Button>
              
              <div className="flex gap-2">
                {currentSection > 0 && (
                  <Button
                    onClick={goToPrevSection}
                    variant="outline"
                    size="sm"
                  >
                    Prev
                  </Button>
                )}
                
                <Button
                  onClick={goToNextSection}
                  className="bg-secondary hover:bg-secondary-dark text-dark-dark"
                  size="sm"
                >
                  {currentSection < sections.length - 1 ? "Next" : "Complete"}
                </Button>
              </div>
            </div>
          </div>
          
          <MicrophoneInput
            isRecording={isRecording}
            onStartRecording={handleStartRecording}
            onStopRecording={handleStopRecording}
            targetNote={targetNote}
          />
          
          <div className="mt-4">
            <TipSection />
          </div>
        </div>
      </div>
      
      {/* Floating Action Button for Mobile */}
      <div className="fixed right-4 bottom-4 z-20 md:hidden">
        <Button
          onClick={isRecording ? handleStopRecording : handleStartRecording}
          className={`w-14 h-14 rounded-full shadow-lg flex items-center justify-center animate-glow ${
            isRecording ? 'bg-accent hover:bg-accent-dark' : 'bg-secondary hover:bg-secondary-dark'
          }`}
        >
          <Mic className="h-6 w-6 text-dark-dark" />
        </Button>
      </div>
    </div>
  );
}
