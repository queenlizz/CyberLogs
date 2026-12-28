import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

function isSafeUrl(url: string): boolean {
  try {
    const parsed = new URL(url, window.location.origin);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function CodeBlockCopy({ code, language }: { code: string; language?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="my-3 border border-[var(--border-wire)] bg-[var(--bg-void)]">
      <div className="flex items-center justify-between border-b border-[var(--border-wire)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] text-[var(--text-muted)]">
        <span>{language ? language.toUpperCase() : 'SHELL'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-3 text-xs leading-relaxed text-[var(--text-primary)] font-mono">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];
    if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(
        <code
          key={idx++}
          className="bg-[var(--bg-void)] border border-[var(--border-wire)] px-1.5 py-0.5 text-[0.9em] text-[var(--accent-primary)]"
        >
          {raw.slice(1, -1)}
        </code>
      );
    } else if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(
        <strong key={idx++} className="font-semibold text-[var(--text-primary)]">
          {raw.slice(2, -2)}
        </strong>
      );
    } else if (raw.startsWith('[')) {
      const endLabel = raw.indexOf('](');
      const label = raw.slice(1, endLabel);
      const href = raw.slice(endLabel + 2, -1);
      if (isSafeUrl(href)) {
        tokens.push(
          <a
            key={idx++}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--accent-primary)] underline underline-offset-2 hover:text-[var(--accent-secondary)]"
          >
            {label}
          </a>
        );
      } else {
        tokens.push(label);
      }
    }
    lastIndex = match.index + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

export function SafeMarkdown({ content }: { content: string }) {
  if (!content.trim()) {
    return <p className="text-sm text-[var(--text-muted)] italic">No content documented yet.</p>;
  }

  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const lang = line.trim().slice(3).trim();
      const buf: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        buf.push(lines[i]);
        i++;
      }
      elements.push(<CodeBlockCopy key={`code-${i}`} code={buf.join('\n')} language={lang} />);
      i++;
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Headings
    if (line.startsWith('### ')) {
      elements.push(
        <h4
          key={`h3-${i}`}
          className="mt-4 mb-1.5 text-sm font-semibold text-[var(--accent-primary)] tracking-wide"
        >
          {renderInline(line.slice(4))}
        </h4>
      );
      i++;
      continue;
    }
    if (line.startsWith('## ')) {
      elements.push(
        <h3
          key={`h2-${i}`}
          className="mt-5 mb-2 text-base font-semibold text-[var(--text-primary)] border-b border-[var(--border-wire)] pb-1"
        >
          {renderInline(line.slice(3))}
        </h3>
      );
      i++;
      continue;
    }
    if (line.startsWith('# ')) {
      elements.push(
        <h2
          key={`h1-${i}`}
          className="mt-5 mb-2 font-display text-lg font-semibold text-[var(--text-primary)]"
        >
          {renderInline(line.slice(2))}
        </h2>
      );
      i++;
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(line.trim())) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i++;
      }
      elements.push(
        <ul key={`ul-${i}`} className="my-2 space-y-1.5 pl-4 text-sm text-[var(--text-secondary)]">
          {items.map((item, idx) => (
            <li key={idx} className="relative pl-2">
              <span className="absolute -left-2 text-[var(--accent-primary)]" aria-hidden="true">
                -
              </span>
              {renderInline(item)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line.trim())) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      elements.push(
        <ol key={`ol-${i}`} className="my-2 space-y-1.5 pl-5 list-decimal text-sm text-[var(--text-secondary)]">
          {items.map((item, idx) => (
            <li key={idx} className="pl-1">
              {renderInline(item)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Blockquote
    if (line.trim().startsWith('> ')) {
      const buf: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        buf.push(lines[i].trim().slice(2));
        i++;
      }
      elements.push(
        <blockquote
          key={`bq-${i}`}
          className="my-3 border border-[var(--border-wire)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm italic text-[var(--text-secondary)]"
        >
          {renderInline(buf.join(' '))}
        </blockquote>
      );
      continue;
    }

    // Paragraph
    const para: string[] = [line];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].startsWith('#') &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('> ')
    ) {
      para.push(lines[i]);
      i++;
    }
    elements.push(
      <p key={`p-${i}`} className="my-2 text-sm leading-relaxed text-[var(--text-secondary)]">
        {renderInline(para.join(' '))}
      </p>
    );
  }

  return <div className="space-y-1">{elements}</div>;
}
