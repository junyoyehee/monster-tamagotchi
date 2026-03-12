import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

interface Props {
  shakeX: number;
  shakeY: number;
  shakeTimer: number;
  evolving: boolean;
}

/** Applies camera shake based on game state shake values */
const CameraShake: React.FC<Props> = ({ shakeX, shakeY, shakeTimer, evolving }) => {
  const { camera } = useThree();
  const basePos = useRef({ x: 0, y: 3, z: 8 });

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    let ox = 0;
    let oy = 0;

    // Game state shake (from actions like feed, evolve)
    if (shakeTimer > 0) {
      const intensity = Math.min(shakeTimer / 10, 1);
      ox += (Math.random() - 0.5) * shakeX * 0.02 * intensity;
      oy += (Math.random() - 0.5) * shakeY * 0.02 * intensity;
    }

    // Evolution rumble
    if (evolving) {
      ox += Math.sin(t * 25) * 0.03;
      oy += Math.cos(t * 30) * 0.02;
    }

    // Lerp camera position toward base + offset
    camera.position.x += (basePos.current.x + ox - camera.position.x) * 0.3;
    camera.position.y += (basePos.current.y + oy - camera.position.y) * 0.3;
  });

  return null;
};

export default CameraShake;
