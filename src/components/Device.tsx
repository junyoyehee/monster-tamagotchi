import React, { useRef, useCallback, useState, useEffect } from 'react';
import Screen from './Screen';
import Screen3D from './Screen3D';
import StatusPanel from './StatusPanel';
import ButtonRow from './ButtonRow';
import InfoPanel from './InfoPanel';
import LogPanel from './LogPanel';
import MonsterCreator from './MonsterCreator';
import GenerationProgress from './GenerationProgress';
import { useGameState } from '../hooks/useGameState';
import { useGameLoop } from '../hooks/useGameLoop';
import { useTripoModel } from '../hooks/useTripoModel';
import { tripoApi } from '../services/tripoApi';
import { hasSave } from '../services/saveManager';
import { SFX, resumeAudio, setMuted } from '../services/soundManager';
import { ActionType } from '../systems/types';

type RenderMode = '2d' | '3d';

/** Check if WebGL is available */
function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl') || canvas.getContext('webgl2'));
  } catch {
    return false;
  }
}

const Device: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null!);
  const { stateRef, ui, syncUI, startGame, resumeGame, setModelInfo, doAction, getMood, getStageName, getStageLabel } = useGameState();

  const [evolving, setEvolving] = useState(false);
  const [renderMode, setRenderMode] = useState<RenderMode>('2d');
  const [showCreator, setShowCreator] = useState(false);
  const [webglAvailable] = useState(hasWebGL);
  const [muted, setMutedState] = useState(false);

  const tripo = useTripoModel();

  // On mount: attempt to resume saved game
  useEffect(() => {
    if (hasSave()) {
      const save = resumeGame();
      if (save) {
        // Restore 3D model info if available
        if (save.modelUrl && webglAvailable) {
          setRenderMode('3d');
          // Model URL from save — tripo hook would need to be re-initialized
          // For now, the user can regenerate if needed
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Track model info for save system
  useEffect(() => {
    setModelInfo({
      modelUrl: tripo.modelUrl,
      modelPrompt: tripo.prompt,
      animationUrls: tripo.animations,
    });
  }, [tripo.modelUrl, tripo.prompt, tripo.animations, setModelInfo]);

  // Determine current 3D animation from game state
  const getCurrent3DAnimation = useCallback((): string => {
    const s = stateRef.current;
    if (s.sleeping) return 'idle';
    if (s.isDancing) return 'walk';
    if (s.isWalking) return 'walk';
    if (s.isJumping) return 'jump';
    if (s.dead) return 'fall';
    return 'idle';
  }, [stateRef]);

  // Sound effects for actions
  const playSFX = useCallback((action: ActionType) => {
    resumeAudio();
    const sfxMap: Record<string, () => void> = {
      feed: SFX.feed, play: SFX.play, sleep: SFX.sleep,
      clean: SFX.clean, pet: SFX.pet, evolve: SFX.evolve,
    };
    sfxMap[action]?.();
  }, []);

  const toggleMute = useCallback(() => {
    setMutedState(prev => {
      setMuted(!prev);
      return !prev;
    });
  }, []);

  // Handle actions with 2D/3D awareness
  const handleAction = useCallback((action: ActionType) => {
    playSFX(action);

    if (action === 'evolve' && stateRef.current.canEvolve) {
      setEvolving(true);
      setTimeout(() => setEvolving(false), 800);

      if (renderMode === '3d' && tripo.prompt) {
        tripo.evolve({
          basePrompt: tripo.prompt,
          targetStage: stateRef.current.stage + 1,
          stats: {
            hunger: stateRef.current.hunger,
            happiness: stateRef.current.happiness,
            energy: stateRef.current.energy,
            cleanliness: stateRef.current.cleanliness,
          },
        });
      }
    }
    doAction(action);
  }, [doAction, stateRef, renderMode, tripo, playSFX]);

  // Handle monster generation from creator modal
  const handleGenerate = useCallback(async (
    mode: 'text' | 'image' | 'random',
    prompt?: string,
    imageFile?: File,
  ) => {
    setShowCreator(false);

    let imageToken: string | undefined;
    if (mode === 'image' && imageFile) {
      try {
        const result = await tripoApi.uploadImage(imageFile);
        imageToken = result.fileToken;
      } catch {
        return;
      }
    }

    await tripo.generate({
      mode,
      prompt,
      stage: stateRef.current.stage,
      stats: {
        hunger: stateRef.current.hunger,
        happiness: stateRef.current.happiness,
        energy: stateRef.current.energy,
        cleanliness: stateRef.current.cleanliness,
      },
      imageToken,
    });

    if (webglAvailable) setRenderMode('3d');
  }, [tripo, stateRef, webglAvailable]);

  const handleStart = useCallback(() => {
    resumeAudio();
    SFX.start();
    startGame();
    setShowCreator(true);
  }, [startGame]);

  const toggleMode = useCallback(() => {
    if (!webglAvailable) return; // Can't switch to 3D without WebGL
    setRenderMode(prev => prev === '2d' ? '3d' : '2d');
  }, [webglAvailable]);

  useGameLoop(canvasRef, stateRef, syncUI);

  const mood = getMood();
  const s = stateRef.current;

  return (
    <div className="device">
      <div className="device-label">
        Monster Tamagotchi · 3D Edition
        {ui.started && (
          <button className="mode-toggle sound-toggle" onClick={toggleMute}>
            {muted ? '🔇' : '🔊'}
          </button>
        )}
        {ui.started && webglAvailable && (
          <button className="mode-toggle" onClick={toggleMode}>
            {renderMode === '2d' ? '🎮 3D' : '👾 2D'}
          </button>
        )}
      </div>

      {/* 2D Screen */}
      {renderMode === '2d' && (
        <Screen
          canvasRef={canvasRef}
          mood={mood}
          started={ui.started}
          onStart={handleStart}
          evolving={evolving}
        />
      )}

      {/* 3D Screen */}
      {renderMode === '3d' && (
        <Screen3D
          modelUrl={tripo.modelUrl}
          animationUrls={tripo.animations}
          currentAnimation={getCurrent3DAnimation()}
          squashX={s.squashX}
          squashY={s.squashY}
          positionX={s.walkX}
          positionY={s.jumpY}
          sleeping={ui.sleeping}
          evolving={evolving}
          hunger={ui.hunger}
          happiness={ui.happiness}
          cleanliness={ui.cleanliness}
          particles={s.particles}
          mood={mood}
          shakeX={s.shakeX}
          shakeY={s.shakeY}
          shakeTimer={s.shakeTimer}
          actionAnim={s.actionAnim}
          emotionBubble={s.emotionBubble}
        />
      )}

      {/* Generation progress overlay */}
      <GenerationProgress
        status={tripo.status}
        progress={tripo.progress}
        currentStep={tripo.currentStep}
        error={tripo.error}
        onRetry={() => setShowCreator(true)}
      />

      <StatusPanel
        hunger={ui.hunger}
        happiness={ui.happiness}
        energy={ui.energy}
        cleanliness={ui.cleanliness}
        visible={ui.started}
      />

      <div className="button-row">
        {ui.started && (
          <button
            className="game-btn btn-create"
            onClick={() => setShowCreator(true)}
          >
            🤖<span className="btn-label">AI생성</span>
          </button>
        )}
      </div>

      <ButtonRow canEvolve={ui.canEvolve} onAction={handleAction} />

      <InfoPanel
        name={getStageName()}
        stageLabel={getStageLabel()}
        age={ui.age}
        visible={ui.started}
      />

      <LogPanel logs={ui.logs} />

      {/* Monster Creator Modal */}
      <MonsterCreator
        visible={showCreator}
        onGenerate={handleGenerate}
        onClose={() => setShowCreator(false)}
      />
    </div>
  );
};

export default Device;
