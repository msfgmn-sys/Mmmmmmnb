export type EgyptRegion =
  | 'القاهرة الكبرى'
  | 'الدلتا'
  | 'القناة وسيناء'
  | 'البحر الأحمر'
  | 'الصعيد'
  | 'الصحراء الغربية';

export type BiomeType =
  | 'cairo_urban'
  | 'giza_pyramids'
  | 'coastal_alex'
  | 'suez_canal'
  | 'red_sea'
  | 'upper_egypt'
  | 'delta_green'
  | 'desert_oasis';

export type RoadType = 'طريق سريع' | 'محور حضري' | 'طريق زراعي' | 'طريق صحراوي';

export interface RoadLink {
  toId: string;
  distanceKm: number;
  roadType: RoadType;
  speedLimitKmh: number;
  tollEgp: number;
}

export interface Governorate {
  id: string;
  nameAr: string;
  region: EgyptRegion;
  coords: { x: number; y: number }; // 0..1000 SVG map space
  biome: BiomeType;
  cities: string[]; // المدن والمراكز والقرى
  landmarks: string[];
  stops: string[]; // مواقف الميكروباص الشهيرة
  fareBaseEgp: number;
  trafficDensity: number; // 0.2 .. 1.0
  roadLinks: RoadLink[];
}

export type GearPosition = 'R' | 'N' | '1' | '2' | '3' | '4' | '5';
export type CameraMode = 'chase' | 'cockpit' | 'hood' | 'orbit';
export type GraphicsQuality = 'low' | 'medium' | 'high';
export type WeatherType = 'clear' | 'fog' | 'sandstorm' | 'rain';
export type TransmissionMode = 'auto' | 'manual';

export interface VehicleCustomization {
  paintColor: string;
  liveryColor: string;
  rimStyle: 'classic' | 'chrome' | 'sport';
  headlightStyle: 'halogen' | 'led_white' | 'xenon_gold';
  engineLevel: 1 | 2 | 3; // 1: 150hp, 2: 190hp, 3: 240hp Turbo
  seatStyle: 'standard' | 'velvet_red' | 'luxury_leather';
  dashboardTheme: 'classic_wood' | 'carbon_sport' | 'royal_beige';
  hasRoofRack: boolean;
  hasNeonTrim: boolean;
  plateNumber: string;
}

export interface FleetBus {
  id: string;
  name: string;
  routeLabel: string;
  dailyIncomeEgp: number;
  condition: number; // 0..100
}

export interface VehicleState {
  speedKmh: number; // signed: negative in reverse
  rpm: number; // 750..4500
  gear: GearPosition;
  clutchEngaged: boolean; // true = pedal pressed down (disengaged from engine)
  throttle: number; // 0..1
  brake: number; // 0..1
  steerInput: number; // -1 (right in RTL or left) .. +1
  steerAngle: number; // current visual wheel angle
  handbrake: boolean;
  fuel: number; // 0..100 %
  engineTemp: number; // 70..120 C
  damage: number; // 0..100 % (0 = pristine)
  tireWear: number; // 0..100 % (100 = brand new)
  oilHealth: number; // 0..100 % (100 = fresh oil)
  doorsOpen: boolean;
  headlightsOn: boolean;
  wipersOn: boolean;
  hornActive: boolean;
  leftIndicator: boolean;
  rightIndicator: boolean;
  laneOffset: number; // -6 .. +6 meters from road center
  worldZ: number; // forward distance in meters
  headingRad: number;
}

export interface ActiveTrip {
  id: string;
  fromGovId: string;
  toGovId: string;
  fromStop: string;
  toStop: string;
  roadType: RoadType;
  speedLimitKmh: number;
  totalDistanceKm: number;
  drivenKm: number;
  passengers: number;
  maxPassengers: number;
  farePerPassengerEgp: number;
  tollPaidEgp: number;
  startedAt: number;
  passengersBoardedTotal: number;
  nextStopKm: number;
  completed: boolean;
}

export interface GameSettings {
  graphicsQuality: GraphicsQuality;
  weather: WeatherType;
  timeOfDay: number; // 0..24 hours
  autoDayNight: boolean;
  transmission: TransmissionMode;
  soundMuted: boolean;
  showTouchControls: boolean;
}

export interface EconomyState {
  moneyEgp: number;
  companyName: string;
  companyLevel: number;
  fleet: FleetBus[];
  completedTrips: number;
  totalKmDriven: number;
  totalPassengersCarried: number;
  currentGovId: string;
  unlockedGovIds: string[];
}

export type GameScreenState =
  | 'title'
  | 'playing'
  | 'paused'
  | 'map'
  | 'garage'
  | 'station'
  | 'settings';

export interface NearbyZone {
  type: 'none' | 'gas_station' | 'workshop' | 'bus_stop' | 'toll_gate';
  label: string;
  distanceM: number;
}

export interface HudSnapshot {
  speedKmh: number;
  rpm: number;
  gear: GearPosition;
  fuel: number;
  engineTemp: number;
  damage: number;
  tireWear: number;
  oilHealth: number;
  handbrake: boolean;
  doorsOpen: boolean;
  headlightsOn: boolean;
  wipersOn: boolean;
  cameraMode: CameraMode;
  laneOffset: number;
  worldZ: number;
  nearbyZone: NearbyZone;
  timeOfDay: number;
}
