import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface Props {
  active: boolean;
}

const RING_COUNT = 3;
const SPARK_COUNT = 40;

/** Evolution visual effect: expanding rings + rising sparks + flash */
const EvolutionFX: React.FC<Props> = ({ active }) => {
  const groupRef = useRef<THREE.Group>(null);
  const ringsRef = useRef<THREE.Mesh[]>([]);
  const sparksRef = useRef<THREE.Group>(null);
  const flashRef = useRef<THREE.Mesh>(null);

  // Create spark positions
  const sparkData = useMemo(() => {
    return Array.from({ length: SPARK_COUNT }, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: 0.5 + Math.random() * 2,
      speed: 1 + Math.random() * 3,
      ySpeed: 2 + Math.random() * 4,
      phase: Math.random() * Math.PI * 2,
      size: 0.02 + Math.random() * 0.04,
    }));
  }, []);

  useFrame(({ clock }) => {
    if (!active || !groupRef.current) return;
    const t = clock.getElapsedTime();

    // Rings: expand outward and fade
    ringsRef.current.forEach((ring, i) => {
      if (!ring) return;
      const offset = (t * 1.5 + i * 0.8) % 3;
      const scale = 0.5 + offset * 1.5;
      ring.scale.set(scale, scale, 1);

      const mat = ring.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, 1 - offset / 3) * 0.6;
    });

    // Sparks: orbit and rise
    if (sparksRef.current) {
      sparksRef.current.children.forEach((spark, i) => {
        const d = sparkData[i];
        const loopT = (t * d.speed + d.phase) % 4;
        const x = Math.cos(d.angle + t * d.speed * 0.5) * d.radius * (loopT / 4);
        const z = Math.sin(d.angle + t * d.speed * 0.5) * d.radius * (loopT / 4);
        const y = loopT * d.ySpeed * 0.5;

        spark.position.set(x, y, z);
        const sparkScale = Math.max(0, 1 - loopT / 4) * 2;
        spark.scale.setScalar(sparkScale);
      });
    }

    // Flash plane pulse
    if (flashRef.current) {
      const flashMat = flashRef.current.material as THREE.MeshBasicMaterial;
      const flashPulse = Math.pow(Math.sin(t * 6) * 0.5 + 0.5, 3);
      flashMat.opacity = flashPulse * 0.3;
    }
  });

  if (!active) return null;

  return (
    <group ref={groupRef} position={[0, 1, 0]}>
      {/* Expanding rings */}
      {Array.from({ length: RING_COUNT }, (_, i) => (
        <mesh
          key={`ring-${i}`}
          ref={(el) => { if (el) ringsRef.current[i] = el; }}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0, 0]}
        >
          <ringGeometry args={[0.9, 1, 32]} />
          <meshBasicMaterial
            color="#ffdd44"
            transparent
            opacity={0.5}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* Rising spark particles */}
      <group ref={sparksRef}>
        {sparkData.map((d, i) => (
          <mesh key={`spark-${i}`} position={[0, 0, 0]}>
            <sphereGeometry args={[d.size, 6, 6]} />
            <meshBasicMaterial
              color={i % 3 === 0 ? '#ffdd44' : i % 3 === 1 ? '#ff66aa' : '#44ddff'}
              transparent
              opacity={0.9}
            />
          </mesh>
        ))}
      </group>

      {/* Central flash */}
      <mesh ref={flashRef}>
        <sphereGeometry args={[1.5, 16, 16]} />
        <meshBasicMaterial
          color="#ffffff"
          transparent
          opacity={0}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Vertical light beam */}
      <mesh position={[0, 2, 0]}>
        <cylinderGeometry args={[0.05, 0.3, 5, 8, 1, true]} />
        <meshBasicMaterial
          color="#ffdd44"
          transparent
          opacity={0.15}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
};

export default React.memo(EvolutionFX);
