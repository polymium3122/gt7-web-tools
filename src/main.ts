import './styles.css';
import { createDefaultState } from './domain/defaults.ts';
import { allocations, basicCarTypes, basePp, ppRanges, themes } from './domain/catalogs.ts';
import { validateBasePp } from './domain/validation.ts';
import { createRoomShareUrl as createActiveShareUrl, decodeRoomSnapshot as decodeSnapshot, encodeRoomSnapshot as encodeActiveSnapshot, createRoomEditorState } from './sharing/room-codec.ts';
import { createRoomDefaults, validateRoom } from './domain/room.ts';
import { mountRoom } from './ui/room-editor.ts';
import { mountAdvanced } from './ui/advanced-editor.ts';
import { validateAdvanced } from './domain/advanced.ts';
import { yearUpperLimits } from './domain/catalogs.ts';
import { roomSettingsText as settingsText } from './sharing/room-text.ts';
import { copyText } from './sharing/clipboard.ts';
import { mountSavedSetups } from './ui/saved-setups.ts';

const state = createRoomEditorState();
const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('Application root is missing');

function options(items: readonly { id: string; label: string }[], selected: string): string {
  // Only trusted, checked-in catalog strings are used to construct this markup.
  return items.map(item => `<option value="${item.id}"${item.id === selected ? ' selected' : ''}>${item.label}</option>`).join('');
}

app.innerHTML = `
  <header class="masthead"><span class="wordmark">GT7 <span>/</span> LOBBY COMPANION</span><span class="edition">SHUFFLE RACE</span></header>
  <main>
    <nav class="page-back" aria-label="Page navigation"><a href="./">← Back to Home</a></nav>
    <div class="intro">
      <p class="eyebrow">YOUR NEXT GRID STARTS HERE</p>
      <h1>Leave the car to chance.<br><span>Set the rest.</span></h1>
      <p class="lede">Prepare your Gran Turismo 7 Shuffle Race settings in one place.</p>
    </div>
    <section id="settings" aria-labelledby="settings-title" tabindex="-1">
      <div class="section-heading"><h2 id="settings-title">Room Settings</h2><span id="configuration-status" class="section-note" role="status">Default configuration</span></div>
      <div id="load-error" class="load-error" hidden><p id="load-error-message" role="alert"></p><button id="open-defaults" type="button">Open Defaults</button></div>
      <p id="link-state" class="link-state" role="status"></p>
      <div id="saved-setups-host"></div>
      <form id="basic-form" novalidate>
        <fieldset id="editor-fields">
        <div id="general-fields"></div>
        <h3 class="shuffle-heading">Shuffle Race Settings</h3>
        <div class="settings-grid">
          <div class="setting-card method-card"><label for="creation-method">Car List Creation Method</label><select id="creation-method"><option value="basic">Basic Settings</option><option value="advanced">Advanced Settings</option><option value="theme">Select from Theme</option></select></div>
          <div class="setting-card car-list-placeholder"><p class="car-list-placeholder-title">Current Car List</p><p class="car-list-placeholder-note">Placeholder</p></div>
          <div class="setting-card" data-basic><label for="car-types">Car Types</label><select id="car-types">${options(basicCarTypes, state.basic.carTypes)}</select></div>
          <div class="setting-card pp-card" data-basic>
            <label for="base-pp">Base PP</label>
            <div class="pp-value"><input id="base-pp" type="number" min="100" max="1000" step="10" value="500" aria-describedby="pp-hint pp-error" /><span class="unit">PP</span></div>
            <div class="slider-controls">
              <button id="pp-decrease" type="button" aria-label="Decrease Base PP by 10">−</button>
              <input id="base-pp-slider" type="range" min="100" max="1000" step="10" value="500" aria-label="Base PP slider" aria-describedby="pp-hint" />
              <button id="pp-increase" type="button" aria-label="Increase Base PP by 10">+</button>
            </div>
            <p id="pp-hint" class="field-hint">100–1000 PP, in steps of 10.</p>
            <p id="pp-error" class="field-error" aria-live="polite"></p>
          </div>
          <div class="setting-card" data-basic><label for="pp-range">PP Range</label><select id="pp-range">${options(ppRanges, state.basic.ppRange)}</select></div>
          <div class="setting-card" id="theme-card" hidden><label for="theme">Theme</label><select id="theme">${options(themes, state.theme.theme)}</select></div>
          <div id="advanced-fields" class="advanced-fields" hidden></div>
          <div class="setting-card"><label for="allocation">Car Allocation Method</label><select id="allocation">${options(allocations, state.allocation)}</select></div>
        </div>
        <p id="advanced-error" class="field-error" role="alert"></p>
        <div class="form-actions"><button id="reset-basic" type="button" class="secondary-button">Reset Basic Settings</button><p id="reset-status" class="field-hint" role="status"></p></div>
        <div id="room-following"></div>
        <div class="form-actions"><button id="copy-link" type="button" class="primary-button">Copy Share Link</button><button id="copy-settings" type="button" class="secondary-button">Copy Settings</button><button id="save-setup" type="button">Save Setup</button><button id="reset-room" type="button" class="secondary-button">Reset Room Settings</button><p id="room-reset-status" class="field-hint" role="status"></p></div>
        </fieldset>
      </form>
      <p id="share-status" class="field-hint" role="status"></p>
      <div id="share-output" class="share-output" hidden><label for="share-url">Share link</label><textarea id="share-url" readonly rows="4" spellcheck="false"></textarea><p class="field-hint">This link is a snapshot. Later edits won’t change what it opens.</p></div>
      <p id="text-status" class="field-hint" role="status"></p>
      <div id="text-output" class="share-output" hidden><label for="settings-text">Settings text</label><textarea id="settings-text" readonly rows="10" spellcheck="false"></textarea><p class="field-hint">Paste this text into a message to share the current settings.</p></div>
      <p class="milestone-note">Save a named setup in this browser, or copy a link or readable settings text to share it. Unsaved edits stay in this page until you reload it.</p>
    </section>
    <dialog id="reset-dialog" aria-labelledby="reset-title" aria-describedby="reset-description">
      <h2 id="reset-title">Reset Basic Settings?</h2>
      <p id="reset-description">Restore the default car types, Base PP, PP range, and car allocation method.</p>
      <form method="dialog" class="dialog-actions"><button value="cancel" autofocus>Keep changes</button><button value="reset" class="primary-button">Reset settings</button></form>
    </dialog>
    <dialog id="room-reset-dialog" aria-labelledby="room-reset-title" aria-describedby="room-reset-description">
      <h2 id="room-reset-title">Reset Room Settings?</h2><p id="room-reset-description">Restore every room section and all Shuffle Race method drafts to defaults.</p>
      <form method="dialog" class="dialog-actions"><button value="cancel" autofocus>Keep changes</button><button value="reset" class="primary-button">Reset room</button></form>
    </dialog>
  </main>
  <footer><span>An unofficial community tool for Gran Turismo 7.</span><span>Shuffle Race Settings</span></footer>
`;

function get<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element: ${id}`);
  return element as T;
}

const ppInput = get<HTMLInputElement>('base-pp');
const slider = get<HTMLInputElement>('base-pp-slider');
const decrease = get<HTMLButtonElement>('pp-decrease');
const increase = get<HTMLButtonElement>('pp-increase');
const carTypes = get<HTMLSelectElement>('car-types');
const ppRange = get<HTMLSelectElement>('pp-range');
const allocation = get<HTMLSelectElement>('allocation');
const method = get<HTMLSelectElement>('creation-method');
const theme = get<HTMLSelectElement>('theme');
const dialog = get<HTMLDialogElement>('reset-dialog');
const roomDialog = get<HTMLDialogElement>('room-reset-dialog');
let linkedSnapshot: string | null = null;
let loadFailed = false;
let needsDrivingLineReview = false;
let needsPresetWeatherReview = false;
let copying = false;
let exportedText: string | null = null;
const advancedEditor = mountAdvanced(get('advanced-fields'), () => state.advanced, () => {
  get('reset-status').textContent = '';
  updateStatus();
});

const roomEditor = mountRoom(get('general-fields'), get('room-following'), () => state.room, (group, key) => {
  if (group === 'driving' && key === 'drivingLine') needsDrivingLineReview = false;
  if (group === 'weather' && key === 'preset') needsPresetWeatherReview = false;
  get('room-reset-status').textContent = '';
  updateStatus();
}, () => needsDrivingLineReview, () => needsPresetWeatherReview);

const savedSetups = mountSavedSetups(get('saved-setups-host'),{
  snapshot:() => {
    if (loadFailed || activeError()) throw new Error('Resolve the settings errors before saving.');
    return encodeActiveSnapshot(state);
  },
  load:(snapshot,name) => {
    const url = new URL(location.href); url.hash = snapshot;
    history.replaceState(null,'',url); loadFromLocation();
    get('share-status').textContent = `Saved setup “${name}” loaded.`;
  },
});

function modeLabel(): string {
  return state.method === 'advanced' ? 'Advanced' : state.method === 'theme' ? 'Theme' : 'Basic';
}

function activeError(): string | null {
  if (needsDrivingLineReview) return 'Choose Driving Line Assistance before sharing.';
  if (needsPresetWeatherReview && state.room.weather.method === 'preset') return 'Choose Preset Weather before sharing.';
  const shuffleError = state.method === 'advanced' ? validateAdvanced(state.advanced, yearUpperLimits).join(' ') || null
    : state.method === 'basic' ? validateBasePp(ppInput.valueAsNumber) : null;
  return shuffleError ?? (validateRoom(state.room).join(' ') || null);
}

function syncMethod(): void {
  method.value = state.method;
  document.querySelectorAll<HTMLElement>('[data-basic]').forEach(card => {
    card.hidden = state.method !== 'basic';
    card.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLButtonElement>('input, select, button')
      .forEach(control => { control.disabled = state.method !== 'basic'; });
  });
  get('theme-card').hidden = state.method !== 'theme';
  theme.disabled = state.method !== 'theme';
  get('advanced-fields').hidden = state.method !== 'advanced';
  const label = `${modeLabel()} Settings`;
  get('reset-basic').textContent = `Reset ${label}`;
  get('reset-title').textContent = `Reset ${label}?`;
  get('reset-description').textContent = `Restore default ${modeLabel()} settings and car allocation. Other method drafts will be kept.`;
  updateStatus();
}
method.addEventListener('change', () => {
  if (method.value !== 'basic' && method.value !== 'theme' && method.value !== 'advanced') return;
  state.method = method.value;
  get('reset-status').textContent = '';
  syncMethod();
});
theme.addEventListener('change', () => {
  const option = themes.find(item => item.id === theme.value);
  if (option) state.theme.theme = option.id;
  get('reset-status').textContent = '';
  updateStatus();
});

function updateStatus(): void {
  const error = activeError();
  const defaults = createDefaultState();
  const modified = state.method !== defaults.method || JSON.stringify(state.basic) !== JSON.stringify(defaults.basic) || state.allocation !== defaults.allocation || JSON.stringify(state.room) !== JSON.stringify(createRoomDefaults());
  get('advanced-error').textContent = state.method === 'advanced' ? error ?? '' : '';
  get('configuration-status').textContent = needsDrivingLineReview ? 'Review Driving Line Assistance' : needsPresetWeatherReview && state.room.weather.method === 'preset' ? 'Review Preset Weather' : error ? state.method === 'advanced' ? 'Check Advanced Settings' : 'Check Base PP' : modified ? 'Modified configuration' : 'Default configuration';
  decrease.disabled = state.method !== 'basic' || error !== null || state.basic.basePp <= basePp.min;
  increase.disabled = state.method !== 'basic' || error !== null || state.basic.basePp >= basePp.max;
  get<HTMLButtonElement>('copy-link').disabled = error !== null || loadFailed || copying;
  get<HTMLButtonElement>('copy-settings').disabled = error !== null || loadFailed || copying;
  savedSetups.sync(error === null && !loadFailed);
  const matchesLink = !error && linkedSnapshot === encodeActiveSnapshot(state);
  get('link-state').textContent = loadFailed ? '' : linkedSnapshot
    ? matchesLink ? 'These settings match the current link.' : 'Changes are not in the current link. Copy a new link to share them.'
    : '';
  if (loadFailed || error || (exportedText !== null && exportedText !== currentText())) clearTextOutput();
  if (!matchesLink) {
    get('share-output').hidden = true;
    get<HTMLTextAreaElement>('share-url').value = '';
    get('share-status').textContent = '';
  }
}

function clearTextOutput(): void {
  exportedText = null;
  get('text-output').hidden = true;
  get<HTMLTextAreaElement>('settings-text').value = '';
  get('text-status').textContent = '';
}

function currentText(): string {
  const matches = linkedSnapshot === encodeActiveSnapshot(state);
  return settingsText(state, matches ? location.href : undefined);
}

function setPp(value: number): void {
  ppInput.value = String(value);
  slider.value = String(value);
  state.basic.basePp = value;
  ppInput.removeAttribute('aria-invalid');
  get('pp-error').textContent = '';
  updateStatus();
}

ppInput.addEventListener('input', () => {
  get('reset-status').textContent = '';
  const error = validateBasePp(ppInput.valueAsNumber);
  get('pp-error').textContent = error ?? '';
  if (error) ppInput.setAttribute('aria-invalid', 'true');
  else {
    ppInput.removeAttribute('aria-invalid');
    state.basic.basePp = ppInput.valueAsNumber;
    slider.value = ppInput.value;
  }
  // Invalid typed drafts remain visible; do not silently round or clamp them.
  updateStatus();
});
slider.addEventListener('input', () => { get('reset-status').textContent = ''; setPp(slider.valueAsNumber); });
decrease.addEventListener('click', () => { get('reset-status').textContent = ''; setPp(state.basic.basePp - basePp.step); });
increase.addEventListener('click', () => { get('reset-status').textContent = ''; setPp(state.basic.basePp + basePp.step); });

carTypes.addEventListener('change', () => {
  const option = basicCarTypes.find(option => option.id === carTypes.value);
  if (option) state.basic.carTypes = option.id;
  get('reset-status').textContent = '';
  updateStatus();
});
ppRange.addEventListener('change', () => {
  const option = ppRanges.find(option => option.id === ppRange.value);
  if (option) state.basic.ppRange = option.id;
  get('reset-status').textContent = '';
  updateStatus();
});
allocation.addEventListener('change', () => {
  const option = allocations.find(option => option.id === allocation.value);
  if (option) state.allocation = option.id;
  get('reset-status').textContent = '';
  updateStatus();
});

// Enter in the number input must not reload the page and discard the draft.
get<HTMLFormElement>('basic-form').addEventListener('submit', event => event.preventDefault());
get('reset-basic').addEventListener('click', () => { dialog.returnValue = ''; dialog.showModal(); });
dialog.addEventListener('close', () => {
  if (dialog.returnValue !== 'reset') return;
  const defaults = createDefaultState();
  if (state.method === 'basic') state.basic = defaults.basic;
  else if (state.method === 'theme') state.theme = defaults.theme;
  else state.advanced = defaults.advanced;
  state.allocation = defaults.allocation;
  clearLink();
  carTypes.value = state.basic.carTypes;
  ppRange.value = state.basic.ppRange;
  allocation.value = state.allocation;
  theme.value = state.theme.theme;
  if (state.method === 'basic') setPp(state.basic.basePp);
  advancedEditor.sync();
  syncMethod();
  get('reset-status').textContent = `${modeLabel()} Settings restored to defaults.`;
});

function clearLink(): void {
  const url = new URL(location.href);
  url.hash = '';
  history.replaceState(null, '', url.href);
  linkedSnapshot = null;
}

function loadFromLocation(): void {
  savedSetups.close();
  if (dialog.open) dialog.close('cancel');
  if (roomDialog.open) roomDialog.close('cancel');
  advancedEditor.close();
  roomEditor.close();
  clearTextOutput();
  get('load-error').hidden = true;
  get('share-output').hidden = true;
  get('share-status').textContent = '';
  get('reset-status').textContent = '';
  get('room-reset-status').textContent = '';
  loadFailed = false;
  needsDrivingLineReview = false;
  needsPresetWeatherReview = false;
  linkedSnapshot = null;
  const defaults = createDefaultState();
  state.method = defaults.method;
  state.basic = defaults.basic;
  state.theme = defaults.theme;
  state.advanced = defaults.advanced;
  state.room = createRoomDefaults();
  state.allocation = defaults.allocation;
  try {
    const loaded = decodeSnapshot(location.hash);
    if (loaded) {
      const snapshot = loaded.shuffle;
      state.room = loaded.room;
      needsDrivingLineReview = loaded.needsDrivingLineReview;
      needsPresetWeatherReview = loaded.needsPresetWeatherReview;
      state.method = snapshot.method;
      if (snapshot.method === 'basic') state.basic = snapshot.settings;
      else if (snapshot.method === 'theme') state.theme = snapshot.settings;
      else state.advanced = snapshot.settings;
      state.allocation = snapshot.allocation;
      linkedSnapshot = needsDrivingLineReview || needsPresetWeatherReview ? null : encodeActiveSnapshot(state);
      get('share-status').textContent = loaded.expandedCustomWeather ? 'Shared room settings loaded. Six weather slots were expanded to ten by repeating the final choice.' : loaded.scope === 'room' ? 'Shared room settings loaded.' : 'Shared Shuffle Race Settings loaded. Other room settings use defaults.';
    }
  } catch (error) {
    loadFailed = true;
    get('load-error').hidden = false;
    get('load-error-message').textContent = error instanceof Error ? error.message : 'Unable to load this settings link.';
  }
  get<HTMLFieldSetElement>('editor-fields').disabled = loadFailed;
  carTypes.value = state.basic.carTypes;
  ppRange.value = state.basic.ppRange;
  allocation.value = state.allocation;
  theme.value = state.theme.theme;
  advancedEditor.sync();
  roomEditor.sync();
  setPp(state.basic.basePp);
  syncMethod();
  if (loadFailed) get('configuration-status').textContent = 'Settings link could not be loaded';
}

get('reset-room').addEventListener('click', () => { roomDialog.returnValue = ''; roomDialog.showModal(); });
roomDialog.addEventListener('close', () => {
  if (roomDialog.returnValue !== 'reset') return;
  clearLink();
  loadFromLocation();
  get('room-reset-status').textContent = 'All room settings restored to defaults.';
});

get('open-defaults').addEventListener('click', () => {
  clearLink();
  loadFromLocation();
  carTypes.focus();
});

get('copy-link').addEventListener('click', async () => {
  if (loadFailed || copying || activeError()) return;
  copying = true;
  let shareUrl: string;
  try {
    shareUrl = createActiveShareUrl(location.href, state);
    history.replaceState(null, '', shareUrl);
  } catch (error) {
    copying = false;
    get('share-status').textContent = error instanceof Error ? error.message : 'Unable to create a share link.';
    return;
  }
  const snapshot = encodeActiveSnapshot(state);
  linkedSnapshot = snapshot;
  updateStatus();
  const copied = await copyText(shareUrl, navigator.clipboard);
  copying = false;
  updateStatus();
  // A user may edit or navigate while the clipboard request is pending.
  if (loadFailed || linkedSnapshot !== snapshot || activeError() ||
      encodeActiveSnapshot(state) !== snapshot) return;
  get<HTMLTextAreaElement>('share-url').value = shareUrl;
  get('share-output').hidden = false;
  get('share-status').textContent = copied ? 'Snapshot link copied.' : 'Automatic copying was unavailable. Select and copy the link below.';
  if (!copied) {
    get<HTMLTextAreaElement>('share-url').focus();
    get<HTMLTextAreaElement>('share-url').select();
  }
});

get('copy-settings').addEventListener('click', async () => {
  if (loadFailed || copying || activeError()) return;
  const text = currentText();
  copying = true;
  updateStatus();
  const copied = await copyText(text, navigator.clipboard);
  copying = false;
  updateStatus();
  // Settings or their matching link can change while clipboard permission is pending.
  if (loadFailed || activeError() || text !== currentText()) return;
  exportedText = text;
  get<HTMLTextAreaElement>('settings-text').value = text;
  get('text-output').hidden = false;
  get('text-status').textContent = copied ? 'Settings text copied.' : 'Automatic copying was unavailable. Select and copy the settings text below.';
  if (!copied) {
    get<HTMLTextAreaElement>('settings-text').focus();
    get<HTMLTextAreaElement>('settings-text').select();
  }
});

// The accessibility shortcut must not replace a snapshot fragment or reset edits.
document.querySelector<HTMLAnchorElement>('.skip-link')?.addEventListener('click', event => {
  event.preventDefault();
  get('settings').focus();
  get('settings').scrollIntoView({ block: 'start' });
});
window.addEventListener('hashchange', loadFromLocation);
loadFromLocation();
