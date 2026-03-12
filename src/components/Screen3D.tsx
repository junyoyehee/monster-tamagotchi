import React from 'react';
import { Canvas } from '@react-three/fiber';
import Scene3D from './three/Scene3D';
import { Particle } from '../systems/types';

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
  mood: string;
  // New Phase 4 props
  shakeX?: number;
  shakeY?: number;
  shakeTimer?: number;
  actionAnim?: string | null;
  emotionBubble?: string | null;
}

const Screen3D: React.FC<Props> = ({ mood, ...sceneProps }) => {
  return (
    <div className="screen-bezel">
      <div className="screen screen-3d">
        <Canvas
          shadows
          camera={{ fov: 35, position: [0, 3, 8], near: 0.1, far: 50 }}
          style={{ width: '100%', height: '100%' }}
        >
          <Scene3D {...sceneProps} />
        </Canvas>
        <div className="mood-indicator">{mood}</div>
      </div>
    </div>
  );
};

export default React.memo(Screen3D);
