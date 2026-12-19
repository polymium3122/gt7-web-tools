import { methods, allocations, basicCarTypes, ppRanges, themes, categories, tireTypes, tireCompounds } from '../domain/catalogs.ts';
import { multiCatalogs, type Item } from '../domain/advanced.ts';
import type { EditorState, Selection } from '../domain/types.ts';
import { packShuffleSnapshot } from './codec.ts';

function label(items: readonly Item[], id: string): string {
  const item = items.find(item => item.id === id);
  if (!item) throw new Error('Unknown setting option.');
  return item.label;
}

function selectionText(items: readonly Item[], selection: Selection<string>): string {
  if (selection === 'all' || selection.length === items.length) return 'All';
  return items.filter(item => selection.includes(item.id)).map(item => item.label).join(', ');
}

// Export effective settings in the same order as the editor. Catalog labels are
// used instead of IDs; inactive drafts never contribute to the output.
export function settingsText(state: EditorState): string {
  packShuffleSnapshot(state); // Validate before exporting.
  const lines = ['Gran Turismo 7 — Shuffle Race Settings', `Car List Creation Method: ${label(methods, state.method)}`];
  const row = (name: string, value: string | number | null) => lines.push(`${name}: ${value === null ? 'No Limit' : value}`);
  if (state.method === 'basic') {
    row('Car Types', label(basicCarTypes, state.basic.carTypes));
    row('Base PP', state.basic.basePp);
    row('PP Range', label(ppRanges, state.basic.ppRange));
  } else if (state.method === 'theme') {
    row('Theme', label(themes, state.theme.theme));
  } else {
    const a = state.advanced;
    row('Filter by Category', label(categories, a.category));
    row('Maximum No. of Cars', a.maximumCars);
    row('Car Type', selectionText(multiCatalogs.carTypes, a.carTypes));
    row('Manufacturer', selectionText(multiCatalogs.manufacturers, a.manufacturers));
    row('Minimum PP', a.minimumPp);
    row('PP Limit', a.ppLimit);
    row('Year (Lower Limit)', a.yearLower);
    row('Year (Upper Limit)', a.yearUpper);
    row('Drivetrain', selectionText(multiCatalogs.drivetrain, a.drivetrain));
    row('Aspiration', selectionText(multiCatalogs.aspiration, a.aspiration));
    row('Tire Type', label(tireTypes, a.tireType));
    row('Tire Compound', a.tireType === 'default' ? 'Not applicable (Default tires)' : label(tireCompounds, a.tireCompound));
    row('BoP', a.bop ? 'On' : 'Off');
  }
  row('Car Allocation Method', label(allocations, state.allocation));
  return lines.join('\n');
}
