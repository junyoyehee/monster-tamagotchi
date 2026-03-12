import React from 'react';
import { Stars } from '@react-three/drei';

interface Props {
  sleeping: boolean;
  cleanliness: number;
  happiness: number;
}

/** Background environment effects that respond to monster state */
const EnvironmentFX: React.FC<Props> = ({ sleeping, cleanliness, happiness }) => {
  return (
    <>
      {/* Background color */}
      <color
        attach="background"
        args={[sleeping ? '#050a15' : happiness > 80 ? '#1a3a2a' : '#0f2a1f']}
      />

      {/* Night stars when sleeping */}
      {sleeping && (
        <Stars
          radius={20}
          depth={30}
          count={300}
          factor={3}
          saturation={0}
          fade
          speed={0.5}
        />
      )}

      {/* Moon when sleeping */}
      {sleeping && (
        <mesh position={[-4, 6, -8]}>
          <sphereGeometry args={[0.6, 16, 16]} />
          <meshBasicMaterial color="#c4d41e" />
        </mesh>
      )}

      {/* Fog when dirty */}
      {cleanliness < 30 && (
        <fog attach="fog" args={['#1a2a1a', 5, 15]} />
      )}
    </>
  );
};

export default React.memo(EnvironmentFX);
