import { carGroup, carYear, type Car } from './car-catalog.ts';

export const carColumns = [
  { key: 'name', label: 'Car name' }, { key: 'pp', label: 'PP' },
  { key: 'year', label: 'Year' }, { key: 'drivetrain', label: 'Drivetrain' },
  { key: 'aspiration', label: 'Aspiration' }, { key: 'group', label: 'Group' },
] as const;
export type CarSortKey = typeof carColumns[number]['key'];
export type CarSort = { key: CarSortKey; direction: 'ascending' | 'descending' } | null;

export function nextCarSort(current: CarSort, key: CarSortKey): CarSort {
  if (current?.key !== key) return { key, direction: 'ascending' };
  return current.direction === 'ascending' ? { key, direction: 'descending' } : null;
}
const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
function value(car: Car, key: CarSortKey): number | string | null {
  if (key === 'year') { const year = carYear(car.name); return year === '--' ? null : Number(year); }
  const result = key === 'group' ? carGroup(car.group) : car[key];
  return result === '--' || result === '---' ? null : result;
}
export function sortCars(cars: readonly Car[], sort: CarSort): readonly Car[] {
  if (!sort) return cars;
  const direction = sort.direction === 'ascending' ? 1 : -1;
  return [...cars].sort((left, right) => {
    const a = value(left, sort.key), b = value(right, sort.key);
    // Unavailable values stay last in both directions; equal values keep catalog order.
    if (a === null) return b === null ? 0 : 1;
    if (b === null) return -1;
    return direction * (typeof a === 'number' && typeof b === 'number' ? a - b : collator.compare(String(a), String(b)));
  });
}
