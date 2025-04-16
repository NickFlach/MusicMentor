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
  
  // Get progress for current lesson and play introduction
  useEffect(() => {
    if (currentLesson) {
      const introText = `Welcome to ${currentLesson.title}. I'm Harmonia Vélaquira, your music teacher. ${currentLesson.description} Let's begin our lesson.`;
      
      // Need to wait a moment for the voices to load
      setTimeout(() => {
        speak(introText);
      }, 500);
    }
    
    // Load voices when available (needed for some browsers)
    if ('speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = () => {
        console.log('Voices loaded:', window.speechSynthesis.getVoices().length);
      };
    }
  }, [currentLesson?.id]);
  
  // Update progress as user navigates through sections
  useEffect(() => {
    if (currentLesson) {
      const percentComplete = Math.round((currentSection / sections.length) * 100);
      updateProgress(currentLesson.id, percentComplete);
    }
  }, [currentSection, currentLesson, sections.length]);
  
  // Handle recording start
  const handleStartRecording = async () => {
    const startMsg = `I'm listening. Please play or sing the ${targetNote} note.`;
    speak(startMsg);
    startRecording();
    
    // Analyze after speech ends and a short recording period
    setTimeout(async () => {
      const analysis = await analyzePitch(targetNote);
      setFeedback(analysis.feedback);
      
      // Speak the feedback
      speak(analysis.feedback);
    }, 3000);
  };
  
  // Handle recording stop
  const handleStopRecording = () => {
    stopRecording();
  };
  
  // Text-to-speech utility function
  const speak = (text: string, callback?: () => void) => {
    if ('speechSynthesis' in window) {
      setIsSpeaking(true);
      const speech = new SpeechSynthesisUtterance(text);
      speech.lang = 'en-US';
      speech.rate = 1.0;
      speech.pitch = 1.1; // Slightly higher pitch for a feminine voice
      speech.volume = 1;
      
      // Select a feminine voice if available
      const voices = window.speechSynthesis.getVoices();
      const femaleVoice = voices.find(voice => 
        voice.name.includes('female') || 
        voice.name.includes('woman') || 
        voice.name.includes('girl')
      );
      
      if (femaleVoice) {
        speech.voice = femaleVoice;
      }
      
      speech.onend = () => {
        setIsSpeaking(false);
        if (callback) callback();
      };
      
      window.speechSynthesis.speak(speech);
    } else {
      console.error('Text-to-speech not supported in this browser');
      setIsSpeaking(true);
      setTimeout(() => {
        setIsSpeaking(false);
        if (callback) callback();
      }, 2000);
    }
  };

  // Handle play example
  const handlePlayExample = () => {
    const exampleText = `Here's how to play the ${targetNote} note. Listen carefully to the tone and pitch.`;
    speak(exampleText);
  };
  
  // Handle note click on staff
  const handleNoteClick = (note: string) => {
    setActiveNote(note);
    setTargetNote(note);
    const feedbackText = `You selected ${note}. Try playing or singing this note.`;
    setFeedback(feedbackText);
    speak(feedbackText);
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
