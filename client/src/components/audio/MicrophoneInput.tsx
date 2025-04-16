import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Mic, StopCircle } from 'lucide-react';
import { useAudio } from '@/contexts/AudioContext';

interface MicrophoneInputProps {
  isRecording: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
  targetNote?: string;
}

export default function MicrophoneInput({ 
  isRecording, 
  onStartRecording, 
  onStopRecording,
  targetNote
}: MicrophoneInputProps) {
  const { audioData } = useAudio();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Render audio visualization when recording
  useEffect(() => {
    if (!isRecording || !canvasRef.current || !audioData) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw audio waveform
    const width = canvas.width;
    const height = canvas.height;
    const barWidth = width / audioData.length;
    const barSpacing = 1;
    
    ctx.fillStyle = 'hsla(var(--secondary), 0.6)';
    
    for (let i = 0; i < audioData.length; i += 4) { // Skip some data points for performance
      const value = audioData[i] / 255.0; // Normalize to 0-1
      const barHeight = value * height;
      
      // Calculate x position with spacing
      const x = i * barWidth + i * barSpacing;
      
      // Draw from center
      const y = (height - barHeight) / 2;
      
      ctx.fillRect(x, y, barWidth, barHeight);
    }
    
    // Request next frame
    requestAnimationFrame(() => {});
  }, [isRecording, audioData]);
  
  return (
    <div className="bg-dark-dark rounded-xl p-4 mb-6 border border-primary/20">
      <h3 className="font-medium text-secondary mb-3">Try it Yourself</h3>
      <p className="text-sm text-gray-300 mb-4">
        {targetNote 
          ? `Play or sing the note ${targetNote} and I'll analyze your performance.` 
          : 'Click the microphone and play or sing a note for analysis.'}
      </p>
      
      <div className="flex items-center justify-center gap-4">
        <Button
          onClick={isRecording ? onStopRecording : onStartRecording}
          className={`w-12 h-12 rounded-full flex items-center justify-center ${
            isRecording 
              ? 'bg-accent hover:bg-accent-dark' 
              : 'bg-accent hover:bg-accent-light'
          } transition-colors duration-300`}
        >
          {isRecording ? (
            <StopCircle className="h-6 w-6 text-white" />
          ) : (
            <Mic className="h-6 w-6 text-white" />
          )}
        </Button>
        
        <div className="flex-1 h-12 bg-dark-lighter/30 rounded-lg overflow-hidden flex items-center justify-center">
          {isRecording ? (
            <canvas 
              ref={canvasRef}
              width={400}
              height={48}
              className="w-full h-full"
            />
          ) : (
            <p className="text-sm text-gray-400">Click the microphone to begin</p>
          )}
        </div>
      </div>
    </div>
  );
}
