export type SearchOption = { readonly id: string; readonly label: string };

function normalized(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
}

export function filterOptions(items: readonly SearchOption[], query: string): readonly SearchOption[] {
  const terms = normalized(query).trim().split(/\s+/).filter(Boolean);
  return items.filter(item => {
    const text = normalized(`${item.label} ${item.id}`);
    return terms.every(term => text.includes(term));
  });
}
