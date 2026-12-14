import { cars } from './cars.ts';
import { manufacturers } from './manufacturers.ts';

export type Car = typeof cars[number];
function normalized(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
}
export function findCars(query: string, manufacturerId: string | null = null): readonly Car[] {
  const search = normalized(query.trim());
  return cars.filter(car => (!manufacturerId || car.manufacturerId === manufacturerId) && normalized(car.name).includes(search));
}
export const carManufacturers = manufacturers.map(manufacturer => ({
  ...manufacturer, count: cars.filter(car => car.manufacturerId === manufacturer.id).length,
}));

/** Only interpret the explicit model-year suffix; do not infer years from model numbers. */
export function carYear(name: string): string {
  const match = /['’](\d{2})\s*$/.exec(name);
  if (!match) return '--';
  const year = Number(match[1]);
  // This catalog was collected in 2026. In particular, the Barker Tourer's '29 is 1929.
  return String((year <= 26 ? 2000 : 1900) + year);
}
export function carGroup(group: string): string {
  if (group === 'Gr.N' || group === 'Gr.X') return '--';
  return group.replace(/^Gr\./, 'Gr. ');
}
export function carDetails(car: Car) {
  return [
    ['PP', car.pp.toFixed(2)], ['Year', carYear(car.name)],
    ['Drivetrain', car.drivetrain], ['Aspiration', car.aspiration], ['Group', carGroup(car.group)],
  ] as const;
}
