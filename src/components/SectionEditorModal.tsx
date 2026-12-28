import React, { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, Upload, X } from 'lucide-react';
import type {
  CodeLinkItem,
  GalleryImageItem,
  PageSection,
  ProjectCardItem,
  SectionType,
} from '../types';
import { createId, fileToOptimizedDataUrl } from '../utils/storage';

interface SectionEditorModalProps {
  existingSection: PageSection | null;
  targetLabel: string;
  onClose: () => void;
  onSave: (section: PageSection) => void;
}

const SECTION_TYPE_OPTIONS: { value: SectionType; label: string }[] = [
  { value: 'rich_text', label: 'Rich Text / Markdown' },
  { value: 'project_grid', label: 'Project Card Grid' },
  { value: 'image_gallery', label: 'Image Gallery' },
  { value: 'link_list', label: 'Code / Link List' },
];

export function SectionEditorModal({
  existingSection,
  targetLabel,
  onClose,
  onSave,
}: SectionEditorModalProps) {
  const [title, setTitle] = useState(existingSection?.title ?? '');
  const [windowLabel, setWindowLabel] = useState(existingSection?.windowLabel ?? '');
  const [type, setType] = useState<SectionType>(existingSection?.type ?? 'rich_text');
  const [richText, setRichText] = useState(existingSection?.richText ?? '');
  const [projects, setProjects] = useState<ProjectCardItem[]>(
    existingSection?.projects ?? []
  );
  const [images, setImages] = useState<GalleryImageItem[]>(
    existingSection?.images ?? []
  );
  const [links, setLinks] = useState<CodeLinkItem[]>(
    existingSection?.links ?? []
  );
  const [errorMsg, setErrorMsg] = useState('');
  const galleryFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      const dataUrl = await fileToOptimizedDataUrl(file);
      const base = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      setImages((prev) => [
        ...prev,
        { id: createId('gal'), title: base || 'Image', caption: '', dataUrl },
      ]);
    }
    if (galleryFileRef.current) galleryFileRef.current.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Please enter a section title.');
      return;
    }
    const label =
      windowLabel.trim() ||
      `${title
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .slice(0, 18)}.MOD`;

    const section: PageSection = {
      id: existingSection?.id ?? createId('sec'),
      title: title.trim(),
      windowLabel: label,
      type,
      richText: type === 'rich_text' ? richText : undefined,
      projects: type === 'project_grid' ? projects : undefined,
      images: type === 'image_gallery' ? images : undefined,
      links: type === 'link_list' ? links : undefined,
    };
    onSave(section);
  };

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center p-3 sm:p-6 bg-black/82 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Edit Page Section"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="terminal-frame corner-brackets w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        <header className="flex items-center justify-between border-b border-[var(--border-wire)] bg-[var(--bg-surface)] px-4 py-2.5 shrink-0">
          <span className="text-xs font-semibold tracking-wider text-[var(--text-primary)] truncate">
            {existingSection ? 'EDIT_SECTION.MOD' : 'NEW_SECTION.MOD'} — {targetLabel}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close section editor"
            className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="overflow-y-auto flex-1 p-5 space-y-4">
          {errorMsg && (
            <div className="border border-red-500/70 bg-red-950/40 px-3 py-2 text-xs text-red-200">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="sec-title" className="block text-[11px] text-[var(--text-muted)]">
                SECTION TITLE *
              </label>
              <input
                id="sec-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Certifications or Home Lab"
                className="input-wire w-full px-3 py-2 text-xs sm:text-sm"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="sec-window" className="block text-[11px] text-[var(--text-muted)]">
                WINDOW HEADER LABEL (OPT.)
              </label>
              <input
                id="sec-window"
                type="text"
                value={windowLabel}
                onChange={(e) => setWindowLabel(e.target.value)}
                placeholder="e.g., CERTS.DAT"
                className="input-wire w-full px-3 py-2 text-xs sm:text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="sec-type" className="block text-[11px] text-[var(--text-muted)]">
              BLOCK TYPE
            </label>
            <select
              id="sec-type"
              value={type}
              onChange={(e) => setType(e.target.value as SectionType)}
              className="input-wire w-full px-3 py-2 text-xs sm:text-sm cursor-pointer"
            >
              {SECTION_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Rich Text */}
          {type === 'rich_text' && (
            <div className="space-y-1.5">
              <label htmlFor="sec-md" className="block text-[11px] text-[var(--text-muted)]">
                CONTENT (MARKDOWN SUPPORTED)
              </label>
              <textarea
                id="sec-md"
                value={richText}
                onChange={(e) => setRichText(e.target.value)}
                rows={8}
                placeholder="Write paragraphs, bullet lists, headings, or fenced code blocks..."
                className="input-wire w-full px-3 py-2.5 text-xs sm:text-sm font-mono"
              />
            </div>
          )}

          {/* Project Card Grid */}
          {type === 'project_grid' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[var(--text-muted)]">
                  PROJECT CARDS ({projects.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setProjects((prev) => [
                      ...prev,
                      {
                        id: createId('proj'),
                        title: '',
                        subtitle: '',
                        description: '',
                        tags: '',
                        url: '',
                      },
                    ])
                  }
                  className="btn-wire inline-flex items-center gap-1 px-2.5 py-1 text-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Card</span>
                </button>
              </div>
              {projects.map((p) => (
                <div
                  key={p.id}
                  className="border border-[var(--border-wire)] bg-[var(--bg-void)] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={p.title}
                      onChange={(e) =>
                        setProjects((prev) =>
                          prev.map((item) =>
                            item.id === p.id ? { ...item, title: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Project Title"
                      className="input-wire flex-1 px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setProjects((prev) => prev.filter((item) => item.id !== p.id))
                      }
                      aria-label="Remove project card"
                      className="p-1.5 text-[var(--text-muted)] hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={p.subtitle}
                      onChange={(e) =>
                        setProjects((prev) =>
                          prev.map((item) =>
                            item.id === p.id ? { ...item, subtitle: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Subtitle (e.g., Python Tool)"
                      className="input-wire px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={p.tags}
                      onChange={(e) =>
                        setProjects((prev) =>
                          prev.map((item) =>
                            item.id === p.id ? { ...item, tags: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Tech stack (e.g., React · TypeScript)"
                      className="input-wire px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <textarea
                    value={p.description}
                    onChange={(e) =>
                      setProjects((prev) =>
                        prev.map((item) =>
                          item.id === p.id ? { ...item, description: e.target.value } : item
                        )
                      )
                    }
                    rows={2}
                    placeholder="Short description..."
                    className="input-wire w-full px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={p.url}
                    onChange={(e) =>
                      setProjects((prev) =>
                        prev.map((item) =>
                          item.id === p.id ? { ...item, url: e.target.value } : item
                        )
                      )
                    }
                    placeholder="External link URL (optional)"
                    className="input-wire w-full px-2.5 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Image Gallery */}
          {type === 'image_gallery' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[var(--text-muted)]">
                  GALLERY IMAGES ({images.length})
                </span>
                <input
                  ref={galleryFileRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleGalleryUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => galleryFileRef.current?.click()}
                  className="btn-wire inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Images</span>
                </button>
              </div>
              {images.map((img) => (
                <div
                  key={img.id}
                  className="border border-[var(--border-wire)] bg-[var(--bg-void)] p-3 flex gap-3 items-start"
                >
                  <img
                    src={img.dataUrl}
                    alt={img.title}
                    referrerPolicy="no-referrer"
                    className="w-24 h-16 object-contain bg-black border border-[var(--border-wire)] shrink-0"
                  />
                  <div className="flex-1 space-y-2">
                    <input
                      type="text"
                      value={img.title}
                      onChange={(e) =>
                        setImages((prev) =>
                          prev.map((item) =>
                            item.id === img.id ? { ...item, title: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Image title"
                      className="input-wire w-full px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={img.caption}
                      onChange={(e) =>
                        setImages((prev) =>
                          prev.map((item) =>
                            item.id === img.id ? { ...item, caption: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Caption (optional)"
                      className="input-wire w-full px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((item) => item.id !== img.id))}
                    aria-label="Remove image"
                    className="p-1 text-[var(--text-muted)] hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Code / Link List */}
          {type === 'link_list' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[var(--text-muted)]">
                  ITEMS ({links.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setLinks((prev) => [
                      ...prev,
                      { id: createId('lnk'), label: '', url: '', snippet: '', note: '' },
                    ])
                  }
                  className="btn-wire inline-flex items-center gap-1 px-2.5 py-1 text-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Item</span>
                </button>
              </div>
              {links.map((item) => (
                <div
                  key={item.id}
                  className="border border-[var(--border-wire)] bg-[var(--bg-void)] p-3 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) =>
                        setLinks((prev) =>
                          prev.map((l) =>
                            l.id === item.id ? { ...l, label: e.target.value } : l
                          )
                        )
                      }
                      placeholder="Label (e.g., Volatility Cheatsheet)"
                      className="input-wire flex-1 px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setLinks((prev) => prev.filter((l) => l.id !== item.id))}
                      aria-label="Remove item"
                      className="p-1 text-[var(--text-muted)] hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={item.url}
                    onChange={(e) =>
                      setLinks((prev) =>
                        prev.map((l) =>
                          l.id === item.id ? { ...l, url: e.target.value } : l
                        )
                      )
                    }
                    placeholder="Link URL (optional)"
                    className="input-wire w-full px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={item.snippet}
                    onChange={(e) =>
                      setLinks((prev) =>
                        prev.map((l) =>
                          l.id === item.id ? { ...l, snippet: e.target.value } : l
                        )
                      )
                    }
                    placeholder="Command or monospace snippet (copyable, optional)"
                    className="input-wire w-full px-2.5 py-1.5 text-xs font-mono"
                  />
                  <input
                    type="text"
                    value={item.note}
                    onChange={(e) =>
                      setLinks((prev) =>
                        prev.map((l) =>
                          l.id === item.id ? { ...l, note: e.target.value } : l
                        )
                      )
                    }
                    placeholder="Short note (optional)"
                    className="input-wire w-full px-2.5 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <footer className="flex items-center justify-end gap-2.5 border-t border-[var(--border-wire)] bg-[var(--bg-surface)] px-5 py-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="btn-wire px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-accent px-5 py-2 text-xs font-semibold cursor-pointer"
          >
            Save Section
          </button>
        </footer>
      </form>
    </div>
  );
}
