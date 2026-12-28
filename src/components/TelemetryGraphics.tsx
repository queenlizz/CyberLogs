import React, { useMemo } from 'react';
import type { CTFSolve } from '../types';

const SEGMENT_COLORS = [
  'var(--accent-primary)',
  'var(--accent-secondary)',
  '#8b5cf6',
  '#a78bfa',
  '#67e8f9',
  '#94a3b8',
];

export function HexDumpHeader({ label }: { label: string; seed?: string }) {
  return (
    <div
      className="flex flex-wrap items-center justify-end gap-2 border-b border-[var(--border-wire)] bg-[var(--bg-surface)]/80 px-4 py-1.5 text-[11px] text-[var(--text-muted)] font-mono overflow-hidden"
      aria-hidden="true"
    >
      <div className="truncate text-[var(--text-secondary)]">
        {label.toUpperCase()}
      </div>
    </div>
  );
}

export function CategoryDonutChart({
  solves,
  activeCategory,
  onSelectCategory,
}: {
  solves: CTFSolve[];
  activeCategory: string;
  onSelectCategory: (cat: string) => void;
}) {
  const breakdown = useMemo(() => {
    const counts = new Map<string, number>();
    solves.forEach((s) => {
      counts.set(s.category, (counts.get(s.category) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [solves]);

  const total = solves.length;
  const radius = 38;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div className="flex items-center gap-5">
      <div className="relative w-24 h-24 shrink-0">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="var(--border-wire)"
            strokeWidth="10"
          />
          {total > 0 &&
            breakdown.map((seg, idx) => {
              const fraction = seg.count / total;
              const dashLength = Math.max(fraction * circumference - 2, 2);
              const offset = cumulativeOffset;
              cumulativeOffset += fraction * circumference;
              const isSelected = activeCategory === seg.name;
              const dim = activeCategory !== 'All' && !isSelected;
              return (
                <circle
                  key={seg.name}
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={SEGMENT_COLORS[idx % SEGMENT_COLORS.length]}
                  strokeWidth={isSelected ? '12' : '10'}
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={-offset}
                  opacity={dim ? 0.35 : 1}
                  className="cursor-pointer transition-opacity duration-200"
                  onClick={() =>
                    onSelectCategory(activeCategory === seg.name ? 'All' : seg.name)
                  }
                >
                  <title>{`${seg.name}: ${seg.count}`}</title>
                </circle>
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="font-display text-lg font-bold text-[var(--text-primary)] tabular-nums leading-none">
            {total}
          </span>
          <span className="text-[10px] text-[var(--text-muted)] mt-0.5">SOLVES</span>
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-1.5">
        {breakdown.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">No categories logged yet.</p>
        ) : (
          breakdown.slice(0, 5).map((seg, idx) => {
            const pct = total > 0 ? Math.round((seg.count / total) * 100) : 0;
            const active = activeCategory === seg.name;
            return (
              <button
                key={seg.name}
                type="button"
                onClick={() => onSelectCategory(active ? 'All' : seg.name)}
                className={`w-full flex items-center justify-between gap-2 text-xs px-1.5 py-0.5 transition-colors cursor-pointer text-left ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0 truncate">
                  <span
                    className="inline-block w-2 h-2 shrink-0"
                    style={{ backgroundColor: SEGMENT_COLORS[idx % SEGMENT_COLORS.length] }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{seg.name}</span>
                </span>
                <span className="tabular-nums text-[var(--text-muted)] shrink-0">
                  {seg.count} · {pct}%
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

export function OscilloscopeWaveform({ solves }: { solves: CTFSolve[] }) {
  const pathD = useMemo(() => {
    const basePts = 14;
    const heights = Array.from({ length: basePts }, (_, idx) => {
      const solve = solves[idx % Math.max(solves.length, 1)];
      if (!solve) return 32;
      const weight =
        solve.difficulty === 'Insane'
          ? 24
          : solve.difficulty === 'Hard'
            ? 20
            : solve.difficulty === 'Medium'
              ? 15
              : 10;
      const phase = ((solve.title.charCodeAt(idx % solve.title.length) || 65) + idx * 17) % 13;
      return Math.max(6, Math.min(54, 32 + (idx % 2 === 0 ? -1 : 1) * (weight + (phase % 7))));
    });

    const step = 300 / (basePts - 1);
    return heights
      .map((y, i) => {
        const x = i * step;
        if (i === 0) return `M ${x} ${y}`;
        const prevX = (i - 1) * step;
        const prevY = heights[i - 1];
        const midX = (prevX + x) / 2;
        return `C ${midX} ${prevY}, ${midX} ${y}, ${x} ${y}`;
      })
      .join(' ');
  }, [solves]);

  const pointsCount = solves.reduce((acc, s) => acc + (s.points ?? 0), 0);
  const screenshotCount = solves.reduce((acc, s) => acc + s.screenshots.length, 0);
  const platformCount = new Set(solves.map((s) => s.platform)).size;

  return (
    <div className="flex flex-col justify-between h-full gap-3">
      <div className="relative h-16 w-full overflow-hidden border border-[var(--border-wire)] bg-[var(--bg-void)]">
        <svg
          viewBox="0 0 600 64"
          preserveAspectRatio="none"
          className="w-[200%] h-full animate-wave-slow"
          aria-hidden="true"
        >
          <g stroke="var(--border-wire)" strokeWidth="0.7" opacity="0.6">
            <line x1="0" y1="32" x2="600" y2="32" strokeDasharray="3 4" />
            <line x1="0" y1="16" x2="600" y2="16" />
            <line x1="0" y1="48" x2="600" y2="48" />
          </g>
          <path d={pathD} fill="none" stroke="var(--accent-primary)" strokeWidth="1.8" />
          <g transform="translate(300,0)">
            <path d={pathD} fill="none" stroke="var(--accent-primary)" strokeWidth="1.8" />
          </g>
          <path
            d={pathD}
            fill="none"
            stroke="var(--accent-secondary)"
            strokeWidth="0.8"
            opacity="0.45"
            transform="translate(0, 5)"
          />
          <g transform="translate(300,5)">
            <path
              d={pathD}
              fill="none"
              stroke="var(--accent-secondary)"
              strokeWidth="0.8"
              opacity="0.45"
            />
          </g>
        </svg>
      </div>

      <div className="grid grid-cols-3 gap-3 text-xs">
        <div className="border border-[var(--border-wire)] bg-[var(--bg-void)] px-2.5 py-1.5">
          <div className="text-[10px] text-[var(--text-muted)]">PLATFORMS</div>
          <div className="font-display text-sm font-semibold text-[var(--text-primary)] tabular-nums">
            {platformCount}
          </div>
        </div>
        <div className="border border-[var(--border-wire)] bg-[var(--bg-void)] px-2.5 py-1.5">
          <div className="text-[10px] text-[var(--text-muted)]">ARTIFACTS</div>
          <div className="font-display text-sm font-semibold text-[var(--text-primary)] tabular-nums">
            {screenshotCount}
          </div>
        </div>
        <div className="border border-[var(--border-wire)] bg-[var(--bg-void)] px-2.5 py-1.5">
          <div className="text-[10px] text-[var(--text-muted)]">POINTS</div>
          <div className="font-display text-sm font-semibold text-[var(--accent-primary)] tabular-nums">
            {pointsCount}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SolveFlowchart({ category, hasFlag }: { category: string; hasFlag: boolean }) {
  const steps = [
    { id: '01', label: 'RECON', sub: 'Triage' },
    { id: '02', label: 'ANALYZE', sub: category },
    { id: '03', label: 'EXPLOIT', sub: 'Execute' },
    { id: '04', label: 'CAPTURE', sub: hasFlag ? 'Flag Saved' : 'Documented' },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
      {steps.map((step, i) => (
        <div key={step.id} className="relative flex items-center">
          <div className="w-full border border-[var(--border-wire)] bg-[var(--bg-void)] px-3 py-2.5 text-left">
            <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] tabular-nums">
              <span>{step.id}</span>
              <span className={i === steps.length - 1 ? 'text-[var(--accent-primary)]' : ''}>
                {i < steps.length - 1 ? '-->' : 'OK'}
              </span>
            </div>
            <div className="mt-1 text-xs font-semibold text-[var(--text-primary)] tracking-wider">
              {step.label}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] truncate">{step.sub}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProfileWireframeFallback({ initials }: { initials: string }) {
  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center bg-[var(--bg-void)] text-[var(--accent-primary)] overflow-hidden">
      <svg
        viewBox="0 0 200 200"
        className="w-full h-full absolute inset-0 opacity-45"
        aria-hidden="true"
      >
        <g stroke="var(--border-strong)" fill="none" strokeWidth="1">
          <rect x="16" y="16" width="168" height="168" />
          <circle cx="100" cy="100" r="64" strokeDasharray="4 4" />
          <circle cx="100" cy="100" r="44" />
          <line x1="16" y1="100" x2="184" y2="100" />
          <line x1="100" y1="16" x2="100" y2="184" />
          <line x1="16" y1="16" x2="48" y2="48" />
          <line x1="184" y1="16" x2="152" y2="48" />
          <line x1="16" y1="184" x2="48" y2="152" />
          <line x1="184" y1="184" x2="152" y2="152" />
        </g>
        <polygon
          points="100,44 148,72 148,128 100,156 52,128 52,72"
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth="1.2"
        />
      </svg>
      <div className="relative z-10 text-center">
        <div className="font-display text-2xl font-bold tracking-widest text-[var(--text-primary)]">
          {initials}
        </div>
        <div className="mt-1 text-[10px] tracking-widest text-[var(--text-muted)]">
          NO PHOTO LOADED
        </div>
      </div>
    </div>
  );
}
