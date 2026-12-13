import { validateBasicSettings } from '../domain/validation.ts';
import type { EditorState } from '../domain/types.ts';

// An application catalog revision, not a claimed game update number.
export const CATALOG = 'gt7-2026-12-14';
const MAX_FRAGMENT_LENGTH = 16 * 1024;

export interface BasicSnapshot {
  v: 1;
  catalog: typeof CATALOG;
  section: 'shuffle-race';
  method: 'basic';
  allocation: EditorState['allocation'];
  settings: EditorState['basic'];
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function exactKeys(value: Record<string, unknown>, keys: string[]): boolean {
  return Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

function validate(value: unknown): BasicSnapshot {
  if (!record(value) || !exactKeys(value, ['v', 'catalog', 'section', 'method', 'allocation', 'settings'])) {
    throw new Error('This settings link has an invalid format.');
  }
  if (value.v !== 1) throw new Error('This settings link uses an unsupported format version.');
  if (value.catalog !== CATALOG) throw new Error('This settings link uses an unsupported catalog revision.');
  if (value.section !== 'shuffle-race') throw new Error('This link is not for Shuffle Race Settings.');
  if (value.method !== 'basic') throw new Error('This version of the page supports Basic Settings links only.');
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
    v: 1, catalog: CATALOG, section: 'shuffle-race', method: 'basic', allocation,
    settings: { carTypes: settings.carTypes, basePp: settings.basePp, ppRange: settings.ppRange },
  };
}

export function encodeSnapshot(basic: EditorState['basic'], allocation: EditorState['allocation']): string {
  const snapshot = validate({ v: 1, catalog: CATALOG, section: 'shuffle-race', method: 'basic', allocation, settings: basic });
  return '#settings=' + encodeURIComponent(JSON.stringify(snapshot));
}

export function decodeSnapshot(fragment: string): BasicSnapshot | null {
  // Ordinary page anchors, including #settings, are not configuration snapshots.
  if (!fragment.startsWith('#settings=')) return null;
  if (fragment.length > MAX_FRAGMENT_LENGTH) throw new Error('This settings link is too large.');
  let value: unknown;
  try { value = JSON.parse(decodeURIComponent(fragment.slice('#settings='.length))); }
  catch { throw new Error('This settings link is incomplete or malformed.'); }
  return validate(value);
}

export function createShareUrl(pageUrl: string, basic: EditorState['basic'], allocation: EditorState['allocation']): string {
  const url = new URL(pageUrl);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Open this page through an HTTP or HTTPS server to share settings.');
  }
  url.hash = encodeSnapshot(basic, allocation);
  return url.href;
}
