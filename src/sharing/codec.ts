import { validateBasicSettings } from '../domain/validation.ts';
import type { EditorState } from '../domain/types.ts';
import { allocations, themes } from '../domain/catalogs.ts';
import { yearUpperLimits } from '../domain/catalogs.ts';
import { createDefaultState } from '../domain/defaults.ts';
import { multiCatalogs, unpackSelection, validateAdvanced, type MultiKey } from '../domain/advanced.ts';

import { CATALOG, selectionIds } from './selection-catalog.ts';
import { encodeBitset, decodeBitset, assertCatalogMembership } from './bitset.ts';

// Application format and catalog revisions are independent of game updates.
export { CATALOG } from './selection-catalog.ts';
export const FORMAT_VERSION = 2;
const MAX_FRAGMENT_LENGTH = 16 * 1024;

export interface BasicSnapshot {
  v: 1 | 2;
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

function validate(value: unknown): Snapshot {
  if (!record(value) || !exactKeys(value, ['v', 'catalog', 'section', 'method', 'allocation', 'settings'])) {
    throw new Error('This settings link has an invalid format.');
  }
  if (value.v !== 1 && value.v !== FORMAT_VERSION) throw new Error('This settings link uses an unsupported format version.');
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
      const selection = value.v === 1
        ? unpackSelection(value.settings[key], multiCatalogs[key])
        : decodeBitset(value.settings[key], selectionIds[key]);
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

export function encodeSnapshot(basic: EditorState['basic'], allocation: EditorState['allocation']): string {
  const snapshot = validate({ v: FORMAT_VERSION, catalog: CATALOG, section: 'shuffle-race', method: 'basic', allocation, settings: basic });
  return '#settings=' + encodeURIComponent(JSON.stringify(snapshot));
}

export function encodeActiveSnapshot(state: EditorState): string {
  if (state.method === 'basic') return encodeSnapshot(state.basic, state.allocation);
  if (state.method === 'advanced') {
    const packed = { v: FORMAT_VERSION, catalog: CATALOG, section: 'shuffle-race', method: 'advanced',
      allocation: state.allocation, settings: packAdvanced(state.advanced) };
    validate(packed);
    return '#settings=' + encodeURIComponent(JSON.stringify(packed));
  }
  const snapshot = validate({ v: FORMAT_VERSION, catalog: CATALOG, section: 'shuffle-race',
    method: state.method, allocation: state.allocation, settings: state.theme });
  return '#settings=' + encodeURIComponent(JSON.stringify(snapshot));
}

export function decodeSnapshot(fragment: string): Snapshot | null {
  // Ordinary page anchors, including #settings, are not configuration snapshots.
  if (!fragment.startsWith('#settings=')) return null;
  if (fragment.length > MAX_FRAGMENT_LENGTH) throw new Error('This settings link is too large.');
  let value: unknown;
  try { value = JSON.parse(decodeURIComponent(fragment.slice('#settings='.length))); }
  catch { throw new Error('This settings link is incomplete or malformed.'); }
  return validate(value);
}

export function createActiveShareUrl(pageUrl: string, state: EditorState): string {
  const url = new URL(pageUrl);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Open this page through an HTTP or HTTPS server to share settings.');
  }
  url.hash = encodeActiveSnapshot(state);
  return url.href;
}

export function createShareUrl(pageUrl: string, basic: EditorState['basic'], allocation: EditorState['allocation']): string {
  const url = new URL(pageUrl);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Open this page through an HTTP or HTTPS server to share settings.');
  }
  url.hash = encodeSnapshot(basic, allocation);
  return url.href;
}
