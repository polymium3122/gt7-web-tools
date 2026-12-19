import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { parsePreset, presetSettingsUrl, findPresetById } from '../src/domain/preset.ts';
import { decodeRoomSnapshot } from '../src/sharing/room-codec.ts';
import { tracks } from '../src/domain/tracks.ts';
import { manufacturers } from '../src/domain/manufacturers.ts';

const folder = new URL('../src/data/presets/',import.meta.url);
const files = readdirSync(folder).filter(name=>name.endsWith('.md')).sort();
const presets = files.map(file=>parsePreset(readFileSync(new URL(file,folder),'utf8'),file.replace(/\.md$/,'')));
const get = id => presets.find(preset=>preset.id===id);

test('all 29 supplied presets retain their titles, descriptions, and sample lists and produce complete valid room links', () => {
  assert.equal(presets.length,29);
  assert.equal(new Set(presets.map(preset=>preset.id)).size,29);
  for (const preset of presets) {
    const source = readFileSync(new URL(`${preset.id}.md`,folder),'utf8');
    assert.ok(source.includes(`# ${preset.title}`));
    assert.ok(preset.description.length>10);
    assert.ok(preset.sampleCars.length>=1);
    assert.ok(preset.sampleCars.every(name=>source.includes(`- ${name}`)));
    const url = new URL(presetSettingsUrl('https://example.com/project/presets.html?old=1#presets',preset));
    assert.equal(url.pathname,'/project/settings.html'); assert.equal(url.searchParams.get('preset'),preset.id); assert.equal(url.searchParams.has('old'),false);
    const restored = decodeRoomSnapshot(url.hash);
    assert.equal(restored.scope,'room'); assert.equal(restored.shuffle.method,'advanced');
    assert.deepEqual(restored.shuffle.settings,preset.state.advanced);
    assert.deepEqual(restored.room,preset.state.room);
    assert.equal(restored.shuffle.allocation,'random');
    assert.equal(restored.room.general.autoStart,5);
    assert.equal(restored.room.weather.method,preset.id === 'old-le-mans-race-cars-680-730-66-70' ? 'preset' : 'custom');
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


test('the 15 added presets preserve their PP bounds, circuits, laps, and car type filters', () => {
  const cases = [
    ['us-road-car-580-620',580,620,'60d74b',4,['road']],
    ['uk-road-car-590-660',590,660,'ec1eb6',4,['road']],
    ['hybird-road-car-420-470',420,470,'8d429d',5,['hybrid']],
    ['ktm-one-make',600,700,'f3f7f9',5,['road']],
    ['specials-610-660',610,660,'c2fd94',4,'all'],
    ['mitsubishi-vs-subaru-road-car',520,550,'4bf61b',4,['road']],
    ['fictional-old-f1-900-950',990,1000,'d60ebc',5,'all'],
    ['mazda-roadster-touring-car-one-make',580,590,'6f7618',4,['professionally-tuned']],
    ['wrc-570-620',570,620,'a93c4d',4,['wrc']],
    ['concept-car-850-900',850,900,'c58e28',5,['vision-gt','concept']],
    ['road-car-680-720',680,720,'d83aeb',5,['road']],
    ['kei-car-370-420',370,420,'f18da2',7,['kei']],
    ['group-a-road-car-500-550',500,550,'2066d9',4,['road']],
    ['group-c',820,880,'c272b2',2,['le-mans']],
    ['honda-civic-type-r-ek-touring-car-one-make',590,600,'6cdd45',5,['professionally-tuned']],
  ];
  for(const [id,min,max,track,laps,types] of cases) {
    const {state}=get(id);
    assert.deepEqual([state.advanced.minimumPp,state.advanced.ppLimit,state.room.track.trackId,state.room.track.laps,state.advanced.carTypes],[min,max,track,laps,types],id);
  }
  assert.equal(get('mitsubishi-vs-subaru-road-car').state.advanced.maximumCars,4);
  assert.equal(get('group-c').state.advanced.category,'gr1');
  assert.deepEqual(get('honda-civic-type-r-ek-touring-car-one-make').state.advanced.drivetrain,['ff']);
  assert.equal(get('wrc-570-620').state.advanced.tireType,'default');
  assert.equal(get('wrc-570-620').state.advanced.bop,false);
  assert.equal(get('fictional-old-f1-900-950').state.room.race.slipstream,'weak');
  assert.ok(get('road-car-680-720').state.advanced.manufacturers.includes(manufacturers.find(item=>item.label.trim()==='Tesla').id));
});

test('one-make samples and default-tire compound exports import without changing source meaning',()=>{
  for(const id of ['ktm-one-make','mazda-roadster-touring-car-one-make','honda-civic-type-r-ek-touring-car-one-make']) assert.equal(get(id).sampleCars.length,1);
  const text=readFileSync(new URL('wrc-570-620.md',folder),'utf8');
  assert.equal(parsePreset(text,'wrc').state.advanced.tireCompound,'hard');
  assert.throws(()=>parsePreset(text.replace('Tire Type: Default','Tire Type: Sports'),'bad'),/only not applicable with Default tires/);
});


test('British preset includes the F-Type and retains old preset links after its rename',()=>{
  const preset = get('uk-road-car-590-660');
  assert.equal(preset.title,'British Sports Cars - PP 590-660');
  assert.ok(preset.sampleCars.includes("F-Type R '14"));
  assert.equal(findPresetById(presets,'uk-road-car-600-660'),preset);
  assert.equal(findPresetById(presets,preset.id),preset);
  assert.equal(findPresetById(presets,'group-c'),get('group-c'));
  assert.equal(findPresetById(presets,'unknown'),undefined);
  const url = new URL(presetSettingsUrl('https://example.com/project/presets.html',preset));
  assert.equal(url.searchParams.get('preset'),'uk-road-car-590-660');
  const restored = decodeRoomSnapshot(url.hash);
  assert.equal(restored.shuffle.settings.minimumPp,590);
  assert.equal(restored.shuffle.settings.ppLimit,660);
});


test('seven new presets retain their distinctive bounds, car filters, tires, tracks and weather',()=>{
  const cases = [
    ['ev-car-550-600',550,600,null,null,['electric'],'sports','medium','Circuit Gilles-Villeneuve',4],
    ['mustang-gr3-road-car-one-make',620,630,null,null,['road'],'sports','soft','Daytona - Tri-Oval',8],
    ['2008-gt500',null,null,2008,2008,['gt500'],'racing','soft','Trial Mountain Circuit Reverse',5],
    ['old-le-mans-race-cars-680-730-66-70',680,730,1966,1970,['racing'],'racing','soft','Willow Springs International Raceway - Big Willow',5],
    ['old-road-car-470-520-50-65',470,520,1950,1965,['road'],'sports','hard','Goodwood - Motor Circuit',5],
    ['ferrari-road-car-630-690-06',630,690,2006,null,['road'],'sports','medium','Sardegna - Road Track - B',5],
    ['le-mans-hypercars',850,880,null,null,['le-mans'],'racing','soft','Autumn Ring - GP Reverse',3],
  ];
  for(const [id,min,max,lower,upper,types,tires,compound,track,laps] of cases) {
    const {advanced:a,room:r}=get(id).state;
    assert.deepEqual([a.minimumPp,a.ppLimit,a.yearLower,a.yearUpper,a.carTypes,a.tireType,a.tireCompound,tracks.find(t=>t.id===r.track.trackId).label,r.track.laps],[min,max,lower,upper,types,tires,compound,track,laps],id);
    assert.equal(a.bop,true);
  }
  for(const [id,label] of [['mustang-gr3-road-car-one-make','Ford'],['ferrari-road-car-630-690-06','Ferrari']]) {
    assert.deepEqual(get(id).state.advanced.manufacturers.map(id=>manufacturers.find(m=>m.id===id).label.trim()),[label]);
  }
  assert.equal(get('mustang-gr3-road-car-one-make').sampleCars.length,1);
  const classic=get('old-le-mans-race-cars-680-730-66-70').state.room;
  assert.equal(classic.weather.preset,'c06'); assert.equal(classic.weather.timeOfDay,'night');
  assert.equal(get('ferrari-road-car-630-690-06').state.room.race.gridOrder,'lowest-pp');
  assert.equal(get('ferrari-road-car-630-690-06').state.room.customWeather[0],'s09');
  assert.equal(get('le-mans-hypercars').state.room.customWeather[0],'s18');
});
