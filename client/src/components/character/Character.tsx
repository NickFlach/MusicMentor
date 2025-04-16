import { useEffect, useState } from 'react';
import AudioVisualizer from './AudioVisualizer';
import CharacterModel from './CharacterModel';

interface CharacterProps {
  isSpeaking?: boolean;
  small?: boolean;
  className?: string;
}

export default function Character({ isSpeaking = false, small = false, className = '' }: CharacterProps) {
  const [audioLevel, setAudioLevel] = useState(0);
  
  // Simulate audio levels when speaking
  useEffect(() => {
    if (!isSpeaking) {
      setAudioLevel(0);
      return;
    }
    
    const simulateAudioLevels = () => {
      // Generate random audio levels between 0.3 and 0.8 when speaking
      const randomLevel = 0.3 + Math.random() * 0.5;
      setAudioLevel(randomLevel);
    };
    
    const intervalId = setInterval(simulateAudioLevels, 100);
    return () => clearInterval(intervalId);
  }, [isSpeaking]);
  
  const containerSize = small ? 'w-12 h-12' : 'w-64 h-64 md:w-80 md:h-80';
  
  return (
    <div className={`character-container relative ${className}`}>
      <div className={`character-animation ${containerSize} ${small ? '' : 'animate-pulse-slow'}`}>
        <div className="circle-visualizer absolute w-full h-full rounded-full border border-secondary-light/30 animate-spin-slow"></div>
        <div className="circle-visualizer absolute w-[90%] h-[90%] rounded-full border border-secondary/20 animate-spin-slow" style={{ animationDirection: 'reverse' }}></div>
        <div className="circle-visualizer absolute w-[70%] h-[70%] rounded-full border border-accent/30 animate-spin-slow" style={{ animationDuration: '15s' }}></div>
        
        {/* Audio Visualization */}
        <AudioVisualizer audioLevel={audioLevel} size={small ? 40 : 200} />
        
        {/* Character Model */}
        <CharacterModel small={small} />
        
        {/* Loading Circle for animation */}
        <svg className="absolute" width={small ? 50 : 100} height={small ? 50 : 100} viewBox="0 0 50 50">
          <circle 
            className="loading-circle" 
            cx="25" 
            cy="25" 
            r="20" 
            fill="none" 
            stroke="hsl(var(--secondary))" 
            strokeWidth="0.5"
          ></circle>
        </svg>
      </div>
      
      {/* Speaking Indicator */}
      {isSpeaking && !small && (
        <div className="audio-wave absolute bottom-0 left-1/2 transform -translate-x-1/2 mb-4 px-3 py-1 bg-dark-lighter/80 rounded-full flex items-center space-x-1 opacity-80">
          <span style={{ "--i": 1 } as React.CSSProperties}></span>
          <span style={{ "--i": 2 } as React.CSSProperties}></span>
          <span style={{ "--i": 3 } as React.CSSProperties}></span>
          <span style={{ "--i": 4 } as React.CSSProperties}></span>
          <span style={{ "--i": 5 } as React.CSSProperties}></span>
          <span style={{ "--i": 6 } as React.CSSProperties}></span>
          <span style={{ "--i": 7 } as React.CSSProperties}></span>
          <span style={{ "--i": 8 } as React.CSSProperties}></span>
        </div>
      )}
    </div>
  );
}
