import type { EditorState } from './types.ts';

// Always return a new draft so Reset and separate editors cannot share mutations.
export function createDefaultState(): EditorState {
  return {
    method: 'basic', allocation: 'random',
    basic: { carTypes: 'all', basePp: 500, ppRange: 'normal' },
    theme: { theme: 'historic' },
    advanced: {
      category: 'no-limit', maximumCars: 16,
      carTypes: 'all', manufacturers: 'all',
      minimumPp: null, ppLimit: null, yearLower: null, yearUpper: null,
      drivetrain: 'all', aspiration: 'all',
      tireType: 'default', tireCompound: 'hard', bop: false,
    },
  };
}
