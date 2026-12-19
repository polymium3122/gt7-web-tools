import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deflateSync, inflateSync, gzipSync } from 'node:zlib';
import { createRoomEditorState, encodeRoomSnapshot, decodeRoomSnapshot, createRoomShareUrl } from '../src/sharing/room-codec.ts';
import { ROOM_V1_KEYS } from '../src/sharing/room-v1.ts';
import { encodeCompressedJson, decodeCompressedJson, MAX_SETTINGS_BYTES } from '../src/sharing/compressed-json.ts';
import { effectiveRoom } from '../src/domain/room.ts';
import { createSavedSetupStore } from '../src/storage/saved-setups.ts';

const fixtures = JSON.parse(readFileSync(new URL('./fixtures/room-v6.json', import.meta.url), 'utf8'));
const wrapBytes = bytes => '#settings=v1.' + Buffer.from(bytes).toString('base64url');
const wrapValue = value => wrapBytes(deflateSync(JSON.stringify(value)));
const raw = state => JSON.parse(inflateSync(Buffer.from(encodeRoomSnapshot(state).slice('#settings=v1.'.length), 'base64url')).toString('utf8'));

test('compressed v1 uses explicit abbreviated values, URL-safe text, and standard zlib compression', () => {
  const state = createRoomEditorState(); state.method = 'advanced';
  const fragment = encodeRoomSnapshot(state), value = raw(state);
  assert.match(fragment, /^#settings=v1\.[A-Za-z0-9_-]+$/);
  assert.equal(value.v, 1);
  assert.equal(value.shf.opts.minPp, null); assert.equal(value.shf.opts.maxPp, null);
  assert.equal(value.shf.opts.minYr, null); assert.equal(value.shf.opts.maxYr, null);
  assert.equal(value.shf.opts.maxCars, 16); assert.equal(value.shf.opts.bop, false);
  assert.equal(value.room.gen.maxPeople, 16); assert.equal(value.room.gen.autoStart, 0);
  assert.equal(value.room.trk.laps, 3); assert.equal(value.room.wx.preset, 's01');
  assert.equal(value.room.race.visDmg, 'off'); assert.equal(value.room.aids.abs, 'no-limit');
  assert.equal(new Set(Object.values(ROOM_V1_KEYS)).size, Object.keys(ROOM_V1_KEYS).length);
  assert.deepEqual(decodeRoomSnapshot(fragment).room, effectiveRoom(state.room));
  // A different standards-compliant compressor/level is also readable.
  assert.deepEqual(decodeRoomSnapshot(wrapValue(value)), decodeRoomSnapshot(fragment));
  const url = new URL(createRoomShareUrl('https://example.com/gt7/settings.html?lang=en', state));
  assert.equal(url.pathname, '/gt7/settings.html'); assert.equal(url.search, '?lang=en');
});

test('earlier JSON links are rejected while current compressed links retain the supplied settings', () => {
  for (const { id, state, fragment } of fixtures) {
    assert.throws(()=>decodeRoomSnapshot(fragment),/Unsupported settings link format/,id);
    const loaded=decodeRoomSnapshot(encodeRoomSnapshot(state));
    assert.deepEqual(loaded.room,effectiveRoom(state.room),id);
    assert.deepEqual(loaded.shuffle.settings,state[state.method],id);
  }
  for(const v of [1,2,3,4,5,6]) {
    assert.throws(()=>decodeRoomSnapshot('#settings='+encodeURIComponent(JSON.stringify({v}))),/Unsupported settings link format/);
  }
});

test('a frozen compressed v1 link remains readable independently of future encoder changes', () => {
  for (const { fragment, expected } of JSON.parse(readFileSync(new URL('./fixtures/room-compressed-v1.json', import.meta.url), 'utf8'))) {
    assert.deepEqual(decodeRoomSnapshot(fragment), expected);
  }
});

test('compressed v1 rejects unknown versions, aliases, extra/missing fields, and invalid values atomically', () => {
  const original = raw(createRoomEditorState());
  for (const fragment of ['#settings=v8.abc', '#settings=v1.', '#settings=v1.abc=', '#settings=v1.%61', '#settings=v1.a']) assert.throws(() => decodeRoomSnapshot(fragment));
  for (const change of [
    value => { value.v = 8; },
    value => { value.cat = 'future'; },
    value => { value.sec = 'other'; },
    value => { value.extra = true; },
    value => { value.room.gen.maxPeople = 17; },
    value => { value.room.gen.maxPeople = '16'; },
    value => { delete value.room.pen.flags; },
    value => { value.room.gen.participants = value.room.gen.maxPeople; delete value.room.gen.maxPeople; },
    value => { value.shf.v = 1; },
  ]) {
    const value = structuredClone(original); change(value);
    assert.throws(() => decodeRoomSnapshot(wrapValue(value)));
  }
  // Unknown keys such as __proto__ must not be interpreted as vocabulary members.
  assert.throws(() => decodeRoomSnapshot(wrapValue(JSON.parse('{"__proto__":{},"v":1}'))));
  let deep = {v: 1}; for (let i = 0; i < 12; i++) deep = {room: deep};
  assert.throws(() => decodeRoomSnapshot(wrapValue(deep)), /structure/);
});

test('compressed transport rejects corrupt, truncated, trailing, oversized, and non-UTF8 data', () => {
  const value = raw(createRoomEditorState()), bytes = deflateSync(JSON.stringify(value));
  for (let length = 0; length < bytes.length; length++) assert.throws(() => decodeRoomSnapshot(wrapBytes(bytes.subarray(0, length))));
  const corrupt = Buffer.from(bytes); corrupt[corrupt.length - 1] ^= 1;
  for (const sample of [corrupt, Buffer.concat([bytes, Buffer.from([0])]), Buffer.concat([bytes, bytes]), gzipSync(JSON.stringify(value)), deflateSync('not json'), deflateSync(Buffer.from([0xff, 0xfe]))]) {
    assert.throws(() => decodeRoomSnapshot(wrapBytes(sample)));
  }
  assert.throws(() => decodeRoomSnapshot(wrapBytes(deflateSync('x'.repeat(1024 * 1024)))), /too much data/);
  assert.throws(() => decodeRoomSnapshot('#settings=v1.' + 'a'.repeat(MAX_SETTINGS_BYTES)), /too large/);
  assert.throws(() => encodeCompressedJson('x'.repeat(MAX_SETTINGS_BYTES)), /too large/);
  const small = encodeCompressedJson({explicit: false, number: 0});
  assert.deepEqual(decodeCompressedJson(small), {explicit: false, number: 0});
  // Noncanonical unused base64 bits must not create a second spelling for the same bytes.
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  if (small.length % 4) {
    const alias = small.slice(0, -1) + alphabet[alphabet.indexOf(small.at(-1)) + 1];
    assert.throws(() => decodeCompressedJson(alias));
  }
});

test('unsupported JSON saves are left intact and cannot be opened or silently migrated', () => {
  const old=fixtures[0],entry={id:'existing',name:'Existing room',snapshot:old.fragment,updatedAt:'2026-12-19T00:00:00.000Z'};
  let data=JSON.stringify({version:1,setups:[entry]});const original=data;
  const store=createSavedSetupStore(()=>({getItem:()=>data,setItem:(_,value)=>{data=value;}}),'test',()=> 'copy',()=> '2026-12-19T01:00:00.000Z');
  assert.equal(store.read().length,1);assert.throws(()=>store.load(entry.id),/Unsupported settings link format/);assert.equal(data,original);
  assert.throws(()=>store.save('New',old.fragment),/Unsupported settings link format/);assert.equal(data,original);
  const renamed=store.rename(entry,'Renamed room');assert.equal(renamed.snapshot,old.fragment);
  const saved=store.save('New compressed room',encodeRoomSnapshot(old.state));
  assert.match(saved.snapshot,/^#settings=v1\./);assert.equal(store.load(saved.id).snapshot,saved.snapshot);
});
