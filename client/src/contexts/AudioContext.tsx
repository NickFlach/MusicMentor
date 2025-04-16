import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { analyzeAudio } from '@/lib/audio-analyzer';

interface AudioContextState {
  audioContext: AudioContext | null;
  analyser: AnalyserNode | null;
  micStream: MediaStream | null;
  isRecording: boolean;
  audioData: Uint8Array | null;
  requestMicrophoneAccess: () => Promise<boolean>;
  startRecording: () => void;
  stopRecording: () => void;
  analyzePitch: (targetNote?: string) => Promise<{ 
    detectedPitch: string;
    accuracy: number;
    feedback: string;
  }>;
}

const AudioContext = createContext<AudioContextState | undefined>(undefined);

export function useAudio() {
  const context = useContext(AudioContext);
  if (context === undefined) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return context;
}

export function AudioProvider({ children }: { children: ReactNode }) {
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [micStream, setMicStream] = useState<MediaStream | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [audioData, setAudioData] = useState<Uint8Array | null>(null);
  const [animationFrame, setAnimationFrame] = useState<number | null>(null);

  // Initialize audio context on first user interaction
  const initAudioContext = () => {
    if (!audioContext) {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      setAudioContext(ctx);
      
      const analyzer = ctx.createAnalyser();
      analyzer.fftSize = 2048;
      setAnalyser(analyzer);
      
      return { ctx, analyzer };
    }
    return { ctx: audioContext, analyzer: analyser! };
  };

  // Request microphone access
  const requestMicrophoneAccess = async (): Promise<boolean> => {
    try {
      const { ctx, analyzer } = initAudioContext();
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicStream(stream);
      
      return true;
    } catch (error) {
      console.error('Error accessing microphone:', error);
      return false;
    }
  };

  // Start recording from the microphone
  const startRecording = () => {
    if (!micStream || !audioContext || !analyser) {
      console.error('Microphone not accessible or audio context not initialized');
      return;
    }

    try {
      const source = audioContext.createMediaStreamSource(micStream);
      source.connect(analyser);
      
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      setAudioData(dataArray);
      
      const updateData = () => {
        if (!isRecording) return;
        
        analyser.getByteFrequencyData(dataArray);
        setAudioData([...dataArray]);
        
        const frame = requestAnimationFrame(updateData);
        setAnimationFrame(frame);
      };
      
      setIsRecording(true);
      updateData();
    } catch (error) {
      console.error('Error starting recording:', error);
    }
  };

  // Stop recording
  const stopRecording = () => {
    setIsRecording(false);
    
    if (animationFrame) {
      cancelAnimationFrame(animationFrame);
      setAnimationFrame(null);
    }
  };

  // Analyze the current audio for pitch
  const analyzePitch = async (targetNote?: string) => {
    if (!audioData) {
      return {
        detectedPitch: 'Unknown',
        accuracy: 0,
        feedback: 'No audio data available. Try recording first.'
      };
    }
    
    // Use the audio analyzer library to analyze pitch
    return analyzeAudio(audioData, targetNote);
  };

  // Clean up when unmounting
  useEffect(() => {
    return () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }
      
      if (micStream) {
        micStream.getTracks().forEach(track => track.stop());
      }
      
      if (audioContext) {
        audioContext.close();
      }
    };
  }, [animationFrame, micStream, audioContext]);

  return (
    <AudioContext.Provider
      value={{
        audioContext,
        analyser,
        micStream,
        isRecording,
        audioData,
        requestMicrophoneAccess,
        startRecording,
        stopRecording,
        analyzePitch,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
}
