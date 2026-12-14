import test from 'node:test';
import assert from 'node:assert/strict';
import { cars } from '../src/domain/cars.ts';
import { carManufacturers, findCars, carYear, carGroup, carDetails } from '../src/domain/car-catalog.ts';
import { legacySettingsTarget } from '../src/ui/navigation.ts';

test('complete text catalog has unique cars and valid manufacturer membership', () => {
  assert.equal(cars.length, 587);
  assert.equal(new Set(cars.map(car => car.id)).size, cars.length);
  assert.equal(carManufacturers.length, 78);
  assert.equal(carManufacturers.reduce((sum, item) => sum + item.count, 0), cars.length);
  assert.ok(carManufacturers.every(item => item.count > 0));
  for (const car of cars) {
    assert.ok(carManufacturers.some(item => item.id === car.manufacturerId));
    assert.ok(car.name.trim()); assert.ok(Number.isFinite(car.pp));
  }
});

test('car name search is case and accent insensitive and respects manufacturer', () => {
  assert.equal(findCars('').length, cars.length);
  const result = findCars('  VEYRON  ');
  assert.ok(result.length > 0); assert.ok(result.every(car => /veyron/i.test(car.name)));
  assert.ok(findCars('megane').some(car => /Mégane/.test(car.name)));
  assert.equal(findCars('veyron','tnr28').length, 0);
  assert.ok(findCars('','tnr28').every(car => car.manufacturerId === 'tnr28'));
  assert.deepEqual(findCars('no matching car name'), []);
});

test('display metadata preserves PP, hides retired groups, and only derives explicit years', () => {
  assert.equal(carYear("Nissan 180SX Type X '96"), '1996');
  assert.equal(carYear("Mercedes-Benz S Barker Tourer '29"), '1929');
  assert.equal(carYear("AFEELA 1 '26"), '2026');
  assert.equal(carYear("Honda NSX GT500 '00"), '2000');
  assert.equal(carYear('HYUNDAI N 2025 Vision Gran Turismo'), '--');
  assert.equal(carYear('Gran Turismo Red Bull X2014 Standard'), '--');
  assert.equal(carGroup('Gr.N'), '--'); assert.equal(carGroup('Gr.X'), '--');
  assert.equal(carGroup('Gr.3'), 'Gr. 3'); assert.equal(carGroup('Gr.B'), 'Gr. B');
  assert.deepEqual(carDetails(cars[0]), [['PP','462.57'],['Year','1996'],['Drivetrain','FR'],['Aspiration','TC'],['Group','--']]);
});

test('legacy settings links redirect within the static project path with identical fragments', () => {
  for (const page of ['https://example.com/project/','https://example.com/project/index.html']) {
    const hash = '#settings=%7B%22version%22%3A6%7D';
    assert.equal(legacySettingsTarget(page + hash), 'https://example.com/project/settings.html' + hash);
    assert.equal(legacySettingsTarget(page + '#settings'), 'https://example.com/project/settings.html#settings');
    assert.equal(legacySettingsTarget(page), null);
    assert.equal(legacySettingsTarget(page + '#home'), null);
  }
});
