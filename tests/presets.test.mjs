import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { parsePreset, presetSettingsUrl } from '../src/domain/preset.ts';
import { decodeRoomSnapshot } from '../src/sharing/room-codec.ts';
import { manufacturers } from '../src/domain/manufacturers.ts';

const folder = new URL('../src/data/presets/',import.meta.url);
const files = readdirSync(folder).filter(name=>name.endsWith('.md')).sort();
const presets = files.map(file=>parsePreset(readFileSync(new URL(file,folder),'utf8'),file.replace(/\.md$/,'')));
const get = id => presets.find(preset=>preset.id===id);

test('all seven supplied presets retain their titles, descriptions, and sample lists and produce complete valid room links', () => {
  assert.equal(presets.length,7);
  assert.equal(new Set(presets.map(preset=>preset.id)).size,7);
  for (const preset of presets) {
    const source = readFileSync(new URL(`${preset.id}.md`,folder),'utf8');
    assert.ok(source.includes(`# ${preset.title}`));
    assert.ok(preset.description.length>10);
    assert.ok(preset.sampleCars.length>=3);
    assert.ok(preset.sampleCars.every(name=>source.includes(`- ${name}`)));
    const url = new URL(presetSettingsUrl('https://example.com/project/presets.html?old=1#presets',preset));
    assert.equal(url.pathname,'/project/settings.html'); assert.equal(url.searchParams.get('preset'),preset.id); assert.equal(url.searchParams.has('old'),false);
    const restored = decodeRoomSnapshot(url.hash);
    assert.equal(restored.scope,'room'); assert.equal(restored.shuffle.method,'advanced');
    assert.deepEqual(restored.shuffle.settings,preset.state.advanced);
    assert.deepEqual(restored.room,preset.state.room);
    assert.equal(restored.shuffle.allocation,'random');
    assert.equal(restored.room.general.autoStart,5);
    assert.equal(restored.room.weather.method,'custom');
    assert.equal(restored.room.customWeather.length,10);
    assert.equal(restored.room.race.startType,'false-start');
    assert.equal(restored.room.race.finishDelay,60);
    assert.equal(restored.room.penalty.correctCourse,'on');
    assert.equal(restored.room.penalty.flags,'off');
    assert.equal(restored.room.driving.drivingLine,'no-limit');
  }
});

test('preset-specific PP, year, car type, tires, circuit, laps and weather match the supplied settings', () => {
  const cases = [
    ['casual-450-500',450,500,null,null,'all','sports','soft','36a3db',4,'evening',1],
    ['german-road-car-580-620',580,620,2000,null,'all','sports','soft','12ceac',1,'afternoon',3],
    ['italian-road-car-610-640',610,640,1990,2010,['road'],'sports','soft','7828c0',4,'earlyMorning',3],
    ['japanese-road-car-530-560-85-02',530,560,1985,2002,['road'],'sports','soft','1d0c5e',3,'sunrise',2],
    ['jgtc-gt500',null,null,1990,2000,['gt500'],'racing','medium','d066e4',4,'earlyMorning',3],
    ['porsche-road-car-650-660',650,660,null,null,['road'],'sports','soft','1d0c5e',3,'afternoon',1],
    ['safety-car-580-630',580,630,null,null,['safety'],'sports','soft','6e378b',4,'earlyMorning',1],
  ];
  for (const [id,min,max,lower,upper,types,tires,compound,track,laps,time,speed] of cases) {
    const {state} = get(id), a = state.advanced, r = state.room;
    assert.deepEqual([a.minimumPp,a.ppLimit,a.yearLower,a.yearUpper,a.carTypes,a.tireType,a.tireCompound,r.track.trackId,r.track.laps,r.weather.timeOfDay,r.weather.timeSpeed],
      [min,max,lower,upper,types,tires,compound,track,laps,time,speed]);
    assert.equal(a.bop,true);
  }
  assert.equal(get('japanese-road-car-530-560-85-02').title,'90s JDM - PP 530-560');
  assert.deepEqual(get('safety-car-580-630').state.room.customWeather,['r03','s17',...Array(8).fill('random')]);
  assert.deepEqual(get('jgtc-gt500').state.room.customWeather,['s18',...Array(9).fill('random')]);
  assert.deepEqual(get('italian-road-car-610-640').state.room.customWeather,['c05',...Array(9).fill('random')]);
  assert.deepEqual(get('japanese-road-car-530-560-85-02').state.room.customWeather,['s16',...Array(9).fill('random')]);
});

test('manufacturer and aspiration subsets resolve by labels and independent presets do not share state', () => {
  const german = get('german-road-car-580-620').state;
  assert.deepEqual(german.advanced.manufacturers.map(id=>manufacturers.find(item=>item.id===id).label),['AMG','Audi','BMW','Mercedes-Benz','Porsche','RUF','Volkswagen']);
  assert.deepEqual(german.advanced.aspiration,['na','tc','sc','tc-sc']);
  assert.equal(get('casual-450-500').state.advanced.aspiration,'all');
  const text = readFileSync(new URL('casual-450-500.md',folder),'utf8');
  const a = parsePreset(text,'a'), b = parsePreset(text,'b');
  a.state.room.customWeather[0]='r08'; a.state.advanced.minimumPp=100;
  assert.equal(b.state.room.customWeather[0],'random'); assert.equal(b.state.advanced.minimumPp,450);
});

test('preset import fails explicitly for unknown fields/options, repeated settings and invalid ranges/slot counts', () => {
  const text = readFileSync(new URL('casual-450-500.md',folder),'utf8');
  assert.throws(()=>parsePreset(text+'\nUnknown: Value','bad'),/Unknown preset setting/);
  assert.throws(()=>parsePreset(text+'\nBoP: On','bad'),/Duplicate/);
  assert.throws(()=>parsePreset(text.replace('Manufacturer: All','Manufacturer: Missing Brand'),'bad'),/Unknown option/);
  assert.throws(()=>parsePreset(text.replace('PP Limit: 500','PP Limit: 440'),'bad'),/Minimum PP/);
  assert.throws(()=>parsePreset(text.replace('Random → Random','Random'),'bad'),/10 recognized/);
});
