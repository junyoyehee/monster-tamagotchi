import { useRef, useState, useCallback } from 'react';
import { GameState, ActionType } from '../systems/types';
import { createInitialState } from '../systems/state';
import { dispatchAction } from '../systems/actions';
import { STAGES } from '../constants/config';
import { saveGame, loadGame, applySaveToState, SaveData } from '../services/saveManager';

/** Snapshot of state values for React UI (lightweight copy) */
export interface UIState {
  started: boolean;
  dead: boolean;
  hunger: number;
  happiness: number;
  energy: number;
  cleanliness: number;
  sleeping: boolean;
  canEvolve: boolean;
  stage: number;
  age: number;
  logs: string[];
}

function snapshotUI(s: GameState): UIState {
  return {
    started: s.started,
    dead: s.dead,
    hunger: s.hunger,
    happiness: s.happiness,
    energy: s.energy,
    cleanliness: s.cleanliness,
    sleeping: s.sleeping,
    canEvolve: s.canEvolve,
    stage: s.stage,
    age: s.age,
    logs: [...s.logs],
  };
}

export function useGameState() {
  const stateRef = useRef<GameState>(createInitialState());
  const [ui, setUI] = useState<UIState>(() => snapshotUI(stateRef.current));
  const saveTickRef = useRef(0);
  const modelInfoRef = useRef<{
    modelUrl: string | null;
    modelPrompt: string;
    animationUrls: Record<string, string>;
  }>({ modelUrl: null, modelPrompt: '', animationUrls: {} });

  const syncUI = useCallback(() => {
    setUI(snapshotUI(stateRef.current));

    // Auto-save every 30 ticks (~30 seconds)
    saveTickRef.current++;
    if (saveTickRef.current >= 30 && stateRef.current.started) {
      saveTickRef.current = 0;
      saveGame(stateRef.current, modelInfoRef.current);
    }
  }, []);

  const startGame = useCallback(() => {
    const s = stateRef.current;
    s.started = true;
    s.logs = [`[0분] 🥚 미스터리 에그가 나타났어요!`];
    syncUI();
  }, [syncUI]);

  /** Resume from a saved game */
  const resumeGame = useCallback((): SaveData | null => {
    const save = loadGame();
    if (!save) return null;

    applySaveToState(stateRef.current, save);
    syncUI();
    return save;
  }, [syncUI]);

  /** Update model info for saving */
  const setModelInfo = useCallback((info: {
    modelUrl: string | null;
    modelPrompt: string;
    animationUrls: Record<string, string>;
  }) => {
    modelInfoRef.current = info;
  }, []);

  const doAction = useCallback((action: ActionType) => {
    const s = stateRef.current;
    if (!s.started) return;
    dispatchAction(s, action);
    syncUI();

    // Save immediately on action
    saveGame(s, modelInfoRef.current);
  }, [syncUI]);

  const getMood = useCallback((): string => {
    const s = stateRef.current;
    if (s.dead) return '💀';
    if (s.sleeping) return '😴';
    const avg = (s.hunger + s.happiness + s.energy + s.cleanliness) / 4;
    if (avg > 80) return '😄';
    if (avg > 50) return '😊';
    if (avg > 25) return '😐';
    return '😰';
  }, []);

  const getStageName = useCallback((): string => {
    return STAGES[stateRef.current.stage].nameKr;
  }, []);

  const getStageLabel = useCallback((): string => {
    return STAGES[stateRef.current.stage].name;
  }, []);

  return {
    stateRef,
    ui,
    syncUI,
    startGame,
    resumeGame,
    setModelInfo,
    doAction,
    getMood,
    getStageName,
    getStageLabel,
  };
}
