import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import type { PageSection } from '../types';
import { formatHeaderLabel } from '../utils/formatLabel';
import { SafeMarkdown } from '../utils/safeMarkdown';
import { TerminalWindow } from './TerminalWindow';

interface SectionRendererProps {
  section: PageSection;
  index: number;
  total: number;
  adminMode: boolean;
  showExtensions: boolean;
  onMove?: (index: number, dir: -1 | 1) => void;
  onEdit?: (section: PageSection) => void;
  onDelete?: (id: string) => void;
}

function CopySnippetButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
    >
      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

function safeHref(url: string): string | null {
  if (!url.trim()) return null;
  try {
    const u = new URL(url.startsWith('http') ? url : `https://${url}`);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}

export function SectionRenderer({
  section,
  index,
  total,
  adminMode,
  showExtensions,
  onMove,
  onEdit,
  onDelete,
}: SectionRendererProps) {
  const adminControls = adminMode ? (
    <div className="flex items-center gap-1">
      {onMove && (
        <>
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove(index, -1)}
            title="Move section up"
            aria-label="Move section up"
            className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] disabled:opacity-30 cursor-pointer"
          >
            <ArrowUp className="w-3 h-3" />
          </button>
          <button
            type="button"
            disabled={index === total - 1}
            onClick={() => onMove(index, 1)}
            title="Move section down"
            aria-label="Move section down"
            className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] disabled:opacity-30 cursor-pointer"
          >
            <ArrowDown className="w-3 h-3" />
          </button>
        </>
      )}
      {onEdit && (
        <button
          type="button"
          onClick={() => onEdit(section)}
          title="Edit section"
          aria-label="Edit section"
          className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
        >
          <Edit3 className="w-3 h-3" />
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={() => onDelete(section.id)}
          title="Delete section"
          aria-label="Delete section"
          className="p-1 text-[var(--text-muted)] hover:text-red-400 cursor-pointer"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      )}
    </div>
  ) : undefined;

  return (
    <TerminalWindow
      title={formatHeaderLabel(section.windowLabel || section.title.toUpperCase(), showExtensions)}
      subtitle={section.title !== section.windowLabel ? section.title : undefined}
      headerRight={adminControls}
    >
      <div className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          {section.title}
        </h2>

        {section.type === 'rich_text' && <SafeMarkdown content={section.richText ?? ''} />}

        {section.type === 'project_grid' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(section.projects ?? []).length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No project cards added yet.</p>
            ) : (
              (section.projects ?? []).map((proj) => {
                const href = safeHref(proj.url);
                return (
                  <div
                    key={proj.id}
                    className="border border-[var(--border-wire)] bg-[var(--bg-void)] p-4 flex flex-col justify-between gap-3 hover:border-[var(--accent-primary)] transition-colors"
                  >
                    <div className="space-y-1.5">
                      {proj.subtitle && (
                        <div className="text-[11px] text-[var(--accent-primary)]">
                          {proj.subtitle}
                        </div>
                      )}
                      <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                        {proj.title}
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {proj.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--border-wire)] text-xs">
                      <span className="text-[var(--text-muted)] truncate">{proj.tags}</span>
                      {href && (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--accent-primary)] hover:underline whitespace-nowrap shrink-0"
                        >
                          <span>Open</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {section.type === 'image_gallery' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(section.images ?? []).length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No images uploaded yet.</p>
            ) : (
              (section.images ?? []).map((img) => (
                <figure
                  key={img.id}
                  className="border border-[var(--border-wire)] bg-[var(--bg-void)] overflow-hidden"
                >
                  <div className="aspect-[16/10] bg-black overflow-hidden">
                    <img
                      src={img.dataUrl}
                      alt={img.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <figcaption className="p-3 border-t border-[var(--border-wire)] space-y-1">
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      {img.title}
                    </div>
                    {img.caption && (
                      <p className="text-xs text-[var(--text-secondary)]">{img.caption}</p>
                    )}
                  </figcaption>
                </figure>
              ))
            )}
          </div>
        )}

        {section.type === 'link_list' && (
          <div className="divide-y divide-[var(--border-wire)] border border-[var(--border-wire)] bg-[var(--bg-void)]">
            {(section.links ?? []).length === 0 ? (
              <p className="p-4 text-xs text-[var(--text-muted)]">No items added yet.</p>
            ) : (
              (section.links ?? []).map((item) => {
                const href = safeHref(item.url);
                return (
                  <div key={item.id} className="p-4 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {href ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
                        >
                          <span>{item.label}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {item.label}
                        </span>
                      )}
                      {item.snippet && <CopySnippetButton text={item.snippet} />}
                    </div>
                    {item.snippet && (
                      <code className="block text-xs text-[var(--accent-primary)] bg-[var(--bg-surface)] border border-[var(--border-wire)] px-2.5 py-1.5 overflow-x-auto">
                        {item.snippet}
                      </code>
                    )}
                    {item.note && (
                      <p className="text-xs text-[var(--text-secondary)]">{item.note}</p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </TerminalWindow>
  );
}
