import './styles.css';
import { createDefaultState } from './domain/defaults.ts';
import { allocations, basicCarTypes, basePp, ppRanges } from './domain/catalogs.ts';
import { validateBasePp } from './domain/validation.ts';
import { createShareUrl, decodeSnapshot, encodeSnapshot } from './sharing/codec.ts';
import { copyText } from './sharing/clipboard.ts';

const state = createDefaultState();
const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('Application root is missing');

function options(items: readonly { id: string; label: string }[], selected: string): string {
  // Only trusted, checked-in catalog strings are used to construct this markup.
  return items.map(item => `<option value="${item.id}"${item.id === selected ? ' selected' : ''}>${item.label}</option>`).join('');
}

app.innerHTML = `
  <header class="masthead"><span class="wordmark">GT7 <span>/</span> LOBBY COMPANION</span><span class="edition">SHUFFLE RACE</span></header>
  <main>
    <div class="intro">
      <p class="eyebrow">YOUR NEXT GRID STARTS HERE</p>
      <h1>Leave the car to chance.<br><span>Set the rest.</span></h1>
      <p class="lede">Prepare your Gran Turismo 7 Shuffle Race settings in one place.</p>
    </div>
    <section id="settings" aria-labelledby="settings-title" tabindex="-1">
      <div class="section-heading"><h2 id="settings-title">Shuffle Race Settings</h2><span id="configuration-status" class="section-note" role="status">Default configuration</span></div>
      <div id="load-error" class="load-error" hidden><p id="load-error-message" role="alert"></p><button id="open-defaults" type="button">Open Defaults</button></div>
      <p id="link-state" class="link-state" role="status"></p>
      <form id="basic-form" novalidate>
        <fieldset id="editor-fields">
        <div class="settings-grid">
          <div class="setting-card method-card"><span class="setting-label">Car List Creation Method</span><strong>Basic Settings</strong><span class="method-note">Advanced and Theme modes will follow.</span></div>
          <div class="setting-card"><label for="car-types">Car Types</label><select id="car-types">${options(basicCarTypes, state.basic.carTypes)}</select></div>
          <div class="setting-card pp-card">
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
          <div class="setting-card"><label for="pp-range">PP Range</label><select id="pp-range">${options(ppRanges, state.basic.ppRange)}</select></div>
          <div class="setting-card"><label for="allocation">Car Allocation Method</label><select id="allocation">${options(allocations, state.allocation)}</select></div>
        </div>
        <div class="form-actions"><button id="copy-link" type="button" class="primary-button">Copy Share Link</button><button id="reset-basic" type="button" class="secondary-button">Reset Basic Settings</button><p id="reset-status" class="field-hint" role="status"></p></div>
        </fieldset>
      </form>
      <p id="share-status" class="field-hint" role="status"></p>
      <div id="share-output" class="share-output" hidden><label for="share-url">Share link</label><textarea id="share-url" readonly rows="4" spellcheck="false"></textarea><p class="field-hint">This link is a snapshot. Later edits won’t change what it opens.</p></div>
      <p class="milestone-note">Copy a link to keep or share these settings. Other edits stay in this page until you reload it.</p>
    </section>
    <dialog id="reset-dialog" aria-labelledby="reset-title" aria-describedby="reset-description">
      <h2 id="reset-title">Reset Basic Settings?</h2>
      <p id="reset-description">Restore the default car types, Base PP, PP range, and car allocation method.</p>
      <form method="dialog" class="dialog-actions"><button value="cancel" autofocus>Keep changes</button><button value="reset" class="primary-button">Reset settings</button></form>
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
const dialog = get<HTMLDialogElement>('reset-dialog');
let linkedSnapshot: string | null = null;
let loadFailed = false;
let copying = false;

function updateStatus(): void {
  const error = validateBasePp(ppInput.valueAsNumber);
  const defaults = createDefaultState();
  const modified = JSON.stringify(state.basic) !== JSON.stringify(defaults.basic) || state.allocation !== defaults.allocation;
  get('configuration-status').textContent = error ? 'Check Base PP' : modified ? 'Modified configuration' : 'Default configuration';
  decrease.disabled = error !== null || state.basic.basePp <= basePp.min;
  increase.disabled = error !== null || state.basic.basePp >= basePp.max;
  get<HTMLButtonElement>('copy-link').disabled = error !== null || loadFailed || copying;
  const matchesLink = !error && linkedSnapshot === encodeSnapshot(state.basic, state.allocation);
  get('link-state').textContent = loadFailed ? '' : linkedSnapshot
    ? matchesLink ? 'These settings match the current link.' : 'Changes are not in the current link. Copy a new link to share them.'
    : '';
  if (!matchesLink) {
    get('share-output').hidden = true;
    get<HTMLTextAreaElement>('share-url').value = '';
    get('share-status').textContent = '';
  }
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
  state.basic = defaults.basic;
  state.allocation = defaults.allocation;
  clearLink();
  carTypes.value = state.basic.carTypes;
  ppRange.value = state.basic.ppRange;
  allocation.value = state.allocation;
  setPp(state.basic.basePp);
  get('reset-status').textContent = 'Basic Settings restored to defaults.';
});

function clearLink(): void {
  const url = new URL(location.href);
  url.hash = '';
  history.replaceState(null, '', url.href);
  linkedSnapshot = null;
}

function loadFromLocation(): void {
  if (dialog.open) dialog.close('cancel');
  get('load-error').hidden = true;
  get('share-output').hidden = true;
  get('share-status').textContent = '';
  get('reset-status').textContent = '';
  loadFailed = false;
  linkedSnapshot = null;
  const defaults = createDefaultState();
  state.basic = defaults.basic;
  state.allocation = defaults.allocation;
  try {
    const snapshot = decodeSnapshot(location.hash);
    if (snapshot) {
      state.basic = snapshot.settings;
      state.allocation = snapshot.allocation;
      linkedSnapshot = encodeSnapshot(state.basic, state.allocation);
      get('share-status').textContent = 'Shared Basic Settings loaded.';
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
  setPp(state.basic.basePp);
  if (loadFailed) get('configuration-status').textContent = 'Settings link could not be loaded';
}

get('open-defaults').addEventListener('click', () => {
  clearLink();
  loadFromLocation();
  carTypes.focus();
});

get('copy-link').addEventListener('click', async () => {
  if (loadFailed || copying || validateBasePp(ppInput.valueAsNumber)) return;
  copying = true;
  let shareUrl: string;
  try {
    shareUrl = createShareUrl(location.href, state.basic, state.allocation);
    history.replaceState(null, '', shareUrl);
  } catch (error) {
    copying = false;
    get('share-status').textContent = error instanceof Error ? error.message : 'Unable to create a share link.';
    return;
  }
  const snapshot = encodeSnapshot(state.basic, state.allocation);
  linkedSnapshot = snapshot;
  updateStatus();
  const copied = await copyText(shareUrl, navigator.clipboard);
  copying = false;
  updateStatus();
  // A user may edit or navigate while the clipboard request is pending.
  if (loadFailed || linkedSnapshot !== snapshot || validateBasePp(ppInput.valueAsNumber) ||
      encodeSnapshot(state.basic, state.allocation) !== snapshot) return;
  get<HTMLTextAreaElement>('share-url').value = shareUrl;
  get('share-output').hidden = false;
  get('share-status').textContent = copied ? 'Snapshot link copied.' : 'Automatic copying was unavailable. Select and copy the link below.';
  if (!copied) {
    get<HTMLTextAreaElement>('share-url').focus();
    get<HTMLTextAreaElement>('share-url').select();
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
