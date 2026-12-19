import { encodeCompressedJson, decodeCompressedJson } from './compressed-json.ts';
import { compactRoomV1, expandRoomV1 } from './room-v1.ts';
import { createDefaultState } from '../domain/defaults.ts';
import type { EditorState } from '../domain/types.ts';
import { createRoomDefaults, validateRoom, roomFields, roomGroups, weatherDisabled, CUSTOM_WEATHER_SLOTS, type RoomState } from '../domain/room.ts';
import { CATALOG, unpackShuffleSnapshot, packShuffleSnapshot, type Snapshot } from './codec.ts';

export type RoomEditorState = EditorState & {room:RoomState};
export type LoadedRoom = {shuffle:Snapshot; room:RoomState; scope:'room'};
export function createRoomEditorState(): RoomEditorState { return {...createDefaultState(),room:createRoomDefaults()}; }
const prefix = '#settings=';
function record(value: unknown): value is Record<string,unknown> {return typeof value === 'object' && value !== null && !Array.isArray(value);}
function keys(value:Record<string,unknown>, expected:string[]):boolean {return Object.keys(value).length === expected.length && expected.every(key=>Object.hasOwn(value,key));}

function packRoom(room:RoomState):Record<string,unknown> {
  const errors=validateRoom(room); if(errors.length) throw new Error(errors.join(' '));
  const result=structuredClone(room) as unknown as Record<string,unknown>;
  const weather=result.weather as Record<string,unknown>, disabled=weatherDisabled(room);
  if(disabled.preset) delete weather.preset;
  if(disabled.equalConditions) delete weather.equalConditions;
  if(disabled.timeSpeed) delete weather.timeSpeed;
  if(disabled.customWeather) delete result.customWeather;
  return result;
}

function unpackRoom(raw:unknown):RoomState {
  if(!record(raw) || !record(raw.weather)) throw new Error('Invalid room settings format.');
  const result=createRoomDefaults();
  // Determine the effective schema from the controlling fields, then validate
  // every value after restoring only the omitted, inactive defaults.
  Object.assign(result.weather,{method:raw.weather.method,equalConditions:raw.weather.equalConditions ?? 'off'});
  const disabled=weatherDisabled(result);
  if(!keys(raw,[...roomGroups,...(disabled.customWeather ? [] : ['customWeather'])])) throw new Error('Invalid room settings fields.');
  for(const group of roomGroups) {
    const fields=raw[group];
    const expected=Object.keys(roomFields[group]).filter(key=>group !== 'weather' || !(
      key === 'preset' && disabled.preset || key === 'equalConditions' && disabled.equalConditions || key === 'timeSpeed' && disabled.timeSpeed));
    if(!record(fields) || !keys(fields,expected)) throw new Error(`Invalid ${group} settings fields.`);
    Object.assign(result[group],fields);
  }
  if(!disabled.customWeather) {
    if(!Array.isArray(raw.customWeather) || raw.customWeather.length !== CUSTOM_WEATHER_SLOTS) throw new Error('Invalid Custom Weather slot count.');
    result.customWeather=structuredClone(raw.customWeather) as string[];
  }
  const errors=validateRoom(result); if(errors.length) throw new Error(errors.join(' '));
  return result;
}

export function encodeRoomSnapshot(state:RoomEditorState):string {
  const shuffle=packShuffleSnapshot(state);
  const value = {v:1,catalog:CATALOG,section:'shuffle-race-room',shuffle,room:packRoom(state.room)};
  return prefix+'v1.'+encodeCompressedJson(compactRoomV1(value));
}

export function decodeRoomSnapshot(fragment:string):LoadedRoom|null {
  if(!fragment.startsWith(prefix)) return null;
  if(fragment.length > 16*1024) throw new Error('This settings link is too large.');
  const payload=fragment.slice(prefix.length);
  if (!payload.startsWith('v1.')) throw new Error('Unsupported settings link format. Expected compressed v1 settings.');
  const value=expandRoomV1(decodeCompressedJson(payload.slice(3)));
  if(!record(value) || value.v !== 1 || !keys(value,['v','catalog','section','shuffle','room']) || value.catalog !== CATALOG || value.section !== 'shuffle-race-room') throw new Error('Unsupported or invalid room settings format.');
  const shuffle=unpackShuffleSnapshot(value.shuffle);
  const room=unpackRoom(value.room);
  return {shuffle,room,scope:'room'};
}

export function createRoomShareUrl(pageUrl:string,state:RoomEditorState):string {
  const url=new URL(pageUrl);
  if(url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('Open this page through an HTTP or HTTPS server to share settings.');
  url.hash=encodeRoomSnapshot(state); return url.href;
}
