import React, { Suspense } from 'react';
import { OrbitControls } from '@react-three/drei';
import Ground3D from './Ground3D';
import Lights3D from './Lights3D';
import MonsterModel from './MonsterModel';
import FallbackBox from './FallbackBox';
import EnvironmentFX from './EnvironmentFX';
import Particles3D from './Particles3D';
import CameraShake from './CameraShake';
import EmotionBubble3D from './EmotionBubble3D';
import EvolutionFX from './EvolutionFX';
import PostEffects from './PostEffects';
import { Particle } from '../../systems/types';

interface Props {
  modelUrl: string | null;
  animationUrls?: Record<string, string>;
  currentAnimation?: string;
  squashX: number;
  squashY: number;
  positionX: number;
  positionY: number;
  sleeping: boolean;
  evolving: boolean;
  hunger: number;
  happiness: number;
  cleanliness: number;
  particles: Particle[];
  // New props for Phase 4
  shakeX?: number;
  shakeY?: number;
  shakeTimer?: number;
  actionAnim?: string | null;
  emotionBubble?: string | null;
}

const Scene3D: React.FC<Props> = ({
  modelUrl,
  animationUrls,
  currentAnimation,
  squashX,
  squashY,
  positionX,
  positionY,
  sleeping,
  evolving,
  hunger,
  happiness,
  cleanliness,
  particles,
  shakeX = 0,
  shakeY = 0,
  shakeTimer = 0,
  actionAnim = null,
  emotionBubble = null,
}) => {
  return (
    <>
      {/* Environment */}
      <EnvironmentFX
        sleeping={sleeping}
        cleanliness={cleanliness}
        happiness={happiness}
      />

      {/* Lighting */}
      <Lights3D sleeping={sleeping} hunger={hunger} evolving={evolving} />

      {/* Camera shake */}
      <CameraShake
        shakeX={shakeX}
        shakeY={shakeY}
        shakeTimer={shakeTimer}
        evolving={evolving}
      />

      {/* Camera controls */}
      <OrbitControls
        minPolarAngle={Math.PI / 18}
        maxPolarAngle={Math.PI / 3}
        minDistance={4}
        maxDistance={12}
        enablePan={false}
        autoRotate={sleeping}
        autoRotateSpeed={0.5}
      />

      {/* Ground */}
      <Ground3D sleeping={sleeping} />

      {/* Monster */}
      <Suspense fallback={<FallbackBox />}>
        {modelUrl ? (
          <MonsterModel
            url={modelUrl}
            animationUrls={animationUrls}
            currentAnimation={currentAnimation}
            squashX={squashX}
            squashY={squashY}
            positionX={positionX}
            positionY={positionY}
            sleeping={sleeping}
            evolving={evolving}
            actionAnim={actionAnim}
          />
        ) : (
          <FallbackBox />
        )}
      </Suspense>

      {/* Emotion bubble */}
      <EmotionBubble3D emotion={emotionBubble} positionX={positionX} />

      {/* Evolution effects */}
      <EvolutionFX active={evolving} />

      {/* Particles */}
      <Particles3D particles={particles} sleeping={sleeping} />

      {/* Post-processing */}
      <PostEffects evolving={evolving} sleeping={sleeping} />
    </>
  );
};

export default Scene3D;
