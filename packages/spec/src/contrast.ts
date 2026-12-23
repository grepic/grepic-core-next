// WCAG 2.2 contrast checks, ported from Grepic\Core\Spec\Contrast (grepic-core-wp).

export const TEXT_PAIRS: [string, string][] = [
  ['text', 'background'], ['text', 'surface'], ['muted', 'background'], ['muted', 'surface'],
  ['primary', 'background'], ['onPrimary', 'primary'], ['onAccent', 'accent'],
];

export function luminance(hex: string): number {
  let h = hex.replace(/^#/, '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const lin = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export function ratio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Problems in {light:{...}, dark:{...}}; empty when every text pair reaches min:1. */
export function checkPalette(colors: Record<string, Record<string, string>>, min = 4.5): string[] {
  const out: string[] = [];
  for (const [mode, palette] of Object.entries(colors)) {
    for (const [fg, bg] of TEXT_PAIRS) {
      if (!palette[fg] || !palette[bg]) continue;
      const r = ratio(palette[fg], palette[bg]);
      if (r < min) out.push(`${mode}: ${fg} on ${bg} is ${r.toFixed(2)}:1, needs ${min.toFixed(1)}:1`);
    }
  }
  return out;
}
