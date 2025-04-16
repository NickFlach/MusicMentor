import { useEffect, useState } from "react";
import { useLesson } from "@/contexts/LessonContext";
import { useAudio } from "@/contexts/AudioContext";
import { ConnectWalletButton } from "@/components/wallet/ConnectWalletButton";
import Character from "@/components/character/Character";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Music, Mic } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { Lesson } from "@shared/schema";

export default function Home() {
  const { isLessonActive, startLesson, experienceLevel, setExperienceLevel } = useLesson();
  const { requestMicrophoneAccess } = useAudio();
  const { toast } = useToast();
  const [isMicEnabled, setIsMicEnabled] = useState(false);

  // Fetch lessons
  const { data: lessons = [] } = useQuery<Lesson[]>({
    queryKey: ['/api/lessons'],
  });

  // Handle microphone access
  const handleEnableMicrophone = async () => {
    const granted = await requestMicrophoneAccess();
    if (granted) {
      setIsMicEnabled(true);
      toast({
        title: "Microphone Enabled",
        description: "Harmonia can now hear your musical performance!",
      });
    } else {
      toast({
        title: "Microphone Access Denied",
        description: "Please allow microphone access to get the most out of your lessons.",
        variant: "destructive",
      });
    }
  };

  // Start the learning journey
  const handleStartJourney = () => {
    if (lessons.length > 0) {
      startLesson(lessons[0].id);
    } else {
      toast({
        title: "No Lessons Available",
        description: "Please try again later.",
        variant: "destructive",
      });
    }
  };

  // Set experience level
  const handleExperienceLevel = (level: string) => {
    setExperienceLevel(level);
    toast({
      title: "Experience Level Set",
      description: `Your experience level has been set to ${level}.`,
    });
  };

  // Create musical note animation
  useEffect(() => {
    const notesContainer = document.getElementById('notes-container');
    if (!notesContainer) return;

    const noteSymbols = ['♪', '♫', '♬', '♩'];
    
    const createRandomNote = () => {
      const note = document.createElement('div');
      note.className = 'music-note text-secondary-light text-2xl';
      note.textContent = noteSymbols[Math.floor(Math.random() * noteSymbols.length)];
      note.style.left = `${Math.random() * 100}%`;
      note.style.animationDuration = `${8 + Math.random() * 10}s`;
      notesContainer.appendChild(note);
      
      // Remove the note after animation completes
      setTimeout(() => {
        note.remove();
      }, 18000);
    };
    
    // Create initial notes and then periodically
    for (let i = 0; i < 5; i++) {
      setTimeout(createRandomNote, i * 1500);
    }
    
    const intervalId = setInterval(createRandomNote, 3000);
    
    return () => clearInterval(intervalId);
  }, []);

  if (isLessonActive) {
    return null; // Don't render Home when a lesson is active
  }

  return (
    <div className="min-h-screen" id="welcome-screen">
      {/* Animated Background Pattern */}
      <div className="bg-pattern absolute inset-0 opacity-50"></div>
      
      {/* Musical Notes Animation Container */}
      <div id="notes-container" className="absolute inset-0 overflow-hidden pointer-events-none z-0"></div>
      
      {/* Header */}
      <header className="relative z-10 px-4 py-3 sm:px-6 md:px-8 flex items-center justify-between">
        <div className="flex items-center">
          <div className="text-secondary-light animate-glow mr-2">
            <Music className="h-6 w-6" />
          </div>
          <h1 className="text-xl md:text-2xl font-display tracking-wider">Harmonia</h1>
        </div>
        
        {/* Connect Wallet Button */}
        <ConnectWalletButton />
      </header>
      
      <main className="relative z-10 container mx-auto px-4 py-6 md:py-8">
        <div className="flex flex-col items-center justify-center">
          {/* Character Container */}
          <div className="character-container relative w-full max-w-md h-72 md:h-96 mb-8">
            <div className="absolute inset-0 rounded-full bg-primary-dark opacity-20 blur-xl transform -translate-y-4"></div>
            
            {/* Character Component */}
            <Character isSpeaking={true} />
          </div>
          
          {/* Welcome Text */}
          <div className="text-center max-w-2xl mb-10">
            <h2 className="font-display text-2xl md:text-3xl mb-3 text-secondary-light glow-text">
              Greetings, aspiring musician
            </h2>
            <p className="text-lg text-gray-300 mb-6">
              I am Harmonia Vélaquira, your guide to musical mastery. Through our journey together, 
              you'll discover the harmony that connects all sounds.
            </p>
            <p className="text-sm text-gray-400 mb-8">
              Connect your microphone so I can listen and provide personalized guidance.
            </p>
          </div>
          
          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <Button 
              onClick={handleStartJourney}
              className="bg-secondary hover:bg-secondary-dark text-dark-dark font-medium px-8 py-6 rounded-full transition-colors duration-300"
            >
              <Music className="mr-2 h-5 w-5" />
              <span>Begin Your Journey</span>
            </Button>
            
            <Button 
              onClick={handleEnableMicrophone}
              className="bg-primary hover:bg-primary-light px-8 py-6 rounded-full transition-colors duration-300"
              disabled={isMicEnabled}
            >
              <Mic className="mr-2 h-5 w-5" />
              <span>{isMicEnabled ? "Microphone Enabled" : "Enable Microphone"}</span>
            </Button>
          </div>
          
          {/* Experience Level Selector */}
          <div className="w-full max-w-md">
            <p className="text-center text-sm text-gray-400 mb-3">Select your experience level:</p>
            <div className="grid grid-cols-3 gap-2 mb-8">
              <Button 
                onClick={() => handleExperienceLevel('beginner')}
                variant={experienceLevel === 'beginner' ? 'secondary' : 'outline'} 
                className="py-2 rounded-lg"
              >
                Beginner
              </Button>
              <Button 
                onClick={() => handleExperienceLevel('intermediate')}
                variant={experienceLevel === 'intermediate' ? 'secondary' : 'outline'} 
                className="py-2 rounded-lg"
              >
                Intermediate
              </Button>
              <Button 
                onClick={() => handleExperienceLevel('advanced')}
                variant={experienceLevel === 'advanced' ? 'secondary' : 'outline'} 
                className="py-2 rounded-lg"
              >
                Advanced
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
