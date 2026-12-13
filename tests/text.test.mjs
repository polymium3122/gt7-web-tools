import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultState } from '../src/domain/defaults.ts';
import { allocations, themes } from '../src/domain/catalogs.ts';
import { manufacturers } from '../src/domain/manufacturers.ts';
import { settingsText } from '../src/sharing/text.ts';
import { createActiveShareUrl } from '../src/sharing/codec.ts';

test('default Basic export is readable, complete, and ordered', () => {
  assert.equal(settingsText(createDefaultState()), [
    'Gran Turismo 7 — Shuffle Race Settings',
    'Car List Creation Method: Basic Settings',
    'Car Types: All', 'Base PP: 500', 'PP Range: Normal', 'Car Allocation Method: Random',
  ].join('\n'));
});

test('Theme export uses every theme/allocation label and excludes inactive invalid drafts', () => {
  const state = createDefaultState(); state.method = 'theme';
  state.basic.basePp = 731; state.advanced.minimumPp = 800; state.advanced.ppLimit = 100;
  for (const theme of themes) for (const allocation of allocations) {
    state.theme.theme = theme.id; state.allocation = allocation.id;
    assert.equal(settingsText(state), [
      'Gran Turismo 7 — Shuffle Race Settings', 'Car List Creation Method: Select from Theme',
      `Theme: ${theme.label}`, `Car Allocation Method: ${allocation.label}`,
    ].join('\n'));
  }
});

test('Advanced export preserves all fields, Unicode labels, selectable dashes, and bounds', () => {
  const state = createDefaultState(); state.method = 'advanced';
  Object.assign(state.advanced, {category:'gr3',maximumCars:1,carTypes:['gt-trophy','road'],
    manufacturers:[manufacturers.at(-1).id,manufacturers[0].id],minimumPp:100,ppLimit:1000,
    yearLower:1930,yearUpper:2034,drivetrain:['unspecified'],aspiration:['tc-sc','na'],
    tireType:'racing',tireCompound:'soft',bop:true});
  assert.equal(settingsText(state), [
    'Gran Turismo 7 — Shuffle Race Settings', 'Car List Creation Method: Advanced Settings',
    'Filter by Category: Gr. 3', 'Maximum No. of Cars: 1', 'Car Type: Road Car, Gran Turismo Trophy',
    `Manufacturer: ${manufacturers[0].label}, Škoda`, 'Minimum PP: 100', 'PP Limit: 1000',
    'Year (Lower Limit): 1930', 'Year (Upper Limit): 2034', 'Drivetrain: ---',
    'Aspiration: NA (Naturally Aspirated), TC + SC', 'Tire Type: Racing', 'Tire Compound: Soft',
    'BoP: On', 'Car Allocation Method: Random',
  ].join('\n'));
});

test('Advanced defaults use All and No Limit, and inactive compound is never an active restriction', () => {
  const state = createDefaultState(); state.method = 'advanced'; state.advanced.tireCompound = 'soft';
  const text = settingsText(state);
  assert.equal((text.match(/: All/g) ?? []).length,4);
  assert.equal((text.match(/: No Limit/g) ?? []).length,5);
  assert.ok(text.includes('Tire Compound: Not applicable (Default tires)'));
  assert.ok(text.includes('BoP: Off')); assert.ok(!text.includes('Soft'));
  state.advanced.carTypes = ['road','racing','professionally-tuned','hypercar','vision-gt','concept','safety','kei','electric','hybrid','gt-award','gt300','gt500','le-mans','nurburgring-24h','wrc','pikes-peak','midship','pickup','gt-trophy'];
  assert.ok(settingsText(state).includes('Car Type: All\n'));
});

test('only matching HTTP/HTTPS snapshots are included; exporting does not mutate state', () => {
  const state = createDefaultState();
  const url = createActiveShareUrl('https://example.github.io/gt7/',state);
  const before = structuredClone(state);
  assert.ok(settingsText(state,url).endsWith(`\n\nShare link: ${url}`));
  assert.deepEqual(state,before);
  state.basic.basePp = 600;
  for (const link of [url, 'https://example.com/#settings', 'https://example.com/#settings=%7B', 'file:///D:/index.html', 'bad-url']) {
    assert.ok(!settingsText(state,link).includes('Share link:'));
  }
  state.method = 'advanced'; const advancedUrl = createActiveShareUrl('https://example.com/',state);
  state.advanced.tireCompound = 'soft';
  assert.ok(settingsText(state,advancedUrl).includes('Share link:'));
});

test('invalid active configurations cannot produce plausible exported settings', () => {
  const state = createDefaultState(); state.basic.basePp = 731;
  assert.throws(() => settingsText(state));
  state.method = 'advanced'; state.advanced.yearLower = 2035; state.advanced.yearUpper = 2034;
  assert.throws(() => settingsText(state));
});
