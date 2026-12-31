import { WritingTaskType } from '@/types/submission';

export const ALLOWED_WRITING_IMAGE_TYPES = new Set([
  'image/webp',
  'image/jpeg',
  'image/png',
]);
export const MAX_WRITING_IMAGE_BYTES = 4 * 1024 * 1024;

export interface WritingDraft {
  taskType: WritingTaskType;
  promptText: string;
  essayText: string;
  targetBand: number;
  notesText: string;
  elapsedSeconds: number;
}

function getDraftKey(testId: string): string {
  return `youpass-writing-draft-${testId}`;
}

export function loadWritingDraft(testId: string): Partial<WritingDraft> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getDraftKey(testId));
    return raw ? (JSON.parse(raw) as Partial<WritingDraft>) : null;
  } catch {
    return null;
  }
}

export function saveWritingDraft(testId: string, draft: WritingDraft): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getDraftKey(testId), JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearWritingDraft(testId: string | undefined): void {
  if (!testId || typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(getDraftKey(testId));
  } catch {
    // Ignore storage access errors
  }
}

export function countWritingWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function countWritingParagraphs(text: string): number {
  return text.split(/\n+/).filter((line) => line.trim().length > 0).length;
}

export function readValidatedWritingImage(
  file: File,
  onSuccess: (dataUrl: string, fileName: string) => void,
  onError: (message: string) => void
): void {
  if (!ALLOWED_WRITING_IMAGE_TYPES.has(file.type)) {
    onError('Please upload a .webp, .jpg, or .png image.');
    return;
  }
  if (file.size > MAX_WRITING_IMAGE_BYTES) {
    onError('Image exceeds the 4 MB limit.');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      onSuccess(reader.result, file.name || 'pasted-chart');
    }
  };
  reader.readAsDataURL(file);
}