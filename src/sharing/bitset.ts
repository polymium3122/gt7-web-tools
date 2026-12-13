import type { Selection } from '../domain/types.ts';

// Left-to-right nibbles follow catalog order. The first ID is bit 0 (the
// least significant bit) of the first hex digit. Unused high bits must be zero.
// Nibble arithmetic avoids JavaScript's 32-bit bitwise integer limit.
export function encodeBitset(selection: Selection<string>, ids: readonly string[]): string {
  const selected = new Set(selection === 'all' ? ids : selection);
  if (!selected.size || (selection !== 'all' && selected.size !== selection.length) ||
      [...selected].some(id => !ids.includes(id))) throw new Error('Invalid bitset selection.');
  let hex = '';
  for (let start = 0; start < ids.length; start += 4) {
    let nibble = 0;
    for (let bit = 0; bit < 4 && start + bit < ids.length; bit++) {
      if (selected.has(ids[start + bit])) nibble += 2 ** bit;
    }
    hex += nibble.toString(16).toUpperCase();
  }
  return hex;
}

export function decodeBitset(value: unknown, ids: readonly string[]): Selection<string> {
  if (typeof value !== 'string' || value.length !== Math.ceil(ids.length / 4) || !/^[0-9A-Fa-f]+$/.test(value)) {
    throw new Error('Invalid selection bitset format.');
  }
  const selected: string[] = [];
  for (let digit = 0; digit < value.length; digit++) {
    const nibble = Number.parseInt(value[digit], 16);
    for (let bit = 0; bit < 4; bit++) {
      if (!(nibble & (1 << bit))) continue;
      const index = digit * 4 + bit;
      if (index >= ids.length) throw new Error('Selection bitset has nonzero unused bits.');
      selected.push(ids[index]);
    }
  }
  if (!selected.length) throw new Error('A shared selection cannot be empty.');
  return selected.length === ids.length ? 'all' : selected as [string, ...string[]];
}

export function assertCatalogMembership(ids: readonly string[], current: readonly { readonly id: string }[]): void {
  if (new Set(ids).size !== ids.length || current.length !== ids.length ||
      new Set(current.map(item => item.id)).size !== ids.length || current.some(item => !ids.includes(item.id))) {
    throw new Error('The option catalog has changed. A new share-link catalog revision is required.');
  }
}
