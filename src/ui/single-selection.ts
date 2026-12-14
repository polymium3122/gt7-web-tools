import { filterOptions, type SearchOption } from './option-search.ts';

type SelectionRequest = {
  title: string;
  searchLabel: string;
  options: readonly SearchOption[];
  selected: string | null;
  commit: (id: string) => void;
};

export function createSingleSelectionDialog() {
  const dialog = document.createElement('dialog');
  dialog.className = 'selection-dialog single-selection-dialog';
  dialog.setAttribute('aria-labelledby', 'single-selection-title');
  dialog.setAttribute('aria-describedby', 'single-selection-hint');
  dialog.innerHTML = `
    <h2 id="single-selection-title"></h2>
    <label for="single-selection-search"></label>
    <input id="single-selection-search" type="search" autocomplete="off" autofocus>
    <p id="single-selection-results" class="field-hint" role="status"></p>
    <fieldset class="selection-list" aria-label="Options"></fieldset>
    <p id="single-selection-hint" class="field-hint">Choose one option, then OK. Searching keeps your selection.</p>
    <form method="dialog" class="dialog-actions"><button value="cancel">Cancel</button><button value="ok" class="primary-button">OK</button></form>
  `;
  document.body.append(dialog);
  const title = dialog.querySelector('h2')!;
  const searchLabel = dialog.querySelector('label')!;
  const search = dialog.querySelector<HTMLInputElement>('input')!;
  const results = dialog.querySelector<HTMLParagraphElement>('#single-selection-results')!;
  const list = dialog.querySelector<HTMLFieldSetElement>('.selection-list')!;
  const ok = dialog.querySelector<HTMLButtonElement>('button[value="ok"]')!;
  let active: SelectionRequest | null = null;
  let draft: string | null = null;
  let rows: { id: string; label: HTMLLabelElement }[] = [];

  function filter(): void {
    if (!active) return;
    const matching = new Set(filterOptions(active.options, search.value).map(item => item.id));
    for (const row of rows) row.label.hidden = !matching.has(row.id);
    results.textContent = matching.size ? `${matching.size} of ${active.options.length} options` : 'No matches. Try another search.';
  }
  search.addEventListener('input', filter);
  // Enter in search must not submit the room form or confirm an unseen draft.
  search.addEventListener('keydown', event => { if (event.key === 'Enter') event.preventDefault(); });
  dialog.addEventListener('close', () => {
    const request = active;
    active = null;
    if (dialog.returnValue === 'ok' && request && draft !== null && request.options.some(item => item.id === draft)) request.commit(draft);
  });

  return {
    open(request: SelectionRequest): void {
      active = request;
      draft = request.options.some(item => item.id === request.selected) ? request.selected : null;
      title.textContent = request.title;
      searchLabel.textContent = request.searchLabel;
      search.placeholder = request.searchLabel;
      search.value = '';
      list.setAttribute('aria-label', request.title + ' options');
      list.replaceChildren();
      rows = [];
      for (const item of request.options) {
        const row = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'radio'; input.name = 'single-selection'; input.value = item.id;
        input.checked = item.id === draft;
        row.append(input, document.createTextNode(item.label));
        list.append(row); rows.push({ id: item.id, label: row });
        input.addEventListener('change', () => { if (input.checked) { draft = item.id; ok.disabled = false; } });
      }
      ok.disabled = draft === null;
      filter();
      dialog.returnValue = '';
      dialog.showModal();
      search.focus();
    },
    close(): void {
      active = null;
      if (dialog.open) dialog.close('cancel');
    },
  };
}
