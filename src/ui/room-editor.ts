import { CUSTOM_WEATHER_SLOTS, roomFields, roomGroupLabels, roomGroups, weatherDisabled, formatRoomValue, type RoomField, type RoomState, type RoomGroup } from '../domain/room.ts';
import { weatherOptions } from '../domain/weather.ts';
import { createSingleSelectionDialog } from './single-selection.ts';
import type { SearchOption } from './option-search.ts';
import { sliderControls } from './slider-controls.ts';
import { createTrackSelectionDialog } from './track-selection.ts';

export function mountRoom(general:HTMLElement,following:HTMLElement,read:()=>RoomState,changed:(group:RoomGroup,key:string)=>void,needsDrivingLineReview:()=>boolean=()=>false,needsPresetWeatherReview:()=>boolean=()=>false) {
  const updates:(()=>void)[]=[];
  const picker=createSingleSelectionDialog();
  const trackPicker=createTrackSelectionDialog();
  function choiceButton(id:string,title:string,options:readonly SearchOption[],selected:()=>string,commit:(id:string)=>void,disabled:()=>boolean,needsChoice:()=>boolean=()=>false):HTMLButtonElement {
    const button=document.createElement('button');button.id=id;button.type='button';button.className='multi-trigger single-choice-trigger';
    button.setAttribute('aria-haspopup','dialog');
    button.addEventListener('click',()=>{
      if(button.matches(':disabled')) return;
      if(id === 'room-track-trackId') {
        trackPicker.open({selected:selected(),commit:value=>{commit(value);sync();}});
        return;
      }
      picker.open({title,searchLabel:title === 'Track' ? 'Search tracks' : 'Search weather',options,
        selected:needsChoice() ? null : selected(),commit:value=>{commit(value);sync();}});
    });
    updates.push(()=>{
      const value=needsChoice() ? 'Choose an option' : options.find(option=>option.id===selected())?.label ?? 'Choose an option';
      button.textContent=value;button.setAttribute('aria-label',`${title}: ${value}`);button.disabled=disabled();
    });
    return button;
  }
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
        const drivingReview=group === 'driving' && key === 'drivingLine';
        const presetReview=group === 'weather' && key === 'preset';
        const needsChoice=()=>drivingReview && needsDrivingLineReview() || presetReview && needsPresetWeatherReview() && read().weather.method === 'preset';
        const searchable=group === 'track' && key === 'trackId' || presetReview;
        let control:HTMLButtonElement|HTMLSelectElement;
        if(searchable) {
          control=choiceButton(id,field.label,field.options,()=>String(values()[key]),value=>{values()[key]=value;changed(group,key);},disabled,needsChoice);
        } else {
          const select=document.createElement('select');select.id=id;
          for(const option of field.options) select.add(new Option(option.label,option.id));
          if(drivingReview) {
            const placeholder=new Option('Choose an option','');placeholder.disabled=true;placeholder.hidden=true;select.add(placeholder);
          }
          select.addEventListener('change',()=>{values()[key]=select.value;changed(group,key);sync();});
          updates.push(()=>{select.value=needsChoice() ? '' : String(values()[key]);select.disabled=disabled();});
          control=select;
        }
        if(drivingReview || presetReview) {
          const note=document.createElement('p');note.className='field-hint';note.id=drivingReview ? 'driving-line-review' : 'preset-weather-review';
          note.textContent=drivingReview ? 'This older link uses Off/On. Choose No Limit or Prohibited before sharing.' : 'Random is no longer a preset. Choose a preset weather option or switch to Custom Weather before sharing.';
          control.setAttribute('aria-describedby',note.id);card.append(note);
          updates.push(()=>{note.hidden=!needsChoice();control.setAttribute('aria-invalid',String(needsChoice()));});
        }
        updates.push(()=>{card.classList.toggle('inactive-setting',disabled());});
        card.append(control);
      } else {
        const input=document.createElement('input'),output=document.createElement('output'); input.type='range'; input.id=id;
        input.min=String(field.kind === 'range' ? field.min : 0); input.max=String(field.kind === 'range' ? field.max : field.values.length-1); input.step=String(field.kind === 'range' ? field.step : 1);
        output.setAttribute('for',id); output.className='slider-value';
        const paint=()=>{output.value=formatRoomValue(field,values()[key]);input.setAttribute('aria-valuetext',output.value);};
        input.addEventListener('input',()=>{values()[key]=field.kind === 'range' ? input.valueAsNumber : field.values[input.valueAsNumber];paint();changed(group,key);});
        const buttons=sliderControls(input,field.label);
        card.append(output,buttons.element);
        updates.push(()=>{input.value=String(field.kind === 'range' ? values()[key] : field.values.indexOf(Number(values()[key])));input.disabled=disabled();card.classList.toggle('inactive-setting',disabled());paint();buttons.sync();});
      }
      grid.append(card);
    }
    if(group === 'weather') {
      const custom=document.createElement('details'); custom.className='custom-weather'; custom.open=true;
      const summary=document.createElement('summary'); summary.textContent='Custom Weather'; custom.append(summary);
      const slots=document.createElement('fieldset'); slots.className='weather-slots';slots.setAttribute('aria-label','Custom Weather slots');custom.append(slots);grid.append(custom);
      for(let i=0;i<CUSTOM_WEATHER_SLOTS;i++) {
        const box=document.createElement('div'),label=document.createElement('label');
        const id=`weather-slot-${i+1}`, title=`Slot ${i+1}${i === 0 ? ' \u2014 Weather at Start' : ''}`;
        label.htmlFor=id;label.textContent=title;
        const button=choiceButton(id,title,weatherOptions,()=>read().customWeather[i],value=>{read().customWeather[i]=value;changed('weather','customWeather');},()=>weatherDisabled(read()).customWeather);
        box.append(label,button);slots.append(box);
      }
      updates.push(()=>{slots.disabled=weatherDisabled(read()).customWeather;});
    }
  }
  function sync() {updates.forEach(update=>update());}
  sync(); return {sync,close:()=>{picker.close();trackPicker.close();}};
}
