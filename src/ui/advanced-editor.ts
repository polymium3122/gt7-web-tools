import { categories, tireTypes, tireCompounds, ppLimits, yearLowerLimits, yearUpperLimits } from '../domain/catalogs.ts';
import { multiCatalogs, normalizeSelection, type Advanced, type MultiKey, type Item } from '../domain/advanced.ts';
import { sliderControls } from './slider-controls.ts';

export function mountAdvanced(host: HTMLElement, read: () => Advanced, changed: () => void, isReadOnly: () => boolean = () => false) {
  const controls: (() => void)[] = [];
  function card(): HTMLDivElement {
    const box = document.createElement('div'); box.className = 'setting-card';
    host.append(box);
    return box;
  }
  function select<K extends 'category' | 'tireType' | 'tireCompound'>(key: K, label: string, items: readonly Item[]) {
    const box = card(), title = document.createElement('label'), input = document.createElement('select');
    input.id = `advanced-${key}`; title.htmlFor = input.id; title.textContent = label;
    for (const item of items) input.add(new Option(item.label, item.id));
    if (key === 'tireCompound') {
      const placeholder = new Option('--', 'disabled');
      placeholder.disabled = true;
      placeholder.hidden = true;
      input.add(placeholder);
    }
    box.append(title, input);
    input.addEventListener('change', () => { Object.assign(read(), { [key]: input.value }); changed(); sync(); });
    controls.push(() => {
      const disabled = key === 'tireCompound' && read().tireType === 'default';
      input.disabled = disabled;
      input.value = disabled ? 'disabled' : read()[key];
    });
  }
  function slider(key: 'maximumCars' | 'minimumPp' | 'ppLimit' | 'yearLower' | 'yearUpper', label: string, domain: readonly (number | null)[]) {
    const box = card(), title = document.createElement('label'), output = document.createElement('output'), input = document.createElement('input');
    const offset = key === 'maximumCars' ? 1 : 0;
    input.id = `advanced-${key}`; input.type = 'range'; input.min = String(offset); input.max = String(domain.length - 1 + offset); input.step = '1';
    if (key !== 'maximumCars') input.setAttribute('aria-describedby', 'advanced-error');
    title.htmlFor = input.id; title.textContent = label; output.setAttribute('for', input.id); output.className = 'slider-value';
    const paint = () => { const value = domain[input.valueAsNumber - offset]; output.value = value === null ? 'No Limit' : String(value); input.setAttribute('aria-valuetext', output.value); };
    input.addEventListener('input', () => { Object.assign(read(), { [key]: domain[input.valueAsNumber - offset] }); paint(); changed(); });
    const buttons = sliderControls(input, label);
    box.append(title, output, buttons.element);
    controls.push(() => { input.value = String(domain.indexOf(read()[key]) + offset); paint(); buttons.sync(); });
  }
  select('category', 'Filter by Category', categories);
  slider('maximumCars', 'Maximum No. of Cars', Array.from({length:16}, (_, i) => i + 1));

  const dialog = document.createElement('dialog'); dialog.className = 'selection-dialog';
  dialog.setAttribute('aria-labelledby', 'multi-title');
  dialog.innerHTML = '<h2 id="multi-title"></h2><label for="manufacturer-search" hidden>Search manufacturers</label><input id="manufacturer-search" type="search" placeholder="Search manufacturers" hidden><div class="selection-list"></div><p id="multi-hint" class="field-hint">If no options are selected, OK restores all options.</p><form method="dialog" class="dialog-actions"><button value="cancel">Cancel</button><button value="ok" class="primary-button">OK</button></form>';
  dialog.setAttribute('aria-describedby', 'multi-hint'); document.body.append(dialog);
  const search = dialog.querySelector<HTMLInputElement>('input')!;
  const searchLabel = dialog.querySelector<HTMLLabelElement>('label')!;
  const list = dialog.querySelector<HTMLDivElement>('.selection-list')!;
  const hint = dialog.querySelector<HTMLParagraphElement>('#multi-hint')!;
  const cancel = dialog.querySelector<HTMLButtonElement>('button[value=cancel]')!;
  const ok = dialog.querySelector<HTMLButtonElement>('button[value=ok]')!;
  let viewingReadOnly = false;
  let editing: MultiKey | null = null;
  let draft = new Set<string>();
  let checks: HTMLInputElement[] = [];
  let bulk: HTMLInputElement;
  function updateBulk() { bulk.checked = draft.size === checks.length; bulk.indeterminate = draft.size > 0 && draft.size < checks.length; }
  search.addEventListener('input', () => {
    for (const check of checks) check.parentElement!.hidden = !check.parentElement!.textContent!.toLocaleLowerCase().includes(search.value.toLocaleLowerCase());
  });
  const labels: Record<MultiKey, string> = {carTypes:'Car Type',manufacturers:'Manufacturer',drivetrain:'Drivetrain',aspiration:'Aspiration'};
  function multi(key: MultiKey) {
    const box = card(), button = document.createElement('button'), title = document.createElement('span');
    title.className = 'setting-label'; title.textContent = labels[key]; button.type = 'button'; button.className = 'multi-trigger multi-selection-trigger';
    button.setAttribute('aria-haspopup','dialog');
    const count = document.createElement('span'), preview = document.createElement('span');
    count.className = 'multi-selection-count'; preview.className = 'multi-selection-preview';
    button.append(count,preview);
    box.append(title, button);
    controls.push(() => {
      const selection = read()[key];
      const selectedIds = new Set<string>(selection === 'all' ? [] : selection);
      const names = selection === 'all' ? '' : multiCatalogs[key].filter(item => selectedIds.has(item.id)).map(item => item.label).join(', ');
      count.textContent = selection === 'all' ? 'All' : `${selection.length} selected`;
      preview.textContent = names ? ` - ${names}` : '';
      preview.hidden = !names;
      button.setAttribute('aria-label', `${labels[key]}: ${count.textContent}${preview.textContent}`);
      button.title = `${count.textContent}${preview.textContent}`;
    });
    button.addEventListener('click', () => {
      viewingReadOnly = isReadOnly();
      dialog.classList.toggle('selection-readonly', viewingReadOnly);
      hint.textContent = viewingReadOnly ? 'These selections are read-only. Duplicate the configuration to make changes.' : 'If no options are selected, OK restores all options.';
      cancel.textContent = viewingReadOnly ? 'Close' : 'Cancel';
      ok.hidden = viewingReadOnly;
      editing = key; const items = multiCatalogs[key]; const selection = read()[key];
      draft = new Set(selection === 'all' ? items.map(item => item.id) : selection);
      dialog.querySelector('h2')!.textContent = labels[key];
      search.value = ''; search.hidden = searchLabel.hidden = key !== 'manufacturers';
      list.replaceChildren(); checks = [];
      function checkbox(label: string, id: string): HTMLInputElement {
        const row = document.createElement('label'), input = document.createElement('input');
        input.type = 'checkbox'; input.value = id; input.disabled = viewingReadOnly; row.append(input, document.createTextNode(label)); list.append(row); return input;
      }
      for (const item of items) {
        const input = checkbox(item.label, item.id); input.checked = draft.has(item.id); checks.push(input);
        input.addEventListener('change', () => { if (input.checked) draft.add(item.id); else draft.delete(item.id); updateBulk(); });
      }
      list.append(document.createElement('hr')); bulk = checkbox('All', 'all'); updateBulk();
      bulk.addEventListener('change', () => {
        draft = new Set(bulk.checked ? items.map(item => item.id) : []);
        for (const input of checks) input.checked = draft.has(input.value);
        updateBulk();
      });
      dialog.returnValue = ''; dialog.showModal();
    });
  }
  multi('carTypes'); multi('manufacturers');
  slider('minimumPp','Minimum PP',ppLimits); slider('ppLimit','PP Limit',ppLimits);
  slider('yearLower','Year (Lower Limit)',yearLowerLimits); slider('yearUpper','Year (Upper Limit)',yearUpperLimits);
  multi('drivetrain'); multi('aspiration');
  select('tireType','Tire Type',tireTypes); select('tireCompound','Tire Compound',tireCompounds);
  const bopBox = card(), bopLabel = document.createElement('label'), bop = document.createElement('select');
  bop.id = 'advanced-bop'; bopLabel.htmlFor = bop.id; bopLabel.textContent = 'BoP'; bop.add(new Option('Off','off')); bop.add(new Option('On','on')); bopBox.append(bopLabel,bop);
  bop.addEventListener('change', () => { read().bop = bop.value === 'on'; changed(); });
  controls.push(() => { bop.value = read().bop ? 'on' : 'off'; });
  dialog.addEventListener('close', () => {
    if (dialog.returnValue === 'ok' && editing && !viewingReadOnly && !isReadOnly()) {
      Object.assign(read(), { [editing]: normalizeSelection([...draft], multiCatalogs[editing]) });
      sync(); changed();
    }
    editing = null;
  });
  function sync() { controls.forEach(update => update()); }
  sync();
  return { sync, close: () => { if (dialog.open) dialog.close('cancel'); } };
}
