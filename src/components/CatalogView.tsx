import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Image as ImageIcon, Plus, Search, Terminal, X } from 'lucide-react';
import type { CTFSolve } from '../types';
import { formatHeaderLabel } from '../utils/formatLabel';
import { TerminalWindow } from './TerminalWindow';
import {
  CategoryDonutChart,
  HexDumpHeader,
  OscilloscopeWaveform,
} from './TelemetryGraphics';

interface CatalogViewProps {
  solves: CTFSolve[];
  isOwner: boolean;
  showExtensions: boolean;
  onOpenNewSolve: () => void;
  onSelectSolve: (solve: CTFSolve) => void;
}

function getSearchMatches(solve: CTFSolve, query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const matches: string[] = [];
  if (solve.title.toLowerCase().includes(q)) matches.push('Title');
  if (solve.platform.toLowerCase().includes(q)) matches.push('Platform');
  if (solve.category.toLowerCase().includes(q)) matches.push('Category');
  if (solve.description.toLowerCase().includes(q)) matches.push('Prompt');
  if (solve.steps.toLowerCase().includes(q)) matches.push('Walkthrough');
  if (solve.commandsAndNotes.toLowerCase().includes(q)) matches.push('Commands / Terms');
  if ((solve.flag ?? '').toLowerCase().includes(q)) matches.push('Flag');
  if (
    solve.screenshots.some(
      (s) =>
        s.title.toLowerCase().includes(q) || s.caption.toLowerCase().includes(q)
    )
  ) {
    matches.push('Screenshot');
  }
  return matches;
}

export function CatalogView({
  solves,
  isOwner,
  showExtensions,
  onOpenNewSolve,
  onSelectSolve,
}: CatalogViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'title'>('newest');

  const platforms = useMemo(() => {
    const set = new Set(solves.map((s) => s.platform).filter(Boolean));
    return ['All', ...Array.from(set).sort()];
  }, [solves]);

  const categories = useMemo(() => {
    const set = new Set(solves.map((s) => s.category).filter(Boolean));
    return ['All', ...Array.from(set).sort()];
  }, [solves]);

  const filteredSolves = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return solves
      .filter((solve) => {
        if (platformFilter !== 'All' && solve.platform !== platformFilter) return false;
        if (categoryFilter !== 'All' && solve.category !== categoryFilter) return false;
        if (!q) return true;
        return getSearchMatches(solve, q).length > 0;
      })
      .sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'oldest') return a.dateSolved.localeCompare(b.dateSolved);
        return b.dateSolved.localeCompare(a.dateSolved);
      });
  }, [solves, searchQuery, platformFilter, categoryFilter, sortBy]);

  const hasActiveFilter =
    searchQuery.trim() !== '' || platformFilter !== 'All' || categoryFilter !== 'All';

  const clearFilters = () => {
    setSearchQuery('');
    setPlatformFilter('All');
    setCategoryFilter('All');
  };

  return (
    <div className="space-y-6">
      {/* Main Header Banner */}
      <TerminalWindow
        title={formatHeaderLabel('CTF_SOLVES.DAT', showExtensions)}
        subtitle="WRITE-UP ARCHIVE"
        collapsible={false}
        bodyClassName="p-0"
      >
        <HexDumpHeader label="Capture the Flag Catalog" seed="CTF_SOLVES.DAT" />
        <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[var(--text-primary)] [text-wrap:balance]">
              CTF Write-up Catalog
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Structured walkthroughs, CLI commands, terminology notes, and evidence captures across Skillbit, PicoCTF, and lab platforms.
            </p>
          </div>
          {isOwner && (
            <button
              type="button"
              onClick={onOpenNewSolve}
              className="btn-accent inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold tracking-wider whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>LOG NEW SOLVE</span>
            </button>
          )}
        </div>
      </TerminalWindow>

      {/* Telemetry Visuals Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <TerminalWindow
          title={formatHeaderLabel('CATEGORY_DIST.SVG', showExtensions)}
          subtitle="INTERACTIVE FILTER"
          className="lg:col-span-5 h-full"
        >
          <CategoryDonutChart
            solves={solves}
            activeCategory={categoryFilter}
            onSelectCategory={setCategoryFilter}
          />
        </TerminalWindow>

        <TerminalWindow
          title={formatHeaderLabel('SIGNAL_SCOPE.SVG', showExtensions)}
          subtitle="ARCHIVE CADENCE"
          className="lg:col-span-7 h-full"
        >
          <OscilloscopeWaveform solves={solves} />
        </TerminalWindow>
      </div>

      {/* Search & Filter Toolbar */}
      <TerminalWindow title={formatHeaderLabel('QUERY_ENGINE.SYS', showExtensions)} collapsible={false} bodyClassName="p-4 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search titles, commands, flags, walkthroughs, terminologies, captions..."
              aria-label="Search CTF catalog"
              className="input-wire w-full pl-9 pr-9 py-2.5 text-xs sm:text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="sort-solves" className="text-[11px] text-[var(--text-muted)] sr-only">
              Sort solves
            </label>
            <select
              id="sort-solves"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'title')}
              className="input-wire px-3 py-2.5 text-xs cursor-pointer"
            >
              <option value="newest">Sort: Newest</option>
              <option value="oldest">Sort: Oldest</option>
              <option value="title">Sort: Title A–Z</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-[var(--border-wire)]">
          {/* Platform Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by platform">
            <span className="text-[11px] text-[var(--text-muted)] mr-1">PLATFORM:</span>
            {platforms.map((platform) => {
              const active = platformFilter === platform;
              return (
                <button
                  key={platform}
                  type="button"
                  onClick={() => setPlatformFilter(platform)}
                  className={`px-2.5 py-1 text-xs border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-wire)]'
                  }`}
                >
                  {platform}
                </button>
              );
            })}
          </div>

          {/* Category Select + Reset */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <label htmlFor="cat-filter" className="text-[11px] text-[var(--text-muted)]">
                CATEGORY:
              </label>
              <select
                id="cat-filter"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="input-wire px-2.5 py-1 text-xs cursor-pointer"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs text-[var(--accent-primary)] hover:underline whitespace-nowrap cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </TerminalWindow>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-[var(--text-muted)] px-1">
        <span className="tabular-nums">
          Showing {filteredSolves.length} of {solves.length} write-up{solves.length === 1 ? '' : 's'}
        </span>
        {searchQuery.trim() && (
          <span className="truncate max-w-xs text-[var(--accent-primary)]">
            Query: "{searchQuery.trim()}"
          </span>
        )}
      </div>

      {/* Solve Cards Grid */}
      {filteredSolves.length === 0 ? (
        <TerminalWindow title={formatHeaderLabel('NO_RECORDS.ERR', showExtensions)} collapsible={false}>
          <div className="py-10 text-center space-y-3">
            <Terminal className="w-7 h-7 text-[var(--accent-primary)] mx-auto" />
            <p className="text-sm text-[var(--text-primary)] font-medium">
              {solves.length === 0
                ? 'Your CTF catalog is currently empty.'
                : 'No write-ups match your active search or filters.'}
            </p>
            <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
              {solves.length === 0
                ? 'Start building your cybersecurity archive by logging your first challenge solve.'
                : 'Try searching a different command, terminology note, or reset your filters.'}
            </p>
            <div className="pt-2 flex items-center justify-center gap-3">
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="btn-wire px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
              {isOwner && (
                <button
                  type="button"
                  onClick={onOpenNewSolve}
                  className="btn-accent px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  + Log New Solve
                </button>
              )}
            </div>
          </div>
        </TerminalWindow>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredSolves.map((solve) => {
            const matchedFields = getSearchMatches(solve, searchQuery);
            const windowName = `${solve.platform.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}_${solve.category
              .toUpperCase()
              .replace(/[^A-Z0-9]+/g, '_')}.LOG`;
            const previewImage = solve.screenshots[0];

            return (
              <article
                key={solve.id}
                onClick={() => onSelectSolve(solve)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectSolve(solve);
                  }
                }}
                tabIndex={0}
                role="button"
                className="terminal-frame terminal-frame-interactive corner-brackets flex flex-col text-left cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-primary)]"
              >
                {/* Slim card title bar */}
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border-wire)] bg-[var(--bg-surface)] px-3.5 py-2 text-[11px]">
                  <span className="text-[var(--accent-primary)] font-semibold truncate">
                    {formatHeaderLabel(windowName, showExtensions)}
                  </span>
                  <span className="text-[var(--text-muted)] tabular-nums shrink-0">
                    {solve.dateSolved}
                  </span>
                </div>

                {/* Optional thumbnail preview */}
                {previewImage && (
                  <div className="relative aspect-[16/7] w-full overflow-hidden border-b border-[var(--border-wire)] bg-[var(--bg-void)]">
                    <img
                      src={previewImage.dataUrl}
                      alt={previewImage.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-90 hover:opacity-100 transition-opacity"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-panel)]/85 via-transparent to-transparent pointer-events-none" />
                  </div>
                )}

                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    {/* Unboxed metadata line */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
                      <span className="text-[var(--text-primary)]">{solve.platform}</span>
                      <span aria-hidden="true">·</span>
                      <span>{solve.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{solve.difficulty}</span>
                      {typeof solve.points === 'number' && solve.points > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{solve.points} pts</span>
                        </>
                      )}
                    </div>

                    <h2 className="font-display text-lg font-semibold text-[var(--text-primary)] tracking-wide">
                      {solve.title}
                    </h2>

                    <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                      {solve.description}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {matchedFields.length > 0 && (
                      <div className="text-[11px] text-[var(--accent-primary)]">
                        Matched in: {matchedFields.join(', ')}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-3 border-t border-[var(--border-wire)] text-xs">
                      <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)] tabular-nums">
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>
                          {solve.screenshots.length} screenshot{solve.screenshots.length === 1 ? '' : 's'}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[var(--accent-primary)] font-medium">
                        <span>Open Write-up</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
