import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks } from '../src/domain/tracks.ts';
import { weatherOptions, timesOfDay } from '../src/domain/weather.ts';
import { roomFields, roomGroups, createRoomDefaults, validateRoom, weatherDisabled, effectiveRoom } from '../src/domain/room.ts';

test('room defaults follow supplied lobby values and screenshot time defaults', () => {
  const room = createRoomDefaults();
  assert.deepEqual(room.general,{raceType:'fun',participants:16,autoStart:0});
  assert.deepEqual(room.track,{trackId:'6e659a',laps:3});
  assert.deepEqual(room.weather,{method:'preset',preset:'s01',equalConditions:'off',timeOfDay:'afternoon',timeSpeed:1});
  assert.deepEqual(room.customWeather,Array(10).fill('random'));
  assert.equal(room.race.visibleDamage,'off'); assert.equal(room.race.finishDelay,30);
  assert.equal(room.penalty.correctCourse,'off'); assert.equal(room.penalty.wrongWay,'on'); assert.equal(room.penalty.flags,'on');
  assert.equal(room.driving.drivingLine,'no-limit');
  assert.deepEqual(validateRoom(room),[]);
  const separate = createRoomDefaults(); room.customWeather[0]='r08'; room.general.participants=2;
  assert.equal(separate.customWeather[0],'random'); assert.equal(separate.general.participants,16);
});

test('every declared room option and numeric endpoint validates; invalid values never coerce', () => {
  for (const group of roomGroups) for (const [key,field] of Object.entries(roomFields[group])) {
    const valid = field.kind === 'select' ? field.options.map(o=>o.id) : field.kind === 'discrete' ? field.values : [field.min,field.max];
    for (const value of valid) { const room=createRoomDefaults(); room[group][key]=value; assert.deepEqual(validateRoom(room),[]); }
    for (const value of [undefined,null,{},field.kind==='select' ? 'unknown' : '3',NaN,Infinity,-1,100000]) {
      const room=createRoomDefaults(); room[group][key]=value; assert.ok(validateRoom(room).length,`${group}.${key}: ${value}`);
    }
  }
  const room=createRoomDefaults(); room.race.finishDelay=35; assert.ok(validateRoom(room).length);
  for (const invalid of [null,[],{}, {...createRoomDefaults(),extra:true}]) assert.ok(validateRoom(invalid).length);
});

test('weather dependencies retain drafts and normalize inactive shared values', () => {
  const room=createRoomDefaults();
  assert.deepEqual(weatherDisabled(room),{preset:false,equalConditions:false,timeSpeed:false,customWeather:true});
  room.customWeather[0]='r08'; room.weather.equalConditions='on'; room.weather.timeSpeed=30;
  assert.equal(weatherDisabled(room).timeSpeed,true); assert.equal(effectiveRoom(room).weather.timeSpeed,1);
  assert.equal(effectiveRoom(room).customWeather[0],'random'); assert.equal(room.customWeather[0],'r08');
  room.weather.method='custom';
  assert.deepEqual(weatherDisabled(room),{preset:true,equalConditions:true,timeSpeed:false,customWeather:false});
  assert.equal(effectiveRoom(room).weather.equalConditions,'off');
  assert.equal(effectiveRoom(room).weather.timeSpeed,30); assert.equal(effectiveRoom(room).customWeather[0],'r08');
});

test('reference catalogs preserve track identities and the existing weather metadata', () => {
  assert.equal(tracks.length,132); assert.equal(new Set(tracks.map(t=>t.id)).size,132);
  assert.equal(tracks.find(t=>t.id==='6e659a').label,'Northern Isle Speedway');
  assert.equal(weatherOptions.length,33); assert.equal(new Set(weatherOptions.map(o=>o.id)).size,33);
  assert.equal(timesOfDay.length,11);
  for (const customWeather of [[],Array(9).fill('s01'),Array(11).fill('s01'),['unknown',...Array(9).fill('s01')]]) {
    assert.ok(validateRoom({...createRoomDefaults(),customWeather}).length);
  }
});
