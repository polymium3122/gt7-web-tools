import { CUSTOM_WEATHER_SLOTS, roomFields, roomGroupLabels, roomGroups, weatherDisabled, formatRoomValue, type RoomField, type RoomState, type RoomGroup } from '../domain/room.ts';
import { weatherOptions } from '../domain/weather.ts';

export function mountRoom(general:HTMLElement,following:HTMLElement,read:()=>RoomState,changed:(group:RoomGroup,key:string)=>void,needsDrivingLineReview:()=>boolean=()=>false,needsPresetWeatherReview:()=>boolean=()=>false) {
  const updates:(()=>void)[]=[];
  for(const group of roomGroups) {
    const section=document.createElement('section'); section.className='room-section';
    if(group === 'general') section.setAttribute('aria-label','General room settings');
    else {
      const heading=document.createElement('h3'); heading.id=`${group}-title`; heading.textContent=roomGroupLabels[group];
      section.setAttribute('aria-labelledby',heading.id); section.append(heading);
    }
    const grid=document.createElement('div'); grid.className='settings-grid'; section.append(grid);
    (group === 'general' ? general : following).append(section);
    for(const [key,field] of Object.entries(roomFields[group]) as [string,RoomField][]) {
      const card=document.createElement('div'),label=document.createElement('label'); card.className='setting-card';
      const id=`room-${group}-${key}`; label.htmlFor=id; label.textContent=field.label; card.append(label);
      const values=()=>read()[group] as Record<string,string|number>;
      const disabled=()=>group === 'weather' && (key === 'preset' && weatherDisabled(read()).preset || key === 'equalConditions' && weatherDisabled(read()).equalConditions || key === 'timeSpeed' && weatherDisabled(read()).timeSpeed);
      if(field.kind === 'select') {
        const select=document.createElement('select'); select.id=id;
        for(const option of field.options) select.add(new Option(option.label,option.id));
        const drivingReview=group === 'driving' && key === 'drivingLine';
        const presetReview=group === 'weather' && key === 'preset';
        const needsChoice=()=>drivingReview && needsDrivingLineReview() || presetReview && needsPresetWeatherReview() && read().weather.method === 'preset';
        if(drivingReview || presetReview) {
          const placeholder=new Option('Choose an option',''); placeholder.disabled=true;placeholder.hidden=true;select.add(placeholder);
          const note=document.createElement('p');note.className='field-hint';note.id=drivingReview ? 'driving-line-review' : 'preset-weather-review';
          note.textContent=drivingReview ? 'This older link uses Off/On. Choose No Limit or Prohibited before sharing.' : 'Random is no longer a preset. Choose a preset weather option or switch to Custom Weather before sharing.';
          select.setAttribute('aria-describedby',note.id);card.append(note);
          updates.push(()=>{note.hidden=!needsChoice();select.setAttribute('aria-invalid',String(needsChoice()));});
        }
        select.addEventListener('change',()=>{values()[key]=select.value;changed(group,key);sync();}); card.append(select);
        updates.push(()=>{select.value=needsChoice() ? '' : String(values()[key]); select.disabled=disabled();card.classList.toggle('inactive-setting',disabled());});
      } else {
        const input=document.createElement('input'),output=document.createElement('output'); input.type='range'; input.id=id;
        input.min=String(field.kind === 'range' ? field.min : 0); input.max=String(field.kind === 'range' ? field.max : field.values.length-1); input.step=String(field.kind === 'range' ? field.step : 1);
        output.setAttribute('for',id); output.className='slider-value';
        const paint=()=>{output.value=formatRoomValue(field,values()[key]);input.setAttribute('aria-valuetext',output.value);};
        input.addEventListener('input',()=>{values()[key]=field.kind === 'range' ? input.valueAsNumber : field.values[input.valueAsNumber];paint();changed(group,key);});
        card.append(output,input);
        updates.push(()=>{input.value=String(field.kind === 'range' ? values()[key] : field.values.indexOf(Number(values()[key])));input.disabled=disabled();card.classList.toggle('inactive-setting',disabled());paint();});
      }
      grid.append(card);
    }
    if(group === 'weather') {
      const custom=document.createElement('fieldset'); custom.className='custom-weather';
      const legend=document.createElement('legend'); legend.textContent='Custom Weather'; custom.append(legend);
      const hint=document.createElement('p'); hint.className='field-hint'; hint.textContent=`${CUSTOM_WEATHER_SLOTS} weather slots, from start to finish.`; custom.append(hint);
      const slots=document.createElement('div'); slots.className='weather-slots';custom.append(slots);grid.append(custom);
      for(let i=0;i<CUSTOM_WEATHER_SLOTS;i++) {
        const box=document.createElement('div'),label=document.createElement('label'),select=document.createElement('select');
        select.id=`weather-slot-${i+1}`;label.htmlFor=select.id;label.textContent=`Slot ${i+1}${i === 0 ? ' — Weather at Start' : ''}`;
        for(const option of weatherOptions) select.add(new Option(option.label,option.id));
        select.addEventListener('change',()=>{read().customWeather[i]=select.value;changed('weather','customWeather');});box.append(label,select);slots.append(box);
        updates.push(()=>{select.value=read().customWeather[i];});
      }
      updates.push(()=>{custom.disabled=weatherDisabled(read()).customWeather;custom.classList.toggle('inactive-setting',custom.disabled);});
    }
  }
  function sync() {updates.forEach(update=>update());}
  sync(); return {sync};
}
