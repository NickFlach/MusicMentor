import { useEffect, useState } from 'react';
import characterSrc from '@assets/MusicTeacher.png';

interface CharacterModelProps {
  small?: boolean;
}

export default function CharacterModel({ small = false }: CharacterModelProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  
  useEffect(() => {
    const img = new Image();
    img.src = characterSrc;
    img.onload = () => setIsLoaded(true);
  }, []);
  
  // Set size based on small prop
  const size = small ? 'w-10 h-10' : 'w-40 h-40';
  
  return (
    <div className={`relative z-10 ${size} rounded-full bg-primary border border-secondary/40 flex items-center justify-center overflow-hidden animate-glow`}>
      {isLoaded ? (
        <div 
          className={`${size} rounded-full bg-cover bg-center animate-glow`}
          style={{ 
            backgroundImage: `url(${characterSrc})`,
            boxShadow: '0 0 15px hsla(var(--secondary), 0.5)'
          }}
        />
      ) : (
        <div className={`${size} flex items-center justify-center animate-pulse bg-primary`}>
          <svg 
            className="w-1/2 h-1/2 text-secondary"
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2"
            strokeLinecap="round" 
            strokeLinejoin="round"
          >
            <path d="M9 18V5l12-2v13" />
            <path d="M6 15H4a2 2 0 0 0-2 2v1a2 2 0 0 0 2 2h10.5" />
            <circle cx="18" cy="18" r="2" />
            <path d="M9 9l3-1" />
          </svg>
        </div>
      )}
    </div>
  );
}
