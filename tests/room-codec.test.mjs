import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoomEditorState, encodeRoomSnapshot, decodeRoomSnapshot, createRoomShareUrl } from '../src/sharing/room-codec.ts';
import { encodeActiveSnapshot, CATALOG } from '../src/sharing/codec.ts';
import { createRoomDefaults, effectiveRoom, roomFields, roomGroups } from '../src/domain/room.ts';
import { roomSettingsText } from '../src/sharing/room-text.ts';
import { tracks } from '../src/domain/tracks.ts';
import { inflateSync } from 'node:zlib';
import { expandRoomV7 } from '../src/sharing/room-v7.ts';
import { weatherOptions } from '../src/domain/weather.ts';

const fragment=value=>'#settings='+encodeURIComponent(JSON.stringify(value));
// Expand current output to the historical v6 envelope for legacy-reader fixtures below.
const wire=state=>({...expandRoomV7(JSON.parse(inflateSync(Buffer.from(encodeRoomSnapshot(state).slice('#settings=v7.'.length),'base64url')).toString('utf8'))),v:6});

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

test('legacy version 1/2 links load Shuffle settings with new room defaults', () => {
  const state=createRoomEditorState();state.basic.basePp=700;
  for(const v of [1,2]) {
    const legacy=JSON.parse(decodeURIComponent(encodeActiveSnapshot(state).slice(10)));legacy.v=v;
    const loaded=decodeRoomSnapshot(fragment(legacy));assert.equal(loaded.scope,'shuffle');
    assert.equal(loaded.shuffle.settings.basePp,700);assert.deepEqual(loaded.room,createRoomDefaults());
    const legacyUrl='https://example.com/'+fragment(legacy);
    assert.ok(roomSettingsText(state,legacyUrl).includes(`Share link: ${legacyUrl}`));
    state.room.track.laps=4;assert.ok(!roomSettingsText(state,legacyUrl).includes('Share link:'));state.room.track.laps=3;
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


test('corrected Driving Line Assistance uses No Limit/Prohibited in version 6', () => {
  const state=createRoomEditorState();
  assert.equal(state.room.driving.drivingLine,'no-limit');
  for(const value of ['no-limit','prohibited']) {
    state.room.driving.drivingLine=value;
    const saved=wire(state);assert.equal(saved.v,6);
    const loaded=decodeRoomSnapshot(fragment(saved));
    assert.equal(loaded.room.driving.drivingLine,value);assert.equal(loaded.needsDrivingLineReview,false);
    assert.ok(roomSettingsText(state).includes('Driving Line Assistance: '+(value === 'no-limit' ? 'No Limit' : 'Prohibited')));
  }
});

test('version 3 preserves other settings and requires Driving Line review without guessing', () => {
  const state=createRoomEditorState();state.room.track.laps=42;state.basic.basePp=700;
  for(const value of ['off','on']) {
    const old=wire(state);old.v=3;old.room.driving.drivingLine=value;
    const loaded=decodeRoomSnapshot(fragment(old));
    assert.equal(loaded.needsDrivingLineReview,true);assert.equal(loaded.room.track.laps,42);
    assert.equal(loaded.shuffle.settings.basePp,700);
    assert.ok(!roomSettingsText(state,'https://example.com/'+fragment(old)).includes('Share link:'));
  }
  const invalid=wire(state);invalid.v=3;
  assert.throws(()=>decodeRoomSnapshot(fragment(invalid)));
  invalid.room.driving.drivingLine='unknown';assert.throws(()=>decodeRoomSnapshot(fragment(invalid)));
});


test('six-slot version 3/4 links keep choices and repeat the finish weather to reach ten', () => {
  const state=createRoomEditorState();state.room.weather.method='custom';state.room.track.laps=42;
  const sequence=['r08','s01','c01','r03','s15','s05'];
  for(const v of [3,4]) {
    const old=wire(state);old.v=v;old.room.customWeather=sequence;
    if(v === 3) old.room.driving.drivingLine='off';
    const loaded=decodeRoomSnapshot(fragment(old));
    assert.equal(loaded.expandedCustomWeather,true);assert.equal(loaded.room.track.laps,42);
    assert.deepEqual(loaded.room.customWeather,[...sequence,'s05','s05','s05','s05']);
    assert.equal(loaded.needsDrivingLineReview,v === 3);
    const restored=createRoomEditorState();restored.room=loaded.room;
    const next=wire(restored);assert.equal(next.v,6);assert.equal(next.room.customWeather.length,10);
  }
});

test('slot counts are strict per wire version and the tenth slot survives sharing and export', () => {
  const state=createRoomEditorState();state.room.weather.method='custom';state.room.customWeather[9]='r08';
  const current=wire(state);assert.equal(current.room.customWeather.length,10);
  assert.equal(decodeRoomSnapshot(fragment(current)).room.customWeather[9],'r08');
  assert.ok(roomSettingsText(state).includes('R08: Thick Cloud with Torrential Rain'));
  for(const v of [3,4,5,6]) for(const count of [0,5,6,9,10,11]) {
    const sample=structuredClone(current);sample.v=v;sample.room.customWeather=Array(count).fill('s01');
    if(v === 3) sample.room.driving.drivingLine='off';
    if(count === (v >= 5 ? 10 : 6)) assert.ok(decodeRoomSnapshot(fragment(sample)));
    else assert.throws(()=>decodeRoomSnapshot(fragment(sample)),`v${v} slots=${count}`);
  }
});


test('legacy Random presets preserve other settings and require a valid preset choice', () => {
  const state=createRoomEditorState();state.room.track.laps=42;
  for(const v of [3,4,5]) {
    const old=wire(state);old.v=v;old.room.weather.preset='random';
    if(v === 3) old.room.driving.drivingLine='off';
    const loaded=decodeRoomSnapshot(fragment(old));
    assert.equal(loaded.needsPresetWeatherReview,true);assert.equal(loaded.room.track.laps,42);
    assert.ok(!roomSettingsText(state,'https://example.com/'+fragment(old)).includes('Share link:'));
  }
  const invalid=wire(state);invalid.room.weather.preset='random';assert.throws(()=>decodeRoomSnapshot(fragment(invalid)));
});

test('legacy explicit custom choices are preserved instead of replaced by new defaults', () => {
  const state=createRoomEditorState();state.room.weather.method='custom';state.room.customWeather=Array(10).fill('s01');
  const old=wire(state);old.v=5;
  assert.deepEqual(decodeRoomSnapshot(fragment(old)).room.customWeather,Array(10).fill('s01'));
});
