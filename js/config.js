/**
 * REAL BIKE SIMULATOR — Configuration & Persistence
 * Central definitions for bike models, unlock pricing, visual customization,
 * missions, lighting presets, gameplay settings, and localStorage persistence.
 */

export const STORAGE_KEY = 'real_bike_simulator_state_v2';

export const BIKE_MODELS = [
  {
    id: 'strada_600',
    name: 'Strada 600',
    category: 'Naked Streetfighter',
    displacement: '599 cc Inline-4',
    horsepower: 124,
    weightKg: 176,
    topSpeedKmh: 248,
    accelRate: 0.84,
    brakeRate: 0.96,
    handling: 1.16,
    maxRpm: 14800,
    redlineRpm: 13400,
    gearRatios: [2.85, 2.12, 1.69, 1.41, 1.22, 1.08],
    specPower: 64,
    specSpeed: 74,
    specHandling: 98,
    price: 0,
    bodyStyle: 'naked',
    engineTone: 'street',
    rearTireWidth: 0.19,
    description: 'Stripped-back agile streetfighter built for crisp city lane weaving.',
  },
  {
    id: 'veloce_s750',
    name: 'Veloce S750',
    category: 'Supersport',
    displacement: '749 cc Triple',
    horsepower: 158,
    weightKg: 181,
    topSpeedKmh: 278,
    accelRate: 0.94,
    brakeRate: 1.0,
    handling: 1.08,
    maxRpm: 15200,
    redlineRpm: 13900,
    gearRatios: [2.72, 2.02, 1.62, 1.36, 1.18, 1.05],
    specPower: 80,
    specSpeed: 86,
    specHandling: 94,
    price: 350,
    bodyStyle: 'supersport',
    engineTone: 'triple',
    rearTireWidth: 0.21,
    description: 'Balanced faired track machine with screaming triple midrange punch.',
  },
  {
    id: 'apex_r1000',
    name: 'Apex R1000',
    category: 'Superbike',
    displacement: '998 cc Inline-4',
    horsepower: 212,
    weightKg: 194,
    topSpeedKmh: 322,
    accelRate: 1.08,
    brakeRate: 1.08,
    handling: 0.95,
    maxRpm: 14500,
    redlineRpm: 13200,
    gearRatios: [2.58, 1.94, 1.55, 1.31, 1.15, 1.02],
    specPower: 98,
    specSpeed: 98,
    specHandling: 86,
    price: 800,
    bodyStyle: 'superbike',
    engineTone: 'superbike',
    rearTireWidth: 0.23,
    description: 'Full-aero flagship with MotoGP bi-plane winglets and brutal top end.',
  },
];

export const MISSIONS = [
  {
    id: 'freeride',
    name: 'Free Ride',
    type: 'freeride',
    summary: 'Endless highway cruise. Collect coins and set your best score.',
    targetLabel: 'Endless',
    targetValue: 0,
    timeLimitSec: 0,
    rewardCoins: 0,
    trafficDensity: null, // uses player's setting
  },
  {
    id: 'distance_run',
    name: 'Distance Target',
    type: 'distance',
    summary: 'Reach 2.5 KM down the expressway.',
    targetLabel: '2.5 KM',
    targetValue: 2.5,
    timeLimitSec: 0,
    rewardCoins: 180,
    trafficDensity: 'normal',
  },
  {
    id: 'traffic_survival',
    name: 'Survive Traffic',
    type: 'survival',
    summary: 'Stay alive in heavy traffic for 60 seconds.',
    targetLabel: '60s',
    targetValue: 60,
    timeLimitSec: 60,
    rewardCoins: 240,
    trafficDensity: 'heavy',
  },
  {
    id: 'checkpoint_dash',
    name: 'Checkpoint Dash',
    type: 'checkpoints',
    summary: 'Pass 6 highway checkpoint gates before time runs out.',
    targetLabel: '6 Gates',
    targetValue: 6,
    timeLimitSec: 55,
    checkpointBonusSec: 9,
    checkpointIntervalM: 280,
    rewardCoins: 260,
    trafficDensity: 'normal',
  },
  {
    id: 'timed_ride',
    name: 'Timed Ride',
    type: 'timed',
    summary: 'Cover 1.8 KM before the 45-second timer hits zero.',
    targetLabel: '1.8 KM / 45s',
    targetValue: 1.8,
    timeLimitSec: 45,
    rewardCoins: 250,
    trafficDensity: 'normal',
  },
];

export const PAINT_PRESETS = [
  { id: 'crimson_corsa', name: 'Crimson Corsa', primary: '#c81d25', secondary: '#1a1d24', accent: '#f3f4f6', metalness: 0.62, roughness: 0.22 },
  { id: 'alpine_white', name: 'Alpine White', primary: '#e9ecef', secondary: '#152238', accent: '#dc2626', metalness: 0.35, roughness: 0.2 },
  { id: 'cobalt_gp', name: 'Cobalt GP', primary: '#1d4ed8', secondary: '#0f172a', accent: '#f59e0b', metalness: 0.68, roughness: 0.22 },
  { id: 'stealth_carbon', name: 'Stealth Graphite', primary: '#20242c', secondary: '#0d0f13', accent: '#e11d48', metalness: 0.72, roughness: 0.28 },
  { id: 'racing_amber', name: 'Solar Amber', primary: '#d97706', secondary: '#14171d', accent: '#fef3c7', metalness: 0.62, roughness: 0.24 },
  { id: 'emerald_track', name: 'Emerald Track', primary: '#0f766e', secondary: '#111827', accent: '#e2e8f0', metalness: 0.6, roughness: 0.22 },
];

export const RIM_PRESETS = [
  { id: 'forged_gold', name: 'Forged Gold', color: '#c89b3c', metalness: 0.9, roughness: 0.24 },
  { id: 'matte_black', name: 'Satin Black', color: '#1a1d22', metalness: 0.55, roughness: 0.36 },
  { id: 'brushed_silver', name: 'Brushed Alloy', color: '#b9c0c9', metalness: 0.92, roughness: 0.22 },
  { id: 'racing_red', name: 'Anodized Red', color: '#b91c1c', metalness: 0.85, roughness: 0.26 },
];

export const VISOR_PRESETS = [
  { id: 'smoke', name: 'Dark Smoke', color: '#12161f', emissive: '#05080f', roughness: 0.06, metalness: 0.85 },
  { id: 'iridium_gold', name: 'Gold Mirror', color: '#c28f2c', emissive: '#221502', roughness: 0.05, metalness: 0.96 },
  { id: 'iridium_blue', name: 'Steel Blue', color: '#2563a8', emissive: '#041224', roughness: 0.05, metalness: 0.94 },
  { id: 'clear_tint', name: 'Clear Tint', color: '#78909c', emissive: '#000000', roughness: 0.08, metalness: 0.55 },
];

export const TIME_ORDER = ['midday', 'golden', 'sunset', 'night'];

export const TIME_PRESETS = {
  golden: {
    label: 'Golden Hour',
    skyTop: '#244b7a',
    skyMid: '#7aa0be',
    skyHorizon: '#f2c191',
    fogColor: '#e6bfa0',
    fogDensity: 0.0021,
    sunColor: '#ffe0b2',
    sunIntensity: 2.55,
    sunPos: [-95, 52, -160],
    hemiSky: '#98c1e6',
    hemiGround: '#594a3c',
    hemiIntensity: 0.88,
    rimColor: '#9fc5f8',
    rimIntensity: 0.72,
    exposure: 1.08,
    envIntensity: 0.85,
    streetLightsOn: 0.0,
    windowGlow: 0.14,
    starsOpacity: 0.0,
    cloudColor: '#fff1e0',
    cloudOpacity: 0.34,
    sunDiscColor: '#fff4dc',
    waterColor: '#2e75ad',
    nightFactor: 0.1,
    headlightAuto: false,
  },
  midday: {
    label: 'Day',
    skyTop: '#1f64b5',
    skyMid: '#5da0db',
    skyHorizon: '#c9e0f2',
    fogColor: '#c3d9eb',
    fogDensity: 0.0018,
    sunColor: '#fff6e8',
    sunIntensity: 2.8,
    sunPos: [75, 130, -90],
    hemiSky: '#a8d1f5',
    hemiGround: '#5f6853',
    hemiIntensity: 1.0,
    rimColor: '#dbeafe',
    rimIntensity: 0.55,
    exposure: 1.04,
    envIntensity: 0.9,
    streetLightsOn: 0.0,
    windowGlow: 0.04,
    starsOpacity: 0.0,
    cloudColor: '#f8fafc',
    cloudOpacity: 0.36,
    sunDiscColor: '#fffff2',
    waterColor: '#2e75ad',
    nightFactor: 0.0,
    headlightAuto: false,
  },
  sunset: {
    label: 'Sunset',
    skyTop: '#171d3b',
    skyMid: '#68385a',
    skyHorizon: '#e87f51',
    fogColor: '#8d535c',
    fogDensity: 0.0025,
    sunColor: '#ff9e64',
    sunIntensity: 2.1,
    sunPos: [-120, 22, -210],
    hemiSky: '#6e5c8e',
    hemiGround: '#322325',
    hemiIntensity: 0.72,
    rimColor: '#f4a261',
    rimIntensity: 0.95,
    exposure: 1.08,
    envIntensity: 0.68,
    streetLightsOn: 0.75,
    windowGlow: 0.78,
    starsOpacity: 0.35,
    cloudColor: '#f2a488',
    cloudOpacity: 0.28,
    sunDiscColor: '#ffc18c',
    waterColor: '#4b405c',
    nightFactor: 0.58,
    headlightAuto: true,
  },
  night: {
    label: 'Night',
    skyTop: '#050814',
    skyMid: '#0d152a',
    skyHorizon: '#1c2a46',
    fogColor: '#141e33',
    fogDensity: 0.0031,
    sunColor: '#a8c3f0',
    sunIntensity: 0.78,
    sunPos: [80, 95, -140],
    hemiSky: '#2c4270',
    hemiGround: '#111520',
    hemiIntensity: 0.56,
    rimColor: '#6b94db',
    rimIntensity: 0.82,
    exposure: 1.15,
    envIntensity: 0.45,
    streetLightsOn: 1.0,
    windowGlow: 1.0,
    starsOpacity: 0.95,
    cloudColor: '#1c2842',
    cloudOpacity: 0.14,
    sunDiscColor: '#dce8ff',
    waterColor: '#0f253f',
    nightFactor: 1.0,
    headlightAuto: true,
  },
};

export const CAMERA_MODES = [
  { id: 'chase', label: 'Chase' },
  { id: 'front', label: 'Front' },
  { id: 'cockpit', label: 'First-Person' },
  { id: 'low', label: 'Low Action' },
];

export const GRAPHICS_PRESETS = {
  low: {
    label: 'Low',
    maxPixelRatio: 1.0,
    shadows: false,
    shadowMapSize: 512,
    trafficCap: 8,
    fogScale: 1.25,
  },
  medium: {
    label: 'Medium',
    maxPixelRatio: 1.5,
    shadows: true,
    shadowMapSize: 1024,
    trafficCap: 14,
    fogScale: 1.0,
  },
  high: {
    label: 'High',
    maxPixelRatio: 2.0,
    shadows: true,
    shadowMapSize: 2048,
    trafficCap: 20,
    fogScale: 0.92,
  },
};

export const ROAD_CONFIG = {
  laneWidth: 3.8,
  lanesPerSide: 3,
  shoulderWidth: 2.4,
  medianWidth: 1.6,
  get carriagewayWidth() {
    return this.laneWidth * this.lanesPerSide;
  },
  get totalHalfWidth() {
    return this.medianWidth * 0.5 + this.carriagewayWidth + this.shoulderWidth;
  },
  laneCenters: [-10.3, -6.5, -2.7, 2.7, 6.5, 10.3],
  defaultPlayerLane: 4,
  rightBound: 13.8,
  leftBound: -13.8,
  chunkLength: 150,
  chunkCount: 8,
  worldSpan: 1200,
};

export const HIGHWAY_ZONES = [
  { id: 'city', label: 'Downtown Expressway', speedLimitKmh: 120 },
  { id: 'city', label: 'Downtown Expressway', speedLimitKmh: 120 },
  { id: 'bridge', label: 'Bayside Suspension Bridge', speedLimitKmh: 110 },
  { id: 'bridge', label: 'Bayside Suspension Bridge', speedLimitKmh: 110 },
  { id: 'mountain', label: 'North Ridge Pass', speedLimitKmh: 100 },
  { id: 'mountain', label: 'North Ridge Pass', speedLimitKmh: 100 },
  { id: 'coastal', label: 'Coastal Highway', speedLimitKmh: 130 },
  { id: 'coastal', label: 'Coastal Highway', speedLimitKmh: 130 },
];

export const TRAFFIC_TYPES = {
  sedan: { width: 1.9, length: 4.45, lowerH: 0.62, wheelR: 0.33, cruiseMin: 21, cruiseMax: 30, weight: 0.42 },
  suv: { width: 2.02, length: 4.75, lowerH: 0.78, wheelR: 0.38, cruiseMin: 20, cruiseMax: 27, weight: 0.24 },
  box: { width: 2.32, length: 6.8, lowerH: 0.84, wheelR: 0.46, cruiseMin: 16, cruiseMax: 21, weight: 0.17 },
  bus: { width: 2.52, length: 10.6, lowerH: 1.12, wheelR: 0.5, cruiseMin: 15, cruiseMax: 19.5, weight: 0.17 },
};

export const DEFAULT_SETTINGS = {
  graphics: 'high',
  timeOfDay: 'golden',
  autoDayNight: false,
  steeringSensitivity: 1.0,
  transmission: 'auto',
  trafficDensity: 'normal',
  speedUnit: 'kmh',
  masterVolume: 0.72,
  muted: false,
  baseFov: 60,
  showControlsHint: true,
};

export const DEFAULT_CUSTOMIZATION = {
  bikeId: 'strada_600',
  paintId: 'crimson_corsa',
  rimId: 'forged_gold',
  visorId: 'iridium_gold',
};

export const DEFAULT_PROGRESS = {
  coins: 150,
  unlockedBikes: ['strada_600'],
  selectedMissionId: 'distance_run',
  completedMissions: [],
};

export const DEFAULT_RECORDS = {
  topSpeedKmh: 0,
  totalDistanceKm: 0,
  bestRunKm: 0,
  nearMissBest: 0,
  bestScore: 0,
};

export function loadSavedState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) || window.localStorage.getItem('real_bike_simulator_state_v1');
    if (!raw) {
      return {
        settings: { ...DEFAULT_SETTINGS },
        customization: { ...DEFAULT_CUSTOMIZATION },
        progress: { ...DEFAULT_PROGRESS, unlockedBikes: [...DEFAULT_PROGRESS.unlockedBikes], completedMissions: [] },
        records: { ...DEFAULT_RECORDS },
      };
    }
    const parsed = JSON.parse(raw);
    const progressRaw = parsed.progress || {};
    const unlocked = Array.isArray(progressRaw.unlockedBikes) && progressRaw.unlockedBikes.length > 0
      ? Array.from(new Set(['strada_600', ...progressRaw.unlockedBikes]))
      : ['strada_600'];
    const custom = { ...DEFAULT_CUSTOMIZATION, ...(parsed.customization || {}) };
    if (!unlocked.includes(custom.bikeId)) custom.bikeId = unlocked[0];

    return {
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      customization: custom,
      progress: {
        ...DEFAULT_PROGRESS,
        ...progressRaw,
        coins: Number.isFinite(progressRaw.coins) ? Math.max(0, Math.floor(progressRaw.coins)) : DEFAULT_PROGRESS.coins,
        unlockedBikes: unlocked,
        completedMissions: Array.isArray(progressRaw.completedMissions) ? progressRaw.completedMissions : [],
      },
      records: { ...DEFAULT_RECORDS, ...(parsed.records || {}) },
    };
  } catch {
    return {
      settings: { ...DEFAULT_SETTINGS },
      customization: { ...DEFAULT_CUSTOMIZATION },
      progress: { ...DEFAULT_PROGRESS, unlockedBikes: [...DEFAULT_PROGRESS.unlockedBikes], completedMissions: [] },
      records: { ...DEFAULT_RECORDS },
    };
  }
}

export function saveState(state) {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        settings: state.settings,
        customization: state.customization,
        progress: state.progress,
        records: state.records,
      })
    );
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

export function getBikeModel(id) {
  return BIKE_MODELS.find((b) => b.id === id) || BIKE_MODELS[0];
}

export function getMission(id) {
  return MISSIONS.find((m) => m.id === id) || MISSIONS[0];
}

export function getPaintPreset(id) {
  return PAINT_PRESETS.find((p) => p.id === id) || PAINT_PRESETS[0];
}

export function getRimPreset(id) {
  return RIM_PRESETS.find((r) => r.id === id) || RIM_PRESETS[0];
}

export function getVisorPreset(id) {
  return VISOR_PRESETS.find((v) => v.id === id) || VISOR_PRESETS[0];
}

export function formatSpeed(kmh, unit) {
  const val = unit === 'mph' ? kmh * 0.621371 : kmh;
  return Math.round(Math.max(0, val));
}

export function formatDistance(km, unit) {
  const val = unit === 'mph' ? km * 0.621371 : km;
  return val.toFixed(2);
}

export function getDistanceLabel(unit) {
  return unit === 'mph' ? 'MI' : 'KM';
}

export function getSpeedLabel(unit) {
  return unit === 'mph' ? 'MPH' : 'KM/H';
}
