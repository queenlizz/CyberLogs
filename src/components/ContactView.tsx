import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Mail, Phone, Plus } from 'lucide-react';
import type { ContactData, PageSection } from '../types';
import { formatHeaderLabel } from '../utils/formatLabel';
import { HexDumpHeader } from './TelemetryGraphics';
import { TerminalWindow } from './TerminalWindow';
import { SectionRenderer } from './SectionRenderer';

interface ContactViewProps {
  contact: ContactData;
  sections: PageSection[];
  adminMode: boolean;
  showExtensions: boolean;
  onAddSection: () => void;
  onEditSection: (section: PageSection) => void;
  onMoveSection: (index: number, dir: -1 | 1) => void;
  onDeleteSection: (id: string) => void;
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Copy ${label}`}
      className="btn-wire inline-flex items-center gap-1.5 px-3 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
    >
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

function normalizeUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `https://${url}`;
}

export function ContactView({
  contact,
  sections,
  adminMode,
  showExtensions,
  onAddSection,
  onEditSection,
  onMoveSection,
  onDeleteSection,
}: ContactViewProps) {
  const linkedinHref = normalizeUrl(contact.linkedinUrl);
  const githubHref = normalizeUrl(contact.githubUrl ?? '');

  return (
    <div className="space-y-6">
      <TerminalWindow
        title={formatHeaderLabel('CONTACT_LINK.EXE', showExtensions)}
        subtitle="DIRECT CHANNELS"
        collapsible={false}
        bodyClassName="p-0"
      >
        <HexDumpHeader label="Contact Directory" seed={contact.displayName} />

        <div className="p-5 sm:p-7 space-y-6">
          <div className="space-y-2 max-w-2xl">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-wide">
              {contact.displayName}
            </h1>
            {contact.availabilityNote && (
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {contact.availabilityNote}
              </p>
            )}
          </div>

          <div className="divide-y divide-[var(--border-wire)] border border-[var(--border-wire)] bg-[var(--bg-void)]">
            {/* Email */}
            <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <Mail className="w-4 h-4 text-[var(--accent-primary)] mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] text-[var(--text-muted)] tracking-wider">EMAIL</div>
                  <div className="text-sm text-[var(--text-primary)] break-all">
                    {contact.email || 'Not provided'}
                  </div>
                </div>
              </div>
              {contact.email && (
                <div className="flex items-center gap-2 shrink-0">
                  <CopyButton value={contact.email} label="email address" />
                </div>
              )}
            </div>

            {/* Phone */}
            <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <Phone className="w-4 h-4 text-[var(--accent-primary)] mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] text-[var(--text-muted)] tracking-wider">PHONE</div>
                  <div className="text-sm text-[var(--text-primary)] tabular-nums">
                    {contact.phone || 'Not provided'}
                  </div>
                </div>
              </div>
              {contact.phone && (
                <div className="flex items-center gap-2 shrink-0">
                  <CopyButton value={contact.phone} label="phone number" />
                </div>
              )}
            </div>

            {/* LinkedIn */}
            <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <ExternalLink className="w-4 h-4 text-[var(--accent-primary)] mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] text-[var(--text-muted)] tracking-wider">
                    LINKEDIN
                  </div>
                  {linkedinHref ? (
                    <a
                      href={linkedinHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-[var(--accent-primary)] hover:underline break-all"
                    >
                      {contact.linkedinLabel || contact.linkedinUrl}
                    </a>
                  ) : (
                    <div className="text-sm text-[var(--text-muted)]">Not provided</div>
                  )}
                </div>
              </div>
              {linkedinHref && (
                <div className="flex items-center gap-2 shrink-0">
                  <CopyButton value={linkedinHref} label="LinkedIn URL" />
                  <a
                    href={linkedinHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-accent inline-flex items-center gap-1.5 px-3 py-1.5 text-xs whitespace-nowrap"
                  >
                    <span>Visit</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>

            {/* Optional GitHub */}
            {githubHref && (
              <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <ExternalLink className="w-4 h-4 text-[var(--accent-primary)] mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] text-[var(--text-muted)] tracking-wider">
                      GITHUB
                    </div>
                    <a
                      href={githubHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-[var(--accent-primary)] hover:underline break-all"
                    >
                      {githubHref.replace(/^https?:\/\//, '')}
                    </a>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <CopyButton value={githubHref} label="GitHub URL" />
                </div>
              </div>
            )}
          </div>
        </div>
      </TerminalWindow>

      {/* Custom sections */}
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
          <span>Add Custom Section to Contact</span>
        </button>
      )}
    </div>
  );
}
