const EXTENSION_PATTERN = /\.(DAT|SYS|EXE|DIR|SVG|LOG|MOD|CFG|TXT|SH|ERR|JSON|MD|BIN|PY|INI|XML|DB)(?=\s|$|—|-)/gi;

export function formatHeaderLabel(label: string, showExtensions: boolean): string {
  if (showExtensions) return label;
  return label.replace(EXTENSION_PATTERN, '').replace(/\s{2,}/g, ' ').trim();
}
