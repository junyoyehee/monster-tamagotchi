import { Sprite } from './monsterSprites';

export const sleep_z: Sprite = [
  [1,1,1],
  [0,0,1],
  [0,1,0],
  [1,0,0],
  [1,1,1],
];

export const heart: Sprite = [
  [0,1,0,1,0],
  [1,1,1,1,1],
  [1,1,1,1,1],
  [0,1,1,1,0],
  [0,0,1,0,0],
];

export const poop: Sprite = [
  [0,0,1,0,0],
  [0,1,0,1,0],
  [1,1,1,1,1],
  [1,1,1,1,1],
  [0,1,1,1,0],
];

export const star: Sprite = [
  [0,0,1,0,0],
  [0,1,1,1,0],
  [1,1,1,1,1],
  [0,1,1,1,0],
  [0,1,0,1,0],
];

export const note: Sprite = [
  [0,0,1,1],
  [0,0,1,0],
  [0,0,1,0],
  [0,1,1,0],
  [1,1,0,0],
];

export const exclaim: Sprite = [
  [0,1,0],
  [0,1,0],
  [0,1,0],
  [0,0,0],
  [0,1,0],
];

export const food: Sprite = [
  [0,1,1,0],
  [1,1,1,1],
  [1,1,1,1],
  [0,1,1,0],
];

export const drop: Sprite = [
  [0,1,0],
  [1,1,1],
  [1,1,1],
  [0,1,0],
];

export const tail: Sprite = [
  [0,0,1],
  [0,1,0],
  [1,0,0],
  [0,1,0],
];

export const ICON_SPRITES = {
  sleep_z, heart, poop, star, note, exclaim, food, drop, tail,
} as const;
