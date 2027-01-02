import React, { useRef, useState } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import type { PageSection, ProfileData } from '../types';
import { formatHeaderLabel } from '../utils/formatLabel';
import { fileToOptimizedDataUrl } from '../utils/storage';
import { HexDumpHeader, ProfileWireframeFallback } from './TelemetryGraphics';
import { TerminalWindow } from './TerminalWindow';
import { SectionRenderer } from './SectionRenderer';

interface AboutViewProps {
  profile: ProfileData;
  sections: PageSection[];
  adminMode: boolean;
  showExtensions: boolean;
  onUpdateProfile: (patch: Partial<ProfileData>) => void;
  onAddSection: () => void;
  onEditSection: (section: PageSection) => void;
  onMoveSection: (index: number, dir: -1 | 1) => void;
  onDeleteSection: (id: string) => void;
}

export function AboutView({
  profile,
  sections,
  adminMode,
  showExtensions,
  onUpdateProfile,
  onAddSection,
  onEditSection,
  onMoveSection,
  onDeleteSection,
}: AboutViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const initials = (profile.fullName || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setUploading(true);
    try {
      const dataUrl = await fileToOptimizedDataUrl(file, 420, 0.72);
      onUpdateProfile({ photoDataUrl: dataUrl });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <TerminalWindow
        title={formatHeaderLabel('ABOUT_ME.SYS', showExtensions)}
        subtitle="OPERATOR PROFILE"
        collapsible={false}
        bodyClassName="p-0"
      >
        <HexDumpHeader label="Identity & Education" seed={profile.fullName} />

        <div className="p-5 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Profile Photo Wireframe Frame */}
          <div className="md:col-span-4 space-y-3">
            <div className="terminal-frame corner-brackets aspect-square w-full max-w-[280px] mx-auto md:mx-0 overflow-hidden bg-[var(--bg-void)]">
              {profile.photoDataUrl ? (
                <img
                  src={profile.photoDataUrl}
                  alt={profile.fullName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <ProfileWireframeFallback initials={initials || 'ID'} />
              )}
            </div>

            {adminMode && (
              <div className="flex items-center justify-center md:justify-start gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                  className="btn-wire inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? 'Loading...' : profile.photoDataUrl ? 'Replace Photo' : 'Upload Photo'}</span>
                </button>
                {profile.photoDataUrl && (
                  <button
                    type="button"
                    onClick={() => onUpdateProfile({ photoDataUrl: null })}
                    aria-label="Remove profile photo"
                    className="btn-wire p-1.5 text-[var(--text-muted)] hover:!text-red-400 hover:!border-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Profile Details */}
          <div className="md:col-span-8 space-y-5">
            <div className="space-y-1.5">
              {profile.handle && (
                <div className="text-xs text-[var(--accent-primary)] tracking-wider">
                  @{profile.handle}
                </div>
              )}
              <h1 className="font-display text-2xl sm:text-4xl font-bold text-[var(--text-primary)] tracking-wide">
                {profile.fullName}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[var(--text-secondary)]">
                <span>{profile.degree}</span>
                {profile.institution && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--text-muted)]">{profile.institution}</span>
                  </>
                )}
              </div>
            </div>

            <div className="border-t border-[var(--border-wire)] pt-4 space-y-2">
              <h2 className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)]">
                BIO
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap max-w-2xl">
                {profile.bio}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="border border-[var(--border-wire)] bg-[var(--bg-void)] p-3.5">
                <div className="text-[10px] text-[var(--text-muted)] tracking-wider">
                  FOCUS AREAS
                </div>
                <div className="mt-1 text-xs text-[var(--text-primary)] leading-relaxed">
                  {profile.focusAreas || 'Not specified'}
                </div>
              </div>
              <div className="border border-[var(--border-wire)] bg-[var(--bg-void)] p-3.5">
                <div className="text-[10px] text-[var(--text-muted)] tracking-wider">
                  LOCATION
                </div>
                <div className="mt-1 text-xs text-[var(--text-primary)]">
                  {profile.location || 'Not specified'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </TerminalWindow>

      {/* Custom User Sections */}
      {sections.map((sec, idx) => (
        <SectionRenderer
          key={sec.id}
          section={sec}
          index={idx}
          total={sections.length}
          adminMode={adminMode}
          showExtensions={showExtensions}
          onMove={onMoveSection}
          onEdit={onEditSection}
          onDelete={onDeleteSection}
        />
      ))}

      {adminMode && (
        <button
          type="button"
          onClick={onAddSection}
          className="w-full border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] py-3.5 text-xs font-semibold text-[var(--accent-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Custom Section to About Me</span>
        </button>
      )}
    </div>
  );
}
