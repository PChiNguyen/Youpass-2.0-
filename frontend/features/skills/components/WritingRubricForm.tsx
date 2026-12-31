'use client';

import { useState } from 'react';
import { Loader2, Plus, Upload } from 'lucide-react';
import {
  createRubric,
  RubricDocItem,
  RubricDocType,
  RubricTaskType,
  uploadRubricFile,
} from '@/features/skills/rubricsApi';

interface WritingRubricFormProps {
  token: string;
  onCreated: (doc: RubricDocItem) => void;
}

export default function WritingRubricForm({
  token,
  onCreated,
}: WritingRubricFormProps) {
  const [mode, setMode] = useState<'upload' | 'paste'>('upload');
  const [title, setTitle] = useState('');
  const [taskType, setTaskType] = useState<RubricTaskType>('both');
  const [docType, setDocType] = useState<RubricDocType>('guideline');
  const [content, setContent] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'upload') {
        if (!selectedFile) {
          setError('Please choose a .txt or .md file first.');
          setSubmitting(false);
          return;
        }
        const created = await uploadRubricFile(
          { file: selectedFile, taskType, docType, title },
          token
        );
        onCreated(created);
        setSelectedFile(null);
        setTitle('');
      } else {
        if (content.trim().length < 10) {
          setError('Content must be at least 10 characters.');
          setSubmitting(false);
          return;
        }
        const created = await createRubric(
          {
            title: title.trim() || 'Custom Writing Rule',
            task_type: taskType,
            doc_type: docType,
            content: content.trim(),
          },
          token
        );
        onCreated(created);
        setContent('');
        setTitle('');
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to save rubric document.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-gray-50 border border-gray-200/80 rounded-2xl p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-gray-800">
          Add Reference Document
        </span>
        <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-gray-200">
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
              mode === 'upload'
                ? 'bg-rose-600 text-white'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Upload .txt / .md
          </button>
          <button
            type="button"
            onClick={() => setMode('paste')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
              mode === 'paste'
                ? 'bg-rose-600 text-white'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Paste Text
          </button>
        </div>
      </div>

      {error && (
        <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Document title (optional for upload)"
          maxLength={255}
          className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-medium text-gray-900 focus:outline-none focus:border-rose-500"
        />
        <select
          aria-label="Target writing task"
          value={taskType}
          onChange={(e) => setTaskType(e.target.value as RubricTaskType)}
          className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-bold text-gray-800 focus:outline-none cursor-pointer"
        >
          <option value="both">Both Tasks</option>
          <option value="task1">Task 1 Only</option>
          <option value="task2">Task 2 Only</option>
        </select>
        <select
          aria-label="Document type"
          value={docType}
          onChange={(e) => setDocType(e.target.value as RubricDocType)}
          className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-bold text-gray-800 focus:outline-none cursor-pointer"
        >
          <option value="guideline">Examiner Guideline</option>
          <option value="descriptor">Band Descriptor</option>
          <option value="anchor_essay">Sample Anchor Essay</option>
        </select>
      </div>

      {mode === 'upload' ? (
        <input
          type="file"
          accept=".txt,.md,text/plain,text/markdown"
          onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
          className="block w-full text-xs text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-rose-50 file:text-rose-700 hover:file:bg-rose-100 cursor-pointer"
        />
      ) : (
        <textarea
          rows={4}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Paste scoring rules, band descriptors, or a scored sample essay..."
          className="w-full bg-white border border-gray-200 rounded-xl p-3 text-xs text-gray-800 focus:outline-none focus:border-rose-500 resize-y"
        />
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold px-4 py-2 rounded-xl disabled:opacity-60 cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
            </>
          ) : mode === 'upload' ? (
            <>
              <Upload className="w-3.5 h-3.5" /> Upload Rubric
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" /> Save Rubric
            </>
          )}
        </button>
      </div>
    </form>
  );
}