import test from 'node:test';
import assert from 'node:assert/strict';
import { validateBasePp, validateBasicSettings } from '../src/domain/validation.ts';
import { createDefaultState } from '../src/domain/defaults.ts';

test('Base PP permits both inclusive boundaries and valid steps', () => {
  for (let pp = 100; pp <= 1000; pp += 10) assert.equal(validateBasePp(pp), null);
});

test('Base PP rejects invalid numeric drafts instead of rounding them', () => {
  for (const pp of [NaN, Infinity, -Infinity, 0, 90, 1010, 501, 500.5]) {
    assert.equal(typeof validateBasePp(pp), 'string', String(pp));
  }
});

test('Basic validation checks runtime enum values as well as PP', () => {
  const state = createDefaultState();
  assert.deepEqual(validateBasicSettings(state.basic, state.allocation), []);
  assert.equal(validateBasicSettings({ carTypes: 'unknown', basePp: 501, ppRange: 'unknown' }, 'unknown').length, 4);
});
