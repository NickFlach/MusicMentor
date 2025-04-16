import MusicStaff from './MusicStaff';

interface NotationDisplayProps {
  activeNote: string | null;
  onNoteClick?: (note: string) => void;
  small?: boolean;
}

export default function NotationDisplay({ 
  activeNote, 
  onNoteClick,
  small = false
}: NotationDisplayProps) {
  return (
    <div className={`w-full ${small ? 'h-32' : 'h-40'} rounded-lg flex flex-col justify-center items-center`}>
      <div className="bg-dark-darker/30 p-4 rounded-lg w-full">
        <MusicStaff 
          activeNote={activeNote} 
          onNoteClick={onNoteClick}
          small={small}
        />
        
        {activeNote && (
          <div className="mt-2 text-center text-sm text-secondary-light">
            Selected note: {activeNote}
          </div>
        )}
      </div>
    </div>
  );
}
