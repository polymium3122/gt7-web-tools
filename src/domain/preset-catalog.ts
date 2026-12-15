import { parsePreset } from './preset.ts';
const files = import.meta.glob<string>('../data/presets/*.md',{query:'?raw',import:'default',eager:true});
export const presets = Object.entries(files).sort(([a],[b])=>a.localeCompare(b)).map(([path,text]) => parsePreset(text,path.split('/').at(-1)!.replace(/\.md$/,'')));
