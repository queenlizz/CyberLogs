import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Maximize2,
  Trash2,
  X,
} from 'lucide-react';
import type { CTFSolve, ScreenshotItem } from '../types';
import { formatHeaderLabel } from '../utils/formatLabel';
import { CodeBlockCopy, SafeMarkdown } from '../utils/safeMarkdown';
import { HexDumpHeader, SolveFlowchart } from './TelemetryGraphics';

interface SolveDetailModalProps {
  solve: CTFSolve;
  isOwner: boolean;
  showExtensions: boolean;
  onClose: () => void;
  onEdit: (solve: CTFSolve) => void;
  onDelete: (id: string) => void;
}

export function SolveDetailModal({
  solve,
  isOwner,
  showExtensions,
  onClose,
  onEdit,
  onDelete,
}: SolveDetailModalProps) {
  const [copiedFlag, setCopiedFlag] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<ScreenshotItem | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxImage) {
          setLightboxImage(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxImage, onClose]);

  const copyFlag = async () => {
    if (!solve.flag) return;
    try {
      await navigator.clipboard.writeText(solve.flag);
      setCopiedFlag(true);
      window.setTimeout(() => setCopiedFlag(false), 1600);
    } catch {
      // Ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Write-up: ${solve.title}`}
    >
      <div
        className="terminal-frame corner-brackets w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <header className="flex items-center justify-between gap-3 border-b border-[var(--border-wire)] bg-[var(--bg-surface)] px-4 py-2.5 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-block w-1.5 h-3.5 bg-[var(--accent-primary)] shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold tracking-wider text-[var(--text-primary)] truncate">
              {formatHeaderLabel(`WRITEUP_VIEWER.EXE — ${solve.platform.toUpperCase()}`, showExtensions)}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {isOwner && (
              <>
                <button
                  type="button"
                  onClick={() => onEdit(solve)}
                  className="btn-wire inline-flex items-center gap-1.5 px-2.5 py-1 text-xs cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                {confirmDelete ? (
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onDelete(solve.id)}
                      className="px-2.5 py-1 text-xs bg-red-600/90 text-white border border-red-500 hover:bg-red-500 cursor-pointer"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="btn-wire px-2 py-1 text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="btn-wire inline-flex items-center gap-1.5 px-2.5 py-1 text-xs hover:!border-red-500 hover:!text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Delete</span>
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close write-up viewer"
              className="ml-1 p-1.5 text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        <HexDumpHeader label={`${solve.platform} / ${solve.category}`} seed={solve.title} />

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 p-5 sm:p-7 space-y-7">
          {/* Header info */}
          <div className="space-y-3 border-b border-[var(--border-wire)] pb-5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--text-muted)]">
              <span className="text-[var(--accent-primary)] font-medium">{solve.platform}</span>
              <span aria-hidden="true">·</span>
              <span>{solve.category}</span>
              <span aria-hidden="true">·</span>
              <span>{solve.difficulty}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{solve.dateSolved}</span>
              {typeof solve.points === 'number' && solve.points > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{solve.points} pts</span>
                </>
              )}
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-wide">
              {solve.title}
            </h2>

            {solve.flag && (
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-void)] px-3 py-1.5 max-w-full">
                  <span className="text-[11px] text-[var(--text-muted)] shrink-0">FLAG:</span>
                  <code className="text-xs sm:text-sm text-[var(--accent-primary)] break-all">
                    {solve.flag}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={copyFlag}
                  className="btn-wire inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
                >
                  {copiedFlag ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedFlag ? 'Flag Copied' : 'Copy Flag'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Process Flowchart */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold tracking-wider text-[var(--text-muted)]">
              METHODOLOGY FLOW
            </h3>
            <SolveFlowchart category={solve.category} hasFlag={Boolean(solve.flag)} />
          </div>

          {/* Challenge Description */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold tracking-wider text-[var(--accent-primary)] border-b border-[var(--border-wire)] pb-1.5">
              01. CHALLENGE PROMPT &amp; DESCRIPTION
            </h3>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap">
              {solve.description}
            </p>
          </div>

          {/* Steps Taken */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold tracking-wider text-[var(--accent-primary)] border-b border-[var(--border-wire)] pb-1.5">
              02. STEPS TAKEN TO SOLVE
            </h3>
            <SafeMarkdown content={solve.steps} />
          </div>

          {/* Commands & Terminologies */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold tracking-wider text-[var(--accent-primary)] border-b border-[var(--border-wire)] pb-1.5">
              03. COMMANDS, SCRIPTS &amp; TERMINOLOGIES
            </h3>
            {solve.commandsAndNotes.trim() ? (
              <CodeBlockCopy code={solve.commandsAndNotes} language="TERMINAL / NOTES" />
            ) : (
              <p className="text-xs text-[var(--text-muted)] italic">
                No commands or terminology notes logged.
              </p>
            )}
          </div>

          {/* Screenshots Gallery */}
          {solve.screenshots.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold tracking-wider text-[var(--accent-primary)] border-b border-[var(--border-wire)] pb-1.5">
                04. SCREENSHOTS &amp; EVIDENCE ({solve.screenshots.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {solve.screenshots.map((shot) => (
                  <figure
                    key={shot.id}
                    className="border border-[var(--border-wire)] bg-[var(--bg-void)] overflow-hidden flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxImage(shot)}
                      className="group relative aspect-[16/10] w-full overflow-hidden bg-black cursor-pointer"
                      aria-label={`Enlarge ${shot.title}`}
                    >
                      <img
                        src={shot.dataUrl}
                        alt={shot.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                      <span className="absolute right-2 top-2 inline-flex items-center gap-1 bg-black/80 border border-[var(--border-strong)] px-2 py-1 text-[10px] text-[var(--text-primary)] opacity-85 group-hover:opacity-100 group-hover:border-[var(--accent-primary)]">
                        <Maximize2 className="w-3 h-3" />
                        <span>Expand</span>
                      </span>
                    </button>
                    <figcaption className="p-3 border-t border-[var(--border-wire)] space-y-1">
                      <div className="text-xs font-semibold text-[var(--text-primary)]">
                        {shot.title}
                      </div>
                      {shot.caption && (
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          {shot.caption}
                        </p>
                      )}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Lightbox Overlay */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[60] bg-black/92 flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxImage(null);
          }}
        >
          <div
            className="terminal-frame max-w-6xl w-full max-h-[92vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-wire)] bg-[var(--bg-surface)] px-4 py-2">
              <span className="text-xs font-semibold text-[var(--accent-primary)] truncate">
                {lightboxImage.title}
              </span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="Close enlarged screenshot"
                className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-black p-4 flex items-center justify-center">
              <img
                src={lightboxImage.dataUrl}
                alt={lightboxImage.title}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[75vh] object-contain"
              />
            </div>
            {lightboxImage.caption && (
              <div className="border-t border-[var(--border-wire)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs text-[var(--text-secondary)]">
                {lightboxImage.caption}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
