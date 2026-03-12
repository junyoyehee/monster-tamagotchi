import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface Props {
  sleeping: boolean;
  hunger: number;
  evolving: boolean;
}

const Lights3D: React.FC<Props> = ({ sleeping, hunger, evolving }) => {
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const evoLightRef = useRef<THREE.PointLight>(null);

  useFrame(() => {
    if (!dirLightRef.current) return;
    const dl = dirLightRef.current;

    // Sleeping: dim + blue-ish moonlight
    const targetIntensity = sleeping ? 0.25 : 0.8;
    dl.intensity += (targetIntensity - dl.intensity) * 0.05;

    if (sleeping) {
      dl.color.lerp(new THREE.Color('#667799'), 0.03);
    } else if (hunger < 20) {
      dl.color.lerp(new THREE.Color('#ff9966'), 0.03);
    } else {
      dl.color.lerp(new THREE.Color('#ffffff'), 0.03);
    }

    // Evolution glow
    if (evoLightRef.current) {
      const targetEvo = evolving ? 3 : 0;
      evoLightRef.current.intensity += (targetEvo - evoLightRef.current.intensity) * 0.08;
    }
  });

  return (
    <>
      <ambientLight intensity={sleeping ? 0.15 : 0.4} color={sleeping ? '#334466' : '#ffffff'} />

      <directionalLight
        ref={dirLightRef}
        position={[5, 10, 5]}
        intensity={0.8}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={30}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
      />

      {/* Evolution point light */}
      <pointLight
        ref={evoLightRef}
        position={[0, 2, 0]}
        intensity={0}
        color="#ffffff"
        distance={10}
      />
    </>
  );
};

export default React.memo(Lights3D);
