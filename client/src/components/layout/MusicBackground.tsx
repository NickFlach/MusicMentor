import { useEffect } from 'react';

export default function MusicBackground() {
  // Create floating musical notes
  useEffect(() => {
    const notesContainer = document.createElement('div');
    notesContainer.id = 'notes-container';
    notesContainer.className = 'absolute inset-0 overflow-hidden pointer-events-none z-0';
    document.body.appendChild(notesContainer);
    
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
      }, 18000); // slightly longer than max animation duration
    };
    
    // Create initial notes
    for (let i = 0; i < 5; i++) {
      setTimeout(createRandomNote, i * 1500);
    }
    
    // Periodically create new notes
    const intervalId = setInterval(createRandomNote, 3000);
    
    return () => {
      clearInterval(intervalId);
      if (document.body.contains(notesContainer)) {
        document.body.removeChild(notesContainer);
      }
    };
  }, []);
  
  return (
    <>
      {/* Animated Background Pattern */}
      <div className="bg-pattern absolute inset-0 opacity-50 z-0"></div>
    </>
  );
}
