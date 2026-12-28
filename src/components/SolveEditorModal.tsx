import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  PenLine,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_PLATFORMS,
  type CTFSolve,
  type DifficultyLevel,
  type ScreenshotItem,
} from '../types';
import { createId, fileToOptimizedDataUrl } from '../utils/storage';
import { SafeMarkdown } from '../utils/safeMarkdown';

interface SolveEditorModalProps {
  existingSolve: CTFSolve | null;
  onClose: () => void;
  onSave: (solve: CTFSolve) => void;
}

const DIFFICULTIES: DifficultyLevel[] = ['Easy', 'Medium', 'Hard', 'Insane'];

export function SolveEditorModal({
  existingSolve,
  onClose,
  onSave,
}: SolveEditorModalProps) {
  const isEditing = Boolean(existingSolve);
  const [title, setTitle] = useState(existingSolve?.title ?? '');
  const [platformChoice, setPlatformChoice] = useState<string>(() => {
    if (!existingSolve) return 'Skillbit';
    return (DEFAULT_PLATFORMS as readonly string[]).includes(existingSolve.platform)
      ? existingSolve.platform
      : 'Custom';
  });
  const [customPlatform, setCustomPlatform] = useState(() => {
    if (!existingSolve) return '';
    return (DEFAULT_PLATFORMS as readonly string[]).includes(existingSolve.platform)
      ? ''
      : existingSolve.platform;
  });
  const [category, setCategory] = useState(existingSolve?.category ?? 'Forensics');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    existingSolve?.difficulty ?? 'Medium'
  );
  const [dateSolved, setDateSolved] = useState(
    existingSolve?.dateSolved ?? new Date().toISOString().slice(0, 10)
  );
  const [points, setPoints] = useState<string>(
    existingSolve?.points !== undefined ? String(existingSolve.points) : ''
  );
  const [flag, setFlag] = useState(existingSolve?.flag ?? '');
  const [description, setDescription] = useState(existingSolve?.description ?? '');
  const [steps, setSteps] = useState(existingSolve?.steps ?? '');
  const [commandsAndNotes, setCommandsAndNotes] = useState(
    existingSolve?.commandsAndNotes ?? ''
  );
  const [screenshots, setScreenshots] = useState<ScreenshotItem[]>(
    existingSolve?.screenshots ?? []
  );
  const [previewSteps, setPreviewSteps] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [uploading, setUploading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleUploadScreenshots = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setUploading(true);
    setErrorMsg('');
    try {
      const additions: ScreenshotItem[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await fileToOptimizedDataUrl(file);
        const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
        additions.push({
          id: createId('ss'),
          title: baseName || 'Screenshot',
          caption: '',
          dataUrl,
        });
      }
      setScreenshots((prev) => [...prev, ...additions]);
    } catch {
      setErrorMsg('Failed to process one or more screenshot files.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const updateScreenshot = (id: string, patch: Partial<ScreenshotItem>) => {
    setScreenshots((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  };

  const moveScreenshot = (idx: number, dir: -1 | 1) => {
    setScreenshots((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const removeScreenshot = (id: string) => {
    setScreenshots((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedPlatform =
      platformChoice === 'Custom'
        ? customPlatform.trim() || 'Custom'
        : platformChoice;

    if (!title.trim()) {
      setErrorMsg('Please enter a challenge title.');
      return;
    }
    if (!description.trim()) {
      setErrorMsg('Please enter a brief challenge description or prompt.');
      return;
    }

    const now = new Date().toISOString();
    const parsedPoints = points.trim() ? Number(points) : undefined;

    const record: CTFSolve = {
      id: existingSolve?.id ?? createId('solve'),
      title: title.trim(),
      platform: resolvedPlatform,
      category: category.trim() || 'Misc',
      difficulty,
      dateSolved: dateSolved || now.slice(0, 10),
      points: Number.isFinite(parsedPoints) ? parsedPoints : undefined,
      flag: flag.trim() || undefined,
      description: description.trim(),
      steps,
      commandsAndNotes,
      screenshots,
      createdAt: existingSolve?.createdAt ?? now,
      updatedAt: now,
    };

    onSave(record);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/82 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Edit CTF Solve' : 'Log New CTF Solve'}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="terminal-frame corner-brackets w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <header className="flex items-center justify-between border-b border-[var(--border-wire)] bg-[var(--bg-surface)] px-4 py-2.5 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="inline-block w-1.5 h-3.5 bg-[var(--accent-primary)]" aria-hidden="true" />
            <span className="text-xs font-semibold tracking-wider text-[var(--text-primary)]">
              {isEditing ? 'EDIT_WRITEUP.EXE' : 'LOG_NEW_SOLVE.EXE'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Scrollable Fields */}
        <div className="overflow-y-auto flex-1 p-5 sm:p-6 space-y-5">
          {errorMsg && (
            <div className="border border-red-500/70 bg-red-950/40 px-3.5 py-2.5 text-xs text-red-200">
              {errorMsg}
            </div>
          )}

          {/* Row 1: Title & Platform */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="solve-title" className="block text-[11px] text-[var(--text-muted)]">
                CHALLENGE TITLE *
              </label>
              <input
                id="solve-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Ghost Packet Exfiltration"
                className="input-wire w-full px-3 py-2 text-xs sm:text-sm"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="solve-platform" className="block text-[11px] text-[var(--text-muted)]">
                PLATFORM / SOURCE
              </label>
              <div className="flex gap-2">
                <select
                  id="solve-platform"
                  value={platformChoice}
                  onChange={(e) => setPlatformChoice(e.target.value)}
                  className="input-wire px-3 py-2 text-xs sm:text-sm flex-1 cursor-pointer"
                >
                  {DEFAULT_PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                {platformChoice === 'Custom' && (
                  <input
                    type="text"
                    value={customPlatform}
                    onChange={(e) => setCustomPlatform(e.target.value)}
                    placeholder="Platform name"
                    aria-label="Custom platform name"
                    className="input-wire px-3 py-2 text-xs sm:text-sm flex-1"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Row 2: Category, Difficulty, Date, Points */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="solve-category" className="block text-[11px] text-[var(--text-muted)]">
                CATEGORY
              </label>
              <select
                id="solve-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-wire w-full px-3 py-2 text-xs cursor-pointer"
              >
                {DEFAULT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="solve-diff" className="block text-[11px] text-[var(--text-muted)]">
                DIFFICULTY
              </label>
              <select
                id="solve-diff"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="input-wire w-full px-3 py-2 text-xs cursor-pointer"
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="solve-date" className="block text-[11px] text-[var(--text-muted)]">
                DATE SOLVED
              </label>
              <input
                id="solve-date"
                type="date"
                value={dateSolved}
                onChange={(e) => setDateSolved(e.target.value)}
                className="input-wire w-full px-3 py-2 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="solve-points" className="block text-[11px] text-[var(--text-muted)]">
                POINTS (OPT.)
              </label>
              <input
                id="solve-points"
                type="number"
                min="0"
                value={points}
                onChange={(e) => setPoints(e.target.value)}
                placeholder="250"
                className="input-wire w-full px-3 py-2 text-xs tabular-nums"
              />
            </div>
          </div>

          {/* Flag */}
          <div className="space-y-1.5">
            <label htmlFor="solve-flag" className="block text-[11px] text-[var(--text-muted)]">
              RECOVERED FLAG (OPTIONAL)
            </label>
            <input
              id="solve-flag"
              type="text"
              value={flag}
              onChange={(e) => setFlag(e.target.value)}
              placeholder="e.g., picoCTF{...} or skillbit{...}"
              className="input-wire w-full px-3 py-2 text-xs sm:text-sm text-[var(--accent-primary)]"
            />
          </div>

          {/* Challenge Description */}
          <div className="space-y-1.5">
            <label htmlFor="solve-desc" className="block text-[11px] text-[var(--text-muted)]">
              CHALLENGE DESCRIPTION / PROMPT *
            </label>
            <textarea
              id="solve-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Summarize what the challenge asked you to find or exploit..."
              className="input-wire w-full px-3 py-2 text-xs sm:text-sm leading-relaxed"
              required
            />
          </div>

          {/* Steps Taken (Markdown + Preview) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="solve-steps" className="block text-[11px] text-[var(--text-muted)]">
                STEPS TAKEN TO SOLVE (MARKDOWN SUPPORTED)
              </label>
              <button
                type="button"
                onClick={() => setPreviewSteps((p) => !p)}
                className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-primary)] hover:underline cursor-pointer"
              >
                {previewSteps ? <PenLine className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                <span>{previewSteps ? 'Edit Markdown' : 'Preview'}</span>
              </button>
            </div>
            {previewSteps ? (
              <div className="min-h-[160px] border border-[var(--border-wire)] bg-[var(--bg-void)] p-4">
                <SafeMarkdown content={steps} />
              </div>
            ) : (
              <textarea
                id="solve-steps"
                value={steps}
                onChange={(e) => setSteps(e.target.value)}
                rows={7}
                placeholder={`## 1. Initial Inspection\nExplain how you approached the file or target...\n\n## 2. Extraction\nInclude inline \`commands\` or fenced code blocks.`}
                className="input-wire w-full px-3 py-2.5 text-xs sm:text-sm font-mono leading-relaxed"
              />
            )}
          </div>

          {/* Dedicated Commands & Terminologies Block */}
          <div className="space-y-1.5">
            <label htmlFor="solve-commands" className="block text-[11px] text-[var(--text-muted)]">
              COMMANDS, SCRIPTS &amp; TERMINOLOGIES BLOCK
            </label>
            <div className="border border-[var(--border-wire)] bg-[var(--bg-void)]">
              <div className="flex items-center justify-between border-b border-[var(--border-wire)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] text-[var(--text-muted)]">
                <span>TERMINAL_NOTES.SH</span>
                <span className="text-[var(--accent-primary)]">ONE-CLICK COPY ENABLED</span>
              </div>
              <textarea
                id="solve-commands"
                value={commandsAndNotes}
                onChange={(e) => setCommandsAndNotes(e.target.value)}
                rows={8}
                placeholder={`# Paste CLI commands, Python solvers, flags, or key cybersecurity terms learned\ntshark -r capture.pcap -Y "dns"\n\n# Terminology\n- DNS Tunneling: Encoding data inside subdomain queries.`}
                className="w-full bg-transparent px-3.5 py-3 text-xs sm:text-sm font-mono text-[var(--text-primary)] leading-relaxed focus:outline-none"
              />
            </div>
          </div>

          {/* Multi-Screenshot Manager */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] text-[var(--text-muted)]">
                SCREENSHOTS MANAGER ({screenshots.length})
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleUploadScreenshots}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="btn-wire inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Processing...' : 'Attach Screenshots'}</span>
              </button>
            </div>

            {screenshots.length === 0 ? (
              <div className="border border-dashed border-[var(--border-strong)] bg-[var(--bg-void)] px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                No screenshots attached yet. Upload terminal outputs, Wireshark views, or exploit proofs—each with its own title and caption.
              </div>
            ) : (
              <div className="space-y-3">
                {screenshots.map((shot, idx) => (
                  <div
                    key={shot.id}
                    className="border border-[var(--border-wire)] bg-[var(--bg-surface)] p-3 flex flex-col sm:flex-row gap-3"
                  >
                    <div className="w-full sm:w-36 aspect-[16/10] bg-black border border-[var(--border-wire)] shrink-0 overflow-hidden">
                      <img
                        src={shot.dataUrl}
                        alt={shot.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex-1 space-y-2 min-w-0">
                      <input
                        type="text"
                        value={shot.title}
                        onChange={(e) => updateScreenshot(shot.id, { title: e.target.value })}
                        placeholder="Screenshot title / label"
                        aria-label={`Screenshot ${idx + 1} title`}
                        className="input-wire w-full px-2.5 py-1.5 text-xs font-medium"
                      />
                      <textarea
                        value={shot.caption}
                        onChange={(e) => updateScreenshot(shot.id, { caption: e.target.value })}
                        rows={2}
                        placeholder="Caption explaining what this screenshot proves (searchable)..."
                        aria-label={`Screenshot ${idx + 1} caption`}
                        className="input-wire w-full px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="flex sm:flex-col items-center justify-end gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveScreenshot(idx, -1)}
                        disabled={idx === 0}
                        title="Move up"
                        aria-label="Move screenshot up"
                        className="p-1.5 border border-[var(--border-wire)] text-[var(--text-muted)] hover:text-[var(--accent-primary)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveScreenshot(idx, 1)}
                        disabled={idx === screenshots.length - 1}
                        title="Move down"
                        aria-label="Move screenshot down"
                        className="p-1.5 border border-[var(--border-wire)] text-[var(--text-muted)] hover:text-[var(--accent-primary)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeScreenshot(shot.id)}
                        title="Remove screenshot"
                        aria-label="Remove screenshot"
                        className="p-1.5 border border-[var(--border-wire)] text-[var(--text-muted)] hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer actions */}
        <footer className="flex items-center justify-between gap-3 border-t border-[var(--border-wire)] bg-[var(--bg-surface)] px-5 py-3 shrink-0">
          <span className="text-[11px] text-[var(--text-muted)] hidden sm:inline">
            Saved locally in browser storage
          </span>
          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="btn-wire px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-accent px-5 py-2 text-xs font-semibold tracking-wider cursor-pointer"
            >
              {isEditing ? 'Save Changes' : 'Save Solve'}
            </button>
          </div>
        </footer>
      </form>
    </div>
  );
}
