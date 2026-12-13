import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG, createShareUrl, decodeSnapshot, encodeSnapshot, encodeActiveSnapshot, createActiveShareUrl } from '../src/sharing/codec.ts';
import { createDefaultState } from '../src/domain/defaults.ts';
import { basicCarTypes, ppRanges, allocations, themes } from '../src/domain/catalogs.ts';

const defaults = createDefaultState();
const fragment = value => '#settings=' + encodeURIComponent(JSON.stringify(value));
const payload = () => decodeSnapshot(encodeSnapshot(defaults.basic, defaults.allocation));

test('Theme snapshots round trip every theme and allocation without inactive drafts', () => {
  const state = createDefaultState();
  state.method = 'theme';
  state.basic.basePp = 731; // An inactive invalid draft must not block sharing.
  for (const theme of themes) for (const allocation of allocations) {
    state.theme.theme = theme.id;
    state.allocation = allocation.id;
    const snapshot = decodeSnapshot(encodeActiveSnapshot(state));
    assert.equal(snapshot.method, 'theme');
    assert.equal(snapshot.allocation, allocation.id);
    assert.deepEqual(snapshot.settings, { theme: theme.id });
    const url = new URL(createActiveShareUrl('https://example.github.io/project/?x=1', state));
    assert.equal(url.pathname, '/project/');
    assert.equal(url.search, '?x=1');
    assert.deepEqual(decodeSnapshot(url.hash), snapshot);
  }
  assert.throws(() => createActiveShareUrl('file:///D:/index.html', state));
  state.method = 'basic';
  assert.throws(() => encodeActiveSnapshot(state));
  state.basic = defaults.basic;
  assert.equal(encodeActiveSnapshot(state), encodeSnapshot(state.basic, state.allocation));
});

test('rejects malformed Theme snapshots without accepting partial values', () => {
  const theme = { ...payload(), method: 'theme', settings: { theme: 'historic' } };
  for (const change of [{ settings: null }, { settings: {} }, { settings: { theme: 'unknown' } },
    { settings: { theme: ['historic'] } }, { settings: { theme: 'historic', basePp: 500 } },
    { allocation: 'unknown' }]) {
    assert.throws(() => decodeSnapshot(fragment({ ...theme, ...change })));
  }
});

test('Basic settings round trip all enum combinations and PP boundaries', () => {
  for (const car of basicCarTypes) for (const range of ppRanges) for (const allocation of allocations) {
    for (const basePp of [100, 500, 1000]) {
      const basic = { carTypes: car.id, ppRange: range.id, basePp };
      const snapshot = decodeSnapshot(encodeSnapshot(basic, allocation.id));
      assert.deepEqual(snapshot.settings, basic);
      assert.equal(snapshot.allocation, allocation.id);
      assert.equal(snapshot.catalog, CATALOG);
      assert.equal(encodeSnapshot(snapshot.settings, snapshot.allocation), encodeSnapshot(basic, allocation.id));
    }
  }
});

test('copied snapshots are independent and contain no inactive drafts', () => {
  const state = createDefaultState();
  const saved = encodeSnapshot(state.basic, state.allocation);
  state.basic.basePp = 900;
  assert.equal(decodeSnapshot(saved).settings.basePp, 500);
  assert.deepEqual(Object.keys(decodeSnapshot(saved)), ['v', 'catalog', 'section', 'method', 'allocation', 'settings']);
});

test('plain anchors are distinct from malformed or oversized settings payloads', () => {
  for (const anchor of ['', '#settings', '#other']) assert.equal(decodeSnapshot(anchor), null);
  for (const bad of ['#settings=', '#settings=%zz', '#settings=%7B', '#settings=' + 'a'.repeat(16384)]) {
    assert.throws(() => decodeSnapshot(bad));
  }
});

test('rejects unsupported schemas, unknown enums, wrong types, and invalid PP', () => {
  const cases = [null, [], {}, {...payload(), v: 2}, {...payload(), catalog: 'future'},
    {...payload(), section: 'track'}, {...payload(), method: 'advanced'}, {...payload(), extra: true},
    {...payload(), allocation: 'unknown'}, {...payload(), settings: null},
    ...[{basePp:'500'}, {basePp:501}, {basePp:90}, {basePp:1001}, {basePp:500.5},
      {carTypes:'<script>alert(1)</script>'}, {ppRange:'unknown'}, {extra:true}]
      .map(change => ({...payload(), settings:{...payload().settings,...change}}))];
  for (const value of cases) assert.throws(() => decodeSnapshot(fragment(value)), JSON.stringify(value));
  assert.throws(() => encodeSnapshot({...defaults.basic, basePp:NaN}, defaults.allocation));
});

test('share URLs preserve static-host base paths and replace only the fragment', () => {
  const result = new URL(createShareUrl('https://example.github.io/my-project/?lang=en#settings', defaults.basic, defaults.allocation));
  assert.equal(result.pathname, '/my-project/');
  assert.equal(result.search, '?lang=en');
  assert.deepEqual(decodeSnapshot(result.hash).settings, defaults.basic);
  assert.throws(() => createShareUrl('file:///D:/index.html', defaults.basic, defaults.allocation));
});
