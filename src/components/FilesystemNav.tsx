import React from 'react';
import {
  FileCode2,
  FolderOpen,
  LayoutGrid,
  Lock,
  LogOut,
  Mail,
  Plus,
  Settings2,
  User,
  X,
} from 'lucide-react';
import type { ActivePageId, CustomPage, ThemeAccentId } from '../types';
import { formatHeaderLabel } from '../utils/formatLabel';

interface FilesystemNavProps {
  siteBrand: string;
  activePage: ActivePageId;
  onSelectPage: (page: ActivePageId) => void;
  solveCount: number;
  customPages: CustomPage[];
  isOwner: boolean;
  adminMode: boolean;
  onToggleAdmin: () => void;
  onOpenOwnerLogin: () => void;
  onOwnerLogout: () => void;
  onOpenAddPage: () => void;
  accent: ThemeAccentId;
  showExtensions: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const ACCENT_LABEL: Record<ThemeAccentId, string> = {
  lavender: 'Lavender',
  cyan: 'Cyan',
  amber: 'Amber',
  green: 'Matrix',
};

export function FilesystemNav({
  siteBrand,
  activePage,
  onSelectPage,
  solveCount,
  customPages,
  isOwner,
  adminMode,
  onToggleAdmin,
  onOpenOwnerLogin,
  onOwnerLogout,
  onOpenAddPage,
  accent,
  showExtensions,
  mobileOpen,
  onCloseMobile,
}: FilesystemNavProps) {
  const handleSelect = (page: ActivePageId) => {
    onSelectPage(page);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-[var(--bg-surface)] border-r border-[var(--border-wire)]">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-[var(--border-wire)] px-4 py-3.5">
        <button
          type="button"
          onClick={() => handleSelect('catalog')}
          className="font-display text-base font-bold tracking-[0.14em] text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {siteBrand}
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tree Navigation */}
      <nav aria-label="Filesystem Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        <div>
          <div className="px-2 mb-2 flex items-center gap-2 text-[11px] text-[var(--text-muted)] tracking-wider">
            <FolderOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>/ROOT</span>
          </div>

          <ul className="space-y-1 pl-2 border-l border-[var(--border-wire)] ml-3">
            <li>
              <button
                type="button"
                onClick={() => handleSelect('catalog')}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-xs transition-colors cursor-pointer ${
                  activePage === 'catalog'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/40'
                    : 'text-[var(--text-secondary)] border border-transparent hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0 truncate">
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate whitespace-nowrap">
                    {formatHeaderLabel('CTF_SOLVES.DAT', showExtensions)}
                  </span>
                </span>
                <span className="text-[11px] tabular-nums text-[var(--text-muted)] shrink-0">
                  {solveCount}
                </span>
              </button>
            </li>

            <li>
              <button
                type="button"
                onClick={() => handleSelect('about')}
                className={`w-full flex items-center gap-2 px-2.5 py-2 text-xs transition-colors cursor-pointer ${
                  activePage === 'about'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/40'
                    : 'text-[var(--text-secondary)] border border-transparent hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <User className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate whitespace-nowrap">
                  {formatHeaderLabel('ABOUT_ME.SYS', showExtensions)}
                </span>
              </button>
            </li>

            <li>
              <button
                type="button"
                onClick={() => handleSelect('contact')}
                className={`w-full flex items-center gap-2 px-2.5 py-2 text-xs transition-colors cursor-pointer ${
                  activePage === 'contact'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/40'
                    : 'text-[var(--text-secondary)] border border-transparent hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate whitespace-nowrap">
                  {formatHeaderLabel('CONTACT_LINK.EXE', showExtensions)}
                </span>
              </button>
            </li>
          </ul>
        </div>

        {/* Dynamic Custom Pages */}
        <div>
          <div className="px-2 mb-2 flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] tracking-wider">
            <span className="flex items-center gap-2">
              <FolderOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>/PAGES</span>
            </span>
            {isOwner && (
              <button
                type="button"
                onClick={() => {
                  onOpenAddPage();
                  onCloseMobile();
                }}
                title="Create new page"
                aria-label="Create new custom page"
                className="p-0.5 text-[var(--text-muted)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <ul className="space-y-1 pl-2 border-l border-[var(--border-wire)] ml-3">
            {customPages.length === 0 ? (
              <li className="px-2.5 py-1.5 text-[11px] text-[var(--text-muted)]">
                Empty directory
              </li>
            ) : (
              customPages.map((pg) => {
                const pageKey: ActivePageId = `custom:${pg.id}`;
                const active = activePage === pageKey;
                return (
                  <li key={pg.id}>
                    <button
                      type="button"
                      onClick={() => handleSelect(pageKey)}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/40'
                          : 'text-[var(--text-secondary)] border border-transparent hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0 truncate">
                        <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate whitespace-nowrap">
                          {formatHeaderLabel(pg.fileName, showExtensions)}
                        </span>
                      </span>
                      <span className="text-[11px] tabular-nums text-[var(--text-muted)] shrink-0">
                        {pg.sections.length}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      </nav>

      {/* Bottom Control Center / Owner Auth Trigger */}
      <div className="border-t border-[var(--border-wire)] p-3 space-y-2.5">
        {isOwner ? (
          <>
            <button
              type="button"
              onClick={() => {
                onToggleAdmin();
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold tracking-wider whitespace-nowrap cursor-pointer transition-colors ${
                adminMode ? 'btn-accent' : 'btn-wire'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5 shrink-0" />
              <span>{adminMode ? 'CLOSE ADMIN PANEL' : 'CONTROL CENTER'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onOwnerLogout();
                onCloseMobile();
              }}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 text-[11px] text-[var(--text-muted)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <LogOut className="w-3 h-3 shrink-0" />
              <span>Lock / Sign Out</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => {
              onOpenOwnerLogin();
              onCloseMobile();
            }}
            className="w-full btn-wire flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold tracking-wider whitespace-nowrap cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>OWNER LOGIN</span>
          </button>
        )}

        <div className="flex items-center justify-between px-1 text-[11px] text-[var(--text-muted)]">
          <span>THEME</span>
          <span className="text-[var(--accent-primary)]">{ACCENT_LABEL[accent]}</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 z-20">
        {navContent}
      </aside>

      {/* Mobile slide-in drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{navContent}</aside>
        </div>
      )}
    </>
  );
}
