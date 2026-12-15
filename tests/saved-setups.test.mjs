import test from 'node:test';
import assert from 'node:assert/strict';
import { createSavedSetupStore, savedSetupsKey } from '../src/storage/saved-setups.ts';
import { createRoomEditorState, encodeRoomSnapshot, decodeRoomSnapshot } from '../src/sharing/room-codec.ts';

const key = savedSetupsKey('https://example.com/project/settings.html');
const snapshot = encodeRoomSnapshot(createRoomEditorState());
function fixture() {
  let raw = null, writes = 0, failWrite = false, id = 0, time = 0;
  const storage = {getItem() { return raw; },setItem(_key,value) { if (failWrite) throw new Error('quota'); raw = value; writes++; }};
  const store = createSavedSetupStore(()=>storage,key,()=>`id-${++id}`,()=>new Date(Date.UTC(2026,11,15,0,0,time++)).toISOString());
  return {store,storage,get raw(){return raw;},set raw(value){raw=value;},get writes(){return writes;},failWrite(){failWrite=true;}};
}

test('storage keys isolate project paths while staying consistent across pages in the same project', () => {
  assert.equal(key,savedSetupsKey('https://example.com/project/presets.html#presets'));
  assert.equal(key,savedSetupsKey('https://example.com/project/'));
  assert.notEqual(key,savedSetupsKey('https://example.com/other/settings.html'));
});

test('named setups survive a new store instance and rename/delete preserve other entries and snapshots', () => {
  const f = fixture(); assert.deepEqual(f.store.read(),[]); assert.equal(f.writes,0);
  const first = f.store.save('  Friday race  ',snapshot), second = f.store.save('Weekend',snapshot);
  assert.equal(first.name,'Friday race');
  const reopened = createSavedSetupStore(()=>f.storage,key);
  assert.deepEqual(reopened.load(first.id),first);
  const renamed = f.store.rename(first,'Friday evening');
  assert.equal(renamed.snapshot,snapshot); assert.notEqual(renamed.updatedAt,first.updatedAt);
  assert.deepEqual(f.store.find(second.id),second);
  f.store.remove(renamed); assert.deepEqual(f.store.read(),[second]);
  assert.throws(()=>f.store.load(first.id),/no longer exists/);
  assert.equal(JSON.parse(f.raw).version,1);
});

test('duplicate names require explicit replacement and replacement keeps the original ID', () => {
  const f = fixture(), first = f.store.save('Night Race',snapshot);
  const state = createRoomEditorState(); state.room.track.laps=8;
  const changed = encodeRoomSnapshot(state), before=f.raw;
  assert.throws(()=>f.store.save(' night race ',changed),/already exists/); assert.equal(f.raw,before);
  const replacement=f.store.save('Night race',changed,first);
  assert.equal(replacement.id,first.id); assert.equal(f.store.read().length,1);
  assert.equal(decodeRoomSnapshot(f.store.load(first.id).snapshot).room.track.laps,8);
  const other=f.store.save('Other',snapshot), saved=f.raw;
  assert.throws(()=>f.store.rename(other,'NIGHT RACE'),/already exists/); assert.equal(f.raw,saved);
});

test('save captures the active full-room configuration independently of later edits', () => {
  const f=fixture(), state=createRoomEditorState(); state.method='advanced';
  state.advanced.manufacturers=['tnr28']; state.advanced.minimumPp=530; state.advanced.ppLimit=560;
  state.room.weather.method='custom'; state.room.customWeather[9]='r08'; state.room.track.laps=5;
  const entry=f.store.save('JDM',encodeRoomSnapshot(state));
  state.room.customWeather[9]='random'; state.advanced.ppLimit=900;
  const loaded=decodeRoomSnapshot(f.store.load(entry.id).snapshot);
  assert.equal(loaded.shuffle.settings.ppLimit,560);
  assert.deepEqual(loaded.shuffle.settings.manufacturers,['tnr28']);
  assert.equal(loaded.room.customWeather[9],'r08'); assert.equal(loaded.room.track.laps,5);
});

test('invalid names or snapshots never overwrite existing data', () => {
  const f=fixture(); f.store.save('Keep',snapshot); const original=f.raw;
  for (const name of ['  ','x'.repeat(81)]) assert.throws(()=>f.store.save(name,snapshot),/setup name/);
  for (const invalid of ['','#settings','#settings=%7B','#settings='+encodeURIComponent(JSON.stringify({v:99}))]) {
    assert.throws(()=>f.store.save('Invalid',invalid));
  }
  assert.equal(f.raw,original);
  const normalized=f.store.save('Cafe\u0301',snapshot);
  assert.equal(normalized.name,'Café');
  assert.throws(()=>f.store.save('CAFÉ',snapshot),/already exists/);
});

test('corrupt or unsupported library data stays untouched and blocks writes', () => {
  for (const raw of ['{broken',JSON.stringify({version:2,setups:[]}),JSON.stringify({version:1,setups:[{id:'bad'}]})]) {
    const f=fixture(); f.raw=raw;
    assert.throws(()=>f.store.read()); assert.throws(()=>f.store.save('New',snapshot));
    assert.equal(f.raw,raw); assert.equal(f.writes,0);
  }
});

test('an unsupported saved snapshot can be managed without silently loading defaults', () => {
  const f=fixture(), item=f.store.save('Older',snapshot);
  const data=JSON.parse(f.raw); data.setups[0].snapshot='#settings=unsupported'; f.raw=JSON.stringify(data);
  assert.throws(()=>f.store.load(item.id));
  const renamed=f.store.rename(f.store.find(item.id),'Older renamed');
  assert.equal(renamed.snapshot,'#settings=unsupported'); f.store.remove(renamed);
  assert.deepEqual(f.store.read(),[]);
});

test('blocked storage and quota errors are explicit and preserve persisted data', () => {
  const blocked=createSavedSetupStore(()=>{throw new Error('security');},key);
  assert.throws(()=>blocked.read(),/unavailable/);
  assert.throws(()=>blocked.save('Race',snapshot),/unavailable/);
  const f=fixture(), item=f.store.save('Keep',snapshot), original=f.raw;
  f.failWrite(); assert.throws(()=>f.store.save('New',snapshot),/blocked or full/);
  assert.throws(()=>f.store.rename(item,'Renamed'),/blocked or full/);
  assert.throws(()=>f.store.remove(item),/blocked or full/);
  assert.equal(f.raw,original);
});

test('mutations read the latest library and reject stale replacements, renames, and deletions', () => {
  const f=fixture(), original=f.store.save('First',snapshot);
  const secondTab=createSavedSetupStore(()=>f.storage,key,()=> 'second-tab',()=> '2026-12-15T01:00:00.000Z');
  const updated=secondTab.rename(original,'Changed elsewhere');
  secondTab.save('Another tab setup',snapshot);
  const before=f.raw;
  assert.throws(()=>f.store.rename(original,'Stale rename'),/changed in another tab/);
  assert.throws(()=>f.store.remove(original),/changed in another tab/);
  assert.throws(()=>f.store.save('Stale replacement',snapshot,original),/changed in another tab/);
  assert.equal(f.raw,before);
  f.store.rename(updated,'Updated safely');
  assert.ok(f.store.read().some(item=>item.name==='Another tab setup'));
});
