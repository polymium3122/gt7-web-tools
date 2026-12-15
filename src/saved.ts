import './styles.css';
import { configurationStore, configurationUrl, suggestedCopyName, nameDialog } from './ui/configurations.ts';
const app=document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML=`<header class="masthead"><span class="wordmark">GT7 <span>/</span> LOBBY COMPANION</span><span class="edition">SAVED CONFIGURATIONS</span></header><main id="saved" tabindex="-1"><nav class="page-back"><a href="./">← Back to Home</a></nav><div class="intro"><h1>Saved Room Configurations</h1><p class="lede">Your room configurations, ready for the next race.</p></div><p class="field-hint">Saved in this browser on this device. Clearing site data removes these configurations.</p><a href="./settings.html">Create a new configuration →</a><p id="library-status" role="status"></p><p id="library-error" class="field-error" role="alert"></p><button id="library-refresh" type="button">Refresh</button><ul class="saved-setups-list" aria-label="Saved room configurations"></ul></main><footer>An unofficial community tool for Gran Turismo 7.</footer>`;
const store=configurationStore(), list=app.querySelector('ul')!, error=app.querySelector('#library-error')!;
function render() {
 list.replaceChildren();error.textContent='';
 try {
 const items=store.read();
 if(!items.length) {const empty=document.createElement('li');empty.textContent='No saved room configurations yet.';list.append(empty);}
 for(const item of items) {
 const row=document.createElement('li');row.className='saved-setup-row';
 const info=document.createElement('div'), title=document.createElement('strong'), time=document.createElement('span');title.textContent=item.name;time.className='field-hint';time.textContent=`Saved ${new Date(item.updatedAt).toLocaleString()}`;info.append(title,time);
 const actions=document.createElement('div');actions.className='saved-setup-actions';const open=document.createElement('a');open.className='button-link';open.href=configurationUrl(item.id);open.textContent='Open';actions.append(open);
 for(const mode of ['Rename','Duplicate','Delete'] as const) {
 const button=document.createElement('button');button.textContent=mode;button.setAttribute('aria-label',`${mode}: ${item.name}`);
 button.onclick=()=>{try {
 if(mode==='Delete') { const dialog=document.createElement('dialog');dialog.setAttribute('aria-label','Delete Configuration?');const text=document.createElement('p');text.textContent=`Delete “${item.name}” from this browser?`;const cancel=document.createElement('button');cancel.textContent='Cancel';cancel.onclick=()=>dialog.close();const remove=document.createElement('button');remove.textContent='Delete';remove.onclick=()=>{try{store.remove(item);dialog.close();render();}catch(e){text.textContent=e instanceof Error?e.message:'Could not delete.';}};const dialogActions=document.createElement('div');dialogActions.className='dialog-actions';dialogActions.append(cancel,remove);dialog.append(text,dialogActions);dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();cancel.focus(); }
 else if(mode==='Rename') nameDialog('Rename Configuration',item.name,name=>{store.rename(item,name);render();});
 else {const source=store.load(item.id);nameDialog('Duplicate Configuration',suggestedCopyName(item.name,store.read()),name=>{const copy=store.save(name,source.snapshot);location.assign(configurationUrl(copy.id));});}
 }catch(e){error.textContent=e instanceof Error?e.message:'Could not access configuration.';}};
 actions.append(button);
 }
 row.append(info,actions);list.append(row);
 }
 }catch(e){error.textContent=e instanceof Error?e.message:'Could not read configurations.';}
}
app.querySelector('#library-refresh')!.addEventListener('click',render);window.addEventListener('storage',render);render();
