import React, { useEffect, useState } from 'react';
import { Lock, Menu, Settings2 } from 'lucide-react';
import { INITIAL_STATE } from './data/seedData';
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
  fetchAuthStatus,
  fetchPublishedSite,
  logoutOwner,
  savePublishedSite,
  type AuthStatus,
} from './utils/api';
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
  if (!incoming) return INITIAL_STATE;
  return {
    version: 1,
    solves: Array.isArray(incoming.solves) ? incoming.solves : INITIAL_STATE.solves,
    profile: { ...INITIAL_STATE.profile, ...(incoming.profile ?? {}) },
    contact: { ...INITIAL_STATE.contact, ...(incoming.contact ?? {}) },
    aboutSections: Array.isArray(incoming.aboutSections)
      ? incoming.aboutSections
      : INITIAL_STATE.aboutSections,
    contactSections: Array.isArray(incoming.contactSections)
      ? incoming.contactSections
      : INITIAL_STATE.contactSections,
    customPages: Array.isArray(incoming.customPages)
      ? incoming.customPages
      : INITIAL_STATE.customPages,
    settings: { ...INITIAL_STATE.settings, ...(incoming.settings ?? {}) },
  };
}

export default function App() {
  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [activePage, setActivePage] = useState<ActivePageId>('catalog');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Owner auth (token stored strictly in React memory, never localStorage/sessionStorage)
  const [ownerToken, setOwnerToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>({
    configured: true,
    source: 'claimed',
    authenticated: false,
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const isOwner = ownerToken !== null;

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

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Load published read-only state and auth configuration on startup
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [siteRes, statusRes] = await Promise.all([
          fetchPublishedSite(),
          fetchAuthStatus(null),
        ]);
        if (!active) return;
        if (siteRes.exists && siteRes.state) {
          setState(mergeWithDefaults(siteRes.state));
        }
        setAuthStatus(statusRes);
      } catch {
        // Keep default initial state visible if server unreachable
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

  const handleUnauthorized = () => {
    setOwnerToken(null);
    setAdminOpen(false);
    setEditorSolve(null);
    setSectionEditor(null);
    setAuthModalOpen(true);
    notify('Session expired. Please sign in again.');
  };

  const commitOwnerState = (updater: (prev: AppState) => AppState) => {
    if (!ownerToken) {
      setAuthModalOpen(true);
      return;
    }
    setState((prev) => {
      const next = updater(prev);
      void savePublishedSite(next, ownerToken).then((res) => {
        if (res.unauthorized) {
          handleUnauthorized();
        } else if (!res.ok && res.error) {
          notify(`Save failed: ${res.error}`);
        }
      });
      return next;
    });
  };

  const handleAuthenticated = async (token: string, isInitialSetup: boolean) => {
    setOwnerToken(token);
    setAuthModalOpen(false);
    setAuthStatus({
      configured: true,
      source: isInitialSetup ? 'claimed' : authStatus.source,
      authenticated: true,
    });
    setAdminInitialTab('profile');
    setAdminOpen(true);
    if (isInitialSetup) {
      // Seed initial published snapshot on the server for visitors
      await savePublishedSite(state, token);
      notify('Owner password set. Control Center unlocked.');
    } else {
      notify('Signed in as owner.');
    }
  };

  const handleLogout = async () => {
    const tokenToRevoke = ownerToken;
    setOwnerToken(null);
    setAdminOpen(false);
    setEditorSolve(null);
    setSectionEditor(null);
    setAuthStatus((prev) => ({ ...prev, authenticated: false }));
    await logoutOwner(tokenToRevoke);
    notify('Signed out. Viewer mode enabled.');
  };

  const openOwnerLogin = async () => {
    try {
      const latest = await fetchAuthStatus(ownerToken);
      setAuthStatus(latest);
    } catch {
      // Proceed with cached status
    }
    setAuthModalOpen(true);
  };

  const selectedSolve =
    selectedSolveId ? state.solves.find((s) => s.id === selectedSolveId) ?? null : null;

  const handleSaveSolve = (record: CTFSolve) => {
    commitOwnerState((prev) => {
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
    notify(`Saved write-up: ${record.title}`);
  };

  const handleDeleteSolve = (id: string) => {
    commitOwnerState((prev) => ({
      ...prev,
      solves: prev.solves.filter((s) => s.id !== id),
    }));
    setSelectedSolveId(null);
    notify('Write-up deleted.');
  };

  const handleUpdateProfile = (patch: Partial<ProfileData>) => {
    commitOwnerState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  };

  const handleUpdateContact = (patch: Partial<ContactData>) => {
    commitOwnerState((prev) => ({
      ...prev,
      contact: { ...prev.contact, ...patch },
    }));
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    commitOwnerState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleAddCustomPage = (page: CustomPage) => {
    commitOwnerState((prev) => ({
      ...prev,
      customPages: [...prev.customPages, page],
    }));
    setActivePage(`custom:${page.id}`);
  };

  const handleRenameCustomPage = (id: string, title: string, description: string) => {
    const fileName = `${title
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 18) || 'PAGE'}.DIR`;
    commitOwnerState((prev) => ({
      ...prev,
      customPages: prev.customPages.map((pg) =>
        pg.id === id ? { ...pg, title, fileName, description } : pg
      ),
    }));
    notify(`Updated page "${title}".`);
  };

  const handleDeleteCustomPage = (id: string) => {
    commitOwnerState((prev) => ({
      ...prev,
      customPages: prev.customPages.filter((pg) => pg.id !== id),
    }));
    if (activePage === `custom:${id}`) {
      setActivePage('catalog');
    }
    notify('Custom page removed.');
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

  const handleSaveSection = (target: SectionTarget, section: PageSection) => {
    commitOwnerState((prev) =>
      updateSectionList(prev, target, (list) => {
        const exists = list.some((s) => s.id === section.id);
        return exists
          ? list.map((s) => (s.id === section.id ? section : s))
          : [...list, section];
      })
    );
    setSectionEditor(null);
    notify(`Saved section "${section.title}".`);
  };

  const handleMoveSection = (target: SectionTarget, index: number, dir: -1 | 1) => {
    commitOwnerState((prev) =>
      updateSectionList(prev, target, (list) => {
        const next = [...list];
        const dest = index + dir;
        if (dest < 0 || dest >= next.length) return list;
        [next[index], next[dest]] = [next[dest], next[index]];
        return next;
      })
    );
  };

  const handleDeleteSection = (target: SectionTarget, id: string) => {
    commitOwnerState((prev) =>
      updateSectionList(prev, target, (list) => list.filter((s) => s.id !== id))
    );
    notify('Section deleted.');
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
                className="btn-wire inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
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
          onImportState={(imported) => {
            commitOwnerState(() => mergeWithDefaults(imported));
            setActivePage('catalog');
          }}
          onResetDefaults={() => {
            commitOwnerState(() => INITIAL_STATE);
            setActivePage('catalog');
          }}
          onNotify={notify}
        />
      )}

      {/* Owner Login / First-Time Claim Modal */}
      <OwnerAuthModal
        open={authModalOpen}
        authStatus={authStatus}
        showExtensions={showExtensions}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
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
