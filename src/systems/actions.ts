import { GameState, ActionType } from './types';
import {
  STAT_MAX, STAT_MIN, ACTION_EFFECTS, ANIM_DURATION,
  STAGES, IDLE_TYPES, PROB, DECAY_AWAKE, DECAY_SLEEPING,
  CANVAS_W, CANVAS_H,
} from '../constants/config';

const W = CANVAS_W;
const H = CANVAS_H;

// ── Helpers ──────────────────────────────────────

function clampStat(val: number): number {
  return Math.max(STAT_MIN, Math.min(STAT_MAX, val));
}

function setSquash(s: GameState, x: number, y: number) {
  s.squashX = x;
  s.squashY = y;
}

function shake(s: GameState, intensity: number, duration: number) {
  s.shakeX = intensity;
  s.shakeY = intensity;
  s.shakeTimer = duration;
}

function showEmotion(s: GameState, type: string) {
  s.emotionBubble = type;
  s.emotionTimer = ANIM_DURATION.emotion;
}

function addLog(s: GameState, text: string) {
  const timeStr = Math.floor(s.age / 60);
  s.logs = [`[${timeStr}분] ${text}`, ...s.logs].slice(0, 5);
}

function spawnParticles(s: GameState, emoji: string, count: number) {
  for (let i = 0; i < count; i++) {
    s.particles.push({
      x: W / 2 + s.walkX + (Math.random() - 0.5) * 100,
      y: H / 2 + (Math.random() - 0.5) * 60,
      vx: (Math.random() - 0.5) * 3,
      vy: -Math.random() * 3 - 1,
      life: 40 + Math.random() * 20,
      maxLife: 60,
      emoji,
    });
  }
}

function spawnDust(s: GameState, count: number) {
  for (let i = 0; i < count; i++) {
    s.dustMotes.push({
      x: W / 2 + s.walkX + (Math.random() - 0.5) * 20,
      y: H - 55,
      vx: (Math.random() - 0.5) * 2,
      vy: -Math.random() * 1.5,
      life: 20 + Math.random() * 10,
      size: 2 + Math.random() * 3,
    });
  }
}

function startIdle(s: GameState) {
  const idx = Math.floor(Math.random() * IDLE_TYPES.length);
  s.idleAnim = IDLE_TYPES[idx];
  s.idleTimer = ANIM_DURATION.idle;
}

// ── Action Handlers ──────────────────────────────

function handleFeed(s: GameState) {
  if (s.sleeping) { addLog(s, '자고 있어요... 깨우지 마세요!'); return; }
  const fx = ACTION_EFFECTS.feed;
  s.hunger = clampStat(s.hunger + fx.hunger);
  s.cleanliness = clampStat(s.cleanliness + fx.cleanliness);
  s.actionAnim = 'feed';
  s.actionTimer = ANIM_DURATION.feed;
  setSquash(s, 1.3, 0.7);
  showEmotion(s, 'chomp');
  addLog(s, '냠냠! 맛있게 먹었어요~ (+25 배고픔)');
  spawnParticles(s, '🍖', 5);
  shake(s, 4, 10);
}

function handlePlay(s: GameState) {
  if (s.sleeping) { addLog(s, '자고 있어요... 깨우지 마세요!'); return; }
  if (s.energy < 15) {
    addLog(s, '너무 피곤해서 놀 수 없어요...');
    showEmotion(s, 'tired');
    return;
  }
  const fx = ACTION_EFFECTS.play;
  s.happiness = clampStat(s.happiness + fx.happiness);
  s.energy = clampStat(s.energy + fx.energy);
  s.hunger = clampStat(s.hunger + fx.hunger);
  s.isDancing = true;
  s.danceTimer = ANIM_DURATION.play;
  s.danceStep = 0;
  s.actionAnim = 'play';
  s.actionTimer = ANIM_DURATION.play;
  showEmotion(s, 'happy');
  addLog(s, '와아! 춤을 추며 놀아요~ (+20 행복)');
  spawnParticles(s, '⭐', 6);
  spawnParticles(s, '🎵', 4);
}

function handleSleep(s: GameState) {
  if (s.sleeping) {
    s.sleeping = false;
    setSquash(s, 0.7, 1.4);
    showEmotion(s, 'awake');
    addLog(s, '눈을 떴어요! 상쾌해요~');
  } else {
    s.sleeping = true;
    showEmotion(s, 'sleepy');
    addLog(s, '쿨쿨... 잠들었어요 💤');
  }
}

function handleClean(s: GameState) {
  if (s.sleeping) { addLog(s, '자고 있어요... 깨우지 마세요!'); return; }
  const fx = ACTION_EFFECTS.clean;
  s.cleanliness = clampStat(s.cleanliness + fx.cleanliness);
  s.happiness = clampStat(s.happiness + fx.happiness);
  s.actionAnim = 'clean';
  s.actionTimer = ANIM_DURATION.clean;
  for (let i = 0; i < 15; i++) {
    s.bubbles.push({
      x: W / 2 + s.walkX + (Math.random() - 0.5) * 80,
      y: H - 80 + Math.random() * 30,
      r: 2 + Math.random() * 6,
      vy: -0.5 - Math.random() * 1.5,
      vx: (Math.random() - 0.5) * 0.8,
      life: 60 + Math.random() * 40,
    });
  }
  showEmotion(s, 'sparkle');
  addLog(s, '반짝반짝! 목욕 중이에요~ (+30 청결)');
  spawnParticles(s, '✨', 8);
}

function handlePet(s: GameState) {
  if (s.sleeping) {
    addLog(s, '자고 있는데... 살짝 웃어요 😊');
    s.happiness = clampStat(s.happiness + ACTION_EFFECTS.petSleeping.happiness);
    return;
  }
  s.isPetting = true;
  s.petTimer = ANIM_DURATION.pet;
  s.happiness = clampStat(s.happiness + ACTION_EFFECTS.pet.happiness);
  setSquash(s, 1.15, 0.9);
  showEmotion(s, 'love');
  addLog(s, '좋아해요~ 꼬리를 흔들어요! (+10 행복)');
  spawnParticles(s, '💕', 6);
}

function handleEvolve(s: GameState) {
  if (!s.canEvolve || s.stage >= STAGES.length - 1) return;
  s.evolving = true;
  s.evoTimer = ANIM_DURATION.evolution;
  s.stage++;
  s.canEvolve = false;
  shake(s, 8, 30);
  addLog(s, `✨ 진화했어요! → ${STAGES[s.stage].nameKr}!`);
  spawnParticles(s, '🌟', 15);
  spawnParticles(s, '⚡', 8);
}

// ── Tick (per-second update) ─────────────────────

function handleTick(s: GameState) {
  if (s.dead) return;
  s.age++;

  if (!s.sleeping) {
    s.hunger = clampStat(s.hunger - DECAY_AWAKE.hunger);
    s.happiness = clampStat(s.happiness - DECAY_AWAKE.happiness);
    s.energy = clampStat(s.energy - DECAY_AWAKE.energy);
    s.cleanliness = clampStat(s.cleanliness - DECAY_AWAKE.cleanliness);
  } else {
    s.energy = clampStat(s.energy - DECAY_SLEEPING.energy); // negative = recovery
    s.hunger = clampStat(s.hunger - DECAY_SLEEPING.hunger);
  }

  // Random idle behaviors
  if (!s.sleeping && !s.actionAnim && Math.random() < PROB.idle) {
    startIdle(s);
  }
  if (!s.sleeping && !s.isWalking && !s.actionAnim && Math.random() < PROB.walk) {
    s.isWalking = true;
    s.walkTimer = 60 + Math.random() * 60;
    s.walkDir = Math.random() < 0.5 ? -1 : 1;
  }
  if (!s.sleeping && !s.isJumping && !s.actionAnim && Math.random() < PROB.jump) {
    s.isJumping = true;
    s.jumpVel = -6;
    setSquash(s, 0.7, 1.3);
    spawnDust(s, 3);
  }

  // Evolution check
  const stage = STAGES[s.stage];
  if (s.age >= stage.evoAge && s.stage < STAGES.length - 1 && !s.canEvolve) {
    s.canEvolve = true;
    addLog(s, '⬆ 진화 준비 완료!');
    showEmotion(s, 'excite');
  }

  // Warning emotes
  if (s.hunger < 20 && Math.random() < PROB.hungryEmote) showEmotion(s, 'hungry');
  if (s.cleanliness < 20 && Math.random() < PROB.dirtyEmote) showEmotion(s, 'dirty');

  // Death check
  if (s.hunger <= 0 && s.happiness <= 0 && s.energy <= 0) {
    s.dead = true;
    addLog(s, '😢 몬스터가 떠나갔어요...');
  }
}

// ── Dispatch ─────────────────────────────────────

const ACTION_MAP: Record<ActionType, (s: GameState) => void> = {
  feed: handleFeed,
  play: handlePlay,
  sleep: handleSleep,
  clean: handleClean,
  pet: handlePet,
  evolve: handleEvolve,
};

export function dispatchAction(state: GameState, action: ActionType) {
  ACTION_MAP[action]?.(state);
}

export function dispatchTick(state: GameState) {
  handleTick(state);
}

export { spawnDust, spawnParticles };
