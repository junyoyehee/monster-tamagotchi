import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, Text } from '@react-three/drei';
import * as THREE from 'three';

interface Props {
  emotion: string | null;
  positionX: number;
}

const EMOTION_MAP: Record<string, string> = {
  chomp: '😋',
  happy: '😊',
  love: '💕',
  sleepy: '😴',
  awake: '😃',
  sparkle: '✨',
  hungry: '🍖',
  dirty: '💩',
  tired: '😩',
  excite: '⭐',
};

/** Floating emotion bubble above the monster */
const EmotionBubble3D: React.FC<Props> = ({ emotion, positionX }) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current || !emotion) return;
    const t = clock.getElapsedTime();

    // Float up and down
    groupRef.current.position.y = 3.2 + Math.sin(t * 3) * 0.1;

    // Gentle scale pulse
    const pulse = 1 + Math.sin(t * 4) * 0.08;
    groupRef.current.scale.setScalar(pulse);
  });

  if (!emotion) return null;
  const emoji = EMOTION_MAP[emotion] || '❓';

  return (
    <group ref={groupRef} position={[positionX * 0.025, 3.2, 0]}>
      {/* Background bubble */}
      <Billboard>
        <mesh>
          <circleGeometry args={[0.3, 16]} />
          <meshBasicMaterial
            color="#1a1a2e"
            transparent
            opacity={0.75}
          />
        </mesh>
      </Billboard>

      {/* Emoji */}
      <Billboard>
        <Text
          fontSize={0.35}
          anchorX="center"
          anchorY="middle"
        >
          {emoji}
        </Text>
      </Billboard>
    </group>
  );
};

export default React.memo(EmotionBubble3D);
