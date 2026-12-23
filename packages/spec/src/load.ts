// Reads the synced spec folder (Node.js only; for build time and tests).

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { JsonObject } from './presets.ts';
import type { Font } from './tokens.ts';

function jsonFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...readdirSync(path).sort().filter((f) => f.endsWith('.json')).map((f) => join(path, f)));
    else if (name.endsWith('.json')) out.push(path);
  }
  return out;
}

export function loadKind(specDir: string, folder: string): Record<string, JsonObject> {
  const items: Record<string, JsonObject> = {};
  for (const file of jsonFiles(join(specDir, folder))) {
    const data = JSON.parse(readFileSync(file, 'utf8')) as JsonObject;
    if (typeof data.id === 'string') items[data.id] = data;
  }
  return items;
}

export function loadFonts(specDir: string): Font[] {
  return JSON.parse(readFileSync(join(specDir, 'fonts', 'fonts.json'), 'utf8')).fonts as Font[];
}
