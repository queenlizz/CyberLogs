import React, { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { Lock, Menu, Settings2 } from 'lucide-react';
import { auth, OWNER_EMAIL, verifyOwnerAccess } from './firebase';
import { DEFAULT_STATE } from './data/defaults';
import type {
  ActivePageId,
  AppSettings,
  AppState,
  CTFSolve,
  ContactData,
  CustomPage,
  PageSection,
  ProfileData,
} from './types';
import { formatHeaderLabel } from './utils/formatLabel';
import {
  deletePageDoc,
  deleteSolveDoc,
  importPortfolioToFirestore,
  loadPublishedPortfolio,
  saveContactConfig,
  savePageDoc,
  savePublicConfig,
  saveSolveDoc,
} from './utils/firestoreService';
import { FilesystemNav } from './components/FilesystemNav';
import { CatalogView } from './components/CatalogView';
import { SolveDetailModal } from './components/SolveDetailModal';
import { SolveEditorModal } from './components/SolveEditorModal';
import { AboutView } from './components/AboutView';
import { ContactView } from './components/ContactView';
import { CustomPageView } from './components/CustomPageView';
import { AdminCenterDrawer } from './components/AdminCenterDrawer';
import { SectionEditorModal } from './components/SectionEditorModal';
import { OwnerAuthModal } from './components/OwnerAuthModal';

type SectionTarget = 'about' | 'contact' | `custom:${string}`;

function mergeWithDefaults(incoming: Partial<AppState> | null): AppState {
  if (!incoming) return DEFAULT_STATE;
  return {
    version: 1,
    solves: Array.isArray(incoming.solves) ? incoming.solves : DEFAULT_STATE.solves,
    profile: { ...DEFAULT_STATE.profile, ...(incoming.profile ?? {}) },
    contact: { ...DEFAULT_STATE.contact, ...(incoming.contact ?? {}) },
    aboutSections: Array.isArray(incoming.aboutSections)
      ? incoming.aboutSections
      : DEFAULT_STATE.aboutSections,
    contactSections: Array.isArray(incoming.contactSections)
      ? incoming.contactSections
      : DEFAULT_STATE.contactSections,
    customPages: Array.isArray(incoming.customPages)
      ? incoming.customPages
      : DEFAULT_STATE.customPages,
    settings: { ...DEFAULT_STATE.settings, ...(incoming.settings ?? {}) },
  };
}

function getFriendlyErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error) {
    try {
      const parsed = JSON.parse(err.message) as { error?: string };
      if (typeof parsed?.error === 'string' && parsed.error.trim()) {
        return parsed.error;
      }
    } catch {
      // Not a JSON-wrapped FirestoreErrorInfo
    }
    return err.message || fallback;
  }
  return fallback;
}

export default function App() {
  const [state, setState] = useState<AppState>(DEFAULT_STATE);
  const stateRef = useRef<AppState>(DEFAULT_STATE);
  const [activePage, setActivePage] = useState<ActivePageId>('catalog');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  // Firebase Auth & Owner verification
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Admin Center
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminInitialTab, setAdminInitialTab] = useState<'profile' | 'pages' | 'theme'>('profile');

  // Solve Modals
  const [selectedSolveId, setSelectedSolveId] = useState<string | null>(null);
  const [editorSolve, setEditorSolve] = useState<CTFSolve | null | 'new'>(null);

  // Section Editor Modal
  const [sectionEditor, setSectionEditor] = useState<{
    target: SectionTarget;
    existing: PageSection | null;
  } | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);

  const notify = (message: string) => {
    setToast(message);
  };

  const applyState = (updater: (prev: AppState) => AppState): AppState => {
    const next = updater(stateRef.current);
    stateRef.current = next;
    setState(next);
    return next;
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Listen to Firebase Auth state changes and verify owner privileges
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      const allowed = await verifyOwnerAccess(user);
      setIsOwner(allowed);
      if (!allowed) {
        setAdminOpen(false);
        setEditorSolve(null);
        setSectionEditor(null);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Load published read-only portfolio data from Firestore
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const loaded = await loadPublishedPortfolio();
        if (!active) return;
        const merged = mergeWithDefaults(loaded);
        stateRef.current = merged;
        setState(merged);
      } catch (err) {
        if (active) {
          notify(`Could not load catalog: ${getFriendlyErrorMessage(err, 'network error')}`);
        }
      } finally {
        if (active) {
          setLoadingData(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Apply accent theme on document root
  useEffect(() => {
    document.documentElement.setAttribute('data-accent', state.settings.accent);
  }, [state.settings.accent]);

  const requireOwnerUid = (): string | null => {
    if (!isOwner || !currentUser) {
      setAuthModalOpen(true);
      notify(`Owner sign-in required (${OWNER_EMAIL}).`);
      return null;
    }
    return currentUser.uid;
  };

  const handleSignedIn = async (user: User) => {
    setCurrentUser(user);
    const allowed = await verifyOwnerAccess(user);
    setIsOwner(allowed);
    if (allowed) {
      setAuthModalOpen(false);
      setAdminInitialTab('profile');
      setAdminOpen(true);
      notify('Signed in as owner.');
    } else {
      notify('This account has read-only access.');
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignore sign-out errors
    }
    setCurrentUser(null);
    setIsOwner(false);
    setAdminOpen(false);
    setEditorSolve(null);
    setSectionEditor(null);
    setAuthModalOpen(false);
    notify('Signed out. Viewer mode enabled.');
  };

  const openOwnerLogin = () => {
    setAuthModalOpen(true);
  };

  const selectedSolve =
    selectedSolveId ? state.solves.find((s) => s.id === selectedSolveId) ?? null : null;

  const persistPageSections = async (
    target: SectionTarget,
    nextState: AppState,
    ownerUid: string
  ) => {
    if (target === 'about') {
      await savePageDoc(
        {
          id: 'about',
          kind: 'builtin',
          title: 'About Me',
          fileName: 'ABOUT_ME.SYS',
          description: '',
          order: 0,
          sections: nextState.aboutSections,
        },
        ownerUid
      );
      return;
    }
    if (target === 'contact') {
      await savePageDoc(
        {
          id: 'contact',
          kind: 'builtin',
          title: 'Contact',
          fileName: 'CONTACT_LINK.EXE',
          description: '',
          order: 1,
          sections: nextState.contactSections,
        },
        ownerUid
      );
      return;
    }
    const pageId = target.replace('custom:', '');
    const idx = nextState.customPages.findIndex((p) => p.id === pageId);
    const pg = idx >= 0 ? nextState.customPages[idx] : null;
    if (!pg) return;
    await savePageDoc(
      {
        id: pg.id,
        kind: 'custom',
        title: pg.title,
        fileName: pg.fileName,
        description: pg.description,
        order: idx + 2,
        sections: pg.sections,
      },
      ownerUid
    );
  };

  const handleSaveSolve = async (record: CTFSolve) => {
    const ownerUid = requireOwnerUid();
    if (!ownerUid) return;
    const prevSnapshot = stateRef.current;
    applyState((prev) => {
      const exists = prev.solves.some((s) => s.id === record.id);
      return {
        ...prev,
        solves: exists
          ? prev.solves.map((s) => (s.id === record.id ? record : s))
          : [record, ...prev.solves],
      };
    });
    setEditorSolve(null);
    setSelectedSolveId(record.id);
    try {
      await saveSolveDoc(record, ownerUid);
      notify(`Saved write-up: ${record.title}`);
    } catch (err) {
      stateRef.current = prevSnapshot;
      setState(prevSnapshot);
      notify(`Save failed: ${getFriendlyErrorMessage(err, 'Unable to save write-up.')}`);
    }
  };

  const handleDeleteSolve = async (id: string) => {
    const ownerUid = requireOwnerUid();
    if (!ownerUid) return;
    const prevSnapshot = stateRef.current;
    applyState((prev) => ({
      ...prev,
      solves: prev.solves.filter((s) => s.id !== id),
    }));
    setSelectedSolveId(null);
    try {
      await deleteSolveDoc(id);
      notify('Write-up deleted.');
    } catch (err) {
      stateRef.current = prevSnapshot;
      setState(prevSnapshot);
      notify(`Delete failed: ${getFriendlyErrorMessage(err, 'Unable to delete write-up.')}`);
    }
  };

  const handleUpdateProfile = async (patch: Partial<ProfileData>) => {
    const ownerUid = requireOwnerUid();
    if (!ownerUid) return;
    const prevSnapshot = stateRef.current;
    const next = applyState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
    try {
      await savePublicConfig(next.profile, next.settings, ownerUid);
    } catch (err) {
      stateRef.current = prevSnapshot;
      setState(prevSnapshot);
      notify(`Save failed: ${getFriendlyErrorMessage(err, 'Unable to save profile.')}`);
    }
  };

  const handleUpdateContact = async (patch: Partial<ContactData>) => {
    const ownerUid = requireOwnerUid();
    if (!ownerUid) return;
    const prevSnapshot = stateRef.current;
    const next = applyState((prev) => ({
      ...prev,
      contact: { ...prev.contact, ...patch },
    }));
    try {
      await saveContactConfig(next.contact, ownerUid);
    } catch (err) {
      stateRef.current = prevSnapshot;
      setState(prevSnapshot);
      notify(`Save failed: ${getFriendlyErrorMessage(err, 'Unable to save contact info.')}`);
    }
  };

  const handleUpdateSettings = async (patch: Partial<AppSettings>) => {
    const ownerUid = requireOwnerUid();
    if (!ownerUid) return;
    const prevSnapshot = stateRef.current;
    const next = applyState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
    try {
      await savePublicConfig(next.profile, next.settings, ownerUid);
    } catch (err) {
      stateRef.current = prevSnapshot;
      setState(prevSnapshot);
      notify(`Save failed: ${getFriendlyErrorMessage(err, 'Unable to save settings.')}`);
    }
  };

  const handleAddCustomPage = async (page: CustomPage) => {
    const ownerUid = requireOwnerUid();
    if (!ownerUid) return;
    const prevSnapshot = stateRef.current;
    const next = applyState((prev) => ({
      ...prev,
      customPages: [...prev.customPages, page],
    }));
    setActivePage(`custom:${page.id}`);
    try {
      const order = next.customPages.length + 1;
      await savePageDoc(
        {
          id: page.id,
          kind: 'custom',
          title: page.title,
          fileName: page.fileName,
          description: page.description,
          order,
          sections: page.sections,
        },
        ownerUid
      );
    } catch (err) {
      stateRef.current = prevSnapshot;
      setState(prevSnapshot);
      notify(`Save failed: ${getFriendlyErrorMessage(err, 'Unable to create page.')}`);
    }
  };

  const handleRenameCustomPage = async (id: string, title: string, description: string) => {
    const ownerUid = requireOwnerUid();
    if (!ownerUid) return;
    const fileName = `${
      title
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .replace(/^_|_$/g, '')
        .slice(0, 18) || 'PAGE'
    }.DIR`;
    const prevSnapshot = stateRef.current;
    const next = applyState((prev) => ({
      ...prev,
      customPages: prev.customPages.map((pg) =>
        pg.id === id ? { ...pg, title, fileName, description } : pg
      ),
    }));
    try {
      await persistPageSections(`custom:${id}`, next, ownerUid);
      notify(`Updated page "${title}".`);
    } catch (err) {
      stateRef.current = prevSnapshot;
      setState(prevSnapshot);
      notify(`Update failed: ${getFriendlyErrorMessage(err, 'Unable to update page.')}`);
    }
  };

  const handleDeleteCustomPage = async (id: string) => {
    const ownerUid = requireOwnerUid();
    if (!ownerUid) return;
    const prevSnapshot = stateRef.current;
    applyState((prev) => ({
      ...prev,
      customPages: prev.customPages.filter((pg) => pg.id !== id),
    }));
    if (activePage === `custom:${id}`) {
      setActivePage('catalog');
    }
    try {
      await deletePageDoc(id);
      notify('Custom page removed.');
    } catch (err) {
      stateRef.current = prevSnapshot;
      setState(prevSnapshot);
      notify(`Delete failed: ${getFriendlyErrorMessage(err, 'Unable to delete page.')}`);
    }
  };

  const updateSectionList = (
    prev: AppState,
    target: SectionTarget,
    updater: (sections: PageSection[]) => PageSection[]
  ): AppState => {
    if (target === 'about') {
      return { ...prev, aboutSections: updater(prev.aboutSections) };
    }
    if (target === 'contact') {
      return { ...prev, contactSections: updater(prev.contactSections) };
    }
    const pageId = target.replace('custom:', '');
    return {
      ...prev,
      customPages: prev.customPages.map((pg) =>
        pg.id === pageId ? { ...pg, sections: updater(pg.sections) } : pg
      ),
    };
  };

  const handleSaveSection = async (target: SectionTarget, section: PageSection) => {
    const ownerUid = requireOwnerUid();
    if (!ownerUid) return;
    const prevSnapshot = stateRef.current;
    const next = applyState((prev) =>
      updateSectionList(prev, target, (list) => {
        const exists = list.some((s) => s.id === section.id);
        return exists
          ? list.map((s) => (s.id === section.id ? section : s))
          : [...list, section];
      })
    );
    setSectionEditor(null);
    try {
      await persistPageSections(target, next, ownerUid);
      notify(`Saved section "${section.title}".`);
    } catch (err) {
      stateRef.current = prevSnapshot;
      setState(prevSnapshot);
      notify(`Save failed: ${getFriendlyErrorMessage(err, 'Unable to save section.')}`);
    }
  };

  const handleMoveSection = async (target: SectionTarget, index: number, dir: -1 | 1) => {
    const ownerUid = requireOwnerUid();
    if (!ownerUid) return;
    const prevSnapshot = stateRef.current;
    const next = applyState((prev) =>
      updateSectionList(prev, target, (list) => {
        const copy = [...list];
        const dest = index + dir;
        if (dest < 0 || dest >= copy.length) return list;
        [copy[index], copy[dest]] = [copy[dest], copy[index]];
        return copy;
      })
    );
    try {
      await persistPageSections(target, next, ownerUid);
    } catch (err) {
      stateRef.current = prevSnapshot;
      setState(prevSnapshot);
      notify(`Reorder failed: ${getFriendlyErrorMessage(err, 'Unable to reorder section.')}`);
    }
  };

  const handleDeleteSection = async (target: SectionTarget, id: string) => {
    const ownerUid = requireOwnerUid();
    if (!ownerUid) return;
    const prevSnapshot = stateRef.current;
    const next = applyState((prev) =>
      updateSectionList(prev, target, (list) => list.filter((s) => s.id !== id))
    );
    try {
      await persistPageSections(target, next, ownerUid);
      notify('Section deleted.');
    } catch (err) {
      stateRef.current = prevSnapshot;
      setState(prevSnapshot);
      notify(`Delete failed: ${getFriendlyErrorMessage(err, 'Unable to delete section.')}`);
    }
  };

  const handleImportState = async (imported: AppState) => {
    const ownerUid = requireOwnerUid();
    if (!ownerUid) return;
    const prevSnapshot = stateRef.current;
    const merged = mergeWithDefaults(imported);
    stateRef.current = merged;
    setState(merged);
    setActivePage('catalog');
    try {
      await importPortfolioToFirestore(merged, ownerUid);
    } catch (err) {
      stateRef.current = prevSnapshot;
      setState(prevSnapshot);
      notify(`Import failed: ${getFriendlyErrorMessage(err, 'Unable to import backup.')}`);
    }
  };

  const handleResetDefaults = async () => {
    const ownerUid = requireOwnerUid();
    if (!ownerUid) return;
    const prevSnapshot = stateRef.current;
    stateRef.current = DEFAULT_STATE;
    setState(DEFAULT_STATE);
    setActivePage('catalog');
    try {
      for (const solve of prevSnapshot.solves) {
        await deleteSolveDoc(solve.id);
      }
      for (const pg of prevSnapshot.customPages) {
        await deletePageDoc(pg.id);
      }
      await importPortfolioToFirestore(DEFAULT_STATE, ownerUid);
    } catch (err) {
      stateRef.current = prevSnapshot;
      setState(prevSnapshot);
      notify(`Reset failed: ${getFriendlyErrorMessage(err, 'Unable to reset portfolio.')}`);
    }
  };

  const activeCustomPage = activePage.startsWith('custom:')
    ? state.customPages.find((p) => `custom:${p.id}` === activePage) ?? null
    : null;

  const showExtensions = state.settings.showExtensions ?? true;
  const effectiveAdminMode = isOwner && adminOpen;

  const currentBreadcrumb =
    activePage === 'catalog'
      ? `/root/${formatHeaderLabel('CTF_SOLVES.DAT', showExtensions)}`
      : activePage === 'about'
        ? `/root/${formatHeaderLabel('ABOUT_ME.SYS', showExtensions)}`
        : activePage === 'contact'
          ? `/root/${formatHeaderLabel('CONTACT_LINK.EXE', showExtensions)}`
          : activeCustomPage
            ? `/pages/${formatHeaderLabel(activeCustomPage.fileName, showExtensions)}`
            : '/root';

  const getTargetLabel = (target: SectionTarget): string => {
    if (target === 'about') return formatHeaderLabel('ABOUT_ME.SYS', showExtensions);
    if (target === 'contact') return formatHeaderLabel('CONTACT_LINK.EXE', showExtensions);
    const pg = state.customPages.find((p) => `custom:${p.id}` === target);
    return pg ? formatHeaderLabel(pg.fileName, showExtensions) : 'CUSTOM PAGE';
  };

  return (
    <div className="min-h-screen flex bg-transparent text-[var(--text-primary)] relative">
      {/* Subtle CRT scanlines overlay */}
      {state.settings.scanlines && (
        <div className="fixed inset-0 scanline-overlay z-40 pointer-events-none" aria-hidden="true" />
      )}

      {/* Persistent Filesystem Sidebar */}
      <FilesystemNav
        siteBrand={state.settings.siteBrand}
        activePage={activePage}
        onSelectPage={setActivePage}
        solveCount={state.solves.length}
        customPages={state.customPages}
        isOwner={isOwner}
        adminMode={effectiveAdminMode}
        onToggleAdmin={() => {
          setAdminInitialTab('profile');
          setAdminOpen((v) => !v);
        }}
        onOpenOwnerLogin={openOwnerLogin}
        onOwnerLogout={handleLogout}
        onOpenAddPage={() => {
          setAdminInitialTab('pages');
          setAdminOpen(true);
        }}
        accent={state.settings.accent}
        showExtensions={showExtensions}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[var(--border-wire)] bg-[var(--bg-void)]/90 backdrop-blur-xs px-4 sm:px-6 h-14">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 border border-[var(--border-wire)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-xs text-[var(--text-muted)] truncate">
              <span className="text-[var(--accent-primary)]">$</span>{' '}
              <span>{currentBreadcrumb}</span>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isOwner ? (
              <button
                type="button"
                onClick={() => {
                  setAdminInitialTab('profile');
                  setAdminOpen(true);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  effectiveAdminMode ? 'btn-accent' : 'btn-wire'
                }`}
              >
                <Settings2 className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Control Center</span>
                <span className="sm:hidden">Admin</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={openOwnerLogin}
                disabled={!authReady}
                className="btn-wire inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Owner Login</span>
                <span className="sm:hidden">Login</span>
              </button>
            )}
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {loadingData ? (
            <div className="terminal-frame p-8 text-center text-xs text-[var(--text-muted)]">
              Loading portfolio records...
            </div>
          ) : (
            <>
              {activePage === 'catalog' && (
                <CatalogView
                  solves={state.solves}
                  isOwner={isOwner}
                  showExtensions={showExtensions}
                  onOpenNewSolve={() => setEditorSolve('new')}
                  onSelectSolve={(solve) => setSelectedSolveId(solve.id)}
                />
              )}

              {activePage === 'about' && (
                <AboutView
                  profile={state.profile}
                  sections={state.aboutSections}
                  adminMode={effectiveAdminMode}
                  showExtensions={showExtensions}
                  onUpdateProfile={handleUpdateProfile}
                  onAddSection={() => setSectionEditor({ target: 'about', existing: null })}
                  onEditSection={(sec) => setSectionEditor({ target: 'about', existing: sec })}
                  onMoveSection={(idx, dir) => handleMoveSection('about', idx, dir)}
                  onDeleteSection={(id) => handleDeleteSection('about', id)}
                />
              )}

              {activePage === 'contact' && (
                <ContactView
                  contact={state.contact}
                  sections={state.contactSections}
                  adminMode={effectiveAdminMode}
                  showExtensions={showExtensions}
                  onAddSection={() => setSectionEditor({ target: 'contact', existing: null })}
                  onEditSection={(sec) => setSectionEditor({ target: 'contact', existing: sec })}
                  onMoveSection={(idx, dir) => handleMoveSection('contact', idx, dir)}
                  onDeleteSection={(id) => handleDeleteSection('contact', id)}
                />
              )}

              {activeCustomPage && (
                <CustomPageView
                  page={activeCustomPage}
                  adminMode={effectiveAdminMode}
                  showExtensions={showExtensions}
                  onAddSection={() =>
                    setSectionEditor({ target: `custom:${activeCustomPage.id}`, existing: null })
                  }
                  onEditSection={(sec) =>
                    setSectionEditor({ target: `custom:${activeCustomPage.id}`, existing: sec })
                  }
                  onMoveSection={(idx, dir) =>
                    handleMoveSection(`custom:${activeCustomPage.id}`, idx, dir)
                  }
                  onDeleteSection={(id) =>
                    handleDeleteSection(`custom:${activeCustomPage.id}`, id)
                  }
                />
              )}
            </>
          )}
        </main>

        {/* Quiet Footer */}
        <footer className="border-t border-[var(--border-wire)] px-4 sm:px-6 py-4 text-[11px] text-[var(--text-muted)] flex flex-wrap items-center justify-between gap-2">
          <span>
            {state.settings.siteBrand} · {state.profile.fullName}
          </span>
          <span className="tabular-nums">
            {state.solves.length} Write-up{state.solves.length === 1 ? '' : 's'} ·{' '}
            {isOwner ? 'Owner Edit Mode' : 'Read-Only View'}
          </span>
        </footer>
      </div>

      {/* Solve Detail Modal */}
      {selectedSolve && (
        <SolveDetailModal
          solve={selectedSolve}
          isOwner={isOwner}
          showExtensions={showExtensions}
          onClose={() => setSelectedSolveId(null)}
          onEdit={(s) => {
            setSelectedSolveId(null);
            setEditorSolve(s);
          }}
          onDelete={handleDeleteSolve}
        />
      )}

      {/* Owner-Only Solve Add / Edit Modal */}
      {isOwner && editorSolve !== null && (
        <SolveEditorModal
          existingSolve={editorSolve === 'new' ? null : editorSolve}
          onClose={() => setEditorSolve(null)}
          onSave={handleSaveSolve}
        />
      )}

      {/* Owner-Only Section Editor Modal */}
      {isOwner && sectionEditor && (
        <SectionEditorModal
          existingSection={sectionEditor.existing}
          targetLabel={getTargetLabel(sectionEditor.target)}
          onClose={() => setSectionEditor(null)}
          onSave={(sec) => handleSaveSection(sectionEditor.target, sec)}
        />
      )}

      {/* Owner-Only Admin Center Drawer */}
      {isOwner && (
        <AdminCenterDrawer
          open={adminOpen}
          initialTab={adminInitialTab}
          state={state}
          activePage={activePage}
          onClose={() => setAdminOpen(false)}
          onUpdateProfile={handleUpdateProfile}
          onUpdateContact={handleUpdateContact}
          onUpdateSettings={handleUpdateSettings}
          onAddCustomPage={handleAddCustomPage}
          onRenameCustomPage={handleRenameCustomPage}
          onDeleteCustomPage={handleDeleteCustomPage}
          onOpenSectionEditor={(target, existing) =>
            setSectionEditor({ target, existing })
          }
          onMoveSection={handleMoveSection}
          onDeleteSection={handleDeleteSection}
          onImportState={handleImportState}
          onResetDefaults={handleResetDefaults}
          onNotify={notify}
        />
      )}

      {/* Owner Google Sign-In Modal */}
      <OwnerAuthModal
        open={authModalOpen}
        currentUser={currentUser}
        isOwner={isOwner}
        showExtensions={showExtensions}
        onClose={() => setAuthModalOpen(false)}
        onSignedIn={handleSignedIn}
        onSignedOut={handleLogout}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[70] border border-[var(--accent-primary)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs text-[var(--text-primary)] shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
