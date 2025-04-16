import { useState } from 'react';
import { Music } from 'lucide-react';

interface MusicStaffProps {
  onNoteClick?: (note: string) => void;
  activeNote?: string | null;
  small?: boolean;
}

// Map staff position to note name
const staffPositionToNote: Record<number, string> = {
  0: 'F5',
  1: 'E5',
  2: 'D5',
  3: 'C5',
  4: 'B4',
  5: 'A4',
  6: 'G4',
  7: 'F4',
  8: 'E4',
  9: 'D4',
  10: 'C4',
};

export default function MusicStaff({ onNoteClick, activeNote = null, small = false }: MusicStaffProps) {
  const [hoverPosition, setHoverPosition] = useState<number | null>(null);
  
  // Handle staff click
  const handleStaffClick = (position: number) => {
    const note = staffPositionToNote[position];
    if (note && onNoteClick) {
      onNoteClick(note);
    }
  };
  
  // Find position for active note
  const getPositionForNote = (note: string): number | null => {
    for (const [position, noteName] of Object.entries(staffPositionToNote)) {
      if (noteName === note) {
        return parseInt(position);
      }
    }
    return null;
  };
  
  const activePosition = activeNote ? getPositionForNote(activeNote) : null;
  
  // Staff line height and spacing
  const lineHeight = 2;
  const lineSpacing = small ? 8 : 15;
  const staffWidth = small ? 200 : 400;
  const clefWidth = small ? 30 : 50;
  
  return (
    <div 
      className="w-full flex justify-center"
      style={{ height: `${lineSpacing * 5 + lineHeight * 5}px` }}
    >
      <div className="relative flex items-center">
        {/* Staff */}
        <div className="flex flex-col items-start">
          {/* Treble Clef */}
          <div className="absolute left-0 top-0 bottom-0 flex items-center">
            <Music className={`${small ? 'h-8 w-8' : 'h-12 w-12'} text-secondary-light`} />
          </div>
          
          {/* Staff Lines */}
          <div 
            className="flex flex-col"
            style={{ marginLeft: `${clefWidth}px` }}
          >
            {Array.from({ length: 5 }).map((_, i) => (
              <div 
                key={`line-${i}`}
                className="w-full h-[2px] bg-gray-400"
                style={{
                  width: `${staffWidth}px`,
                  marginBottom: i < 4 ? `${lineSpacing}px` : 0
                }}
              ></div>
            ))}
          </div>
          
          {/* Interactive area for note placement */}
          <div 
            className="absolute top-0 bottom-0 cursor-pointer"
            style={{ 
              left: `${clefWidth}px`, 
              width: `${staffWidth}px` 
            }}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const y = e.clientY - rect.top;
              const position = Math.round(y / (lineSpacing + lineHeight));
              handleStaffClick(position);
            }}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const y = e.clientY - rect.top;
              const position = Math.round(y / (lineSpacing + lineHeight));
              setHoverPosition(position);
            }}
            onMouseLeave={() => setHoverPosition(null)}
          >
            {/* Hover indicator */}
            {hoverPosition !== null && hoverPosition >= 0 && hoverPosition <= 10 && (
              <div 
                className="absolute w-6 h-6 rounded-full border-2 border-secondary/50 opacity-50"
                style={{ 
                  top: `${hoverPosition * (lineSpacing + lineHeight) - 12}px`,
                  left: `${staffWidth / 2}px`
                }}
              ></div>
            )}
            
            {/* Active note */}
            {activePosition !== null && (
              <div 
                className="absolute w-6 h-6 rounded-full border-2 border-secondary animate-pulse-slow"
                style={{ 
                  top: `${activePosition * (lineSpacing + lineHeight) - 12}px`,
                  left: `${staffWidth / 3}px`
                }}
              ></div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
