export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const BED_COLS = 4;
export const BED_ROWS = 3;
export const BED_COUNT = BED_COLS * BED_ROWS;

export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;

export const SEASONS = [
  {
    id: 'spring',
    name: 'Spring',
    accent: '#7cc46b',
    bgTop: '#4c7a43',
    bgBottom: '#395e34',
    dryLoss: 28,
    goal: 40,
  },
  {
    id: 'summer',
    name: 'Summer',
    accent: '#f0b849',
    bgTop: '#567d38',
    bgBottom: '#3e5d2c',
    dryLoss: 35,
    goal: 80,
  },
  {
    id: 'autumn',
    name: 'Autumn',
    accent: '#df7b42',
    bgTop: '#6c6838',
    bgBottom: '#4e4829',
    dryLoss: 28,
    goal: 120,
  },
  {
    id: 'winter',
    name: 'Winter',
    accent: '#74b7d9',
    bgTop: '#47656b',
    bgBottom: '#334a50',
    dryLoss: 22,
    goal: 160,
  },
];

export const CROPS = {
  carrot: {
    id: 'carrot',
    name: 'Carrot',
    baseDays: 2,
    baseSell: 4,
    seedPrice: 2,
    favSeason: 'spring',
    startSeeds: 4,
    color: '#ef7d28',
    leafColor: '#4da345',
    key: '1',
  },
  tomato: {
    id: 'tomato',
    name: 'Tomato',
    baseDays: 3,
    baseSell: 6,
    seedPrice: 3,
    favSeason: 'summer',
    startSeeds: 3,
    color: '#e04238',
    leafColor: '#3f8f3b',
    key: '2',
  },
  strawberry: {
    id: 'strawberry',
    name: 'Strawberry',
    baseDays: 4,
    baseSell: 10,
    seedPrice: 5,
    favSeason: 'summer',
    startSeeds: 2,
    color: '#d92f54',
    leafColor: '#489844',
    key: '3',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Pumpkin',
    baseDays: 5,
    baseSell: 14,
    seedPrice: 7,
    favSeason: 'autumn',
    startSeeds: 2,
    color: '#e67822',
    leafColor: '#467d33',
    key: '4',
  },
};

export const CROP_ORDER = ['carrot', 'tomato', 'strawberry', 'pumpkin'];

export const WATER_THRESHOLD = 25;
export const WATER_AMOUNT = 60;
export const START_COINS = 15;

export const LAYOUT = {
  topBarH: 86,
  leftPanel: { x: 16, y: 98, w: 244, h: 524 },
  rightPanel: { x: 1020, y: 98, w: 244, h: 524 },
  garden: { x: 276, y: 98, w: 728, h: 524 },
  toolbar: { x: 276, y: 634, w: 728, h: 72 },
  bedW: 158,
  bedH: 146,
  bedGapX: 18,
  bedGapY: 18,
  bedStartX: 297,
  bedStartY: 122,
};
