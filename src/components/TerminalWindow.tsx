import React, { useState } from 'react';
import { Minus, Square, X } from 'lucide-react';

interface TerminalWindowProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  headerRight?: React.ReactNode;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  onClose?: () => void;
  interactive?: boolean;
  brackets?: boolean;
}

export function TerminalWindow({
  title,
  subtitle,
  children,
  className = '',
  bodyClassName = 'p-4 sm:p-5',
  headerRight,
  collapsible = true,
  defaultCollapsed = false,
  onClose,
  interactive = false,
  brackets = true,
}: TerminalWindowProps) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [expanded, setExpanded] = useState(false);

  return (
    <section
      className={`terminal-frame ${interactive ? 'terminal-frame-interactive' : ''} ${
        brackets ? 'corner-brackets' : ''
      } ${expanded ? 'ring-1 ring-[var(--accent-primary)]' : ''} ${className}`}
    >
      <header className="flex items-center justify-between gap-3 border-b border-[var(--border-wire)] bg-[var(--bg-surface)] px-3.5 py-2 select-none">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="inline-block w-1.5 h-3.5 bg-[var(--accent-primary)] shrink-0"
            aria-hidden="true"
          />
          <span className="text-xs font-semibold tracking-wider text-[var(--text-primary)] truncate">
            {title}
          </span>
          {subtitle && (
            <span className="hidden sm:inline text-[11px] text-[var(--text-muted)] truncate">
              {subtitle}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {headerRight}
          <div className="flex items-center gap-0.5 text-[var(--text-muted)]">
            {collapsible && (
              <button
                type="button"
                onClick={() => setCollapsed((c) => !c)}
                title={collapsed ? 'Restore window' : 'Minimize window'}
                aria-label={collapsed ? `Restore ${title}` : `Minimize ${title}`}
                className="w-6 h-6 inline-flex items-center justify-center hover:text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setCollapsed(false);
                setExpanded((e) => !e);
              }}
              title={expanded ? 'Unframe highlight' : 'Highlight window'}
              aria-label={`Toggle frame highlight on ${title}`}
              className="w-6 h-6 inline-flex items-center justify-center hover:text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
            >
              <Square className="w-2.5 h-2.5" />
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                title="Close window"
                aria-label={`Close ${title}`}
                className="w-6 h-6 inline-flex items-center justify-center hover:text-[var(--accent-secondary)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {!collapsed && <div className={bodyClassName}>{children}</div>}
    </section>
  );
}
