import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultState } from '../src/domain/defaults.ts';
import { categories, ppLimits, yearLowerLimits, carTypes, drivetrains, aspirations } from '../src/domain/catalogs.ts';
import { manufacturers } from '../src/domain/manufacturers.ts';

test('independent editor drafts do not share mutations', () => {
  const first = createDefaultState();
  first.basic.basePp = 900;
  first.advanced.manufacturers = ['tnr159'];
  const next = createDefaultState();
  assert.equal(next.basic.basePp, 500);
  assert.equal(next.advanced.manufacturers, 'all');
});

test('mixed discrete sliders retain the sentinel, bounds, and step', () => {
  assert.deepEqual(ppLimits, [null, ...Array.from({ length: 91 }, (_, i) => 100 + 10 * i)]);
  assert.equal(yearLowerLimits.length, 107);
  assert.equal(yearLowerLimits[0], null);
  assert.equal(yearLowerLimits[1], 1930);
  assert.equal(yearLowerLimits.at(-1), 2035);
});

test('catalogs preserve identities and exclude website-only groups', () => {
  for (const list of [categories, carTypes, drivetrains, aspirations, manufacturers]) {
    assert.equal(new Set(list.map(option => option.id)).size, list.length);
    assert.ok(list.every(option => option.id && option.label));
  }
  assert.deepEqual(categories.map(option => option.id), ['no-limit', 'gr1', 'gr2', 'gr3', 'gr4', 'grb']);
  assert.equal(manufacturers.length, 78);
  assert.deepEqual(manufacturers.at(-1), { id: 'tnr159', label: 'Škoda' });
  assert.equal(drivetrains.at(-1).label, '---');
  assert.equal(aspirations.at(-1).label, '---');
});
