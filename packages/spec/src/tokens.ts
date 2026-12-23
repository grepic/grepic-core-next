// Token compiler, ported from Grepic\Core\Spec\TokenCompiler (grepic-core-wp).
// The --gc-* names and values are the shared contract; test/tokens.test.ts checks every preset
// against spec/fixtures/tokens.presets.json, which the PHP reference compiler writes.

import { COLOR_ROLES, type JsonObject } from './presets.ts';

export interface Font { id: string; family: string; fallback: string; file: string; weights: string; ext?: string; stretch?: string }

/** Letters covered by the "ext" font files. */
const EXT_RANGE = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';

const SPACE_STEPS = [1, 2, 3, 4, 6, 8, 12, 16];
const SECTION: Record<string, [number, number]> = { compact: [2.5, 4], regular: [3.5, 6], airy: [4.5, 8.5] };
const SHADOWS: Record<string, string> = {
  none: 'none',
  soft: '0 1px 2px rgb(0 0 0 / .06), 0 6px 20px rgb(0 0 0 / .07)',
  strong: '0 2px 4px rgb(0 0 0 / .08), 0 14px 36px rgb(0 0 0 / .16)',
  hard: '6px 6px 0 rgb(0 0 0 / .9)',
};
const EASING: Record<string, string> = {
  standard: 'cubic-bezier(.2, 0, 0, 1)',
  snappy: 'cubic-bezier(.3, 0, 0, 1.2)',
  gentle: 'cubic-bezier(.4, 0, .2, 1)',
};
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

export function kebab(s: string): string {
  return s.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
}

/** Same output as PHP rtrim(rtrim(number_format($n, 4, '.', ''), '0'), '.'). */
export function num(n: number): string {
  const sign = n < 0 ? -1 : 1;
  // number_format rounds half away from zero; the small epsilon absorbs binary representation error.
  const rounded = sign * Math.round(Math.abs(n) * 10000 + 1e-9) / 10000;
  let s = rounded.toFixed(4).replace(/0+$/, '').replace(/\.$/, '');
  if (s === '' || s === '-0') s = '0';
  return s;
}

function n(v: unknown): number {
  return typeof v === 'number' ? v : Number(v ?? 0);
}

/** Optional colour roles, worked out from the required ones when a preset leaves them out. */
function derived(c: Record<string, string>, dark: boolean): Record<string, string> {
  return {
    '--gc-color-deep': (c.deep ?? (dark ? c.surface : c.text)).toLowerCase(),
    '--gc-color-on-deep': (c.onDeep ?? (dark ? c.text : c.background)).toLowerCase(),
    '--gc-color-accent-light': (c.accentLight ?? c.accent).toLowerCase(),
    '--gc-color-card': (c.card ?? (dark ? c.surface : c.background)).toLowerCase(),
    '--gc-color-star': (c.star ?? (dark ? '#f5b301' : '#a15c00')).toLowerCase(),
  };
}

export class TokenCompiler {
  private fonts: Map<string, Font>;

  constructor(catalog: Font[]) {
    this.fonts = new Map(catalog.map((f) => [f.id, f]));
  }

  family(id: string): string {
    const f = this.fonts.get(id);
    if (!f) return SANS;
    return `"${f.family}", ${f.fallback === 'serif' ? SERIF : SANS}`;
  }

  variables(preset: JsonObject): Record<string, string> {
    const t = preset.tokens as any;
    const vars: Record<string, string> = {};
    for (const role of COLOR_ROLES) vars[`--gc-color-${kebab(role)}`] = String(t.color.light[role]).toLowerCase();
    Object.assign(vars, derived(t.color.light, false));
    vars['--gc-font-heading'] = this.family(t.font.heading);
    vars['--gc-font-body'] = this.family(t.font.body);
    vars['--gc-font-weight-heading'] = String(t.font.headingWeight);
    vars['--gc-font-weight-body'] = String(t.font.bodyWeight ?? 400);
    vars['--gc-line-height'] = num(n(t.font.lineHeight));
    vars['--gc-heading-case'] = t.font.headingCase ?? 'none';
    vars['--gc-heading-stretch'] = Math.trunc(n(t.font.stretch ?? 100)) + '%';
    vars['--gc-display'] = num(n(t.font.display ?? 1));
    vars['--gc-letter-spacing'] = num(n(t.font.letterSpacing ?? 0)) + 'em';
    const base = n(t.font.baseSize);
    const scale = n(t.font.scale);
    vars['--gc-font-size-0'] = num(base / scale / 16) + 'rem';
    vars['--gc-font-size-1'] = num(base / 16) + 'rem';
    for (let i = 2; i <= 6; i++) {
      const px = base * scale ** (i - 1);
      const min = Math.max(base, px * 0.72);
      vars[`--gc-font-size-${i}`] = `clamp(${num(min / 16)}rem, ${num((px - min) / 12)}vw + ${num((min / 16) * 0.8)}rem, ${num(px / 16)}rem)`;
    }
    const unit = n(t.space.unit);
    SPACE_STEPS.forEach((step, i) => { vars[`--gc-space-${i + 1}`] = num((unit * step) / 16) + 'rem'; });
    const [smin, smax] = SECTION[t.space.section] ?? SECTION.regular;
    vars['--gc-section-pad'] = `clamp(${num(smin)}rem, 6vw, ${num(smax)}rem)`;
    vars['--gc-container'] = Math.trunc(n(t.space.container)) + 'px';
    vars['--gc-gutter'] = num(n(t.space.gutter) / 16) + 'rem';
    vars['--gc-radius-s'] = num(n(t.radius.small)) + 'px';
    vars['--gc-radius-m'] = num(n(t.radius.medium)) + 'px';
    vars['--gc-radius-l'] = num(n(t.radius.large)) + 'px';
    const button = t.radius.button;
    vars['--gc-radius-button'] = button === 'pill' ? '999px' : button === 'square' ? '0px' : num(n(t.radius.medium)) + 'px';
    vars['--gc-border-width'] = num(n(t.border.width)) + 'px';
    vars['--gc-border-style'] = t.border.style ?? 'solid';
    vars['--gc-shadow'] = SHADOWS[t.shadow.level] ?? 'none';
    vars['--gc-duration'] = Math.trunc(n(t.motion.duration)) + 'ms';
    vars['--gc-easing'] = EASING[t.motion.easing] ?? EASING.standard;
    vars['--gc-hover-lift'] = t.motion.hoverLift ? '-3px' : '0px';
    return vars;
  }

  darkVariables(preset: JsonObject): Record<string, string> {
    const dark = (preset.tokens as any).color.dark;
    const vars: Record<string, string> = {};
    for (const role of COLOR_ROLES) vars[`--gc-color-${kebab(role)}`] = String(dark[role]).toLowerCase();
    return { ...vars, ...derived(dark, true) };
  }

  /** Complete stylesheet. fontUrl is the folder holding the woff2 files, with a trailing slash. */
  css(preset: JsonObject, fontUrl: string): string {
    let css = '';
    for (const id of (preset.fonts as string[]) ?? []) {
      const f = this.fonts.get(id);
      if (!f) continue;
      const face = `font-family:"${f.family}";font-style:normal;font-display:swap;font-weight:${f.weights};${f.stretch ? `font-stretch:${f.stretch};` : ''}`;
      css += `@font-face{${face}src:url("${fontUrl}${f.file}") format("woff2");}\n`;
      // Accented letters of other languages load only when a page uses them.
      if (f.ext) css += `@font-face{${face}src:url("${fontUrl}${f.ext}") format("woff2");unicode-range:${EXT_RANGE};}\n`;
    }
    const decl = (v: Record<string, string>) => Object.entries(v).map(([k, x]) => `${k}:${x};`).join('');
    const vars = this.variables(preset);
    const darkVars = this.darkVariables(preset);
    css += `:root{${decl(vars)}}\n`;
    const scheme = ((preset.style as any)?.colorScheme) ?? 'light';
    const dark = decl(darkVars);
    if (scheme === 'dark') css += `:root{${dark}color-scheme:dark;}\n`;
    else if (scheme === 'auto') css += `@media (prefers-color-scheme: dark){:root:not([data-gc-scheme="light"]){${dark}color-scheme:dark;}}\n`;
    css += `:root[data-gc-scheme="dark"]{${dark}color-scheme:dark;}\n`;
    const lightColors = Object.fromEntries(Object.keys(darkVars).map((k) => [k, vars[k]]));
    css += `:root[data-gc-scheme="light"]{${decl(lightColors)}color-scheme:light;}\n`;
    const bp = (preset.tokens as any).breakpoints;
    const tablet = Math.trunc(n(bp.tablet));
    const desktop = Math.trunc(n(bp.desktop));
    css += ':root{--gc-cols:1;--gc-cols-wide:1}\n';
    css += `@media (min-width:${tablet}px){:root{--gc-cols:2;--gc-cols-wide:2}.gc-hide-tablet{display:none!important}}\n`;
    css += `@media (min-width:${desktop}px){:root{--gc-cols:3;--gc-cols-wide:4}.gc-only-mobile{display:none!important}}\n`;
    css += `@media (max-width:${desktop - 1}px){.gc-only-desktop{display:none!important}}\n`;
    css += '@media (prefers-reduced-motion:reduce){:root{--gc-duration:0ms;--gc-hover-lift:0px}}\n';
    return css;
  }

  static bodyClasses(preset: JsonObject): string[] {
    const out = [`gc-preset-${preset.id}`];
    for (const [knob, value] of Object.entries((preset.style as JsonObject) ?? {})) {
      if (typeof value === 'boolean') {
        if (value) out.push(`gc-${kebab(knob)}`);
        continue;
      }
      out.push(`gc-${kebab(knob)}-${String(value).replace(/[^a-z0-9-]/g, '')}`);
    }
    out.push(`gc-heading-${(preset.tokens as any).font.headingCase ?? 'none'}`);
    return out;
  }
}
