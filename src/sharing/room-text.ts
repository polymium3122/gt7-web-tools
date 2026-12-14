import { settingsText } from './text.ts';
import { createRoomEditorState, decodeRoomSnapshot, encodeRoomSnapshot, type RoomEditorState } from './room-codec.ts';
import { roomFields, roomGroups, roomGroupLabels, weatherDisabled, formatRoomValue, type RoomField } from '../domain/room.ts';
import { weatherOptions } from '../domain/weather.ts';

export function roomSettingsText(state:RoomEditorState,shareUrl?:string):string {
  const fingerprint=encodeRoomSnapshot(state);
  const disabled=weatherDisabled(state.room);
  const lines=['Gran Turismo 7 — Shuffle Race Room Settings'];
  function groupText(group:typeof roomGroups[number]):void {
    if(roomGroupLabels[group]) lines.push('',roomGroupLabels[group]);
    for(const [key,field] of Object.entries(roomFields[group]) as [string,RoomField][]) {
      if(group === 'weather' && (key === 'preset' && disabled.preset || key === 'equalConditions' && disabled.equalConditions || key === 'timeSpeed' && disabled.timeSpeed)) continue;
      const value=(state.room[group] as Record<string,string|number>)[key];
      lines.push(`${field.label}: ${formatRoomValue(field,value)}`);
    }
    if(group === 'weather' && !disabled.customWeather) lines.push('Custom Weather (Start → Finish): '+state.room.customWeather.map(id=>weatherOptions.find(option=>option.id===id)!.label).join(' → '));
  }
  groupText('general');
  lines.push('','Shuffle Race Settings',...settingsText(state).split('\n').slice(1));
  for(const group of roomGroups.filter(group=>group !== 'general')) groupText(group);
  if(shareUrl) {
    try {
      const url=new URL(shareUrl), loaded=decodeRoomSnapshot(url.hash);
      if((url.protocol === 'http:' || url.protocol === 'https:') && loaded && !loaded.needsDrivingLineReview && !loaded.needsPresetWeatherReview) {
        const restored=createRoomEditorState(); restored.room=loaded.room; restored.method=loaded.shuffle.method; restored.allocation=loaded.shuffle.allocation;
        if(loaded.shuffle.method === 'basic') restored.basic=loaded.shuffle.settings;
        else if(loaded.shuffle.method === 'theme') restored.theme=loaded.shuffle.settings;
        else restored.advanced=loaded.shuffle.settings;
        if(encodeRoomSnapshot(restored) === fingerprint) lines.push('',`Share link: ${shareUrl}`);
      }
    } catch { /* Omit stale or invalid links from otherwise valid text. */ }
  }
  return lines.join('\n');
}
