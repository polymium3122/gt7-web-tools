export const methods = [
  { id: 'basic', label: 'Basic Settings' },
  { id: 'advanced', label: 'Advanced Settings' },
  { id: 'theme', label: 'Select from Theme' },
] as const;

export const allocations = [
  { id: 'random', label: 'Random' },
  { id: 'partly-reflect', label: 'Partly Reflect Previous Finish' },
  { id: 'reflect', label: 'Reflect Previous Finish' },
] as const;

export const basicCarTypes = [
  { id: 'all', label: 'All' },
  { id: 'road-and-tuned', label: 'Road Cars and Professionally Tuned Cars' },
  { id: 'race', label: 'Race Cars' },
] as const;

export const ppRanges = [
  { id: 'narrow', label: 'Narrow' },
  { id: 'normal', label: 'Normal' },
  { id: 'wide', label: 'Wide' },
] as const;

export const themes = [
  { id: 'historic', label: 'Historic Cars' },
  { id: 'sports-1990s-2000s', label: '1990s and 2000s Sports Cars' },
  { id: 'tuned', label: 'High-Performance Tuned Cars' },
  { id: 'prototype', label: 'Prototype Cars' },
] as const;

// Gr.N and Gr.X are website source values, not current in-game groups.
export const categories = [
  { id: 'no-limit', label: 'No Limit' },
  { id: 'gr1', label: 'Gr. 1' },
  { id: 'gr2', label: 'Gr. 2' },
  { id: 'gr3', label: 'Gr. 3' },
  { id: 'gr4', label: 'Gr. 4' },
  { id: 'grb', label: 'Gr. B' },
] as const;

export const carTypes = [
  { id: 'road', label: 'Road Car' },
  { id: 'racing', label: 'Racing Car' },
  { id: 'professionally-tuned', label: 'Professionally Tuned' },
  { id: 'hypercar', label: 'Hypercar' },
  { id: 'vision-gt', label: 'Vision Gran Turismo' },
  { id: 'concept', label: 'Concept Car' },
  { id: 'safety', label: 'Safety Car' },
  { id: 'kei', label: 'Kei Car' },
  { id: 'electric', label: 'Electric Car' },
  { id: 'hybrid', label: 'Hybrid Car' },
  { id: 'gt-award', label: 'Gran Turismo Award' },
  { id: 'gt300', label: 'GT300' },
  { id: 'gt500', label: 'GT500' },
  { id: 'le-mans', label: 'Le mans' },
  { id: 'nurburgring-24h', label: 'Nurburgring 24 Hours' },
  { id: 'wrc', label: 'WRC' },
  { id: 'pikes-peak', label: 'Pikes Peak' },
  { id: 'midship', label: 'Midship' },
  { id: 'pickup', label: 'Pickup Truck' },
  { id: 'gt-trophy', label: 'Gran Turismo Trophy' },
] as const;

export const drivetrains = [
  { id: 'fr', label: 'FR' }, { id: 'ff', label: 'FF' },
  { id: '4wd', label: '4WD' }, { id: 'mr', label: 'MR' },
  { id: 'rr', label: 'RR' }, { id: 'unspecified', label: '---' },
] as const;

export const aspirations = [
  { id: 'na', label: 'NA (Naturally Aspirated)' },
  { id: 'tc', label: 'TC (Turbocharger)' },
  { id: 'sc', label: 'SC (Supercharger)' },
  { id: 'tc-sc', label: 'TC + SC' },
  { id: 'ev', label: 'EV (Electric Vehicle)' },
  { id: 'unspecified', label: '---' },
] as const;

export const tireTypes = [
  { id: 'default', label: 'Default' }, { id: 'comfort', label: 'Comfort' },
  { id: 'sports', label: 'Sports' }, { id: 'racing', label: 'Racing' },
] as const;
export const tireCompounds = [
  { id: 'hard', label: 'Hard' }, { id: 'medium', label: 'Medium' },
  { id: 'soft', label: 'Soft' },
] as const;

export const basePp = { min: 100, max: 1000, step: 10 } as const;
export const maximumCars = { min: 1, max: 16, step: 1 } as const;
export const ppLimits: readonly (number | null)[] = [null, ...Array.from({ length: 91 }, (_, i) => 100 + i * 10)];
export const yearLowerLimits: readonly (number | null)[] = [null, ...Array.from({ length: 106 }, (_, i) => 1930 + i)];
// User reconfirmed the repeated final 2034 position on 2026-12-14.
export const yearUpperLimits: readonly (number | null)[] = [...Array.from({ length: 106 }, (_, i) => 1929 + i), 2034, null];
