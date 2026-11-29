// Blockyard: a tumble-tower physics sandbox. Tunable numbers live here.
export const FIELD = {
  width: 1280,
  height: 800,
  toolbarHeight: 64,
  groundY: 728,
};

export const PHYSICS = {
  gravity: 980,
  moonGravity: 320,
  airDrag: 0.12,
  restitution: 0.18,
  friction: 0.55,
  maxSpeed: 1400,
};

export const STEP = 1 / 120;

// Tools in the toolbar, in order. Each has a key, a label and a colour.
export const TOOLS = [
  { id: 'box', key: '1', label: 'Box', color: '#d98e4a' },
  { id: 'plank', key: '2', label: 'Plank', color: '#b07a3e' },
  { id: 'ball', key: '3', label: 'Ball', color: '#5b8dd9' },
  { id: 'bomb', key: '4', label: 'Bomb', color: '#c0392b' },
  { id: 'grab', key: '5', label: 'Grab', color: '#7d8a99' },
  { id: 'erase', key: '6', label: 'Erase', color: '#8e6bb5' },
];

export const PALETTE = {
  skyTop: '#a8c8e8',
  skyBottom: '#e8eef2',
  ground: '#6b7c5e',
  groundTop: '#8aa06b',
  wood: '#d98e4a',
  woodDark: '#a8642a',
  stone: '#9aa3ad',
  stoneDark: '#6e7680',
  ball: '#5b8dd9',
  ballDark: '#2f5aa8',
  text: '#22303c',
  toolbar: '#22303c',
};
