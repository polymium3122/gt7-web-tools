import test from 'node:test';
import assert from 'node:assert/strict';
import { filterOptions } from '../src/ui/option-search.ts';
import { tracks } from '../src/domain/tracks.ts';
import { weatherOptions, presetWeatherOptions } from '../src/domain/weather.ts';

test('track search ignores case, accents, and extra whitespace while preserving order', () => {
  const results = filterOptions(tracks, '  NURBURGRING   GP  ');
  assert.ok(results.some(item => item.label === 'Nürburgring GP'));
  assert.deepEqual(filterOptions(tracks, ''), tracks);
  assert.deepEqual(filterOptions(tracks, 'no matching circuit'), []);
  assert.deepEqual(filterOptions(tracks, tracks[0].id), [tracks[0]]);
});

test('weather search matches descriptions or codes and keeps Random out of presets', () => {
  assert.deepEqual(filterOptions(weatherOptions, 'random').map(item => item.id), ['random']);
  assert.deepEqual(filterOptions(presetWeatherOptions, 'random'), []);
  assert.deepEqual(filterOptions(weatherOptions, 'R08').map(item => item.id), ['r08']);
  const rain = filterOptions(weatherOptions, 'CLOUD TORRENTIAL');
  assert.ok(rain.length > 0);
  assert.ok(rain.every(item => /cloud/i.test(item.label) && /torrential/i.test(item.label)));
});
