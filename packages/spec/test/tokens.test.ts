import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { resolvePreset, applyOverrides, TokenCompiler, checkPalette, num, ratio } from '../src/index.ts';
import { loadFonts, loadKind } from '../src/load.ts';

const specDir = join(import.meta.dirname, '..', '..', '..', 'spec');
const designs = loadKind(specDir, 'designs');
const compiler = new TokenCompiler(loadFonts(specDir));
const fixture = JSON.parse(readFileSync(join(specDir, 'fixtures', 'tokens.presets.json'), 'utf8'));

test('fixture covers every preset in the synced spec', () => {
  assert.deepEqual(Object.keys(fixture.presets).sort(), Object.keys(designs).sort());
});

for (const id of Object.keys(fixture.presets)) {
  test(`preset ${id} compiles to the PHP reference values`, () => {
    const expected = fixture.presets[id];
    const p = resolvePreset(designs, id);
    assert.ok(p);
    assert.deepEqual(p.chain, expected.chain);
    assert.deepEqual(p.fonts, expected.fonts);
    assert.deepEqual(compiler.variables(p), expected.variables);
    assert.deepEqual(compiler.darkVariables(p), expected.dark);
    assert.deepEqual(TokenCompiler.bodyClasses(p), expected.bodyClasses);
  });
}

test('the small solid fixture matches too', () => {
  const small = JSON.parse(readFileSync(join(specDir, 'fixtures', 'tokens.expected.json'), 'utf8'));
  const vars = compiler.variables(resolvePreset(designs, small.preset)!);
  for (const [k, v] of Object.entries(small.variables)) assert.equal(vars[k], v, k);
});

test('every preset passes contrast checks', () => {
  for (const id of Object.keys(designs)) {
    const p = resolvePreset(designs, id)!;
    assert.deepEqual(checkPalette((p.tokens as any).color), [], id);
  }
});

test('overrides change colors, fonts and scheme but keep the rest', () => {
  const p = applyOverrides(resolvePreset(designs, 'trades-comfort')!, { color: { primary: '#0B5CAD' }, font: { heading: 'inter' } }, 'dark');
  const vars = compiler.variables(p);
  assert.equal(vars['--gc-color-primary'], '#0b5cad');
  assert.match(vars['--gc-font-heading'], /^"Inter"/);
  assert.equal((p.style as any).colorScheme, 'dark');
  assert.match(compiler.css(p, '/fonts/'), /:root\{--gc-color-background:[^}]*color-scheme:dark;\}/);
});

test('size, space and motion can be set on top of a preset', () => {
  const vars = compiler.variables(applyOverrides(resolvePreset(designs, 'trades-comfort')!, { motion: { duration: 0 }, radius: { medium: 0 }, space: { section: 'airy' } }));
  assert.equal(vars['--gc-duration'], '0ms');
  assert.equal(vars['--gc-radius-m'], '0px');
});

test('own brand colors keep their text readable in light and dark', () => {
  for (const id of Object.keys(designs)) {
    const p = applyOverrides(resolvePreset(designs, id)!, { color: { primary: '#075985', accent: '#c2410c' } });
    const { light, dark } = (p.tokens as any).color;
    assert.ok(ratio(light.onAccent, light.accent) >= 4.5, id);
    assert.ok(ratio(dark.primary, dark.background) >= 4.5 && ratio(dark.onPrimary, dark.primary) >= 4.5, id);
  }
});

test('unknown and cyclic presets resolve to null', () => {
  assert.equal(resolvePreset(designs, 'nope'), null);
  assert.equal(resolvePreset({ a: { id: 'a', extends: 'b' }, b: { id: 'b', extends: 'a' } }, 'a'), null);
});

test('number formatting matches PHP number_format', () => {
  assert.equal(num(1.0625), '1.0625');
  assert.equal(num(0.39666), '0.3967');
  assert.equal(num(2), '2');
  assert.equal(num(-0.00001), '0');
  assert.equal(ratio('#000000', '#ffffff').toFixed(0), '21');
});
