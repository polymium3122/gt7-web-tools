import { decodeRoomSnapshot } from '../sharing/room-codec.ts';

export type SavedSetup = { id: string; name: string; snapshot: string; updatedAt: string };
type StoragePort = { getItem(key: string): string | null; setItem(key: string, value: string): void };
export const SETUP_NAME_LIMIT = 80;
export function savedSetupsKey(pageUrl: string) {
  return `gt7-lobby-companion:saved-setups:v1:${new URL('./',pageUrl).pathname}`;
}
function nameValue(value: string) {
  const name = value.trim().normalize('NFC');
  if (!name || name.length > SETUP_NAME_LIMIT) throw new Error(`Enter a setup name between 1 and ${SETUP_NAME_LIMIT} characters.`);
  return name;
}
function sameName(a: string, b: string) { return a.toLocaleLowerCase() === b.toLocaleLowerCase(); }
function validSnapshot(snapshot: string) {
  const loaded = decodeRoomSnapshot(snapshot);
  if (!loaded || loaded.scope !== 'room') throw new Error('This saved setup does not contain a supported room configuration.');
  return loaded;
}
function record(value: unknown): value is Record<string,unknown> { return typeof value === 'object' && value !== null && !Array.isArray(value); }

export function createSavedSetupStore(storage: () => StoragePort, key: string,
  makeId: () => string = () => crypto.randomUUID(), now: () => string = () => new Date().toISOString()) {
  function read(): SavedSetup[] {
    let raw: string | null;
    try { raw = storage().getItem(key); }
    catch { throw new Error('Saved setups are unavailable in this browser. You can still use share links.'); }
    if (raw === null) return [];
    let value: unknown;
    try { value = JSON.parse(raw); } catch { throw new Error('Saved setups could not be read. Existing data was left unchanged.'); }
    if (!record(value) || value.version !== 1 || Object.keys(value).length !== 2 || !Array.isArray(value.setups)) {
      throw new Error('This saved-setup library is not supported. Existing data was left unchanged.');
    }
    const ids = new Set<string>(), names = new Set<string>();
    for (const item of value.setups) {
      if (!record(item) || Object.keys(item).length !== 4 || typeof item.id !== 'string' || !item.id ||
        typeof item.name !== 'string' || !item.name.trim() || item.name.length > SETUP_NAME_LIMIT ||
        typeof item.snapshot !== 'string' || typeof item.updatedAt !== 'string' || !Number.isFinite(Date.parse(item.updatedAt)) ||
        ids.has(item.id) || names.has(item.name.toLocaleLowerCase())) {
        throw new Error('Saved setups could not be read. Existing data was left unchanged.');
      }
      ids.add(item.id); names.add(item.name.toLocaleLowerCase());
    }
    // Snapshot validation happens on Load, so an older unsupported entry can still be renamed or deleted.
    return value.setups as SavedSetup[];
  }
  function write(setups: SavedSetup[]) {
    try { storage().setItem(key,JSON.stringify({version:1,setups})); }
    catch { throw new Error('Could not save changes. Browser storage may be blocked or full. Existing saves were kept.'); }
  }
  function unchanged(current: SavedSetup | undefined, expected: SavedSetup) {
    if (!current || JSON.stringify(current) !== JSON.stringify(expected)) throw new Error('This setup changed in another tab. Close this dialog and try again.');
  }
  return {
    read,
    find(id: string): SavedSetup {
      const item = read().find(item => item.id === id);
      if (!item) throw new Error('This setup no longer exists.');
      return item;
    },
    load(id: string): SavedSetup {
      const item = this.find(id); validSnapshot(item.snapshot); return item;
    },
    save(rawName: string, snapshot: string, replace?: SavedSetup): SavedSetup {
      const name = nameValue(rawName), loaded = validSnapshot(snapshot);
      if (loaded.needsDrivingLineReview || loaded.needsPresetWeatherReview) throw new Error('Review the settings before saving this setup.');
      const setups = read(), existing = setups.find(item => sameName(item.name,name));
      if (replace) unchanged(setups.find(item => item.id === replace.id),replace);
      if (existing && existing.id !== replace?.id) throw new Error('A setup with this name already exists. Choose another name or confirm replacement.');
      const item = {id:replace?.id ?? makeId(),name,snapshot,updatedAt:now()};
      if (replace) setups[setups.findIndex(entry => entry.id === replace.id)] = item;
      else setups.push(item);
      write(setups); return item;
    },
    rename(expected: SavedSetup, rawName: string): SavedSetup {
      const name = nameValue(rawName), setups = read();
      unchanged(setups.find(item => item.id === expected.id),expected);
      if (setups.some(item => item.id !== expected.id && sameName(item.name,name))) throw new Error('A setup with this name already exists. Choose another name.');
      const item = {...expected,name,updatedAt:now()};
      setups[setups.findIndex(entry => entry.id === expected.id)] = item;
      write(setups); return item;
    },
    remove(expected: SavedSetup) {
      const setups = read(); unchanged(setups.find(item => item.id === expected.id),expected);
      write(setups.filter(item => item.id !== expected.id));
    },
  };
}
