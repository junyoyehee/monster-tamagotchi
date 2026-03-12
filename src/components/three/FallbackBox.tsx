import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/** Placeholder spinning box shown while 3D model is loading */
const FallbackBox: React.FC = () => {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const t = clock.getElapsedTime();
    meshRef.current.rotation.y = t * 0.5;
    meshRef.current.position.y = 0.8 + Math.sin(t * 2) * 0.1;
  });

  return (
    <mesh ref={meshRef} castShadow position={[0, 0.8, 0]}>
      <boxGeometry args={[0.8, 0.8, 0.8]} />
      <meshStandardMaterial
        color="#8bac0f"
        emissive="#4a6a0f"
        emissiveIntensity={0.3}
        wireframe
      />
    </mesh>
  );
};

export default FallbackBox;
