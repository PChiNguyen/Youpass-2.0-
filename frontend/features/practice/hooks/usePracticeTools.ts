'use client';

import { useEffect, useState } from 'react';

export type ReadingFontSize = 'sm' | 'base' | 'lg';

export function usePracticeTools() {
  const [fontSize, setFontSize] = useState<ReadingFontSize>('base');
  const [showNotes, setShowNotes] = useState(false);
  const [notesText, setNotesText] = useState('');

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
      if (!isTyping && e.key.toLowerCase() === 'n') {
        setShowNotes((prev) => !prev);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const cycleFontSize = () => {
    setFontSize((prev) =>
      prev === 'sm' ? 'base' : prev === 'base' ? 'lg' : 'sm'
    );
  };

  const toggleNotes = () => setShowNotes((prev) => !prev);

  const resetTools = () => {
    setNotesText('');
  };

  return {
    fontSize,
    showNotes,
    notesText,
    setNotesText,
    cycleFontSize,
    toggleNotes,
    resetTools,
  };
}