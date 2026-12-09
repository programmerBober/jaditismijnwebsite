import { createWallFlyerGame } from './games/wallFlyer.js';
import { createTetris3DGame } from './games/tetris3d.js';
import { createCubeArena3DGame } from './games/cubeArena3d.js';
import { createNeonRacer3DGame } from './games/neonRacer3d.js';

// 9 modular slots for the 3x3 3D cube menu.
// To add a new 3D game later, import it above and set `unlocked: true` + `createGame`.
export const GAME_SLOTS = [
  {
    id: 'wall-flyer',
    title: '01 • WALL FLYER 3D',
    subtitle: 'High-FOV cube tunnel — Click to play!',
    unlocked: true,
    createGame: createWallFlyerGame,
  },
  {
    id: 'tetris-3d',
    title: '02 • TETRIS 3D',
    subtitle: '3D Block Tetris — Click to play!',
    unlocked: true,
    createGame: createTetris3DGame,
  },
  {
    id: 'cube-arena',
    title: '03 • CUBE ARENA 3D',
    subtitle: '3D FPS Voxel Arena — Click to play!',
    unlocked: true,
    createGame: createCubeArena3DGame,
  },
  {
    id: 'neon-racer-3d',
    title: '04 • NEON RACER 3D',
    subtitle: 'Hyper-FOV Neon Highway — Click to play!',
    unlocked: true,
    createGame: createNeonRacer3DGame,
  },
  { id: 'slot-5', title: '05 • COMING SOON', subtitle: 'Empty slot', unlocked: false, createGame: null },
  { id: 'slot-6', title: '06 • COMING SOON', subtitle: 'Empty slot', unlocked: false, createGame: null },
  { id: 'slot-7', title: '07 • COMING SOON', subtitle: 'Empty slot', unlocked: false, createGame: null },
  { id: 'slot-8', title: '08 • COMING SOON', subtitle: 'Empty slot', unlocked: false, createGame: null },
  { id: 'slot-9', title: '09 • COMING SOON', subtitle: 'Empty slot', unlocked: false, createGame: null },
];
