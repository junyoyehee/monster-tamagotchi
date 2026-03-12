/**
 * Save/Load system using LocalStorage for game state
 * and IndexedDB for GLB model caching.
 */

import { GameState } from '../systems/types';

const SAVE_KEY = 'monster-tamagotchi-save';
const SAVE_VERSION = 1;

// ── Serializable save data ──────────────────────

export interface SaveData {
  version: number;
  timestamp: number;
  // Core game state (only persistent fields)
  stage: number;
  age: number;
  dead: boolean;
  hunger: number;
  happiness: number;
  energy: number;
  cleanliness: number;
  sleeping: boolean;
  canEvolve: boolean;
  logs: string[];
  // 3D model info
  modelUrl: string | null;
  modelPrompt: string;
  animationUrls: Record<string, string>;
}

// ── LocalStorage: Game State ────────────────────

export function saveGame(state: GameState, modelInfo?: {
  modelUrl: string | null;
  modelPrompt: string;
  animationUrls: Record<string, string>;
}): void {
  const data: SaveData = {
    version: SAVE_VERSION,
    timestamp: Date.now(),
    stage: state.stage,
    age: state.age,
    dead: state.dead,
    hunger: state.hunger,
    happiness: state.happiness,
    energy: state.energy,
    cleanliness: state.cleanliness,
    sleeping: state.sleeping,
    canEvolve: state.canEvolve,
    logs: state.logs.slice(0, 5),
    modelUrl: modelInfo?.modelUrl || null,
    modelPrompt: modelInfo?.modelPrompt || '',
    animationUrls: modelInfo?.animationUrls || {},
  };

  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Storage full or blocked
  }
}

export function loadGame(): SaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as SaveData;
    if (data.version !== SAVE_VERSION) return null;
    return data;
  } catch {
    return null;
  }
}

export function deleteSave(): void {
  localStorage.removeItem(SAVE_KEY);
}

export function hasSave(): boolean {
  return localStorage.getItem(SAVE_KEY) !== null;
}

// ── Offline time-lapse calculation ──────────────

export interface OfflineResult {
  elapsedMinutes: number;
  hungerLost: number;
  happinessLost: number;
  energyGained: number;
  cleanlinessLost: number;
}

export function calculateOfflineDecay(save: SaveData): OfflineResult {
  const elapsed = Date.now() - save.timestamp;
  const elapsedMinutes = Math.floor(elapsed / 60000);

  // Cap at 24 hours of offline decay
  const cappedMinutes = Math.min(elapsedMinutes, 1440);

  if (cappedMinutes < 1) {
    return { elapsedMinutes: 0, hungerLost: 0, happinessLost: 0, energyGained: 0, cleanlinessLost: 0 };
  }

  // Slower decay rate when sleeping vs awake
  const decayRate = save.sleeping ? 0.3 : 1.0;

  return {
    elapsedMinutes: cappedMinutes,
    hungerLost: Math.floor(cappedMinutes * 0.5 * decayRate),
    happinessLost: Math.floor(cappedMinutes * 0.3 * decayRate),
    energyGained: save.sleeping ? Math.floor(cappedMinutes * 1.0) : -Math.floor(cappedMinutes * 0.2),
    cleanlinessLost: Math.floor(cappedMinutes * 0.2 * decayRate),
  };
}

export function applySaveToState(state: GameState, save: SaveData): void {
  state.started = true;
  state.stage = save.stage;
  state.age = save.age;
  state.dead = save.dead;
  state.hunger = save.hunger;
  state.happiness = save.happiness;
  state.energy = save.energy;
  state.cleanliness = save.cleanliness;
  state.sleeping = save.sleeping;
  state.canEvolve = save.canEvolve;
  state.logs = [...save.logs];

  // Apply offline decay
  const decay = calculateOfflineDecay(save);
  if (decay.elapsedMinutes > 0) {
    state.hunger = Math.max(0, Math.min(100, state.hunger - decay.hungerLost));
    state.happiness = Math.max(0, Math.min(100, state.happiness - decay.happinessLost));
    state.energy = Math.max(0, Math.min(100, state.energy + decay.energyGained));
    state.cleanliness = Math.max(0, Math.min(100, state.cleanliness - decay.cleanlinessLost));

    if (decay.elapsedMinutes >= 1) {
      state.age += decay.elapsedMinutes * 60; // age is in seconds
      state.logs = [
        `[복귀] ${decay.elapsedMinutes}분 동안 자리를 비웠어요`,
        ...state.logs,
      ].slice(0, 5);
    }
  }
}

// ── IndexedDB: Model Cache ──────────────────────

const DB_NAME = 'monster-tamagotchi-cache';
const DB_VERSION = 1;
const STORE_NAME = 'models';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function cacheModel(url: string, data: ArrayBuffer): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(data, url);
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // IndexedDB not available
  }
}

export async function getCachedModel(url: string): Promise<ArrayBuffer | null> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(url);
    return new Promise((resolve) => {
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function clearModelCache(): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
  } catch {
    // Ignore
  }
}
