import './styles.css';
import { parsePreset, presetSettingsUrl } from './domain/preset.ts';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('Application root is missing');
app.innerHTML = `
  <header class="masthead"><span class="wordmark">GT7 <span>/</span> WEB TOOLS</span><span class="edition">PRESETS</span></header>
  <main id="presets" tabindex="-1">
    <nav class="page-back" aria-label="Page navigation"><a href="./">← Back to Home</a></nav>
    <div class="intro"><h1>Presets</h1><p class="lede">Choose a setup to open it in Shuffle Race Settings, then make it your own.</p></div>
    <p class="field-hint">Sample cars are examples. The game determines the actual car list.</p>
    <div class="preset-grid" aria-label="Race presets"></div>
  </main>
  <footer><span>An unofficial community tool for Gran Turismo 7.</span><span>Presets</span></footer>
`;
const grid = document.querySelector<HTMLDivElement>('.preset-grid')!;
const images = import.meta.glob<string>('./assets/presets/*.webp',{query:'?url',import:'default',eager:true});
const files = import.meta.glob<string>('./data/presets/*.md',{query:'?raw',import:'default',eager:true});
for (const [path,markdown] of Object.entries(files).sort(([a],[b])=>a.localeCompare(b))) {
  const id = path.split('/').at(-1)!.replace(/\.md$/,'');
  const preset = parsePreset(markdown,id);
  const card = document.createElement('article'); card.className = 'preset-card';
  card.setAttribute('aria-labelledby',`preset-${id}`); card.setAttribute('aria-describedby',`preset-${id}-description`);
  const title = document.createElement('h2'); title.id = `preset-${id}`; title.textContent = preset.title;
  const description = document.createElement('p'); description.id = `preset-${id}-description`; description.className = 'preset-description'; description.textContent = preset.description;
  const sampleSection = document.createElement('details'); sampleSection.className = 'preset-samples';
  const samplesTitle = document.createElement('summary'); samplesTitle.textContent = 'Sample cars';
  const samples = document.createElement('ul');
  for (const name of preset.sampleCars) { const item = document.createElement('li'); item.textContent = name; samples.append(item); }
  sampleSection.append(samplesTitle,samples);
  const action = document.createElement('a'); action.className = 'preset-action'; action.textContent = 'Use preset →';
  action.href = presetSettingsUrl(location.href,preset); action.setAttribute('aria-label',`Use preset: ${preset.title}`);
  const imageUrl = images[`./assets/presets/${id}.webp`];
  if (imageUrl) {
    const image = document.createElement('img'); image.className = 'preset-background';
    image.src = imageUrl; image.alt = ''; image.loading = 'lazy'; image.decoding = 'async';
    card.classList.add('preset-card-with-image'); card.append(image);
  }
  card.append(title,description,sampleSection,action); grid.append(card);
}
