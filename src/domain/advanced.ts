import { categories, carTypes, drivetrains, aspirations, tireTypes, tireCompounds, ppLimits, yearLowerLimits } from './catalogs.ts';
import { manufacturers } from './manufacturers.ts';
import type { EditorState, Selection } from './types.ts';

export type Advanced = EditorState['advanced'];
export const multiCatalogs = { carTypes, manufacturers, drivetrain: drivetrains, aspiration: aspirations } as const;
export type MultiKey = keyof typeof multiCatalogs;
export type Item = { readonly id: string; readonly label: string };

export function normalizeSelection(ids: readonly string[], items: readonly Item[]): Selection<string> {
  const ordered = items.filter(item => ids.includes(item.id)).map(item => item.id);
  return !ordered.length || ordered.length === items.length ? 'all' : ordered as [string, ...string[]];
}

export function validateAdvanced(value: Advanced, upperYears: readonly (number | null)[]): string[] {
  const errors: string[] = [];
  if (!categories.some(item => item.id === value.category)) errors.push('Choose a valid category.');
  if (!Number.isInteger(value.maximumCars) || value.maximumCars < 1 || value.maximumCars > 16) errors.push('Maximum No. of Cars must be 1–16.');
  for (const key of Object.keys(multiCatalogs) as MultiKey[]) {
    const selection = value[key];
    if (selection !== 'all' && (!Array.isArray(selection) || !selection.length || new Set(selection).size !== selection.length ||
        selection.some(id => !multiCatalogs[key].some(item => item.id === id)))) errors.push(`Invalid ${key} selection.`);
  }
  for (const [key, domain] of [['minimumPp', ppLimits], ['ppLimit', ppLimits], ['yearLower', yearLowerLimits], ['yearUpper', upperYears]] as const) {
    if (!domain.includes(value[key])) errors.push(`Invalid ${key} value.`);
  }
  if (value.minimumPp !== null && value.ppLimit !== null && value.minimumPp > value.ppLimit) errors.push('Minimum PP must not exceed PP Limit.');
  if (value.yearLower !== null && value.yearUpper !== null && value.yearLower > value.yearUpper) errors.push('Year (Lower Limit) must not exceed Year (Upper Limit).');
  if (!tireTypes.some(item => item.id === value.tireType)) errors.push('Choose a valid tire type.');
  if (!tireCompounds.some(item => item.id === value.tireCompound)) errors.push('Choose a valid tire compound.');
  if (typeof value.bop !== 'boolean') errors.push('Choose a valid BoP setting.');
  return errors;
}

// Explicit inclusion/exclusion IDs avoid encoding the whole manufacturer roster.
export function packSelection(selection: Selection<string>, items: readonly Item[]): unknown {
  if (selection === 'all' || selection.length === items.length) return 'all';
  const include = items.filter(item => selection.includes(item.id)).map(item => item.id);
  const exclude = items.filter(item => !selection.includes(item.id)).map(item => item.id);
  const a = { include }, b = { exclude };
  return encodeURIComponent(JSON.stringify(a)).length <= encodeURIComponent(JSON.stringify(b)).length ? a : b;
}

export function unpackSelection(value: unknown, items: readonly Item[]): Selection<string> {
  if (value === 'all') return 'all';
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error('Invalid selection format.');
  const keys = Object.keys(value);
  if (keys.length !== 1 || (keys[0] !== 'include' && keys[0] !== 'exclude')) throw new Error('Invalid selection format.');
  const key = keys[0];
  const ids: unknown = (value as Record<string, unknown>)[key];
  if (!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length ||
      ids.some(id => typeof id !== 'string' || !items.some(item => item.id === id))) throw new Error('Invalid selection IDs.');
  const selected = items.filter(item => key === 'include' ? ids.includes(item.id) : !ids.includes(item.id)).map(item => item.id);
  if (!selected.length) throw new Error('A shared selection cannot be empty.');
  return normalizeSelection(selected, items);
}
