import { trackCircuits } from '../domain/track-circuits.ts';
import { tracks } from '../domain/tracks.ts';
import { searchTrackLayouts } from './track-search.ts';

type Circuit = typeof trackCircuits[number];
type Request = { selected: string; commit: (id: string) => void };

export function createTrackSelectionDialog() {
  const dialog = document.createElement('dialog');
  dialog.className = 'selection-dialog single-selection-dialog track-selection-dialog';
  dialog.setAttribute('aria-labelledby', 'track-selection-title');
  dialog.setAttribute('aria-describedby', 'track-selection-current track-selection-hint');
  dialog.innerHTML = `
    <h2 id="track-selection-title">Track</h2>
    <p id="track-selection-current" class="field-hint" role="status"></p>
    <label for="track-selection-search">Search tracks and layouts</label>
    <input id="track-selection-search" type="search" autocomplete="off" placeholder="Search tracks and layouts" autofocus>
    <div class="track-navigation"><button type="button" id="track-selection-back" hidden>Back to circuits</button><h3 id="track-selection-view" tabindex="-1">Choose a circuit</h3></div>
    <p id="track-selection-results" class="field-hint" role="status"></p>
    <div class="selection-list" role="group" aria-labelledby="track-selection-view"></div>
    <p id="track-selection-hint" class="field-hint">Choose a circuit, then a layout. Search finds layouts directly. OK applies your selection.</p>
    <form method="dialog" class="dialog-actions"><button value="cancel">Cancel</button><button value="ok" class="primary-button">OK</button></form>
  `;
  document.body.append(dialog);
  const search = dialog.querySelector<HTMLInputElement>('#track-selection-search')!;
  const selected = dialog.querySelector<HTMLParagraphElement>('#track-selection-current')!;
  const back = dialog.querySelector<HTMLButtonElement>('#track-selection-back')!;
  const view = dialog.querySelector<HTMLHeadingElement>('#track-selection-view')!;
  const results = dialog.querySelector<HTMLParagraphElement>('#track-selection-results')!;
  const list = dialog.querySelector<HTMLDivElement>('.selection-list')!;
  const ok = dialog.querySelector<HTMLButtonElement>('button[value="ok"]')!;
  let active: Request | null = null;
  let draft: string | null = null;
  let circuit: Circuit | null = null;

  function showSelection() {
    const layout = tracks.find(track => track.id === draft);
    selected.textContent = `Selected track: ${layout?.label.trim() ?? 'None'}`;
    ok.disabled = !layout;
  }
  function render() {
    list.replaceChildren(); list.scrollTop = 0;
    const searching = search.value.trim().length > 0;
    list.setAttribute('role', searching || circuit ? 'radiogroup' : 'group');
    back.hidden = !circuit && !searching;
    view.textContent = searching ? 'Matching layouts' : circuit?.label ?? 'Choose a circuit';
    if (!searching && !circuit) {
      results.textContent = `${trackCircuits.length} circuits`;
      for (const item of trackCircuits) {
        const button = document.createElement('button'); button.type = 'button';
        button.className = 'track-circuit'; button.id = `track-circuit-${item.id}`;
        const name = document.createElement('span'), count = document.createElement('span');
        name.textContent = item.label;
        const containsDraft = item.layoutIds.some(id => id === draft);
        count.textContent = `${item.layoutIds.length} ${item.layoutIds.length === 1 ? 'layout' : 'layouts'}${containsDraft ? ' · Selected' : ''}`;
        count.className = 'field-hint'; button.classList.toggle('selected-circuit', containsDraft);
        button.append(name, count); list.append(button);
        button.addEventListener('click', () => {
          circuit = item;
          if (item.layoutIds.length === 1) draft = item.layoutIds[0];
          showSelection(); render(); view.focus();
        });
      }
    } else {
      const layouts = searching ? searchTrackLayouts(search.value) : tracks.filter(track => circuit!.layoutIds.some(id => id === track.id));
      results.textContent = layouts.length ? `${layouts.length} ${layouts.length === 1 ? 'layout' : 'layouts'}` : 'No matches. Try another search.';
      for (const layout of layouts) {
        const row = document.createElement('label'), radio = document.createElement('input');
        radio.type = 'radio'; radio.name = 'track-selection'; radio.value = layout.id; radio.checked = layout.id === draft;
        row.append(radio, document.createTextNode(layout.label.trim())); list.append(row);
        radio.addEventListener('change', () => { if (radio.checked) { draft = layout.id; showSelection(); } });
      }
    }
  }
  search.addEventListener('input', () => { circuit = null; render(); });
  search.addEventListener('keydown', event => { if (event.key === 'Enter') event.preventDefault(); });
  back.addEventListener('click', () => {
    const previous = circuit;
    circuit = null; search.value = ''; render();
    if (previous) dialog.querySelector<HTMLButtonElement>(`#track-circuit-${previous.id}`)!.focus();
    else search.focus();
  });
  dialog.addEventListener('close', () => {
    const request = active; active = null;
    if (dialog.returnValue === 'ok' && request && draft && tracks.some(track => track.id === draft)) request.commit(draft);
  });
  return {
    open(request: Request) {
      active = request; draft = tracks.some(track => track.id === request.selected) ? request.selected : null;
      circuit = null; search.value = ''; showSelection(); render();
      dialog.returnValue = ''; dialog.showModal(); search.focus();
    },
    close() { active = null; if (dialog.open) dialog.close('cancel'); },
  };
}
