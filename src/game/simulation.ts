import { EGYPT_GOVERNORATES, GOVERNORATE_BY_ID } from '../data/egyptMap';
import {
  ActiveTrip,
  EconomyState,
  FleetBus,
  GameSettings,
  GearPosition,
  NearbyZone,
  RoadType,
  TransmissionMode,
  VehicleCustomization,
  VehicleState,
} from './types';

export const DEFAULT_CUSTOMIZATION: VehicleCustomization = {
  paintColor: '#f3f4f6', // أبيض مرسيدس كلاسيك
  liveryColor: '#c9881a', // خط ذهبي مصري
  rimStyle: 'classic',
  headlightStyle: 'halogen',
  engineLevel: 1,
  seatStyle: 'standard',
  dashboardTheme: 'classic_wood',
  hasRoofRack: false,
  hasNeonTrim: false,
  plateNumber: 'م ص ر 2027',
};

export const DEFAULT_SETTINGS: GameSettings = {
  graphicsQuality: 'medium',
  weather: 'clear',
  timeOfDay: 10.5, // 10:30 AM crisp Cairo sun
  autoDayNight: true,
  transmission: 'auto',
  soundMuted: false,
  showTouchControls: true,
};

export function createInitialVehicleState(): VehicleState {
  return {
    speedKmh: 0,
    rpm: 820,
    gear: '1',
    clutchEngaged: false,
    throttle: 0,
    brake: 0,
    steerInput: 0,
    steerAngle: 0,
    handbrake: false,
    fuel: 82,
    engineTemp: 86,
    damage: 0,
    tireWear: 95,
    oilHealth: 94,
    doorsOpen: false,
    headlightsOn: false,
    wipersOn: false,
    hornActive: false,
    leftIndicator: false,
    rightIndicator: false,
    laneOffset: 2.2, // right-hand driving lane
    worldZ: 0,
    headingRad: 0,
  };
}

export function createInitialEconomy(): EconomyState {
  return {
    moneyEgp: 4200,
    companyName: 'شركة النيل للنقل السياحي',
    companyLevel: 1,
    fleet: [
      {
        id: 'bus-1',
        name: 'مرسيدس سبرينتر 515 — الرئيسية',
        routeLabel: 'القاهرة ↔ الجيزة',
        dailyIncomeEgp: 0,
        condition: 100,
      },
    ],
    completedTrips: 0,
    totalKmDriven: 0,
    totalPassengersCarried: 0,
    currentGovId: 'cairo',
    unlockedGovIds: ['cairo', 'giza', 'qalyubia'],
  };
}

export function createTrip(
  fromGovId: string,
  toGovId: string,
  initialPassengers = 6
): ActiveTrip {
  const fromGov = GOVERNORATE_BY_ID[fromGovId] ?? EGYPT_GOVERNORATES[0];
  const toGov = GOVERNORATE_BY_ID[toGovId] ?? EGYPT_GOVERNORATES[1];
  const link = fromGov.roadLinks.find((l) => l.toId === toGovId);

  const distanceKm = link
    ? link.distanceKm
    : Math.max(
        25,
        Math.round(
          Math.hypot(
            fromGov.coords.x - toGov.coords.x,
            fromGov.coords.y - toGov.coords.y
          ) * 1.4
        )
      );

  const roadType: RoadType = link ? link.roadType : 'طريق سريع';
  const speedLimitKmh = link ? link.speedLimitKmh : 110;
  const tollEgp = link ? link.tollEgp : 25;
  const farePerPassengerEgp = Math.max(
    12,
    Math.round(fromGov.fareBaseEgp * 0.5 + distanceKm * 0.45)
  );

  // Scale distance in game-world km so trips are gratifying (~25-90 seconds of driving, proportional to real km)
  const scaledGameKm = Math.max(1.2, Math.min(18, Number((distanceKm * 0.08).toFixed(2))));

  return {
    id: `trip-${fromGovId}-${toGovId}-${Date.now()}`,
    fromGovId: fromGov.id,
    toGovId: toGov.id,
    fromStop: fromGov.stops[0] ?? fromGov.nameAr,
    toStop: toGov.stops[0] ?? toGov.nameAr,
    roadType,
    speedLimitKmh,
    totalDistanceKm: scaledGameKm,
    drivenKm: 0,
    passengers: Math.min(14, Math.max(0, initialPassengers)),
    maxPassengers: 14,
    farePerPassengerEgp,
    tollPaidEgp: tollEgp,
    startedAt: Date.now(),
    passengersBoardedTotal: initialPassengers,
    nextStopKm: Number((scaledGameKm * 0.35).toFixed(2)),
    completed: false,
  };
}

const GEAR_RATIOS: Record<GearPosition, number> = {
  R: -3.2,
  N: 0,
  '1': 3.7,
  '2': 2.25,
  '3': 1.5,
  '4': 1.08,
  '5': 0.82,
};

const GEAR_MAX_SPEED: Record<GearPosition, number> = {
  R: 32,
  N: 0,
  '1': 32,
  '2': 58,
  '3': 88,
  '4': 118,
  '5': 148,
};

export function shiftGearUp(gear: GearPosition): GearPosition {
  const order: GearPosition[] = ['R', 'N', '1', '2', '3', '4', '5'];
  const idx = order.indexOf(gear);
  return idx < order.length - 1 ? order[idx + 1] : gear;
}

export function shiftGearDown(gear: GearPosition): GearPosition {
  const order: GearPosition[] = ['R', 'N', '1', '2', '3', '4', '5'];
  const idx = order.indexOf(gear);
  return idx > 0 ? order[idx - 1] : gear;
}

export function getAutoGear(speedKmh: number, currentGear: GearPosition, throttle: number): GearPosition {
  if (currentGear === 'R' || currentGear === 'N') return currentGear;
  const absSpeed = Math.abs(speedKmh);
  if (absSpeed < 22) return '1';
  if (absSpeed < 44 + throttle * 6) return '2';
  if (absSpeed < 72 + throttle * 8) return '3';
  if (absSpeed < 102 + throttle * 8) return '4';
  return '5';
}

export interface PhysicsStepOptions {
  dt: number;
  transmission: TransmissionMode;
  engineLevel: 1 | 2 | 3;
  roadType: RoadType;
  weather: GameSettings['weather'];
  trafficPenaltyFactor?: number;
}

/**
 * Advances Mercedes Sprinter microbus physics for one clamped simulation step.
 */
export function stepVehiclePhysics(
  state: VehicleState,
  opts: PhysicsStepOptions
): VehicleState {
  const dt = Math.min(Math.max(opts.dt, 0), 0.05);
  if (dt === 0) return state;

  const next = { ...state };

  // Automatic shifting when in forward gears
  if (opts.transmission === 'auto' && next.gear !== 'R' && next.gear !== 'N') {
    next.gear = getAutoGear(next.speedKmh, next.gear, next.throttle);
  }

  const enginePowerMultiplier =
    opts.engineLevel === 3 ? 1.38 : opts.engineLevel === 2 ? 1.18 : 1.0;

  // Tire grip & damage efficiency
  const tireGrip = 0.65 + (next.tireWear / 100) * 0.35;
  const weatherGrip =
    opts.weather === 'rain' ? 0.84 : opts.weather === 'sandstorm' ? 0.9 : 1.0;
  const roadGrip =
    opts.roadType === 'طريق سريع'
      ? 1.0
      : opts.roadType === 'محور حضري'
      ? 0.96
      : opts.roadType === 'طريق زراعي'
      ? 0.88
      : 0.92;
  const damageFactor = Math.max(0.45, 1 - next.damage * 0.0045);

  const hasFuel = next.fuel > 0.05;
  const gearRatio = GEAR_RATIOS[next.gear];
  const clutchDisconnected =
    opts.transmission === 'manual' && next.clutchEngaged;

  let accelKmhPerSec = 0;

  // Engine drive force
  if (hasFuel && gearRatio !== 0 && !clutchDisconnected && !next.handbrake) {
    const torqueBase = 24 * enginePowerMultiplier * damageFactor;
    const gearMax = GEAR_MAX_SPEED[next.gear] * (0.92 + opts.engineLevel * 0.06);
    if (next.gear === 'R') {
      if (next.throttle > 0) {
        const headroom = Math.max(0, 1 - Math.abs(next.speedKmh) / gearMax);
        accelKmhPerSec -= next.throttle * torqueBase * 0.85 * headroom;
      }
    } else {
      if (next.throttle > 0) {
        const headroom = Math.max(0, 1 - next.speedKmh / gearMax);
        accelKmhPerSec +=
          next.throttle * torqueBase * (gearRatio / 2.2) * headroom * tireGrip * roadGrip;
      }
    }
  }

  // Rolling & aerodynamic drag
  const drag =
    -next.speedKmh * 0.16 -
    Math.sign(next.speedKmh) * next.speedKmh * next.speedKmh * 0.0014;
  accelKmhPerSec += drag;

  // Braking & Handbrake
  if (next.brake > 0) {
    const brakeDecel = 56 * tireGrip * weatherGrip;
    if (Math.abs(next.speedKmh) > 0.5) {
      accelKmhPerSec -= Math.sign(next.speedKmh) * next.brake * brakeDecel;
    } else {
      next.speedKmh = 0;
    }
  }

  if (next.handbrake) {
    if (Math.abs(next.speedKmh) > 0.4) {
      accelKmhPerSec -= Math.sign(next.speedKmh) * 62 * tireGrip;
    } else {
      next.speedKmh = 0;
    }
  }

  // Off-asphalt shoulder penalty
  if (Math.abs(next.laneOffset) > 4.6) {
    accelKmhPerSec -= Math.sign(next.speedKmh) * 14;
  }

  next.speedKmh += accelKmhPerSec * dt;
  if (Math.abs(next.speedKmh) < 0.18 && next.throttle < 0.05) {
    next.speedKmh = 0;
  }
  const topCap = 148 + (opts.engineLevel - 1) * 12;
  next.speedKmh = Math.max(-35, Math.min(topCap, next.speedKmh));

  // Manual clutch stall protection / RPM calculation
  if (!hasFuel) {
    next.rpm = Math.max(0, next.rpm - 1800 * dt);
  } else if (gearRatio === 0 || clutchDisconnected) {
    const targetRev = 820 + next.throttle * 2900;
    next.rpm += (targetRev - next.rpm) * Math.min(1, dt * 8);
  } else {
    const wheelRpm =
      820 + (Math.abs(next.speedKmh) / Math.max(20, GEAR_MAX_SPEED[next.gear])) * 3100;
    const loadRev = wheelRpm + next.throttle * 340;
    next.rpm += (Math.min(4600, loadRev) - next.rpm) * Math.min(1, dt * 7);
  }

  // Steering & Lateral Lane Physics
  const targetSteer = next.steerInput * 0.45;
  next.steerAngle += (targetSteer - next.steerAngle) * Math.min(1, dt * 10);

  const speedMetersPerSec = next.speedKmh / 3.6;
  const steerEffectiveness = Math.min(1, Math.abs(next.speedKmh) / 14);
  const lateralDelta =
    next.steerAngle *
    speedMetersPerSec *
    0.55 *
    steerEffectiveness *
    weatherGrip *
    dt;

  next.laneOffset = Math.max(-6.2, Math.min(6.2, next.laneOffset + lateralDelta));
  next.headingRad = next.steerAngle * 0.28 * steerEffectiveness;
  next.worldZ += speedMetersPerSec * dt;

  // Fuel consumption, thermal model, oil & tire wear
  if (hasFuel) {
    const fuelRatePerSec =
      (0.012 + next.throttle * 0.055 + (next.rpm / 4500) * 0.028) /
      (1 + (opts.engineLevel - 1) * 0.08);
    next.fuel = Math.max(0, next.fuel - fuelRatePerSec * dt);
  }

  const oilCooling = 0.7 + (next.oilHealth / 100) * 0.3;
  const targetTemp = hasFuel
    ? 84 + (next.rpm / 4500) * 20 + (1 - oilCooling) * 16
    : 72;
  next.engineTemp += (targetTemp - next.engineTemp) * Math.min(1, dt * 0.25);

  if (Math.abs(speedMetersPerSec) > 1) {
    const distKmStep = Math.abs(speedMetersPerSec * dt) / 1000;
    next.tireWear = Math.max(0, next.tireWear - distKmStep * 0.65);
    next.oilHealth = Math.max(0, next.oilHealth - distKmStep * 0.45);
  }

  return next;
}

export function detectNearbyZone(worldZ: number): NearbyZone {
  // World zones repeat predictably along the highway:
  // Every 420m: Bus Stop (at +140m), Gas Station & Workshop (at +290m), Toll Gate (at +410m)
  const mod = ((worldZ % 420) + 420) % 420;
  const checks: Array<{ center: number; type: NearbyZone['type']; label: string }> = [
    { center: 140, type: 'bus_stop', label: 'موقف ركاب' },
    { center: 290, type: 'gas_station', label: 'محطة بنزين وورشة صيانة' },
    { center: 410, type: 'toll_gate', label: 'بوابة رسوم الطريق' },
  ];

  for (const item of checks) {
    const dist = Math.abs(mod - item.center);
    if (dist <= 26) {
      return {
        type: item.type,
        label: item.label,
        distanceM: Math.round(dist),
      };
    }
  }
  return { type: 'none', label: '', distanceM: 999 };
}

export interface TripTickResult {
  trip: ActiveTrip;
  earnedEgp: number;
  boardedNow: number;
  disembarkedNow: number;
  completedNow: boolean;
}

export function advanceTripProgress(
  trip: ActiveTrip,
  vehicle: VehicleState,
  dt: number
): TripTickResult {
  if (trip.completed) {
    return {
      trip,
      earnedEgp: 0,
      boardedNow: 0,
      disembarkedNow: 0,
      completedNow: false,
    };
  }

  const nextTrip = { ...trip };
  const speedMetersPerSec = Math.max(0, vehicle.speedKmh / 3.6);
  const deltaKm = (speedMetersPerSec * dt) / 1000;
  nextTrip.drivenKm = Math.min(nextTrip.totalDistanceKm, nextTrip.drivenKm + deltaKm);

  let earnedEgp = 0;
  let boardedNow = 0;
  let disembarkedNow = 0;

  // Check if at a bus stop and stopped with doors open
  const zone = detectNearbyZone(vehicle.worldZ);
  const isStoppedAtStop =
    zone.type === 'bus_stop' &&
    vehicle.doorsOpen &&
    Math.abs(vehicle.speedKmh) < 4;

  if (isStoppedAtStop && nextTrip.passengers < nextTrip.maxPassengers) {
    // Board up to 3 passengers per stop visit
    if (nextTrip.drivenKm >= nextTrip.nextStopKm || nextTrip.drivenKm < 0.25) {
      const seatsAvailable = nextTrip.maxPassengers - nextTrip.passengers;
      boardedNow = Math.min(seatsAvailable, 3);
      nextTrip.passengers += boardedNow;
      nextTrip.passengersBoardedTotal += boardedNow;
      nextTrip.nextStopKm = Number(
        (nextTrip.drivenKm + nextTrip.totalDistanceKm * 0.28).toFixed(2)
      );
    }
  }

  // Mid-trip dropoff & pickup simulation at intermediate stops
  if (
    isStoppedAtStop &&
    nextTrip.drivenKm > nextTrip.totalDistanceKm * 0.4 &&
    nextTrip.passengers > 2 &&
    boardedNow === 0
  ) {
    disembarkedNow = 1;
    nextTrip.passengers -= 1;
    earnedEgp += Math.round(nextTrip.farePerPassengerEgp * 0.6);
  }

  let completedNow = false;
  if (nextTrip.drivenKm >= nextTrip.totalDistanceKm) {
    nextTrip.completed = true;
    completedNow = true;
    earnedEgp += nextTrip.passengers * nextTrip.farePerPassengerEgp;
    disembarkedNow += nextTrip.passengers;
    nextTrip.passengers = 0;
  }

  return {
    trip: nextTrip,
    earnedEgp,
    boardedNow,
    disembarkedNow,
    completedNow,
  };
}

export const FUEL_PRICE_PER_LITER_EGP = 13.75; // realistic Egyptian 92 octane price

export function refuelVehicle(
  vehicle: VehicleState,
  economy: EconomyState,
  litersRequested: number
): { vehicle: VehicleState; economy: EconomyState; costEgp: number; addedPercent: number } {
  const missingPercent = Math.max(0, 100 - vehicle.fuel);
  const actualPercent = Math.min(missingPercent, litersRequested);
  const costEgp = Math.round(actualPercent * FUEL_PRICE_PER_LITER_EGP * 0.65);

  if (actualPercent <= 0 || economy.moneyEgp < costEgp) {
    return { vehicle, economy, costEgp: 0, addedPercent: 0 };
  }

  return {
    vehicle: { ...vehicle, fuel: Math.min(100, vehicle.fuel + actualPercent) },
    economy: { ...economy, moneyEgp: economy.moneyEgp - costEgp },
    costEgp,
    addedPercent: actualPercent,
  };
}

export function performMaintenance(
  vehicle: VehicleState,
  economy: EconomyState,
  service: 'repair' | 'tires' | 'oil'
): { vehicle: VehicleState; economy: EconomyState; costEgp: number; success: boolean } {
  const prices = {
    repair: Math.max(80, Math.round(vehicle.damage * 14)),
    tires: 650,
    oil: 320,
  };

  const costEgp = prices[service];
  if (economy.moneyEgp < costEgp) {
    return { vehicle, economy, costEgp: 0, success: false };
  }

  if (service === 'repair' && vehicle.damage <= 0.5) {
    return { vehicle, economy, costEgp: 0, success: false };
  }
  if (service === 'tires' && vehicle.tireWear >= 98) {
    return { vehicle, economy, costEgp: 0, success: false };
  }
  if (service === 'oil' && vehicle.oilHealth >= 98) {
    return { vehicle, economy, costEgp: 0, success: false };
  }

  const nextVehicle = { ...vehicle };
  if (service === 'repair') nextVehicle.damage = 0;
  if (service === 'tires') nextVehicle.tireWear = 100;
  if (service === 'oil') nextVehicle.oilHealth = 100;

  return {
    vehicle: nextVehicle,
    economy: { ...economy, moneyEgp: economy.moneyEgp - costEgp },
    costEgp,
    success: true,
  };
}

export const FLEET_BUS_CATALOG: Array<{
  name: string;
  routeLabel: string;
  priceEgp: number;
  dailyIncomeEgp: number;
}> = [
  {
    name: 'مرسيدس سبرينتر 416 — خط الدائري',
    routeLabel: 'رمسيس ↔ 6 أكتوبر',
    priceEgp: 3500,
    dailyIncomeEgp: 420,
  },
  {
    name: 'مرسيدس سبرينتر 519 — خط الصحراوي',
    routeLabel: 'الجيزة ↔ الإسكندرية',
    priceEgp: 6200,
    dailyIncomeEgp: 780,
  },
  {
    name: 'مرسيدس توريسمو VIP — خط القناة',
    routeLabel: 'القاهرة ↔ الإسماعيلية وبورسعيد',
    priceEgp: 9500,
    dailyIncomeEgp: 1250,
  },
  {
    name: 'مرسيدس VIP إكسبريس — خط الصعيد والبحر الأحمر',
    routeLabel: 'القاهرة ↔ الغردقة والأقصر',
    priceEgp: 14000,
    dailyIncomeEgp: 1950,
  },
];

export function purchaseFleetBus(
  economy: EconomyState,
  catalogIndex: number
): { economy: EconomyState; success: boolean } {
  const item = FLEET_BUS_CATALOG[catalogIndex];
  if (!item || economy.moneyEgp < item.priceEgp) {
    return { economy, success: false };
  }

  const newBus: FleetBus = {
    id: `bus-${Date.now()}-${economy.fleet.length + 1}`,
    name: item.name,
    routeLabel: item.routeLabel,
    dailyIncomeEgp: item.dailyIncomeEgp,
    condition: 100,
  };

  const nextFleet = [...economy.fleet, newBus];
  return {
    economy: {
      ...economy,
      moneyEgp: economy.moneyEgp - item.priceEgp,
      fleet: nextFleet,
      companyLevel: Math.min(10, 1 + Math.floor(nextFleet.length / 2)),
    },
    success: true,
  };
}

export function calculateFleetTripBonus(economy: EconomyState): number {
  return economy.fleet
    .slice(1)
    .reduce((sum, bus) => sum + Math.round(bus.dailyIncomeEgp * 0.45), 0);
}
