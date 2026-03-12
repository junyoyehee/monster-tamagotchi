/** Canvas dimensions */
export const CANVAS_W = 380;
export const CANVAS_H = 340;

/** Stat limits */
export const STAT_MAX = 100;
export const STAT_MIN = 0;

/** Action effects: [statDelta, ...] */
export const ACTION_EFFECTS = {
  feed: { hunger: 25, cleanliness: -5 },
  play: { happiness: 20, energy: -15, hunger: -10 },
  clean: { cleanliness: 30, happiness: 5 },
  pet: { happiness: 10 },
  petSleeping: { happiness: 3 },
} as const;

/** Per-second stat decay rates */
export const DECAY_AWAKE = { hunger: 0.8, happiness: 0.5, energy: 0.4, cleanliness: 0.3 };
export const DECAY_SLEEPING = { hunger: 0.3, energy: -1.5 }; // negative = recovery

/** Animation durations (frames) */
export const ANIM_DURATION = {
  feed: 90,
  play: 120,
  clean: 100,
  pet: 80,
  emotion: 80,
  evolution: 150,
  idle: 60,
} as const;

/** Evolution stages */
export interface Stage {
  name: string;
  nameKr: string;
  evoAge: number;
  sprite: string;
}

export const STAGES: Stage[] = [
  { name: '알', nameKr: '미스터리 에그', evoAge: 30, sprite: 'egg' },
  { name: '아기', nameKr: '꼬마슬라임', evoAge: 120, sprite: 'baby' },
  { name: '유년', nameKr: '이빨몬', evoAge: 300, sprite: 'child' },
  { name: '성체', nameKr: '드래곤로드', evoAge: Infinity, sprite: 'adult' },
];

/** Idle animation types */
export const IDLE_TYPES = ['yawn', 'hop', 'wiggle', 'sneeze', 'look'] as const;

/** Random event probabilities (per tick) */
export const PROB = {
  idle: 0.02,
  walk: 0.03,
  jump: 0.015,
  hungryEmote: 0.1,
  dirtyEmote: 0.08,
  rain: 0.4,
} as const;
