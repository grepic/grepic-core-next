// Design preset resolution, ported from Grepic\Core\Spec\Presets (grepic-core-wp).
// Follows "extends", deep-merges objects (arrays and scalars replace) and applies site overrides.

import { on, readable } from './contrast.ts';

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
export type JsonObject = { [key: string]: Json };

export const COLOR_ROLES = ['background', 'surface', 'text', 'muted', 'primary', 'onPrimary', 'accent', 'onAccent', 'border'] as const;

/** Tokens a site may set for itself on top of a preset, besides colors and fonts. */
export const ADJUSTABLE: Record<string, readonly string[]> = {
  font: ['baseSize', 'scale'],
  space: ['section', 'container'],
  radius: ['small', 'medium', 'large', 'button'],
  border: ['width'],
  shadow: ['level'],
  motion: ['duration', 'hoverLift'],
};

const IDENTITY = ['id', 'name', 'description', 'scope', 'industry', 'version', 'extends'];

export function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function merge(base: JsonObject, over: JsonObject): JsonObject {
  const out: JsonObject = { ...base };
  for (const [key, value] of Object.entries(over)) {
    const current = out[key];
    out[key] = isObject(value) && isObject(current) ? merge(current, value) : structuredClone(value);
  }
  return out;
}

function fontsOf(preset: JsonObject): string[] {
  const font = ((preset.tokens as JsonObject)?.font ?? {}) as JsonObject;
  return [...new Set([font.heading, font.body].filter((f): f is string => typeof f === 'string' && f !== ''))];
}

/** Fully resolved preset, or null when the id is unknown or the chain is cyclic. */
export function resolvePreset(designs: Record<string, JsonObject>, id: string, seen: string[] = []): JsonObject | null {
  const own = designs[id];
  if (!own || seen.includes(id)) return null;
  let preset: JsonObject;
  if (typeof own.extends === 'string' && own.extends !== '') {
    const parent = resolvePreset(designs, own.extends, [...seen, id]);
    if (parent === null) return null;
    preset = merge(parent, own);
    for (const key of IDENTITY) {
      if (key in own) preset[key] = structuredClone(own[key]);
      else delete preset[key];
    }
    preset.chain = [...((parent.chain as string[]) ?? [parent.id as string]), id];
  } else {
    preset = structuredClone(own);
    preset.chain = [id];
  }
  preset.fonts = fontsOf(preset);
  return preset;
}

export interface Overrides {
  color?: Record<string, string>;
  font?: { heading?: string; body?: string; baseSize?: number; scale?: number };
  space?: { section?: string; container?: number };
  radius?: { small?: number; medium?: number; large?: number; button?: string };
  border?: { width?: number };
  shadow?: { level?: string };
  motion?: { duration?: number; hoverLift?: boolean };
  style?: JsonObject;
  components?: Record<string, string>;
}

/** Colors that depend on the owner's own ones: text on them, and the dark version. */
function follow(color: Record<string, Record<string, string>>, own: Record<string, string>): void {
  const { light, dark } = color;
  for (const [role, text] of [['primary', 'onPrimary'], ['accent', 'onAccent']] as const) {
    if (!own[role]) continue;
    if (!own[text]) light[text] = on(light[role]);
    if (dark?.background && dark?.surface) {
      dark[role] = role === 'primary' ? readable(light[role], [dark.background, dark.surface]) : light[role];
      dark[text] = on(dark[role]);
    }
  }
  if (own.accent) {
    for (const mode of [light, dark]) if (mode?.deep) mode.accentLight = readable(mode.accent, [mode.deep]);
  }
}

/** Apply manifest design.overrides to a resolved preset. */
export function applyOverrides(preset: JsonObject, overrides: Overrides, scheme = ''): JsonObject {
  const p = structuredClone(preset);
  const tokens = p.tokens as JsonObject;
  const light = ((tokens.color as JsonObject).light) as JsonObject;
  for (const [role, hex] of Object.entries(overrides.color ?? {})) {
    if ((COLOR_ROLES as readonly string[]).includes(role) && hex) light[role] = hex.toLowerCase();
  }
  if (Object.keys(overrides.color ?? {}).length) follow(tokens.color as Record<string, Record<string, string>>, overrides.color!);
  for (const f of ['heading', 'body'] as const) {
    const v = overrides.font?.[f];
    if (v) (tokens.font as JsonObject)[f] = v;
  }
  for (const [group, keys] of Object.entries(ADJUSTABLE)) {
    for (const key of keys) {
      const value = (overrides[group as keyof Overrides] as JsonObject | undefined)?.[key];
      if (value !== undefined && value !== null) (tokens[group] as JsonObject)[key] = value;
    }
  }
  if (overrides.style && Object.keys(overrides.style).length) p.style = { ...((p.style as JsonObject) ?? {}), ...overrides.style };
  if (overrides.components && Object.keys(overrides.components).length) p.components = { ...((p.components as JsonObject) ?? {}), ...overrides.components };
  if (['light', 'dark', 'auto'].includes(scheme)) p.style = { ...((p.style as JsonObject) ?? {}), colorScheme: scheme };
  p.fonts = fontsOf(p);
  return p;
}
