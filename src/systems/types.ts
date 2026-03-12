/** Core game state */
export interface GameState {
  started: boolean;
  stage: number;
  age: number;
  dead: boolean;

  // Stats (0–100)
  hunger: number;
  happiness: number;
  energy: number;
  cleanliness: number;

  // Behavior flags
  sleeping: boolean;
  actionAnim: string | null;
  actionTimer: number;

  // Evolution
  evolving: boolean;
  evoTimer: number;
  canEvolve: boolean;

  // Movement
  walkX: number;
  walkDir: number;
  isWalking: boolean;
  walkTimer: number;

  // Jump
  jumpY: number;
  isJumping: boolean;
  jumpVel: number;

  // Dance
  isDancing: boolean;
  danceTimer: number;
  danceStep: number;

  // Pet
  isPetting: boolean;
  petTimer: number;

  // Visual
  squashX: number;
  squashY: number;
  shakeX: number;
  shakeY: number;
  shakeTimer: number;
  frame: number;

  // Idle
  idleTimer: number;
  idleAnim: string;

  // Emotion bubble
  emotionBubble: string | null;
  emotionTimer: number;

  // Particles & environment
  clouds: Cloud[];
  fireflies: Firefly[];
  raindrops: Raindrop[];
  bubbles: Bubble[];
  dustMotes: DustMote[];
  particles: Particle[];

  // Logs
  logs: string[];
}

export interface Cloud {
  x: number; y: number; w: number; speed: number;
}

export interface Firefly {
  x: number; y: number; phase: number; speed: number; radius: number;
}

export interface Raindrop {
  x: number; y: number; speed: number; life: number;
}

export interface Bubble {
  x: number; y: number; r: number; vy: number; vx: number; life: number;
}

export interface DustMote {
  x: number; y: number; vx: number; vy: number; life: number; size: number;
}

export interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; maxLife: number; emoji: string;
}

export type ActionType = 'feed' | 'play' | 'sleep' | 'clean' | 'pet' | 'evolve';
