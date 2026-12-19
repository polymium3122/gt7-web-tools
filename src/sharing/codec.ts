import { validateBasicSettings } from '../domain/validation.ts';
import type { EditorState } from '../domain/types.ts';
import { allocations, themes } from '../domain/catalogs.ts';
import { yearUpperLimits } from '../domain/catalogs.ts';
import { createDefaultState } from '../domain/defaults.ts';
import { multiCatalogs, validateAdvanced, type MultiKey } from '../domain/advanced.ts';

import { CATALOG, selectionIds } from './selection-catalog.ts';
import { encodeBitset, decodeBitset, assertCatalogMembership } from './bitset.ts';

// Application format and catalog revisions are independent of game updates.
export { CATALOG } from './selection-catalog.ts';
export const FORMAT_VERSION = 2;

export interface BasicSnapshot {
  v: 2;
  catalog: typeof CATALOG;
  section: 'shuffle-race';
  method: 'basic';
  allocation: EditorState['allocation'];
  settings: EditorState['basic'];
}

export interface ThemeSnapshot extends Omit<BasicSnapshot, 'method' | 'settings'> {
  method: 'theme';
  settings: EditorState['theme'];
}
export interface AdvancedSnapshot extends Omit<BasicSnapshot, 'method' | 'settings'> {
  method: 'advanced';
  settings: EditorState['advanced'];
}
export type Snapshot = BasicSnapshot | ThemeSnapshot | AdvancedSnapshot;

function packAdvanced(settings: EditorState['advanced']): Record<string, unknown> {
  const errors = validateAdvanced(settings, yearUpperLimits);
  if (errors.length) throw new Error(errors.join(' '));
  const packed: Record<string, unknown> = { ...settings };
  for (const key of Object.keys(multiCatalogs) as MultiKey[]) {
    assertCatalogMembership(selectionIds[key], multiCatalogs[key]);
    packed[key] = encodeBitset(settings[key], selectionIds[key]);
  }
  if (settings.tireType === 'default') delete packed.tireCompound;
  return packed;
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function exactKeys(value: Record<string, unknown>, keys: string[]): boolean {
  return Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

export function unpackShuffleSnapshot(value: unknown): Snapshot {
  if (!record(value) || !exactKeys(value, ['v', 'catalog', 'section', 'method', 'allocation', 'settings'])) {
    throw new Error('This settings link has an invalid format.');
  }
  if (value.v !== FORMAT_VERSION) throw new Error('This settings link uses an unsupported format version.');
  if (value.catalog !== CATALOG) throw new Error('This settings link uses an unsupported catalog revision.');
  if (value.section !== 'shuffle-race') throw new Error('This link is not for Shuffle Race Settings.');
  if (value.method === 'advanced') {
    if (!record(value.settings) || !allocations.some(item => item.id === value.allocation)) {
      throw new Error('This settings link contains invalid Advanced setting values.');
    }
    const defaults = createDefaultState().advanced;
    const raw = value.settings;
    const keys = Object.keys(defaults).filter(key => key !== 'tireCompound' || raw.tireType !== 'default');
    if (!exactKeys(value.settings, keys)) throw new Error('This settings link has invalid Advanced fields.');
    const settings = { ...defaults, ...value.settings } as EditorState['advanced'];
    for (const key of Object.keys(multiCatalogs) as MultiKey[]) {
      assertCatalogMembership(selectionIds[key], multiCatalogs[key]);
      const selection = decodeBitset(value.settings[key], selectionIds[key]);
      Object.assign(settings, { [key]: selection });
    }
    const errors = validateAdvanced(settings, yearUpperLimits);
    if (errors.length) throw new Error(`This settings link is invalid. ${errors.join(' ')}`);
    return { v: value.v, catalog: CATALOG, section: 'shuffle-race', method: 'advanced',
      allocation: value.allocation as EditorState['allocation'], settings };
  }
  if (value.method === 'theme') {
    const theme = value.settings;
    if (!record(theme) || !exactKeys(theme, ['theme']) ||
        !themes.some(item => item.id === theme.theme) ||
        !allocations.some(item => item.id === value.allocation)) {
      throw new Error('This settings link contains invalid Theme setting values.');
    }
    return { v: value.v, catalog: CATALOG, section: 'shuffle-race', method: 'theme',
      allocation: value.allocation as EditorState['allocation'],
      settings: { theme: theme.theme as EditorState['theme']['theme'] } };
  }
  if (value.method !== 'basic') throw new Error('This settings link uses an unsupported creation method.');
  const basic = value.settings;
  if (!record(basic) || !exactKeys(basic, ['carTypes', 'basePp', 'ppRange']) ||
      typeof basic.carTypes !== 'string' || typeof basic.basePp !== 'number' ||
      typeof basic.ppRange !== 'string' || typeof value.allocation !== 'string') {
    throw new Error('This settings link contains invalid setting values.');
  }
  // Runtime shape checks precede the enum and numeric-domain validator.
  const settings = basic as EditorState['basic'];
  const allocation = value.allocation as EditorState['allocation'];
  const errors = validateBasicSettings(settings, allocation);
  if (errors.length) throw new Error(`This settings link is invalid. ${errors.join(' ')}`);
  // Build a fresh canonical object; never return the untrusted parsed object.
  return {
    v: value.v, catalog: CATALOG, section: 'shuffle-race', method: 'basic', allocation,
    settings: { carTypes: settings.carTypes, basePp: settings.basePp, ppRange: settings.ppRange },
  };
}

/** Internal object schema used inside the compressed full-room envelope. */
export function packShuffleSnapshot(state: EditorState): Record<string, unknown> {
  const settings = state.method === 'advanced' ? packAdvanced(state.advanced)
    : state.method === 'basic' ? state.basic : state.theme;
  const packed = {v: FORMAT_VERSION, catalog: CATALOG, section: 'shuffle-race', method: state.method, allocation: state.allocation, settings};
  const canonical = unpackShuffleSnapshot(packed);
  return {...canonical, settings: canonical.method === 'advanced' ? packAdvanced(canonical.settings) : canonical.settings};
}
