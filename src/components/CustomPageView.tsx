import React from 'react';
import { Plus } from 'lucide-react';
import type { CustomPage, PageSection } from '../types';
import { formatHeaderLabel } from '../utils/formatLabel';
import { HexDumpHeader } from './TelemetryGraphics';
import { TerminalWindow } from './TerminalWindow';
import { SectionRenderer } from './SectionRenderer';

interface CustomPageViewProps {
  page: CustomPage;
  adminMode: boolean;
  showExtensions: boolean;
  onAddSection: () => void;
  onEditSection: (section: PageSection) => void;
  onMoveSection: (index: number, dir: -1 | 1) => void;
  onDeleteSection: (id: string) => void;
}

export function CustomPageView({
  page,
  adminMode,
  showExtensions,
  onAddSection,
  onEditSection,
  onMoveSection,
  onDeleteSection,
}: CustomPageViewProps) {
  return (
    <div className="space-y-6">
      <TerminalWindow
        title={formatHeaderLabel(page.fileName, showExtensions)}
        subtitle="CUSTOM PAGE"
        collapsible={false}
        bodyClassName="p-0"
      >
        <HexDumpHeader label={page.title} seed={page.fileName} />
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-wide">
              {page.title}
            </h1>
            {page.description && (
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {page.description}
              </p>
            )}
          </div>
          {adminMode && (
            <button
              type="button"
              onClick={onAddSection}
              className="btn-accent inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Section</span>
            </button>
          )}
        </div>
      </TerminalWindow>

      {page.sections.length === 0 ? (
        <TerminalWindow title={formatHeaderLabel('EMPTY_PAGE.TXT', showExtensions)} collapsible={false}>
          <div className="py-10 text-center space-y-3">
            <p className="text-sm text-[var(--text-secondary)]">
              This page has no sections yet.
            </p>
            {adminMode && (
              <button
                type="button"
                onClick={onAddSection}
                className="btn-wire inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add First Section</span>
              </button>
            )}
          </div>
        </TerminalWindow>
      ) : (
        page.sections.map((sec, idx) => (
          <SectionRenderer
            key={sec.id}
            section={sec}
            index={idx}
            total={page.sections.length}
            adminMode={adminMode}
            showExtensions={showExtensions}
            onMove={onMoveSection}
            onEdit={onEditSection}
            onDelete={onDeleteSection}
          />
        ))
      )}
    </div>
  );
}
