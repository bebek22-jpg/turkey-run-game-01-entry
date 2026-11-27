// Gobble Dash — tuning, stages and the autumn palette.
// One job: every number the rest of the game agrees on lives here.

export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 540;
export const GROUND_Y = 470;
export const STEP = 1 / 60;

export const TURKEY_MIN_X = 120;
export const TURKEY_MAX_X = 340;
export const TURKEY_START_X = 210;
export const TURKEY_WIDTH = 52;
export const TURKEY_HEIGHT = 58;
export const TURKEY_SLIDE_HEIGHT = 34;

export const GRAVITY = 2400;
export const JUMP_SPEED = 950;
export const MOVE_SPEED = 300;
export const SLIDE_TIME = 0.55;
export const HIDE_TIME = 2.5;
export const INVULN_TIME = 1.6;

export const PX_PER_METER = 20;
export const ESCAPE_DISTANCE = 1200;
export const START_LIVES = 3;

export const FARMER_START_GAP = 150;
export const FARMER_MAX_GAP = 190;
export const FARMER_CATCH_GAP = 26;
export const FARMER_STUMBLE_GAIN = 45;
export const FARMER_RECOVER_PER_SECOND = 7;
export const FARMER_HIDE_GAIN_PER_SECOND = 130;

export const BASE_SPEED = 285;
export const SPEED_PER_METER = 0.12;
export const MAX_SPEED = 470;

export const SCORE_PER_METER = 10;
export const SCORE_CORN = 25;
export const SCORE_PIE = 50;
export const SCORE_FEATHER = 100;

// Stages: the escape runs farmyard -> barn lane -> kitchen, harder each time.
export const STAGES = [
  {
    name: 'FARMYARD',
    from: 0,
    skyTop: '#f7b267',
    skyBottom: '#f4845f',
    ground: '#7a9b4f',
    dirt: '#a9713f',
    spawnGapMin: 0.95,
    spawnGapMax: 1.5,
    obstacles: ['fence', 'bale', 'puddle', 'line'],
    knifeChance: 0,
  },
  {
    name: 'BARN LANE',
    from: 400,
    skyTop: '#e07a4f',
    skyBottom: '#c65d3f',
    ground: '#6d8a45',
    dirt: '#96603a',
    spawnGapMin: 0.8,
    spawnGapMax: 1.3,
    obstacles: ['fence', 'bale', 'puddle', 'line', 'knife'],
    knifeChance: 0.12,
  },
  {
    name: 'THE KITCHEN',
    from: 900,
    skyTop: '#8a4b3a',
    skyBottom: '#5d2f26',
    ground: '#8c6a4a',
    dirt: '#6e4f36',
    spawnGapMin: 0.68,
    spawnGapMax: 1.1,
    obstacles: ['oven', 'pin', 'knife', 'fence', 'puddle', 'line'],
    knifeChance: 0.22,
  },
];

export const PALETTE = {
  turkeyBody: '#8b5a2b',
  turkeyDark: '#6e441d',
  turkeyBelly: '#c98d4b',
  featherRed: '#c0392b',
  featherOrange: '#e67e22',
  featherGold: '#f1c40f',
  beak: '#f39c12',
  wattle: '#c0392b',
  farmerShirt: '#c0392b',
  farmerOveralls: '#2e5fa3',
  farmerHat: '#d9a441',
  farmerSkin: '#e8b98a',
  corn: '#f1c40f',
  cornHusk: '#58a34a',
  pie: '#b5651d',
  knifeBlade: '#dfe6e9',
  ovenBody: '#4a4a52',
  hay: '#e0a83c',
};
