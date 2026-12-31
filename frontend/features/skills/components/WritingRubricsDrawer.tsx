'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  FileText,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { getMyProfile } from '@/features/dashboard/api';
import WritingRubricForm from '@/features/skills/components/WritingRubricForm';
import {
  deleteRubric,
  listRubrics,
  RubricDocItem,
  seedDefaultRubrics,
  toggleRubric,
} from '@/features/skills/rubricsApi';
import { ApiError } from '@/lib/api/client';
import { useAuthStore } from '@/store/useAuthStore';

const emptySubscribe = () => () => {};

export default function WritingRubricsDrawer() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const token = useAuthStore((state) => state.token);
  const logout = useAuthStore((state) => state.logout);

  const [isAdmin, setIsAdmin] = useState(false);
  const [open, setOpen] = useState(false);
  const [docs, setDocs] = useState<RubricDocItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!mounted || !token) return;
    let cancelled = false;

    getMyProfile(token)
      .then((profile) => {
        if (!cancelled) setIsAdmin(profile.role === 'admin');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          logout();
        }
        setIsAdmin(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mounted, token, logout]);

  if (!mounted || !token || !isAdmin) {
    return null;
  }

  const fetchDocs = async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await listRubrics(token);
      setDocs(items);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load rubrics.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDrawer = () => {
    setOpen(true);
    void fetchDocs();
  };

  const handleSeedDefaults = async () => {
    setSeeding(true);
    setError(null);
    try {
      await seedDefaultRubrics(token);
      await fetchDocs();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to seed rubrics.');
    } finally {
      setSeeding(false);
    }
  };

  const handleToggle = async (doc: RubricDocItem) => {
    try {
      const updated = await toggleRubric(doc.id, !doc.is_active, token);
      setDocs((prev) => prev.map((d) => (d.id === doc.id ? updated : d)));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleDelete = async (docId: string) => {
    try {
      await deleteRubric(docId, token);
      setDocs((prev) => prev.filter((d) => d.id !== docId));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete doc.');
    }
  };

  return (
    <>
      <div className="bg-rose-50/70 border border-rose-200 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs font-bold text-rose-900">
          <ShieldCheck className="w-4 h-4 text-rose-600 shrink-0" />
          <span>
            Admin AI Grounding: manage IELTS Writing rubrics &amp; sample anchor
            essays used by Gemini.
          </span>
        </div>
        <button
          type="button"
          onClick={handleOpenDrawer}
          className="inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold px-4 py-2 rounded-xl shadow-sm cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" /> Manage AI Rubrics
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white max-w-2xl w-full max-h-[88vh] rounded-3xl shadow-2xl border border-gray-100 flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-gray-900">
                  AI Writing Rubrics &amp; Calibration Docs
                </h3>
                <p className="text-xs text-gray-500">
                  Active docs (up to 25,000 chars) are injected into Gemini
                  system instructions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close rubric drawer"
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              <WritingRubricForm
                token={token}
                onCreated={(doc) => setDocs((prev) => [doc, ...prev])}
              />

              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Stored Documents ({docs.length})
                </h4>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={handleSeedDefaults}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {seeding ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  Seed Default IELTS Descriptors
                </button>
              </div>

              {error && (
                <div className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                  <span>{error}</span>
                  <button
                    type="button"
                    onClick={() => void fetchDocs()}
                    className="underline font-bold cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}

              {loading ? (
                <div className="py-8 flex items-center justify-center text-xs text-gray-500 gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-rose-600" />
                  Loading documents...
                </div>
              ) : docs.length === 0 ? (
                <div className="py-8 text-center text-xs text-gray-500 border border-dashed border-gray-200 rounded-2xl">
                  No custom DB rubrics yet. Default descriptors on disk are used
                  automatically, or click &ldquo;Seed Default IELTS
                  Descriptors&rdquo; to customize them here.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {docs.map((doc) => (
                    <div
                      key={doc.id}
                      className="border border-gray-200 rounded-2xl p-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <FileText className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          <span className="text-xs font-black text-gray-900 truncate">
                            {doc.title}
                          </span>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                            {doc.task_type}
                          </span>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                            {doc.doc_type}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 line-clamp-2">
                          {doc.content}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggle(doc)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                            doc.is_active
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {doc.is_active ? 'Active' : 'Paused'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(doc.id)}
                          aria-label={`Delete ${doc.title}`}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}