import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, Text } from '@react-three/drei';
import * as THREE from 'three';
import { Particle } from '../../systems/types';

interface Props {
  particles: Particle[];
  sleeping?: boolean;
}

/** Renders emoji particles as 3D billboards + ambient floating motes */
const Particles3D: React.FC<Props> = ({ particles, sleeping = false }) => {
  const visible = particles.slice(0, 30);
  const ambientRef = useRef<THREE.Group>(null);

  // Ambient floating motes (decorative)
  const ambientData = useMemo(() => {
    return Array.from({ length: 20 }, () => ({
      x: (Math.random() - 0.5) * 6,
      y: Math.random() * 4,
      z: (Math.random() - 0.5) * 6,
      speed: 0.3 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      size: 0.01 + Math.random() * 0.02,
    }));
  }, []);

  useFrame(({ clock }) => {
    if (!ambientRef.current) return;
    const t = clock.getElapsedTime();

    ambientRef.current.children.forEach((child, i) => {
      const d = ambientData[i];
      if (!d) return;
      child.position.x = d.x + Math.sin(t * d.speed + d.phase) * 0.5;
      child.position.y = (d.y + t * d.speed * 0.2) % 5;
      child.position.z = d.z + Math.cos(t * d.speed * 0.7 + d.phase) * 0.3;

      const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
      if (mat) {
        mat.opacity = sleeping
          ? 0.6 + Math.sin(t * 2 + d.phase) * 0.3
          : 0.2 + Math.sin(t * d.speed + d.phase) * 0.15;
      }
    });
  });

  return (
    <group>
      {/* Emoji particles from game actions */}
      {visible.map((p, i) => {
        const opacity = p.life / p.maxLife;
        return (
          <Billboard
            key={`p-${i}`}
            position={[
              (p.x - 190) * 0.01,
              (340 - p.y) * 0.01,
              (i % 5 - 2) * 0.15,
            ]}
          >
            <Text
              fontSize={0.25 + (1 - opacity) * 0.1}
              anchorX="center"
              anchorY="middle"
              fillOpacity={opacity}
            >
              {p.emoji}
            </Text>
          </Billboard>
        );
      })}

      {/* Ambient floating motes */}
      <group ref={ambientRef}>
        {ambientData.map((d, i) => (
          <mesh key={`amb-${i}`} position={[d.x, d.y, d.z]}>
            <sphereGeometry args={[d.size, 4, 4]} />
            <meshBasicMaterial
              color={sleeping ? '#aabbff' : '#aaffaa'}
              transparent
              opacity={0.3}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
};

export default React.memo(Particles3D);
