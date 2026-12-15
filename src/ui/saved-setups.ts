import { createSavedSetupStore, savedSetupsKey, SETUP_NAME_LIMIT, type SavedSetup } from '../storage/saved-setups.ts';

type Actions = { snapshot: () => string; load: (snapshot: string, name: string) => void };
type Editing = { mode: 'save' | 'replace' | 'rename' | 'delete' | 'load'; target?: SavedSetup; snapshot?: string };
export function mountSavedSetups(host: HTMLElement, actions: Actions) {
  const key = savedSetupsKey(location.href);
  const store = createSavedSetupStore(() => window.localStorage,key);
  host.innerHTML = `
    <section class="saved-setups" aria-labelledby="saved-setups-title">
      <div class="saved-setups-heading"><h3 id="saved-setups-title">Saved Setups</h3><button type="button" id="save-current-setup">Save Current Setup</button></div>
      <p class="field-hint">Saved in this browser on this device. Clearing site data removes these saves. Save again to keep later edits.</p>
      <p id="saved-setups-status" class="field-hint" role="status"></p>
      <p id="saved-setups-error" class="field-error" role="alert"></p>
      <button type="button" id="saved-setups-retry" hidden>Retry storage</button>
      <ul class="saved-setups-list" aria-label="Saved setups"></ul>
      <p id="saved-setups-empty" class="field-hint">No saved setups yet.</p>
    </section>`;
  const save = host.querySelector<HTMLButtonElement>('#save-current-setup')!;
  const list = host.querySelector<HTMLUListElement>('ul')!;
  const status = host.querySelector<HTMLParagraphElement>('#saved-setups-status')!;
  const error = host.querySelector<HTMLParagraphElement>('#saved-setups-error')!;
  const empty = host.querySelector<HTMLParagraphElement>('#saved-setups-empty')!;
  const retry = host.querySelector<HTMLButtonElement>('#saved-setups-retry')!;
  const dialog = document.createElement('dialog'); dialog.className = 'saved-setup-dialog';
  dialog.setAttribute('aria-labelledby','saved-setup-dialog-title');
  dialog.setAttribute('aria-describedby','saved-setup-dialog-description');
  dialog.innerHTML = `<h2 id="saved-setup-dialog-title"></h2><p id="saved-setup-dialog-description"></p>
    <form novalidate><div id="saved-setup-name-field"><label for="saved-setup-name">Setup name</label><input id="saved-setup-name" type="text" maxlength="${SETUP_NAME_LIMIT}" autocomplete="off" aria-describedby="saved-setup-dialog-error"></div>
    <p id="saved-setup-dialog-error" class="field-error" role="alert"></p>
    <div class="dialog-actions"><button type="button" id="saved-setup-cancel">Cancel</button><button type="submit" class="primary-button" id="saved-setup-confirm"></button></div></form>`;
  document.body.append(dialog);
  const title = dialog.querySelector<HTMLHeadingElement>('h2')!;
  const description = dialog.querySelector<HTMLParagraphElement>('#saved-setup-dialog-description')!;
  const nameField = dialog.querySelector<HTMLDivElement>('#saved-setup-name-field')!;
  const name = dialog.querySelector<HTMLInputElement>('input')!;
  const dialogError = dialog.querySelector<HTMLParagraphElement>('#saved-setup-dialog-error')!;
  const cancel = dialog.querySelector<HTMLButtonElement>('#saved-setup-cancel')!;
  const confirm = dialog.querySelector<HTMLButtonElement>('#saved-setup-confirm')!;
  let editing: Editing | null = null;
  let canSave = false, storageFailed = false, suggestedName = '';
  const extraSave = document.getElementById('save-setup') as HTMLButtonElement | null;
  function sync(enabled: boolean) {
    canSave = enabled; save.disabled = !canSave || storageFailed;
    if (extraSave) extraSave.disabled = save.disabled;
  }
  function render() {
    list.replaceChildren();
    try {
      const setups = store.read();
      storageFailed = false; error.textContent = ''; retry.hidden = true; empty.hidden = setups.length > 0;
      for (const item of setups) {
        const row = document.createElement('li'); row.className = 'saved-setup-row';
        const info = document.createElement('div'), label = document.createElement('strong'), time = document.createElement('span');
        label.textContent = item.name; time.className = 'field-hint'; time.textContent = `Saved ${new Date(item.updatedAt).toLocaleString()}`;
        info.append(label,time);
        const buttons = document.createElement('div'); buttons.className = 'saved-setup-actions';
        for (const [mode,text] of [['load','Load'],['rename','Rename'],['delete','Delete']] as const) {
          const button = document.createElement('button'); button.type = 'button'; button.textContent = text;
          button.setAttribute('aria-label',`${text} saved setup: ${item.name}`);
          button.addEventListener('click',() => open({mode,target:item})); buttons.append(button);
        }
        row.append(info,buttons); list.append(row);
      }
    } catch (failure) {
      storageFailed = true; error.textContent = message(failure); retry.hidden = false; empty.hidden = true;
    }
    sync(canSave);
  }
  function message(failure: unknown) { return failure instanceof Error ? failure.message : 'Could not access saved setups.'; }
  function paintDialog() {
    if (!editing) return;
    const {mode,target} = editing;
    nameField.hidden = mode !== 'save' && mode !== 'rename';
    const titles = {save:'Save Setup',rename:'Rename Saved Setup',replace:'Replace Saved Setup?',delete:'Delete Saved Setup?',load:'Load Saved Setup?'};
    const labels = {save:'Save',rename:'Rename',replace:'Replace setup',delete:'Delete setup',load:'Load setup'};
    title.textContent = titles[mode]; confirm.textContent = labels[mode];
    description.textContent = mode === 'save' ? 'Save the active room configuration with a name. Hidden method drafts are not included.'
      : mode === 'rename' ? `Choose a new name for “${target!.name}”.`
      : mode === 'load' ? `Load “${target!.name}”? This replaces the current editor settings.`
      : mode === 'delete' ? `Delete “${target!.name}” from this browser? The current editor settings will stay as they are.`
      : `Replace “${target!.name}” with the configuration you are saving?`;
  }
  function open(request: Editing) {
    editing = request; dialogError.textContent = ''; name.removeAttribute('aria-invalid');
    name.value = request.mode === 'rename' ? request.target!.name : suggestedName;
    paintDialog(); dialog.showModal();
    if (request.mode === 'save' || request.mode === 'rename') { name.focus(); name.select(); }
    else cancel.focus();
  }
  function openSave() {
    if (save.disabled) return;
    try { open({mode:'save',snapshot:actions.snapshot()}); }
    catch (failure) { error.textContent = message(failure); }
  }
  save.addEventListener('click',openSave); extraSave?.addEventListener('click',openSave);
  retry.addEventListener('click',render);
  cancel.addEventListener('click',() => dialog.close('cancel'));
  dialog.addEventListener('close',() => { editing = null; });
  dialog.querySelector('form')!.addEventListener('submit',event => {
    event.preventDefault(); if (!editing) return;
    try {
      const request = editing;
      if (request.mode === 'save') {
        const existing = store.read().find(item => item.name.toLocaleLowerCase() === name.value.trim().normalize('NFC').toLocaleLowerCase());
        if (existing) { editing = {...request,mode:'replace',target:existing}; dialogError.textContent = ''; paintDialog(); cancel.focus(); return; }
      }
      if (request.mode === 'save' || request.mode === 'replace') {
        const saved = store.save(name.value,request.snapshot!,request.mode === 'replace' ? request.target : undefined);
        suggestedName = saved.name; status.textContent = `Saved “${saved.name}”.`;
      } else if (request.mode === 'rename') {
        const renamed = store.rename(request.target!,name.value); suggestedName = renamed.name; status.textContent = `Renamed to “${renamed.name}”.`;
      } else if (request.mode === 'delete') {
        store.remove(request.target!); status.textContent = `Deleted “${request.target!.name}”.`;
      } else {
        const loaded = store.load(request.target!.id); suggestedName = loaded.name;
        dialog.close('load'); actions.load(loaded.snapshot,loaded.name); status.textContent = `Loaded “${loaded.name}”.`; return;
      }
      dialog.close('saved'); render(); save.focus();
    } catch (failure) {
      dialogError.textContent = message(failure);
      if (!nameField.hidden) name.setAttribute('aria-invalid','true');
    }
  });
  name.addEventListener('input',() => { dialogError.textContent = ''; name.removeAttribute('aria-invalid'); });
  window.addEventListener('storage',event => { if (event.key === key || event.key === null) render(); });
  render();
  return {sync,close:() => { editing = null; if (dialog.open) dialog.close('cancel'); }};
}
