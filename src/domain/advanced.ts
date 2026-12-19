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
