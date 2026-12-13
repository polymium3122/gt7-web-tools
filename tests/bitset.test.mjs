import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { encodeBitset, decodeBitset, assertCatalogMembership } from '../src/sharing/bitset.ts';
import { CATALOG, selectionIds } from '../src/sharing/selection-catalog.ts';
import { decodeSnapshot, encodeActiveSnapshot, createActiveShareUrl } from '../src/sharing/codec.ts';
import { createDefaultState } from '../src/domain/defaults.ts';
import { multiCatalogs } from '../src/domain/advanced.ts';
import { settingsText } from '../src/sharing/text.ts';

const fragment = value => '#settings=' + encodeURIComponent(JSON.stringify(value));
const wire = state => JSON.parse(decodeURIComponent(encodeActiveSnapshot(state).slice(10)));
const draft = () => ({...createDefaultState(),method:'advanced'});

test('catalog mapping is frozen and independent of UI ordering', () => {
  // Changing these arrays requires a new catalog revision, never updating this digest.
  assert.equal(createHash('sha256').update(JSON.stringify(selectionIds)).digest('hex'), '17caefbcba1c1762d74f7f240f5794b443a99ac51838fda2b90f3b1e0468706a');
  for (const [key,ids] of Object.entries(selectionIds)) {
    assertCatalogMembership(ids,[...multiCatalogs[key]].reverse());
    assert.throws(() => assertCatalogMembership(ids,[...multiCatalogs[key],{id:'new'}]));
    assert.throws(() => assertCatalogMembership(ids,multiCatalogs[key].slice(1)));
  }
});

test('nibble convention, exact widths, and every individual option round trip', () => {
  const ids = ['a','b','c','d','e','f'];
  assert.equal(encodeBitset(['a','c','f'],ids),'52');
  assert.equal(encodeBitset('all',ids),'F3');
  assert.deepEqual(decodeBitset('f3',ids),'all');
  const widths = {carTypes:5,manufacturers:20,drivetrain:2,aspiration:2};
  for (const [key,ids] of Object.entries(selectionIds)) {
    assert.equal(encodeBitset('all',ids).length,widths[key]);
    assert.equal(decodeBitset(encodeBitset('all',ids),ids),'all');
    for (let i=0;i<ids.length;i++) {
      const hex = encodeBitset([ids[i]],ids);
      assert.equal(hex.length,widths[key]);
      assert.equal(hex[Math.floor(i/4)],(2 ** (i%4)).toString(16).toUpperCase());
      assert.deepEqual(decodeBitset(hex,ids),[ids[i]]);
    }
    assert.equal(encodeBitset([...ids],ids),encodeBitset('all',ids));
    // Alternating selections and their complements exercise every nibble.
    for (const parity of [0,1]) {
      const subset = ids.filter((_,i) => i%2 === parity);
      assert.deepEqual(decodeBitset(encodeBitset([...subset].reverse(),ids),ids),subset);
    }
  }
});

test('rejects malformed, empty, oversized, and nonzero padding bitsets', () => {
  const ids = selectionIds.drivetrain;
  for (const value of [null,{},[],1,'','0','000','0x3','GG',' 1','00','04','FF']) {
    assert.throws(() => decodeBitset(value,ids),JSON.stringify(value));
  }
  assert.throws(() => encodeBitset([],ids));
  assert.throws(() => encodeBitset(['fr','fr'],ids));
  assert.throws(() => encodeBitset(['unknown'],ids));
});

test('all 63 valid drivetrain subsets have distinct version 2 representations', () => {
  const ids = selectionIds.drivetrain, seen = new Set();
  for (let bits=1;bits<64;bits++) {
    const subset = ids.filter((_,i) => bits & (1<<i));
    const state = draft(); state.advanced.drivetrain = subset;
    const encoded = wire(state);
    assert.equal(encoded.v,2);
    const hex = encoded.settings.drivetrain;
    assert.ok(!seen.has(hex)); seen.add(hex);
    assert.deepEqual(decodeSnapshot(fragment(encoded)).settings.drivetrain,bits === 63 ? 'all' : subset);
  }
});

test('version 1 Basic, Theme, and Advanced links restore and can be copied as version 2', () => {
  for (const method of ['basic','theme','advanced']) {
    const old = {v:1,catalog:CATALOG,section:'shuffle-race',method,allocation:'reflect',settings:{...createDefaultState()[method]}};
    if (method === 'advanced') {
      old.settings.carTypes = {include:['road','racing']};
      old.settings.manufacturers = {exclude:[selectionIds.manufacturers[0]]};
      old.settings.drivetrain = {include:['unspecified']};
      old.settings.aspiration = 'all'; delete old.settings.tireCompound;
    }
    const oldLink = 'https://example.github.io/gt7/'+fragment(old);
    const restored = decodeSnapshot(new URL(oldLink).hash);
    assert.equal(restored.v,1);
    const state = createDefaultState(); state.method = method; state.allocation = restored.allocation; state[method] = restored.settings;
    const current = decodeSnapshot(encodeActiveSnapshot(state));
    assert.equal(current.v,2); assert.deepEqual(current.settings,restored.settings);
    assert.ok(settingsText(state,oldLink).includes(`Share link: ${oldLink}`));
  }
});

test('wire versions cannot reinterpret each other and unknown catalogs are rejected', () => {
  const state = draft(), current = wire(state);
  assert.throws(() => decodeSnapshot(fragment({...current,v:1})));
  assert.throws(() => decodeSnapshot(fragment({...current,v:3})));
  assert.throws(() => decodeSnapshot(fragment({...current,catalog:'future'})));
  for (const key of Object.keys(selectionIds)) {
    for (const value of ['all',{include:[selectionIds[key][0]]},'0'.repeat(Math.ceil(selectionIds[key].length/4))]) {
      assert.throws(() => decodeSnapshot(fragment({...current,settings:{...current.settings,[key]:value}})));
    }
  }
});

test('half-manufacturer URL is shorter than legacy IDs and restores the identical selection', () => {
  const state = draft(); state.advanced.manufacturers = selectionIds.manufacturers.filter((_,i) => i%2 === 0);
  const url = createActiveShareUrl('https://example.github.io/gt7/?lang=en',state);
  const current = wire(state);
  assert.equal(current.settings.manufacturers.length,20);
  const old = {...current,v:1,settings:{...current.settings,carTypes:'all',manufacturers:{include:state.advanced.manufacturers},drivetrain:'all',aspiration:'all'}};
  const oldUrl = 'https://example.github.io/gt7/?lang=en'+fragment(old);
  assert.ok(url.length < oldUrl.length);
  assert.deepEqual(decodeSnapshot(new URL(url).hash).settings,decodeSnapshot(new URL(oldUrl).hash).settings);
  console.log(`Half-manufacturer URL: ${oldUrl.length} -> ${url.length} characters`);
});
