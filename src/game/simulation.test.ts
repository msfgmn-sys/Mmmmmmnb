import test from 'node:test';
import assert from 'node:assert/strict';
import { EGYPT_GOVERNORATES, GOVERNORATE_BY_ID } from '../data/egyptMap';
import {
  advanceTripProgress,
  calculateFleetTripBonus,
  createInitialEconomy,
  createInitialVehicleState,
  createTrip,
  performMaintenance,
  purchaseFleetBus,
  refuelVehicle,
  shiftGearDown,
  shiftGearUp,
  stepVehiclePhysics,
} from './simulation';

test('Egypt map contains all 27 governorates with cities, landmarks, and valid links', () => {
  assert.equal(EGYPT_GOVERNORATES.length, 27);
  const ids = new Set(EGYPT_GOVERNORATES.map((g) => g.id));
  assert.equal(ids.size, 27);

  for (const gov of EGYPT_GOVERNORATES) {
    assert.ok(gov.cities.length >= 4, `${gov.nameAr} must have cities/centers/villages`);
    assert.ok(gov.landmarks.length >= 2, `${gov.nameAr} must have landmarks`);
    assert.ok(gov.stops.length >= 2, `${gov.nameAr} must have microbus stops`);
    for (const link of gov.roadLinks) {
      assert.ok(GOVERNORATE_BY_ID[link.toId], `Invalid roadLink target: ${link.toId}`);
    }
  }
});

test('Vehicle accelerates in gear 1, stays stationary in neutral or with handbrake', () => {
  const idle = createInitialVehicleState();
  idle.throttle = 1;
  idle.gear = '1';
  let moving = idle;
  for (let i = 0; i < 40; i++) {
    moving = stepVehiclePhysics(moving, {
      dt: 0.05,
      transmission: 'auto',
      engineLevel: 1,
      roadType: 'طريق سريع',
      weather: 'clear',
    });
  }
  assert.ok(moving.speedKmh > 25, `Expected speed > 25 km/h, got ${moving.speedKmh}`);
  assert.ok(moving.fuel < idle.fuel, 'Fuel should decrease while driving');

  // Neutral gear must not accelerate forward
  const neutral = createInitialVehicleState();
  neutral.gear = 'N';
  neutral.throttle = 1;
  const afterNeutral = stepVehiclePhysics(neutral, {
    dt: 0.05,
    transmission: 'manual',
    engineLevel: 1,
    roadType: 'طريق سريع',
    weather: 'clear',
  });
  assert.equal(afterNeutral.speedKmh, 0);

  // Handbrake locks movement
  const braked = createInitialVehicleState();
  braked.handbrake = true;
  braked.throttle = 1;
  const afterBrake = stepVehiclePhysics(braked, {
    dt: 0.05,
    transmission: 'auto',
    engineLevel: 1,
    roadType: 'طريق سريع',
    weather: 'clear',
  });
  assert.equal(afterBrake.speedKmh, 0);
});

test('Manual gear shifting & clutch engagement work as expected', () => {
  assert.equal(shiftGearUp('1'), '2');
  assert.equal(shiftGearUp('5'), '5');
  assert.equal(shiftGearDown('1'), 'N');
  assert.equal(shiftGearDown('N'), 'R');

  const clutched = createInitialVehicleState();
  clutched.gear = '1';
  clutched.clutchEngaged = true;
  clutched.throttle = 1;
  const next = stepVehiclePhysics(clutched, {
    dt: 0.05,
    transmission: 'manual',
    engineLevel: 1,
    roadType: 'طريق سريع',
    weather: 'clear',
  });
  assert.equal(next.speedKmh, 0);
  assert.ok(next.rpm > 820, 'Engine revs freely when clutch is pressed');
});

test('Trip boarding requires open door & stop, and completion awards EGP fare', () => {
  const trip = createTrip('cairo', 'giza', 4);
  const v = createInitialVehicleState();
  v.worldZ = 140; // Bus stop zone
  v.speedKmh = 0;
  v.doorsOpen = false;

  const closedResult = advanceTripProgress(trip, v, 0.05);
  assert.equal(closedResult.boardedNow, 0);

  v.doorsOpen = true;
  const openResult = advanceTripProgress(trip, v, 0.05);
  assert.ok(openResult.boardedNow > 0, 'Passengers board when stopped with door open');
  assert.ok(openResult.trip.passengers > 4);

  // Finish trip
  const nearEndTrip = { ...openResult.trip, drivenKm: openResult.trip.totalDistanceKm - 0.001 };
  v.speedKmh = 90;
  v.doorsOpen = false;
  const finishResult = advanceTripProgress(nearEndTrip, v, 0.05);
  assert.equal(finishResult.completedNow, true);
  assert.ok(finishResult.earnedEgp > 0);
});

test('Gas station refuel, maintenance, and fleet bus purchase enforce budget rules', () => {
  let econ = createInitialEconomy();
  let v = createInitialVehicleState();
  v.fuel = 40;
  v.damage = 30;

  const refueled = refuelVehicle(v, econ, 30);
  assert.ok(refueled.vehicle.fuel > 40);
  assert.ok(refueled.economy.moneyEgp < econ.moneyEgp);
  v = refueled.vehicle;
  econ = refueled.economy;

  const repaired = performMaintenance(v, econ, 'repair');
  assert.equal(repaired.success, true);
  assert.equal(repaired.vehicle.damage, 0);
  econ = repaired.economy;

  // Buy fleet bus #0 (3500 EGP) -> may succeed or fail depending on remaining balance
  const startMoney = econ.moneyEgp;
  const buy = purchaseFleetBus(econ, 0);
  if (startMoney >= 3500) {
    assert.equal(buy.success, true);
    assert.equal(buy.economy.fleet.length, 2);
    assert.ok(calculateFleetTripBonus(buy.economy) > 0);
  } else {
    assert.equal(buy.success, false);
  }
});
