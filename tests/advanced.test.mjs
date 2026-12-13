import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultState } from '../src/domain/defaults.ts';
import { multiCatalogs, normalizeSelection, packSelection, unpackSelection, validateAdvanced } from '../src/domain/advanced.ts';
import { categories, tireTypes, tireCompounds, ppLimits, yearLowerLimits, yearUpperLimits } from '../src/domain/catalogs.ts';
import { createActiveShareUrl, encodeActiveSnapshot, decodeSnapshot } from '../src/sharing/codec.ts';

const state = () => ({ ...createDefaultState(), method: 'advanced' });
const fragment = value => '#settings=' + encodeURIComponent(JSON.stringify(value));
const wire = draft => JSON.parse(decodeURIComponent(encodeActiveSnapshot(draft).slice('#settings='.length)));

test('selection commits restore all when empty, preserve catalog order, and encode short complements', () => {
  for (const items of Object.values(multiCatalogs)) {
    assert.equal(normalizeSelection([], items), 'all');
    assert.equal(normalizeSelection(items.map(item => item.id), items), 'all');
    const selected = [items[2].id, items[0].id];
    assert.deepEqual(normalizeSelection(selected, items), [items[0].id, items[2].id]);
    for (let count = 1; count < items.length; count++) {
      const subset = items.slice(0, count).map(item => item.id);
      assert.deepEqual(unpackSelection(packSelection(subset, items), items), subset);
    }
    assert.deepEqual(packSelection(items.slice(1).map(item => item.id), items), { exclude: [items[0].id] });
  }
});

test('shared selections reject empty, duplicate, unknown, and ambiguous IDs', () => {
  const items = multiCatalogs.drivetrain;
  for (const bad of [[], null, {}, {include:[]}, {exclude:[]}, {include:['fr','fr']}, {include:['unknown']},
    {include:['fr'],exclude:['ff']}, {exclude:items.map(item => item.id)}, {include:[1]}]) {
    assert.throws(() => unpackSelection(bad, items));
  }
});

test('Advanced round trips all single options, PP domains, and year domains', () => {
  const draft = state();
  for (const category of categories) for (const tire of tireTypes) for (const compound of tireCompounds) {
    Object.assign(draft.advanced, {category:category.id,tireType:tire.id,tireCompound:compound.id,bop:true});
    const restored = decodeSnapshot(encodeActiveSnapshot(draft));
    assert.deepEqual(restored.settings, {...draft.advanced,tireCompound:tire.id === 'default' ? 'hard' : compound.id});
    assert.equal(Object.hasOwn(wire(draft).settings,'tireCompound'), tire.id !== 'default');
  }
  for (const [key,domain] of [['minimumPp',ppLimits],['ppLimit',ppLimits],['yearLower',yearLowerLimits],['yearUpper',yearUpperLimits]]) {
    for (const value of domain) {
      const sample = state(); sample.advanced[key] = value;
      assert.equal(decodeSnapshot(encodeActiveSnapshot(sample)).settings[key],value);
    }
  }
  for (const maximumCars of [1,16]) {
    draft.advanced.maximumCars = maximumCars;
    assert.equal(decodeSnapshot(encodeActiveSnapshot(draft)).settings.maximumCars,maximumCars);
  }
  assert.deepEqual(yearUpperLimits.slice(-4), [2033,2034,2034,null]);
});

test('finite lower/upper contradictions block sharing without mutating the draft', () => {
  const draft = state();
  Object.assign(draft.advanced,{minimumPp:600,ppLimit:500,yearLower:2035,yearUpper:2034});
  const before = structuredClone(draft);
  assert.equal(validateAdvanced(draft.advanced,yearUpperLimits).length,2);
  assert.throws(() => encodeActiveSnapshot(draft)); assert.deepEqual(draft,before);
  Object.assign(draft.advanced,{ppLimit:600,yearLower:2034});
  assert.equal(validateAdvanced(draft.advanced,yearUpperLimits).length,0);
});

test('Advanced loader rejects extra/missing fields, wrong types, and out-of-domain values', () => {
  const original = wire(state());
  const badFields = {category:'grn',maximumCars:17,carTypes:[],manufacturers:{include:['bogus']},minimumPp:101,
    ppLimit:'500',yearLower:1929,yearUpper:2035,drivetrain:{include:[]},aspiration:{include:['bogus']},
    tireType:'unknown',tireCompound:'hard',bop:'off'};
  for (const [key,value] of Object.entries(badFields)) {
    assert.throws(() => decodeSnapshot(fragment({...original,settings:{...original.settings,[key]:value}})),key);
  }
  for (const key of Object.keys(original.settings)) {
    const settings = {...original.settings}; delete settings[key];
    assert.throws(() => decodeSnapshot(fragment({...original,settings})),key);
  }
  assert.throws(() => decodeSnapshot(fragment({...original,settings:{...original.settings,extra:true}})));
});

test('half-manufacturer snapshot stays compact and restores under a static-host subdirectory', () => {
  const draft = state();
  draft.advanced.manufacturers = multiCatalogs.manufacturers.filter((_,i) => i % 2 === 0).map(item => item.id);
  const url = new URL(createActiveShareUrl('https://example.github.io/gt7/?lang=en',draft));
  assert.equal(url.pathname,'/gt7/'); assert.equal(url.search,'?lang=en');
  assert.ok(url.href.length < 2000, `URL length ${url.href.length}`);
  assert.deepEqual(decodeSnapshot(url.hash).settings,draft.advanced);
  assert.equal(encodeActiveSnapshot({...draft,advanced:decodeSnapshot(url.hash).settings}),url.hash);
  console.log(`Half-manufacturer URL: ${url.href.length} characters`);
});
