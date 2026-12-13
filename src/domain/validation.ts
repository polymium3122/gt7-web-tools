import { allocations, basicCarTypes, basePp, ppRanges } from './catalogs.ts';
import type { EditorState } from './types.ts';

export function validateBasePp(value: number): string | null {
  if (!Number.isFinite(value) || !Number.isInteger(value)) return 'Enter a whole number for Base PP.';
  if (value < basePp.min || value > basePp.max) return 'Base PP must be between 100 and 1000.';
  if ((value - basePp.min) % basePp.step !== 0) return 'Base PP must be a multiple of 10.';
  return null;
}

export function validateBasicSettings(basic: EditorState['basic'], allocation: EditorState['allocation']): string[] {
  const errors: string[] = [];
  if (!basicCarTypes.some(option => option.id === basic.carTypes)) errors.push('Choose a listed car type.');
  if (!ppRanges.some(option => option.id === basic.ppRange)) errors.push('Choose a listed PP range.');
  if (!allocations.some(option => option.id === allocation)) errors.push('Choose a listed allocation method.');
  const ppError = validateBasePp(basic.basePp);
  if (ppError) errors.push(ppError);
  return errors;
}
