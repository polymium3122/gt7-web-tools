import { tracks } from './tracks.ts';
import { weatherOptions, presetWeatherOptions, timesOfDay } from './weather.ts';

type Option = { readonly id: string; readonly label: string };
type SelectField = { kind: 'select'; label: string; options: readonly Option[]; default: string };
type RangeField = { kind: 'range'; label: string; min: number; max: number; step: number; default: number; unit?: string };
type DiscreteField = { kind: 'discrete'; label: string; values: readonly number[]; default: number };
export type RoomField = SelectField | RangeField | DiscreteField;
const offOn = [{id:'off',label:'Off'},{id:'on',label:'On'}] as const;
const assistance = [{id:'no-limit',label:'No Limit'},{id:'prohibited',label:'Prohibited'}] as const;
const strengths = [{id:'off',label:'Off'},{id:'weak',label:'Weak'},{id:'strong',label:'Strong'}] as const;

export const roomFields = {
  general: {
    raceType: {kind:'select',label:'Race Type',options:[{id:'fun',label:'Race for Fun'},{id:'free-run',label:'Free Run'},{id:'drift',label:'Drift'},{id:'real',label:'Race for Real'}],default:'fun'},
    participants: {kind:'range',label:'Max Number of Participants',min:2,max:16,step:1,default:16},
    autoStart: {kind:'discrete',label:'Auto-Start',values:Array.from({length:11},(_,i)=>i),default:0},
  },
  track: {
    trackId: {kind:'select',label:'Track',options:tracks,default:'6e659a'},
    laps: {kind:'range',label:'No. of Laps',min:1,max:200,step:1,default:3},
  },
  weather: {
    method: {kind:'select',label:'Weather Selection Method',options:[{id:'preset',label:'Preset Weather'},{id:'custom',label:'Custom Weather'}],default:'preset'},
    preset: {kind:'select',label:'Preset Weather',options:presetWeatherOptions,default:'s01'},
    equalConditions: {kind:'select',label:'Equal Condition Mode',options:offOn,default:'off'},
    timeOfDay: {kind:'select',label:'Time of the Day',options:timesOfDay,default:'afternoon'},
    timeSpeed: {kind:'range',label:'Variable Time Speed Rate',min:0,max:30,step:1,default:1,unit:'x'},
  },
  race: {
    startType: {kind:'select',label:'Start Type',options:[{id:'grid',label:'Grid Start'},{id:'false-start',label:'Grid Start with False Start Check'},{id:'rolling',label:'Rolling Start'}],default:'grid'},
    gridOrder: {kind:'select',label:'Grid Order',options:[{id:'fastest',label:'Fastest First'},{id:'slowest',label:'Slowest First'},{id:'previous',label:'Grid Based on Previous Race Results'},{id:'reverse-previous',label:'Reverse Grid Based on Previous Results'},{id:'lowest-pp',label:'Lowest PP First'},{id:'highest-pp',label:'Highest PP First'},{id:'random',label:'Random'},{id:'host',label:'Set by Host'}],default:'random'},
    boost: {kind:'select',label:'Boost',options:[{id:'strong',label:'Strong'},{id:'weak',label:'Weak'},{id:'none',label:'None'}],default:'weak'},
    slipstream: {kind:'select',label:'Slipstream Strength',options:[{id:'strong',label:'Strong'},{id:'weak',label:'Weak'},{id:'real',label:'Real'},{id:'off',label:'Off'}],default:'weak'},
    visibleDamage: {kind:'select',label:'Visible Damage',options:offOn,default:'off'},
    mechanicalDamage: {kind:'select',label:'Mechanical Damage',options:[{id:'none',label:'None'},{id:'light',label:'Light'},{id:'heavy',label:'Heavy'},{id:'championship',label:'Championship'}],default:'none'},
    grip: {kind:'select',label:'Grip Reduction Off Track',options:[{id:'low',label:'Low'},{id:'real',label:'Real'}],default:'low'},
    finishDelay: {kind:'range',label:'Race Finish Delay',min:30,max:180,step:10,default:30,unit:'seconds'},
  },
  penalty: {
    shortcut: {kind:'select',label:'Shortcut Penalty',options:strengths,default:'off'},
    wall: {kind:'select',label:'Wall Collision Penalty',options:[{id:'off',label:'Off'},{id:'weak',label:'Time Penalty (Weak)'},{id:'strong',label:'Time Penalty (Strong)'}],default:'off'},
    correctCourse: {kind:'select',label:'Correct Vehicle Course After Wall Collision',options:offOn,default:'off'},
    carCollision: {kind:'select',label:'Car Collision Penalty',options:offOn,default:'off'},
    pitLine: {kind:'select',label:'Pit Lane Line-Cutting Penalty',options:offOn,default:'off'},
    ghosting: {kind:'select',label:'Ghosting During Race',options:strengths,default:'off'},
    wrongWay: {kind:'select',label:'Wrong Way Warning',options:offOn,default:'on'},
    flags: {kind:'select',label:'Flag Rules',options:offOn,default:'on'},
  },
  driving: {
    countersteering: {kind:'select',label:'Countersteering Assistance',options:assistance,default:'no-limit'},
    asm: {kind:'select',label:'Active Stability Management (ASM)',options:assistance,default:'no-limit'},
    drivingLine: {kind:'select',label:'Driving Line Assistance',options:assistance,default:'no-limit'},
    traction: {kind:'select',label:'Traction Control',options:assistance,default:'no-limit'},
    abs: {kind:'select',label:'ABS',options:assistance,default:'no-limit'},
    autoDrive: {kind:'select',label:'Auto-Drive',options:assistance,default:'no-limit'},
  },
} as const satisfies Record<string, Record<string, RoomField>>;

export type RoomGroup = keyof typeof roomFields;
type Values<T> = {-readonly [K in keyof T]: T[K] extends {kind:'select'; options:readonly Option[]} ? T[K]['options'][number]['id'] : number};
export type RoomState = {[K in RoomGroup]: Values<typeof roomFields[K]>} & {customWeather: string[]};
export const CUSTOM_WEATHER_SLOTS = 10;
export const roomGroupLabels: Record<RoomGroup,string> = {general:'',track:'Track Settings',weather:'Time/Weather Settings',race:'Race Settings',penalty:'Penalty Settings',driving:'Driving Options Limitations'};
export const roomGroups = Object.keys(roomFields) as RoomGroup[];

export function createRoomDefaults(): RoomState {
  const state = Object.fromEntries(roomGroups.map(group => [group,Object.fromEntries(Object.entries(roomFields[group]).map(([key,field])=>[key,field.default]))]));
  return {...state,customWeather:Array<string>(CUSTOM_WEATHER_SLOTS).fill('random')} as RoomState;
}

export function weatherDisabled(room: RoomState): {preset:boolean;equalConditions:boolean;timeSpeed:boolean;customWeather:boolean} {
  const preset = room.weather.method === 'preset';
  return {preset:!preset,equalConditions:!preset,timeSpeed:preset && room.weather.equalConditions === 'on',customWeather:preset};
}

export function formatRoomValue(field: RoomField, value: string | number): string {
  if (field.kind === 'select') return field.options.find(option=>option.id===value)?.label ?? String(value);
  if (field.kind === 'discrete') return value === 0 ? 'Off' : `${value} ${value === 1 ? 'Minute' : 'Minutes'}`;
  return `${value}${field.unit === 'x' ? 'x' : field.unit ? ` ${field.unit}` : ''}`;
}

function record(value: unknown): value is Record<string,unknown> {return typeof value === 'object' && value !== null && !Array.isArray(value);}
export function validateRoom(value: unknown): string[] {
  if (!record(value) || Object.keys(value).length !== roomGroups.length+1 || !Object.hasOwn(value,'customWeather')) return ['Invalid room settings format.'];
  const errors: string[] = [];
  for (const group of roomGroups) {
    const values = value[group], fields = roomFields[group];
    if (!record(values) || Object.keys(values).length !== Object.keys(fields).length) { errors.push(`Invalid ${group} fields.`); continue; }
    for (const [key,field] of Object.entries(fields as Record<string,RoomField>)) {
      const v = values[key];
      const valid = field.kind === 'select' ? field.options.some(option=>option.id===v)
        : typeof v === 'number' && Number.isInteger(v) && (field.kind === 'discrete' ? field.values.includes(v)
          : v >= field.min && v <= field.max && (v-field.min)%field.step === 0);
      if (!Object.hasOwn(values,key) || !valid) errors.push(`Invalid ${field.label}.`);
    }
  }
  if (!Array.isArray(value.customWeather) || value.customWeather.length !== CUSTOM_WEATHER_SLOTS || value.customWeather.some(id=>!weatherOptions.some(option=>option.id===id))) errors.push(`Custom Weather must contain ${CUSTOM_WEATHER_SLOTS} recognized weather choices.`);
  return errors;
}

// Disabled drafts are retained in the editor, but do not impose shared restrictions.
export function effectiveRoom(room: RoomState): RoomState {
  const result = structuredClone(room), defaults = createRoomDefaults(), disabled = weatherDisabled(room);
  if (disabled.preset) result.weather.preset = defaults.weather.preset;
  if (disabled.equalConditions) result.weather.equalConditions = defaults.weather.equalConditions;
  if (disabled.timeSpeed) result.weather.timeSpeed = defaults.weather.timeSpeed;
  if (disabled.customWeather) result.customWeather = defaults.customWeather;
  return result;
}
