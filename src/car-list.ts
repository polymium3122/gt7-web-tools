import './styles.css';
import { carManufacturers, findCars, carDetails, type Car } from './domain/car-catalog.ts';
import { copyText } from './sharing/clipboard.ts';
import { carColumns, nextCarSort, sortCars, type CarSort } from './domain/car-sort.ts';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('Application root is missing');
app.innerHTML = `
  <header class="masthead"><span class="wordmark">GT7 <span>/</span> LOBBY COMPANION</span><span class="edition">CAR LIST</span></header>
  <main id="car-list" tabindex="-1">
    <nav class="page-back" aria-label="Page navigation"><a href="./">← Back to Home</a></nav>
    <div class="intro"><p class="eyebrow">EXPLORE THE GARAGE</p><h1>Car List</h1><p class="lede">Choose a manufacturer or search the catalog by car name.</p></div>
    <div class="car-search"><label for="car-search">Search car names</label><input id="car-search" type="search" autocomplete="off" placeholder="Search car names"></div>
    <div class="car-list-heading"><h2 id="car-list-title" tabindex="-1">Manufacturers</h2><a id="all-manufacturers" href="./cars.html" hidden>← All manufacturers</a></div>
    <p id="car-results" class="field-hint" role="status"></p>
    <p id="car-copy-status" class="field-hint" role="status"></p>
    <div id="car-copy-fallback" class="share-output" hidden><label for="car-copy-name">Car name — select and copy</label><input id="car-copy-name" type="text" readonly></div>
    <div id="car-results-content"></div>
    <p class="catalog-note">Official website snapshot: 14 December 2026. PP reflects the saved website values. Year uses the explicit year suffix in each car name; -- means unavailable. Gr.N and Gr.X display as --.</p>
  </main>
  <footer><span>An unofficial community tool for Gran Turismo 7.</span><span>Car List</span></footer>
`;
function get<T extends HTMLElement>(id: string): T { return document.getElementById(id)! as T; }
const search = get<HTMLInputElement>('car-search');
const heading = get<HTMLHeadingElement>('car-list-title');
const allManufacturers = get<HTMLAnchorElement>('all-manufacturers');
const content = get<HTMLDivElement>('car-results-content');
const results = get<HTMLParagraphElement>('car-results');
const copyStatus = get<HTMLParagraphElement>('car-copy-status');
const fallback = get<HTMLDivElement>('car-copy-fallback');
let manufacturerId: string | null = null;
let expanded: string | null = null;
let renderVersion = 0;
let copyVersion = 0;
let sort: CarSort = null;

function copyButton(car: Car) {
  const button = document.createElement('button'); button.type = 'button'; button.className = 'copy-car-name';
  button.setAttribute('aria-label', `Copy car name: ${car.name}`); button.title = 'Copy car name';
  button.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3"/></svg>';
  button.addEventListener('click', async () => {
    const version = renderVersion, request = ++copyVersion;
    const copied = await copyText(car.name, navigator.clipboard);
    if (version !== renderVersion || request !== copyVersion) return;
    copyStatus.textContent = copied ? `Copied: ${car.name}` : 'Automatic copying was unavailable. Select and copy the car name below.';
    fallback.hidden = copied;
    if (!copied) { const input = get<HTMLInputElement>('car-copy-name'); input.value = car.name; input.focus(); input.select(); }
  });
  return button;
}
function renderCars(cars: readonly Car[]) {
  if (!cars.length) { const empty = document.createElement('p'); empty.className = 'empty-cars'; empty.textContent = 'No cars match your search. Try another name or browse all manufacturers.'; content.append(empty); return; }
  const desktop = document.createElement('div'); desktop.className = 'car-table-wrap';
  const table = document.createElement('table'); table.className = 'car-table';
  const caption = document.createElement('caption'); caption.className = 'visually-hidden'; caption.textContent = heading.textContent;
  const head = document.createElement('thead'), header = document.createElement('tr');
  for (const {key,label} of carColumns) {
    const th = document.createElement('th'); th.scope = 'col';
    const direction = sort?.key === key ? sort.direction : 'none';
    th.setAttribute('aria-sort',direction);
    const button = document.createElement('button'); button.type = 'button'; button.className = 'car-sort'; button.dataset.sortKey = key;
    const title = document.createElement('span'), indicator = document.createElement('span'); title.textContent = label;
    indicator.className = 'car-sort-indicator'; indicator.setAttribute('aria-hidden','true');
    indicator.textContent = direction === 'ascending' ? '↑' : direction === 'descending' ? '↓' : '-';
    const next = nextCarSort(sort,key)?.direction ?? 'default';
    button.setAttribute('aria-label',`Sort ${label}: ${direction === 'none' ? 'default' : direction}. Activate for ${next}.`);
    button.append(title,indicator); th.append(button); header.append(th);
    button.addEventListener('click', () => {
      sort = nextCarSort(sort,key); render();
      content.querySelector<HTMLButtonElement>(`button[data-sort-key="${key}"]`)!.focus();
    });
  }
  head.append(header); const body = document.createElement('tbody');
  const compact = document.createElement('div'); compact.className = 'car-compact-list';
  for (const car of cars) {
    const row = document.createElement('tr'), name = document.createElement('th'); name.scope = 'row';
    const nameCell = document.createElement('div'); nameCell.className = 'car-name-cell';
    const title = document.createElement('span'); title.textContent = car.name; nameCell.append(title, copyButton(car)); name.append(nameCell); row.append(name);
    for (const [,value] of carDetails(car)) { const cell = document.createElement('td'); cell.textContent = value; row.append(cell); }
    body.append(row);

    const article = document.createElement('article'); article.className = 'car-compact-row';
    const top = document.createElement('div'); top.className = 'car-name-cell';
    const toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = 'car-expand';
    const text = document.createElement('span'); text.textContent = car.name;
    const arrow = document.createElement('span'); arrow.className = 'car-expand-indicator'; arrow.setAttribute('aria-hidden','true');
    toggle.append(text, arrow); toggle.setAttribute('aria-controls', `car-details-${car.id}`);
    const details = document.createElement('dl'); details.id = `car-details-${car.id}`; details.className = 'car-details';
    for (const [label,value] of carDetails(car)) { const pair = document.createElement('div'), term = document.createElement('dt'), definition = document.createElement('dd'); term.textContent = label; definition.textContent = value; pair.append(term,definition); details.append(pair); }
    const paint = () => {
      for (const item of compact.querySelectorAll<HTMLElement>('.car-compact-row')) {
        const button = item.querySelector<HTMLButtonElement>('.car-expand')!, panel = item.querySelector<HTMLElement>('.car-details')!;
        const open = panel.id === `car-details-${expanded}`; panel.hidden = !open; button.setAttribute('aria-expanded',String(open));
      }
    };
    toggle.addEventListener('click', () => { expanded = expanded === car.id ? null : car.id; paint(); });
    details.hidden = car.id !== expanded; toggle.setAttribute('aria-expanded',String(!details.hidden));
    top.append(toggle,copyButton(car)); article.append(top,details); compact.append(article);
  }
  table.append(caption,head,body); desktop.append(table); content.append(desktop,compact);
}
function render() {
  renderVersion++; copyStatus.textContent = ''; fallback.hidden = true;
  const manufacturer = carManufacturers.find(item => item.id === manufacturerId);
  const query = search.value.trim();
  heading.textContent = manufacturer?.label ?? (query ? 'Search results' : 'Manufacturers');
  allManufacturers.hidden = !manufacturer;
  content.replaceChildren();
  if (!manufacturer && !query) {
    results.textContent = `${carManufacturers.length} manufacturers · 587 cars`;
    const grid = document.createElement('div'); grid.className = 'manufacturer-grid';
    for (const item of carManufacturers) {
      const link = document.createElement('a'); link.className = 'manufacturer-card';
      link.href = `./cars.html?manufacturer=${encodeURIComponent(item.id)}`;
      const name = document.createElement('span'), count = document.createElement('span'); name.textContent = item.label; count.textContent = `${item.count} ${item.count === 1 ? 'car' : 'cars'}`; count.className = 'field-hint';
      link.append(name,count); link.addEventListener('click', event => { if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return; event.preventDefault(); navigate(item.id); }); grid.append(link);
    }
    content.append(grid);
  } else {
    const cars = sortCars(findCars(query, manufacturer?.id ?? null),sort);
    results.textContent = `${cars.length} ${cars.length === 1 ? 'car' : 'cars'}${manufacturer ? ` · ${manufacturer.label}` : ' · All manufacturers'}`;
    if (sort) results.textContent += ` · ${carColumns.find(column => column.key === sort!.key)!.label} ${sort.direction}`;
    renderCars(cars);
  }
}
function navigate(id: string | null) {
  const url = new URL(location.href); url.search = ''; url.hash = ''; if (id) url.searchParams.set('manufacturer',id);
  history.pushState(null,'',url); manufacturerId = id; search.value = ''; expanded = null; render(); heading.focus();
}
allManufacturers.addEventListener('click', event => { if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return; event.preventDefault(); navigate(null); });
search.addEventListener('input', () => { expanded = null; render(); });
window.addEventListener('popstate', () => { manufacturerId = new URL(location.href).searchParams.get('manufacturer'); search.value = ''; expanded = null; render(); });
manufacturerId = new URL(location.href).searchParams.get('manufacturer');
render();
