// Immutable compressed v1 vocabulary. These aliases are wire format, independent of UI labels.
// All effective values remain explicit, including values equal to defaults.
export const ROOM_V1_KEYS = Object.freeze({
  v: 'v', catalog: 'cat', section: 'sec', shuffle: 'shf', room: 'room',
  method: 'method', allocation: 'alloc', settings: 'opts',
  carTypes: 'types', basePp: 'basePp', ppRange: 'ppRange', theme: 'theme',
  category: 'catFilter', maximumCars: 'maxCars', manufacturers: 'makes',
  minimumPp: 'minPp', ppLimit: 'maxPp', yearLower: 'minYr', yearUpper: 'maxYr',
  drivetrain: 'drive', aspiration: 'asp', tireType: 'tireType', tireCompound: 'tireComp', bop: 'bop',
  general: 'gen', track: 'trk', weather: 'wx', race: 'race', penalty: 'pen', driving: 'aids', customWeather: 'customWx',
  raceType: 'raceType', participants: 'maxPeople', autoStart: 'autoStart', trackId: 'trackId', laps: 'laps',
  preset: 'preset', equalConditions: 'equalCond', timeOfDay: 'timeOfDay', timeSpeed: 'timeRate',
  startType: 'start', gridOrder: 'grid', boost: 'boost', slipstream: 'slip', visibleDamage: 'visDmg',
  mechanicalDamage: 'mechDmg', grip: 'grip', finishDelay: 'finishDelay',
  shortcut: 'shortcut', wall: 'wall', correctCourse: 'correctCourse', carCollision: 'carHit',
  pitLine: 'pitLine', ghosting: 'ghost', wrongWay: 'wrongWay', flags: 'flags',
  countersteering: 'countersteer', asm: 'asm', drivingLine: 'driveLine', traction: 'tc', abs: 'abs', autoDrive: 'autoDrive',
} as const);

const expanded = Object.freeze(Object.fromEntries(Object.entries(ROOM_V1_KEYS).map(([key, alias]) => [alias, key])));
function rename(value: unknown, vocabulary: Readonly<Record<string, string>>, depth = 0): unknown {
  if (depth > 8) throw new Error('Invalid compressed settings structure.');
  if (Array.isArray(value)) return value.map(item => rename(item, vocabulary, depth + 1));
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => {
    if (!Object.hasOwn(vocabulary, key)) throw new Error('Unknown compressed settings field.');
    return [vocabulary[key], rename(item, vocabulary, depth + 1)];
  }));
}

export function compactRoomV1(value: unknown): unknown { return rename(value, ROOM_V1_KEYS); }
export function expandRoomV1(value: unknown): unknown { return rename(value, expanded); }
