import test from 'node:test';
import assert from 'node:assert/strict';
import { trackCircuits } from '../src/domain/track-circuits.ts';
import { tracks } from '../src/domain/tracks.ts';
import { searchTrackLayouts } from '../src/ui/track-search.ts';

test('official circuit groups contain every stable track ID exactly once', () => {
  const ids = trackCircuits.flatMap(circuit => circuit.layoutIds);
  assert.equal(trackCircuits.length, 43);
  assert.equal(new Set(trackCircuits.map(circuit => circuit.id)).size, trackCircuits.length);
  assert.ok(trackCircuits.every(circuit => circuit.label.trim() && circuit.layoutIds.length > 0));
  assert.equal(ids.length, tracks.length);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual([...ids].sort(), tracks.map(track => track.id).sort());
  assert.equal(trackCircuits.find(circuit => circuit.label === 'Autumn Ring').layoutIds.length, 10);
  assert.deepEqual(trackCircuits.find(circuit => circuit.label === 'Circuit de Spa-Francorchamps').layoutIds, ['3c4be1','d60ebc']);
});

test('layout search covers circuit aliases, layout names, accents, and stable IDs', () => {
  assert.deepEqual(searchTrackLayouts('autumn mini reverse').map(track => track.label), ['Autumn Ring - Mini Reverse']);
  assert.deepEqual(searchTrackLayouts('francorchamps').map(track => track.id), ['3c4be1','d60ebc']);
  assert.deepEqual(searchTrackLayouts('sportsland sugo').map(track => track.id), ['4bf61b']);
  assert.deepEqual(searchTrackLayouts(' NURBURGRING   GP ').map(track => track.id), ['2066d9']);
  assert.deepEqual(searchTrackLayouts('d6558e').map(track => track.label), ['Autumn Ring - Mini Reverse']);
  assert.deepEqual(searchTrackLayouts('unknown circuit'), []);
  assert.deepEqual(searchTrackLayouts(''), tracks);
});
