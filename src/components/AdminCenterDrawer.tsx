import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  Edit3,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  ActivePageId,
  AppSettings,
  AppState,
  ContactData,
  CustomPage,
  PageSection,
  ProfileData,
  ThemeAccentId,
} from '../types';
import { formatHeaderLabel } from '../utils/formatLabel';
import { createId, exportStateJson, fileToOptimizedDataUrl, parseImportedState } from '../utils/storage';

type AdminTab = 'profile' | 'pages' | 'theme';

interface AdminCenterDrawerProps {
  open: boolean;
  initialTab?: AdminTab;
  state: AppState;
  activePage: ActivePageId;
  onClose: () => void;
  onUpdateProfile: (patch: Partial<ProfileData>) => void;
  onUpdateContact: (patch: Partial<ContactData>) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onAddCustomPage: (page: CustomPage) => void;
  onRenameCustomPage: (id: string, title: string, description: string) => void;
  onDeleteCustomPage: (id: string) => void;
  onOpenSectionEditor: (
    target: 'about' | 'contact' | `custom:${string}`,
    existing: PageSection | null
  ) => void;
  onMoveSection: (
    target: 'about' | 'contact' | `custom:${string}`,
    index: number,
    dir: -1 | 1
  ) => void;
  onDeleteSection: (
    target: 'about' | 'contact' | `custom:${string}`,
    id: string
  ) => void;
  onImportState: (imported: AppState) => void;
  onResetDefaults: () => void;
  onNotify: (msg: string) => void;
}

const ACCENT_PRESETS: { id: ThemeAccentId; label: string; swatch: string }[] = [
  { id: 'lavender', label: 'Lavender / Magenta', swatch: '#c084fc' },
  { id: 'cyan', label: 'Cyber Cyan', swatch: '#22d3ee' },
  { id: 'amber', label: 'Terminal Amber', swatch: '#fbbf24' },
  { id: 'green', label: 'Matrix Green', swatch: '#4ade80' },
];

export function AdminCenterDrawer({
  open,
  initialTab = 'profile',
  state,
  onClose,
  onUpdateProfile,
  onUpdateContact,
  onUpdateSettings,
  onAddCustomPage,
  onRenameCustomPage,
  onDeleteCustomPage,
  onOpenSectionEditor,
  onMoveSection,
  onDeleteSection,
  onImportState,
  onResetDefaults,
  onNotify,
}: AdminCenterDrawerProps) {
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageDesc, setNewPageDesc] = useState('');
  const [selectedSectionTarget, setSelectedSectionTarget] = useState<
    'about' | 'contact' | `custom:${string}`
  >('about');
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [editingPageTitle, setEditingPageTitle] = useState('');
  const [editingPageDesc, setEditingPageDesc] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  // Buffered drafts so each tab has an explicit Save Changes button
  const [draftProfile, setDraftProfile] = useState<ProfileData>(state.profile);
  const [draftContact, setDraftContact] = useState<ContactData>(state.contact);
  const [draftSettings, setDraftSettings] = useState<AppSettings>(state.settings);
  const [justSavedTab, setJustSavedTab] = useState<AdminTab | null>(null);

  const photoRef = useRef<HTMLInputElement | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setDraftProfile(state.profile);
      setDraftContact(state.contact);
      setDraftSettings(state.settings);
      setJustSavedTab(null);
    }
  }, [open, initialTab, state.profile, state.contact, state.settings]);

  const profileDirty = useMemo(
    () =>
      JSON.stringify(draftProfile) !== JSON.stringify(state.profile) ||
      JSON.stringify(draftContact) !== JSON.stringify(state.contact),
    [draftProfile, state.profile, draftContact, state.contact]
  );

  const pagesDirty = useMemo(
    () => Boolean(editingPageId && editingPageTitle.trim()) || Boolean(newPageTitle.trim()),
    [editingPageId, editingPageTitle, newPageTitle]
  );

  const themeDirty = useMemo(
    () => JSON.stringify(draftSettings) !== JSON.stringify(state.settings),
    [draftSettings, state.settings]
  );

  const activeDirty =
    tab === 'profile' ? profileDirty : tab === 'pages' ? pagesDirty : themeDirty;

  if (!open) return null;

  const markSaved = (t: AdminTab) => {
    setJustSavedTab(t);
    window.setTimeout(() => {
      setJustSavedTab((prev) => (prev === t ? null : prev));
    }, 1800);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const dataUrl = await fileToOptimizedDataUrl(file, 420, 0.72);
    setDraftProfile((prev) => ({ ...prev, photoDataUrl: dataUrl }));
    onNotify('Photo staged. Click Save Changes to apply.');
    if (photoRef.current) photoRef.current.value = '';
  };

  const handleCreatePage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newPageTitle.trim();
    if (!trimmed) return;
    const slug = trimmed
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 18);
    const page: CustomPage = {
      id: createId('pg'),
      title: trimmed,
      fileName: `${slug || 'PAGE'}.DIR`,
      description: newPageDesc.trim(),
      sections: [],
    };
    onAddCustomPage(page);
    setSelectedSectionTarget(`custom:${page.id}`);
    setNewPageTitle('');
    setNewPageDesc('');
    onNotify(`Created page "${trimmed}".`);
  };

  const handleSaveCurrentTab = () => {
    if (tab === 'profile') {
      onUpdateProfile(draftProfile);
      onUpdateContact(draftContact);
      markSaved('profile');
      onNotify('Profile & contact changes saved.');
      return;
    }

    if (tab === 'pages') {
      if (editingPageId && editingPageTitle.trim()) {
        onRenameCustomPage(editingPageId, editingPageTitle.trim(), editingPageDesc.trim());
        setEditingPageId(null);
      }
      if (newPageTitle.trim()) {
        handleCreatePage();
      }
      markSaved('pages');
      onNotify('Pages & sections saved.');
      return;
    }

    onUpdateSettings(draftSettings);
    markSaved('theme');
    onNotify('Theme & display settings saved.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const { state: parsed, error } = parseImportedState(text);
      if (error || !parsed) {
        onNotify(error || 'Failed to import backup.');
        return;
      }
      onImportState(parsed);
      setDraftProfile(parsed.profile);
      setDraftContact(parsed.contact);
      setDraftSettings(parsed.settings);
      onNotify(`Imported ${parsed.solves.length} solve(s) from backup.`);
    } finally {
      if (importRef.current) importRef.current.value = '';
    }
  };

  const getTargetSections = (
    target: 'about' | 'contact' | `custom:${string}`
  ): PageSection[] => {
    if (target === 'about') return state.aboutSections;
    if (target === 'contact') return state.contactSections;
    const id = target.replace('custom:', '');
    return state.customPages.find((p) => p.id === id)?.sections ?? [];
  };

  const currentSections = getTargetSections(selectedSectionTarget);
  const showExt = draftSettings.showExtensions;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="relative z-10 w-full max-w-lg h-full bg-[var(--bg-panel)] border-l border-[var(--border-strong)] flex flex-col shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Control Center Admin Panel"
      >
        {/* Header */}
        <header className="flex items-center justify-between border-b border-[var(--border-wire)] bg-[var(--bg-surface)] px-4 py-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="inline-block w-1.5 h-3.5 bg-[var(--accent-primary)]" aria-hidden="true" />
            <span className="text-xs font-semibold tracking-wider text-[var(--text-primary)]">
              {formatHeaderLabel('CONTROL_CENTER.EXE', state.settings.showExtensions)}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Control Center"
            className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Tabs */}
        <div className="grid grid-cols-3 border-b border-[var(--border-wire)] bg-[var(--bg-surface)] shrink-0">
          {(
            [
              { id: 'profile', label: 'Profile & Contact' },
              { id: 'pages', label: 'Pages & Sections' },
              { id: 'theme', label: 'Theme & Backup' },
            ] as { id: AdminTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-2 py-2.5 text-[11px] font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                tab === t.id
                  ? 'border-[var(--accent-primary)] text-[var(--accent-primary)] bg-[var(--accent-soft)]'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* TAB 1: Profile & Contact */}
          {tab === 'profile' && (
            <>
              <div className="space-y-3">
                <h3 className="text-xs font-semibold tracking-wider text-[var(--accent-primary)] border-b border-[var(--border-wire)] pb-1">
                  {formatHeaderLabel('ABOUT_ME.SYS', state.settings.showExtensions)}
                </h3>

                <div className="flex items-center gap-3">
                  <input
                    ref={photoRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => photoRef.current?.click()}
                    className="btn-wire inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{draftProfile.photoDataUrl ? 'Replace Photo' : 'Upload Photo'}</span>
                  </button>
                  {draftProfile.photoDataUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraftProfile((prev) => ({ ...prev, photoDataUrl: null }))
                      }
                      className="text-xs text-[var(--text-muted)] hover:text-red-400 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 text-[11px] text-[var(--text-muted)] block">
                    <span>FULL NAME</span>
                    <input
                      type="text"
                      value={draftProfile.fullName}
                      onChange={(e) =>
                        setDraftProfile((prev) => ({ ...prev, fullName: e.target.value }))
                      }
                      className="input-wire w-full px-2.5 py-2 text-xs"
                    />
                  </label>
                  <label className="space-y-1 text-[11px] text-[var(--text-muted)] block">
                    <span>HANDLE</span>
                    <input
                      type="text"
                      value={draftProfile.handle}
                      onChange={(e) =>
                        setDraftProfile((prev) => ({ ...prev, handle: e.target.value }))
                      }
                      className="input-wire w-full px-2.5 py-2 text-xs"
                    />
                  </label>
                </div>

                <label className="space-y-1 text-[11px] text-[var(--text-muted)] block">
                  <span>DEGREE / EDUCATION</span>
                  <input
                    type="text"
                    value={draftProfile.degree}
                    onChange={(e) =>
                      setDraftProfile((prev) => ({ ...prev, degree: e.target.value }))
                    }
                    className="input-wire w-full px-2.5 py-2 text-xs"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 text-[11px] text-[var(--text-muted)] block">
                    <span>INSTITUTION</span>
                    <input
                      type="text"
                      value={draftProfile.institution}
                      onChange={(e) =>
                        setDraftProfile((prev) => ({ ...prev, institution: e.target.value }))
                      }
                      className="input-wire w-full px-2.5 py-2 text-xs"
                    />
                  </label>
                  <label className="space-y-1 text-[11px] text-[var(--text-muted)] block">
                    <span>LOCATION</span>
                    <input
                      type="text"
                      value={draftProfile.location}
                      onChange={(e) =>
                        setDraftProfile((prev) => ({ ...prev, location: e.target.value }))
                      }
                      className="input-wire w-full px-2.5 py-2 text-xs"
                    />
                  </label>
                </div>

                <label className="space-y-1 text-[11px] text-[var(--text-muted)] block">
                  <span>FOCUS AREAS</span>
                  <input
                    type="text"
                    value={draftProfile.focusAreas}
                    onChange={(e) =>
                      setDraftProfile((prev) => ({ ...prev, focusAreas: e.target.value }))
                    }
                    className="input-wire w-full px-2.5 py-2 text-xs"
                  />
                </label>

                <label className="space-y-1 text-[11px] text-[var(--text-muted)] block">
                  <span>BIO</span>
                  <textarea
                    rows={4}
                    value={draftProfile.bio}
                    onChange={(e) =>
                      setDraftProfile((prev) => ({ ...prev, bio: e.target.value }))
                    }
                    className="input-wire w-full px-2.5 py-2 text-xs leading-relaxed"
                  />
                </label>
              </div>

              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-semibold tracking-wider text-[var(--accent-primary)] border-b border-[var(--border-wire)] pb-1">
                  {formatHeaderLabel('CONTACT_LINK.EXE', state.settings.showExtensions)}
                </h3>

                <label className="space-y-1 text-[11px] text-[var(--text-muted)] block">
                  <span>DISPLAY NAME</span>
                  <input
                    type="text"
                    value={draftContact.displayName}
                    onChange={(e) =>
                      setDraftContact((prev) => ({ ...prev, displayName: e.target.value }))
                    }
                    className="input-wire w-full px-2.5 py-2 text-xs"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 text-[11px] text-[var(--text-muted)] block">
                    <span>EMAIL</span>
                    <input
                      type="email"
                      value={draftContact.email}
                      onChange={(e) =>
                        setDraftContact((prev) => ({ ...prev, email: e.target.value }))
                      }
                      className="input-wire w-full px-2.5 py-2 text-xs"
                    />
                  </label>
                  <label className="space-y-1 text-[11px] text-[var(--text-muted)] block">
                    <span>PHONE</span>
                    <input
                      type="text"
                      value={draftContact.phone}
                      onChange={(e) =>
                        setDraftContact((prev) => ({ ...prev, phone: e.target.value }))
                      }
                      className="input-wire w-full px-2.5 py-2 text-xs"
                    />
                  </label>
                </div>

                <label className="space-y-1 text-[11px] text-[var(--text-muted)] block">
                  <span>LINKEDIN URL</span>
                  <input
                    type="text"
                    value={draftContact.linkedinUrl}
                    onChange={(e) =>
                      setDraftContact((prev) => ({
                        ...prev,
                        linkedinUrl: e.target.value,
                        linkedinLabel: e.target.value.replace(/^https?:\/\/(www\.)?/, ''),
                      }))
                    }
                    className="input-wire w-full px-2.5 py-2 text-xs"
                  />
                </label>

                <label className="space-y-1 text-[11px] text-[var(--text-muted)] block">
                  <span>GITHUB URL (OPTIONAL)</span>
                  <input
                    type="text"
                    value={draftContact.githubUrl ?? ''}
                    onChange={(e) =>
                      setDraftContact((prev) => ({ ...prev, githubUrl: e.target.value }))
                    }
                    className="input-wire w-full px-2.5 py-2 text-xs"
                  />
                </label>

                <label className="space-y-1 text-[11px] text-[var(--text-muted)] block">
                  <span>AVAILABILITY NOTE</span>
                  <textarea
                    rows={2}
                    value={draftContact.availabilityNote}
                    onChange={(e) =>
                      setDraftContact((prev) => ({
                        ...prev,
                        availabilityNote: e.target.value,
                      }))
                    }
                    className="input-wire w-full px-2.5 py-2 text-xs"
                  />
                </label>
              </div>
            </>
          )}

          {/* TAB 2: Pages & Sections */}
          {tab === 'pages' && (
            <div className="space-y-6">
              {/* Create Custom Page */}
              <form onSubmit={handleCreatePage} className="space-y-3">
                <h3 className="text-xs font-semibold tracking-wider text-[var(--accent-primary)] border-b border-[var(--border-wire)] pb-1">
                  CREATE TOP-LEVEL PAGE
                </h3>
                <input
                  type="text"
                  value={newPageTitle}
                  onChange={(e) => setNewPageTitle(e.target.value)}
                  placeholder="Page name (e.g., Experience, Resume, Skills)"
                  className="input-wire w-full px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={newPageDesc}
                  onChange={(e) => setNewPageDesc(e.target.value)}
                  placeholder="Short page subtitle (optional)"
                  className="input-wire w-full px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="btn-wire inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Page</span>
                </button>
              </form>

              {/* Manage Custom Pages */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold tracking-wider text-[var(--accent-primary)] border-b border-[var(--border-wire)] pb-1">
                  CUSTOM PAGES ({state.customPages.length})
                </h3>
                {state.customPages.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">No custom pages created yet.</p>
                ) : (
                  <div className="space-y-2">
                    {state.customPages.map((pg) => (
                      <div
                        key={pg.id}
                        className="border border-[var(--border-wire)] bg-[var(--bg-void)] p-3 space-y-2"
                      >
                        {editingPageId === pg.id ? (
                          <div className="space-y-2">
                            <input
                              type="text"
                              value={editingPageTitle}
                              onChange={(e) => setEditingPageTitle(e.target.value)}
                              className="input-wire w-full px-2.5 py-1.5 text-xs"
                            />
                            <input
                              type="text"
                              value={editingPageDesc}
                              onChange={(e) => setEditingPageDesc(e.target.value)}
                              placeholder="Subtitle"
                              className="input-wire w-full px-2.5 py-1.5 text-xs"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  if (editingPageTitle.trim()) {
                                    onRenameCustomPage(
                                      pg.id,
                                      editingPageTitle.trim(),
                                      editingPageDesc.trim()
                                    );
                                  }
                                  setEditingPageId(null);
                                }}
                                className="btn-accent px-3 py-1 text-xs cursor-pointer"
                              >
                                Apply
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingPageId(null)}
                                className="btn-wire px-3 py-1 text-xs cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                                {pg.title}
                              </div>
                              <div className="text-[11px] text-[var(--text-muted)]">
                                {formatHeaderLabel(pg.fileName, state.settings.showExtensions)} · {pg.sections.length} section{pg.sections.length === 1 ? '' : 's'}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPageId(pg.id);
                                  setEditingPageTitle(pg.title);
                                  setEditingPageDesc(pg.description);
                                }}
                                title="Rename page"
                                aria-label={`Rename ${pg.title}`}
                                className="p-1.5 text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteCustomPage(pg.id);
                                  if (selectedSectionTarget === `custom:${pg.id}`) {
                                    setSelectedSectionTarget('about');
                                  }
                                }}
                                title="Delete page"
                                aria-label={`Delete ${pg.title}`}
                                className="p-1.5 text-[var(--text-muted)] hover:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Manage Sections on Any Page */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold tracking-wider text-[var(--accent-primary)] border-b border-[var(--border-wire)] pb-1">
                  PAGE SECTIONS BUILDER
                </h3>

                <div className="flex gap-2">
                  <select
                    value={selectedSectionTarget}
                    onChange={(e) =>
                      setSelectedSectionTarget(
                        e.target.value as 'about' | 'contact' | `custom:${string}`
                      )
                    }
                    aria-label="Choose page to manage sections"
                    className="input-wire flex-1 px-2.5 py-2 text-xs cursor-pointer"
                  >
                    <option value="about">
                      About Me ({formatHeaderLabel('ABOUT_ME.SYS', state.settings.showExtensions)})
                    </option>
                    <option value="contact">
                      Contact ({formatHeaderLabel('CONTACT_LINK.EXE', state.settings.showExtensions)})
                    </option>
                    {state.customPages.map((pg) => (
                      <option key={pg.id} value={`custom:${pg.id}`}>
                        {pg.title} ({formatHeaderLabel(pg.fileName, state.settings.showExtensions)})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => onOpenSectionEditor(selectedSectionTarget, null)}
                    className="btn-wire inline-flex items-center gap-1 px-3 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Section</span>
                  </button>
                </div>

                {currentSections.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    No custom sections on this page yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {currentSections.map((sec, idx) => (
                      <div
                        key={sec.id}
                        className="border border-[var(--border-wire)] bg-[var(--bg-void)] px-3 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {sec.title}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)]">
                            {formatHeaderLabel(sec.windowLabel, state.settings.showExtensions)} · {sec.type.replace('_', ' ')}
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => onMoveSection(selectedSectionTarget, idx, -1)}
                            aria-label="Move section up"
                            className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === currentSections.length - 1}
                            onClick={() => onMoveSection(selectedSectionTarget, idx, 1)}
                            aria-label="Move section down"
                            className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenSectionEditor(selectedSectionTarget, sec)}
                            aria-label="Edit section"
                            className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSection(selectedSectionTarget, sec.id)}
                            aria-label="Delete section"
                            className="p-1 text-[var(--text-muted)] hover:text-red-400 cursor-pointer"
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
          )}

          {/* TAB 3: Theme & Backup */}
          {tab === 'theme' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <h3 className="text-xs font-semibold tracking-wider text-[var(--accent-primary)] border-b border-[var(--border-wire)] pb-1">
                  SITE BRANDING
                </h3>
                <label className="space-y-1 text-[11px] text-[var(--text-muted)] block">
                  <span>BRAND WORDMARK</span>
                  <input
                    type="text"
                    value={draftSettings.siteBrand}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({ ...prev, siteBrand: e.target.value }))
                    }
                    className="input-wire w-full px-3 py-2 text-xs font-display tracking-widest"
                  />
                </label>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-semibold tracking-wider text-[var(--accent-primary)] border-b border-[var(--border-wire)] pb-1">
                  TERMINAL ACCENT THEME
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ACCENT_PRESETS.map((preset) => {
                    const active = draftSettings.accent === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          setDraftSettings((prev) => ({ ...prev, accent: preset.id }))
                        }
                        className={`flex items-center gap-3 px-3 py-2.5 border text-left text-xs transition-colors cursor-pointer ${
                          active
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                            : 'border-[var(--border-wire)] bg-[var(--bg-void)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 shrink-0 border border-white/20"
                          style={{ backgroundColor: preset.swatch }}
                          aria-hidden="true"
                        />
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2.5 pt-2">
                  <label className="flex items-center justify-between gap-3 text-xs text-[var(--text-secondary)] cursor-pointer">
                    <span>Subtle CRT Scanline Texture</span>
                    <input
                      type="checkbox"
                      checked={draftSettings.scanlines}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          scanlines: e.target.checked,
                        }))
                      }
                      className="accent-[var(--accent-primary)] w-4 h-4 cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-3 text-xs text-[var(--text-secondary)] cursor-pointer">
                    <span>Remove file extensions from tabs &amp; section headers</span>
                    <input
                      type="checkbox"
                      checked={!showExt}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          showExtensions: !e.target.checked,
                        }))
                      }
                      className="accent-[var(--accent-primary)] w-4 h-4 cursor-pointer"
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-semibold tracking-wider text-[var(--accent-primary)] border-b border-[var(--border-wire)] pb-1">
                  JSON BACKUP &amp; RESTORE
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Your changes sync directly to cloud storage. Export a local JSON snapshot of your CTF solves, screenshots, profile details, custom pages, and theme preferences anytime.
                </p>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      exportStateJson(state);
                      onNotify('Exported JSON backup file.');
                    }}
                    className="btn-wire inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export JSON Backup</span>
                  </button>

                  <input
                    ref={importRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => importRef.current?.click()}
                    className="btn-wire inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import JSON Backup</span>
                  </button>
                </div>

                <div className="pt-4 border-t border-[var(--border-wire)]">
                  {confirmReset ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onResetDefaults();
                          setConfirmReset(false);
                          onNotify('Catalog reset to defaults.');
                        }}
                        className="px-3 py-1.5 text-xs bg-red-600 text-white border border-red-500 hover:bg-red-500 cursor-pointer"
                      >
                        Confirm Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="btn-wire px-3 py-1.5 text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-red-400 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Defaults</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Per-Tab Save Changes Footer */}
        <footer className="border-t border-[var(--border-wire)] bg-[var(--bg-surface)] px-5 py-3 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-[var(--text-muted)] truncate">
            {justSavedTab === tab
              ? 'Changes saved.'
              : activeDirty
                ? 'Unsaved changes'
                : 'All changes saved'}
          </span>
          <button
            type="button"
            onClick={handleSaveCurrentTab}
            className="btn-accent inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold tracking-wider whitespace-nowrap shrink-0 cursor-pointer"
          >
            {justSavedTab === tab ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{justSavedTab === tab ? 'Saved' : 'Save Changes'}</span>
          </button>
        </footer>
      </aside>
    </div>
  );
}
