import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoomEditorState, encodeRoomSnapshot, decodeRoomSnapshot, createRoomShareUrl } from '../src/sharing/room-codec.ts';
import { createRoomDefaults, effectiveRoom, roomFields, roomGroups } from '../src/domain/room.ts';
import { roomSettingsText } from '../src/sharing/room-text.ts';
import { tracks } from '../src/domain/tracks.ts';
import { inflateSync } from 'node:zlib';
import { expandRoomV1 } from '../src/sharing/room-v1.ts';
import { weatherOptions } from '../src/domain/weather.ts';

import { encodeCompressedJson } from '../src/sharing/compressed-json.ts';
import { compactRoomV1 } from '../src/sharing/room-v1.ts';
const fragment=value=>'#settings=v1.'+encodeCompressedJson(compactRoomV1(value));
// Inspect the expanded compressed-v1 envelope for schema validation below.
const wire=state=>expandRoomV1(JSON.parse(inflateSync(Buffer.from(encodeRoomSnapshot(state).slice('#settings=v1.'.length),'base64url')).toString('utf8')));

test('Random defaults in all custom slots but cannot be selected as a preset', () => {
  const state=createRoomEditorState();
  assert.equal(state.room.weather.preset,'s01');
  assert.deepEqual(state.room.customWeather,Array(10).fill('random'));
  state.room.weather.preset='random';assert.throws(()=>encodeRoomSnapshot(state));
  state.room.weather.preset='s01';state.room.weather.method='custom';
  const loaded=decodeRoomSnapshot(encodeRoomSnapshot(state));
  assert.deepEqual(loaded.room.customWeather,Array(10).fill('random'));
  assert.ok(roomSettingsText(state).includes('Custom Weather (Start → Finish): '+Array(10).fill('Random').join(' → ')));
});

test('full room links round trip every Shuffle method with deterministic effective weather', () => {
  for(const method of ['basic','theme','advanced']) {
    const state=createRoomEditorState(); state.method=method;
    state.room.track.trackId=tracks.at(-1).id; state.room.track.laps=200;
    state.room.general.raceType='real';state.room.general.participants=2;state.room.general.autoStart=10;
    state.room.race.mechanicalDamage='championship';state.room.race.slipstream='off';state.room.race.finishDelay=180;
    state.room.penalty.correctCourse='on';state.room.driving.abs='prohibited';
    state.room.weather.method='custom';state.room.weather.equalConditions='on';state.room.weather.timeSpeed=30;
    state.room.customWeather=['r08','r03','s01','s15','c01','c06','s02','s03','s04','s05'];
    const url=new URL(createRoomShareUrl('https://example.github.io/gt7/?lang=en',state));
    assert.equal(url.pathname,'/gt7/');assert.equal(url.search,'?lang=en');
    const loaded=decodeRoomSnapshot(url.hash);assert.equal(loaded.scope,'room');
    assert.deepEqual(loaded.room,effectiveRoom(state.room));assert.equal(loaded.shuffle.method,method);
    const restored=createRoomEditorState();Object.assign(restored,{method,room:loaded.room,allocation:loaded.shuffle.allocation,[method]:loaded.shuffle.settings});
    assert.equal(encodeRoomSnapshot(restored),url.hash);
    assert.ok(roomSettingsText(restored,url.href).includes(`Share link: ${url.href}`));
  }
});

test('weather branches omit disabled drafts, preserve active speed, and restore defaults', () => {
  const state=createRoomEditorState();state.room.customWeather[0]='r08';state.room.weather.timeSpeed=30;state.room.weather.equalConditions='on';
  const saved=wire(state);assert.ok(!Object.hasOwn(saved.room,'customWeather'));assert.ok(!Object.hasOwn(saved.room.weather,'timeSpeed'));
  let loaded=decodeRoomSnapshot(fragment(saved));assert.equal(loaded.room.weather.timeSpeed,1);assert.equal(loaded.room.customWeather[0],'random');
  assert.ok(!roomSettingsText(state).includes('Variable Time Speed Rate:'));
  const before=encodeRoomSnapshot(state);state.room.customWeather[1]='r07';state.room.weather.timeSpeed=20;assert.equal(encodeRoomSnapshot(state),before);
  state.room.weather.method='custom';const custom=wire(state);assert.ok(!Object.hasOwn(custom.room.weather,'preset'));assert.ok(!Object.hasOwn(custom.room.weather,'equalConditions'));
  assert.equal(custom.room.weather.timeSpeed,20);assert.equal(custom.room.customWeather.length,10);
  assert.ok(roomSettingsText(state).includes('R08: Thick Cloud with Torrential Rain'));
  assert.ok(!roomSettingsText(state).includes('Preset Weather:'));
});

test('all supplied room choices and range boundaries survive the complete share pipeline', () => {
  for(const group of roomGroups) for(const [key,field] of Object.entries(roomFields[group])) {
    const choices=field.kind === 'select' ? field.options.map(option=>option.id) : field.kind === 'range' ? [field.min,field.max] : field.values;
    for(const value of choices) {
      const state=createRoomEditorState();state.room[group][key]=value;
      if(group === 'weather' && key === 'timeSpeed') state.room.weather.equalConditions='off';
      assert.deepEqual(decodeRoomSnapshot(encodeRoomSnapshot(state)).room,effectiveRoom(state.room));
    }
  }
  for(let i=0;i<10;i++) for(const option of weatherOptions) {
    const state=createRoomEditorState();state.room.weather.method='custom';state.room.customWeather[i]=option.id;
    assert.equal(decodeRoomSnapshot(encodeRoomSnapshot(state)).room.customWeather[i],option.id);
  }
});

test('invalid nested/room values reject the entire snapshot without partial restoration', () => {
  const original=wire(createRoomEditorState());
  for(const patch of [{v:7},{catalog:'future'},{section:'other'},{extra:true},{shuffle:null},{room:null},{shuffle:{...original.shuffle,v:1}}]) {
    assert.throws(()=>decodeRoomSnapshot(fragment({...original,...patch})));
  }
  const bad=[['general','participants',17],['general','autoStart',11],['track','trackId','unknown'],['track','laps',0],['race','finishDelay',35],['weather','method','unknown'],['weather','timeSpeed','1'],['penalty','wrongWay',true],['driving','drivingLine','off']];
  for(const [group,key,value] of bad) {
    const changed=structuredClone(original);changed.room[group][key]=value;assert.throws(()=>decodeRoomSnapshot(fragment(changed)));
  }
  const extraInactive=structuredClone(original);extraInactive.room.customWeather=Array(10).fill('s01');assert.throws(()=>decodeRoomSnapshot(fragment(extraInactive)));
  const missing=structuredClone(original);delete missing.room.penalty.flags;assert.throws(()=>decodeRoomSnapshot(fragment(missing)));
  for(const f of ['#settings=', '#settings=%zz','#settings='+ 'a'.repeat(16384)]) assert.throws(()=>decodeRoomSnapshot(f));
  assert.equal(decodeRoomSnapshot('#settings'),null);
  assert.throws(()=>createRoomShareUrl('file:///D:/index.html',createRoomEditorState()));
});

test('readable room export is complete, ordered, uses units, and is independent of later edits', () => {
  const state=createRoomEditorState();const text=roomSettingsText(state);
  const sections=['Race Type:','Shuffle Race Settings','Track Settings','Time/Weather Settings','Race Settings\n','Penalty Settings','Driving Options Limitations'];
  let previous=-1;for(const section of sections) {const index=text.indexOf(section,previous+1);assert.ok(index>previous,section);previous=index;}
  assert.ok(text.includes('Track: Northern Isle Speedway'));assert.ok(text.includes('No. of Laps: 3'));
  assert.ok(text.includes('Auto-Start: Off'));assert.ok(text.includes('Variable Time Speed Rate: 1x'));assert.ok(text.includes('Race Finish Delay: 30 seconds'));
  assert.ok(!text.includes('Custom Weather (Start'));
  const saved=encodeRoomSnapshot(state);state.room.general.autoStart=1;assert.ok(roomSettingsText(state).includes('Auto-Start: 1 Minute'));
  assert.equal(decodeRoomSnapshot(saved).room.general.autoStart,0);
});


test('current assistance and weather values stay explicit and unsupported old values reject',()=>{
  const state=createRoomEditorState();
  for(const drivingLine of ['no-limit','prohibited']) {
    state.room.driving.drivingLine=drivingLine;
    assert.equal(decodeRoomSnapshot(encodeRoomSnapshot(state)).room.driving.drivingLine,drivingLine);
  }
  for(const value of ['off','on']) {
    const invalid=wire(state);invalid.room.driving.drivingLine=value;
    assert.throws(()=>decodeRoomSnapshot(fragment(invalid)));
  }
  const invalid=wire(state);invalid.room.weather.preset='random';
  assert.throws(()=>decodeRoomSnapshot(fragment(invalid)));
});

test('custom weather requires exactly ten slots in compressed v1',()=>{
  const state=createRoomEditorState();state.room.weather.method='custom';state.room.customWeather[9]='r08';
  assert.equal(decodeRoomSnapshot(encodeRoomSnapshot(state)).room.customWeather[9],'r08');
  for(const count of [0,5,6,9,11]) {
    const invalid=wire(state);invalid.room.customWeather=Array(count).fill('s01');
    assert.throws(()=>decodeRoomSnapshot(fragment(invalid)));
  }
});
