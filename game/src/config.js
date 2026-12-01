// Verdant Acres — every tuning number, crop and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

// The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate.
export const STEP = 1 / 60;

// One season lasts this many days; the year cycles Spring, Summer, Autumn, Winter.
export const SEASON_DAYS = 7;
export const SEASONS = [
  { name: 'Spring', short: 'SPR', sky: '#a8d8a0', leaf: '#5da24a' },
  { name: 'Summer', short: 'SUM', sky: '#ffe9a8', leaf: '#3f9142' },
  { name: 'Autumn', short: 'AUT', sky: '#f2c184', leaf: '#c97b2e' },
  { name: 'Winter', short: 'WIN', sky: '#cfdce8', leaf: '#7d9bb5' },
];

// The garden beds: 5 columns by 3 rows of plots.
export const BEDS = { cols: 5, rows: 3, x: 24, y: 96, w: 184, h: 158, gapX: 10, gapY: 12 };

// The sidebar on the right holds tools, seeds and the harvest basket.
export const SIDEBAR = { x: 1000, y: 84, w: 256, h: 556 };

// Tools: 0 plant (trowel), 1 water (watering can), 2 harvest (basket).
export const TOOL_PLANT = 0;
export const TOOL_WATER = 1;
export const TOOL_HARVEST = 2;
export const TOOLS = [
  { id: TOOL_PLANT, name: 'Trowel', key: '1', hint: 'Plant seeds' },
  { id: TOOL_WATER, name: 'Watering Can', key: '2', hint: 'Water a bed' },
  { id: TOOL_HARVEST, name: 'Basket', key: '3', hint: 'Harvest ripe crops' },
];

// Crops: each pays off on its own schedule and grows twice as fast in its season.
export const CROPS = {
  radish:    { name: 'Radish',    days: 2, seedCost: 3, sell: 8,  season: 0, color: '#d94f5c', leaf: '#4d9b4d' },
  carrot:    { name: 'Carrot',    days: 3, seedCost: 4, sell: 12, season: 3, color: '#e8822e', leaf: '#3f8f3f' },
  sunflower: { name: 'Sunflower', days: 4, seedCost: 5, sell: 16, season: 1, color: '#f2c230', leaf: '#4a8f3c' },
  tomato:    { name: 'Tomato',    days: 5, seedCost: 6, sell: 20, season: 1, color: '#d9382b', leaf: '#3d7d33' },
  pumpkin:   { name: 'Pumpkin',   days: 6, seedCost: 8, sell: 30, season: 2, color: '#e07b1f', leaf: '#2f7a2f' },
};
export const CROP_ORDER = ['radish', 'carrot', 'sunflower', 'tomato', 'pumpkin'];

// Moisture a plot loses each night; watering refills it to full.
export const MOISTURE_MAX = 100;
export const MOISTURE_NIGHT_LOSS = 35;
// Chance a new day brings rain, which waters every bed for free.
export const RAIN_CHANCE = 0.2;

export const START_COINS = 30;
export const START_SEEDS = { radish: 5, carrot: 4, sunflower: 3, tomato: 3, pumpkin: 2 };

export const PALETTE = {
  backdrop: '#2e4a2f',
  panel: '#fff8e6',
  panelEdge: '#8a6b3d',
  text: '#2c2417',
  muted: '#7a6a4d',
  soilDry: '#8a6242',
  soilWet: '#6b4a2e',
  soilEdge: '#5d3f24',
  grass: '#69a84f',
  grassDark: '#4e8a3a',
  hud: '#fff3d0',
  coin: '#f2c230',
  water: '#4aa8e0',
  button: '#5da24a',
  buttonText: '#ffffff',
  danger: '#c0392b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'verdant-acres.best';
