import { GameState } from './types';
import { CANVAS_W } from '../constants/config';

const W = CANVAS_W;

export function createInitialState(): GameState {
  const clouds = Array.from({ length: 4 }, () => ({
    x: Math.random() * W,
    y: 15 + Math.random() * 35,
    w: 25 + Math.random() * 35,
    speed: 0.12 + Math.random() * 0.18,
  }));

  const fireflies = Array.from({ length: 12 }, () => ({
    x: Math.random() * W,
    y: 30 + Math.random() * 200,
    phase: Math.random() * Math.PI * 2,
    speed: 0.3 + Math.random() * 0.5,
    radius: 15 + Math.random() * 25,
  }));

  return {
    started: false,
    stage: 0,
    age: 0,
    dead: false,

    hunger: 80,
    happiness: 80,
    energy: 80,
    cleanliness: 80,

    sleeping: false,
    actionAnim: null,
    actionTimer: 0,

    evolving: false,
    evoTimer: 0,
    canEvolve: false,

    walkX: 0,
    walkDir: 1,
    isWalking: false,
    walkTimer: 0,

    jumpY: 0,
    isJumping: false,
    jumpVel: 0,

    isDancing: false,
    danceTimer: 0,
    danceStep: 0,

    isPetting: false,
    petTimer: 0,

    squashX: 1,
    squashY: 1,
    shakeX: 0,
    shakeY: 0,
    shakeTimer: 0,
    frame: 0,

    idleTimer: 0,
    idleAnim: 'breathe',

    emotionBubble: null,
    emotionTimer: 0,

    clouds,
    fireflies,
    raindrops: [],
    bubbles: [],
    dustMotes: [],
    particles: [],
    logs: [],
  };
}
