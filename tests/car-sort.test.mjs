import test from 'node:test';
import assert from 'node:assert/strict';
import { cars } from '../src/domain/cars.ts';
import { findCars, carYear } from '../src/domain/car-catalog.ts';
import { carColumns, nextCarSort, sortCars } from '../src/domain/car-sort.ts';

test('each column cycles default to ascending to descending to default and switching resets direction', () => {
  for (const {key} of carColumns) {
    const ascending = nextCarSort(null,key);
    assert.deepEqual(ascending,{key,direction:'ascending'});
    const descending = nextCarSort(ascending,key);
    assert.deepEqual(descending,{key,direction:'descending'});
    assert.equal(nextCarSort(descending,key),null);
  }
  assert.deepEqual(nextCarSort({key:'pp',direction:'ascending'},'year'),{key:'year',direction:'ascending'});
  assert.deepEqual(nextCarSort({key:'year',direction:'descending'},'pp'),{key:'pp',direction:'ascending'});
});

test('PP sorts numerically without mutating catalog order and default restores that order', () => {
  const abarth = findCars('','tnr125'), original = [...abarth];
  assert.deepEqual(sortCars(abarth,{key:'pp',direction:'ascending'}).map(car=>car.pp),[197.23,258,413.29]);
  assert.deepEqual(sortCars(abarth,{key:'pp',direction:'descending'}).map(car=>car.pp),[413.29,258,197.23]);
  assert.deepEqual(abarth,original);
  assert.deepEqual(sortCars(abarth,null),original);
});

test('year is numeric, unavailable metadata stays last in both directions, and equal keys stay stable', () => {
  for (const direction of ['ascending','descending']) {
    const sorted = sortCars(cars,{key:'year',direction});
    const years = sorted.filter(car=>carYear(car.name)!=='--').map(car=>Number(carYear(car.name)));
    assert.ok(years.every((year,i)=>i===0 || (direction==='ascending' ? year>=years[i-1] : year<=years[i-1])));
    assert.ok(sorted.slice(years.length).every(car=>carYear(car.name)==='--'));
    const groups = sortCars(cars,{key:'group',direction});
    const firstMissing = groups.findIndex(car=>['Gr.N','Gr.X'].includes(car.group));
    assert.ok(groups.slice(firstMissing).every(car=>['Gr.N','Gr.X'].includes(car.group)));
    const fr = cars.filter(car=>car.drivetrain==='FR').slice(0,4);
    assert.deepEqual(sortCars(fr,{key:'drivetrain',direction}),fr);
  }
});
