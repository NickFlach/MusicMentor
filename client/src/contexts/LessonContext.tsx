import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useAudio } from './AudioContext';
import { useToast } from '@/hooks/use-toast';
import { useLocation, useRoute } from 'wouter';
import type { Lesson, Progress } from '@shared/schema';

interface LessonContextState {
  isLessonActive: boolean;
  currentLesson: Lesson | null;
  lessonProgress: Progress[];
  activeLessonProgress: Progress | null;
  startLesson: (lessonId: number) => void;
  exitLesson: () => void;
  updateProgress: (lessonId: number, percentComplete: number, completed?: boolean) => Promise<void>;
  studentLevel: number;
  experienceLevel: string;
  setExperienceLevel: (level: string) => void;
}

const LessonContext = createContext<LessonContextState | undefined>(undefined);

export function useLesson() {
  const context = useContext(LessonContext);
  if (context === undefined) {
    throw new Error('useLesson must be used within a LessonProvider');
  }
  return context;
}

export function LessonProvider({ children }: { children: ReactNode }) {
  const [isLessonActive, setIsLessonActive] = useState(false);
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [experienceLevel, setExperienceLevel] = useState<string>('beginner');
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const { toast } = useToast();
  const [location, setLocation] = useLocation();
  const [, params] = useRoute('/lesson/:id');
  
  // Default user ID for anonymous users
  const userId = 1;
  
  // Query lessons
  const { data: lessons = [] } = useQuery<Lesson[]>({
    queryKey: ['/api/lessons'],
    refetchOnWindowFocus: false,
  });
  
  // Query progress
  const { data: lessonProgress = [] } = useQuery<Progress[]>({
    queryKey: ['/api/progress', userId],
    refetchOnWindowFocus: false,
  });
  
  // Calculate student level based on completed lessons
  const studentLevel = Math.max(1, Math.floor(lessonProgress.filter(p => p.completed).length / 3) + 1);
  
  // Get active lesson progress
  const activeLessonProgress = currentLesson
    ? lessonProgress.find(p => p.lessonId === currentLesson.id) || null
    : null;
  
  // Update progress mutation
  const updateProgressMutation = useMutation({
    mutationFn: async (data: { lessonId: number; percentComplete: number; completed: boolean }) => {
      await apiRequest('POST', '/api/progress', {
        userId,
        lessonId: data.lessonId,
        percentComplete: data.percentComplete,
        completed: data.completed,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/progress', userId] });
    },
    onError: (error) => {
      console.error('Error updating progress:', error);
      toast({
        title: 'Progress Update Failed',
        description: 'Unable to save your progress. Please try again.',
        variant: 'destructive',
      });
    },
  });
  
  // Start a lesson
  const startLesson = (lessonId: number) => {
    const lesson = lessons.find(l => l.id === lessonId);
    if (!lesson) {
      toast({
        title: 'Lesson Not Found',
        description: 'The requested lesson could not be found.',
        variant: 'destructive',
      });
      return;
    }
    
    setCurrentLesson(lesson);
    setIsLessonActive(true);
    setLocation(`/lesson/${lessonId}`);
    
    // Create or update progress entry
    updateProgress(lessonId, 0);
  };
  
  // Exit the current lesson
  const exitLesson = () => {
    setCurrentLesson(null);
    setIsLessonActive(false);
    setLocation('/');
  };
  
  // Update lesson progress
  const updateProgress = async (lessonId: number, percentComplete: number, completed = false) => {
    try {
      await updateProgressMutation.mutateAsync({
        lessonId,
        percentComplete,
        completed,
      });
    } catch (error) {
      console.error('Error in updateProgress:', error);
    }
  };
  
  // Check if there's a lesson ID in the URL and activate it
  useEffect(() => {
    if (params?.id && !isLessonActive) {
      const lessonId = parseInt(params.id);
      const lesson = lessons.find(l => l.id === lessonId);
      
      if (lesson) {
        setCurrentLesson(lesson);
        setIsLessonActive(true);
      }
    }
  }, [params?.id, lessons, isLessonActive]);
  
  return (
    <LessonContext.Provider
      value={{
        isLessonActive,
        currentLesson,
        lessonProgress,
        activeLessonProgress,
        startLesson,
        exitLesson,
        updateProgress,
        studentLevel,
        experienceLevel,
        setExperienceLevel,
      }}
    >
      {children}
    </LessonContext.Provider>
  );
}
