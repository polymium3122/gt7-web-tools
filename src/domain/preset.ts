import { createRoomEditorState, encodeRoomSnapshot, type RoomEditorState } from '../sharing/room-codec.ts';
import { roomFields, roomGroups, roomGroupLabels, formatRoomValue, type RoomField } from './room.ts';
import { methods, allocations, categories, tireTypes, tireCompounds, basicCarTypes, ppRanges, themes } from './catalogs.ts';
import { multiCatalogs, type Item } from './advanced.ts';
import { weatherOptions } from './weather.ts';

export type Preset = { id: string; title: string; description: string; sampleCars: string[]; state: RoomEditorState };
function optionId(items: readonly Item[], text: string): string {
  const item = items.find(item => item.label.trim() === text.trim());
  if (!item) throw new Error(`Unknown option: ${text}`);
  return item.id;
}
function numeric(text: string): number {
  if (!/^\d+$/.test(text)) throw new Error(`Invalid number: ${text}`);
  return Number(text);
}
function selection(items: readonly Item[], text: string) {
  if (text === 'All') return 'all';
  const ids = text.split(',').map(label => optionId(items,label.trim()));
  if (new Set(ids).size !== ids.length) throw new Error(`Repeated selection: ${text}`);
  return items.filter(item => ids.includes(item.id)).map(item => item.id);
}

/** Import the supplied text format using the editor's own option labels and validation. */
export function parsePreset(markdown: string, id: string): Preset {
  const text = markdown.replace(/^\uFEFF/, '').replace(/\r\n/g,'\n');
  const title = /^# (.+)$/m.exec(text)?.[1].trim();
  const description = /^## Description\n([\s\S]*?)(?=^## |$(?![\s\S]))/m.exec(text)?.[1].trim();
  const samples = /^## Sample Cars\n([\s\S]*?)(?=^## |$(?![\s\S]))/m.exec(text)?.[1].trim();
  const settings = /^## Settings\n([\s\S]*)$/m.exec(text)?.[1];
  const sampleCars = samples?.split('\n').filter(line => line.startsWith('- ')).map(line => line.slice(2).trim()) ?? [];
  if (!title || !description || !sampleCars.length || !settings) throw new Error(`Incomplete preset: ${id}`);
  const state = createRoomEditorState();
  const setters = new Map<string,(value: string) => void>();
  function set(label: string, apply: (value: string) => void) { setters.set(label,apply); }
  set('Car List Creation Method', text => Object.assign(state,{method:optionId(methods,text)}));
  set('Car Allocation Method', text => Object.assign(state,{allocation:optionId(allocations,text)}));
  for (const [key,label,items] of [
    ['category','Filter by Category',categories], ['tireType','Tire Type',tireTypes], ['tireCompound','Tire Compound',tireCompounds],
  ] as const) set(label,text => Object.assign(state.advanced,{[key]:optionId(items,text)}));
  let compoundNotApplicable = false;
  set('Tire Compound', text => {
    compoundNotApplicable = text === 'Not applicable (Default tires)';
    if (!compoundNotApplicable) Object.assign(state.advanced,{tireCompound:optionId(tireCompounds,text)});
  });
  set('Maximum No. of Cars', text => { state.advanced.maximumCars = numeric(text); });
  for (const [key,label] of [['carTypes','Car Type'],['manufacturers','Manufacturer'],['drivetrain','Drivetrain'],['aspiration','Aspiration']] as const) {
    set(label,text => Object.assign(state.advanced,{[key]:selection(multiCatalogs[key],text)}));
  }
  for (const [key,label] of [['minimumPp','Minimum PP'],['ppLimit','PP Limit'],['yearLower','Year (Lower Limit)'],['yearUpper','Year (Upper Limit)']] as const) {
    set(label,text => { state.advanced[key] = text === 'No Limit' ? null : numeric(text); });
  }
  set('BoP', text => { if (text !== 'On' && text !== 'Off') throw new Error('Invalid BoP'); state.advanced.bop = text === 'On'; });
  set('Car Types', text => Object.assign(state.basic,{carTypes:optionId(basicCarTypes,text)}));
  set('Base PP', text => { state.basic.basePp = numeric(text); });
  set('PP Range', text => Object.assign(state.basic,{ppRange:optionId(ppRanges,text)}));
  set('Theme', text => Object.assign(state.theme,{theme:optionId(themes,text)}));
  for (const group of roomGroups) {
    for (const [key,field] of Object.entries(roomFields[group]) as [string,RoomField][]) {
      set(field.label,text => {
        const domain = field.kind === 'select' ? field.options.map(item => item.id)
          : field.kind === 'discrete' ? field.values
          : Array.from({length:(field.max-field.min)/field.step+1},(_,i)=>field.min+i*field.step);
        const value = domain.find(value => formatRoomValue(field,value) === text);
        if (value === undefined) throw new Error(`Unknown ${field.label}: ${text}`);
        Object.assign(state.room[group],{[key]:value});
      });
    }
  }
  set('Custom Weather (Start → Finish)', text => { state.room.customWeather = text.split(' → ').map(label => optionId(weatherOptions,label.trim())); });
  const headings = new Set(['Gran Turismo 7 — Shuffle Race Room Settings','Shuffle Race Settings',...Object.values(roomGroupLabels)]);
  const seen = new Set<string>();
  for (const line of settings.split('\n').map(line => line.trim()).filter(Boolean)) {
    if (headings.has(line)) continue;
    const separator = line.indexOf(':');
    const label = line.slice(0,separator), value = line.slice(separator+1).trim();
    if (separator < 0 || !setters.has(label)) throw new Error(`Unknown preset setting: ${line}`);
    if (seen.has(label)) throw new Error(`Duplicate preset setting: ${label}`);
    seen.add(label); setters.get(label)!(value);
  }
  if (compoundNotApplicable && state.advanced.tireType !== 'default') throw new Error('Tire Compound is only not applicable with Default tires.');
  if (!seen.has('Car List Creation Method')) throw new Error(`Missing creation method: ${id}`);
  // Uses exactly the validation and serialization used by Copy Share Link.
  encodeRoomSnapshot(state);
  return {id,title,description,sampleCars,state};
}

/** Retain links to presets whose supplied filenames have changed. */
export function findPresetById(presets: readonly Preset[], id: string): Preset | undefined {
  const canonicalId = id === 'uk-road-car-600-660' ? 'uk-road-car-590-660' : id;
  return presets.find(preset => preset.id === canonicalId);
}

export function presetSettingsUrl(pageUrl: string, preset: Preset): string {
  const url = new URL('./settings.html',pageUrl);
  url.searchParams.set('preset',preset.id);
  url.hash = encodeRoomSnapshot(preset.state);
  return url.href;
}
