import { createSavedSetupStore, savedSetupsKey, type SavedSetup } from '../storage/saved-setups.ts';
export const configurationStore = () => createSavedSetupStore(()=>window.localStorage,savedSetupsKey(location.href));
export function configurationUrl(id: string) { const url = new URL('./settings.html',location.href); url.searchParams.set('configuration',id); return url.href; }
export function suggestedCopyName(name: string, items: SavedSetup[]) {
  let index = 1, candidate: string;
  do { const suffix = index === 1 ? ' – Copy' : ` – Copy ${index}`; candidate = name.slice(0,80-suffix.length)+suffix; index++; }
  while (items.some(item=>item.name.toLocaleLowerCase() === candidate.toLocaleLowerCase()));
  return candidate;
}
export function nameDialog(title: string, initial: string, submit: (name: string)=>void) {
  const dialog = document.createElement('dialog'); dialog.className='saved-setup-dialog';
  dialog.setAttribute('aria-labelledby','configuration-dialog-title');
  dialog.innerHTML=`<h2 id="configuration-dialog-title"></h2><form novalidate><label for="configuration-name-input">Configuration name</label><input id="configuration-name-input" maxlength="80" autocomplete="off"><p class="field-error" role="alert"></p><div class="dialog-actions"><button type="button">Cancel</button><button type="submit" class="primary-button">Confirm</button></div></form>`;
  dialog.querySelector('h2')!.textContent=title;
  const input=dialog.querySelector('input')!; input.value=initial;
  input.addEventListener('input',()=>{input.removeAttribute('aria-invalid');dialog.querySelector('p')!.textContent='';});
  dialog.querySelector('button')!.onclick=()=>dialog.close();
  dialog.querySelector('form')!.onsubmit=event=>{ event.preventDefault(); try {submit(input.value);dialog.close();} catch(error) {dialog.querySelector('p')!.textContent=error instanceof Error?error.message:'Could not save configuration.';input.setAttribute('aria-invalid','true');} };
  dialog.onclose=()=>dialog.remove(); document.body.append(dialog);dialog.showModal();input.focus();input.select();
}
