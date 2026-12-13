import './styles.css';
import { createDefaultState } from './domain/defaults.ts';
import { allocations, basicCarTypes, methods, ppRanges } from './domain/catalogs.ts';

const state = createDefaultState();
const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('Application root is missing');

function label(options: readonly { id: string; label: string }[], id: string): string {
  const option = options.find(option => option.id === id);
  if (!option) throw new Error(`Unknown setting: ${id}`);
  return option.label;
}

// Foundation milestone: a read-only default overview. Controls arrive next.
app.innerHTML = `
  <header class="masthead"><span class="wordmark">GT7 <span>/</span> LOBBY COMPANION</span><span class="edition">SHUFFLE RACE</span></header>
  <main>
    <div class="intro">
      <p class="eyebrow">YOUR NEXT GRID STARTS HERE</p>
      <h1>Leave the car to chance.<br><span>Set the rest.</span></h1>
      <p class="lede">Prepare your Gran Turismo 7 Shuffle Race settings in one place.</p>
    </div>
    <section id="settings" aria-labelledby="settings-title" tabindex="-1">
      <div class="section-heading"><h2 id="settings-title">Shuffle Race Settings</h2><span class="section-note">Default configuration</span></div>
      <div class="settings-grid">
        <div class="setting-card method-card"><span class="setting-label">Car List Creation Method</span><strong>${label(methods, state.method)}</strong><span class="method-note">A starting point for your next lobby.</span></div>
        <dl class="setting-card"><dt>Car Types</dt><dd>${label(basicCarTypes, state.basic.carTypes)}</dd></dl>
        <dl class="setting-card"><dt>Base PP</dt><dd>${state.basic.basePp}<span class="unit">PP</span></dd></dl>
        <dl class="setting-card"><dt>PP Range</dt><dd>${label(ppRanges, state.basic.ppRange)}</dd></dl>
        <dl class="setting-card"><dt>Car Allocation Method</dt><dd>${label(allocations, state.allocation)}</dd></dl>
      </div>
      <p class="milestone-note">Default settings preview. Editing and shareable links are being added in the next steps.</p>
    </section>
  </main>
  <footer><span>An unofficial community tool for Gran Turismo 7.</span><span>Shuffle Race Settings</span></footer>
`;
