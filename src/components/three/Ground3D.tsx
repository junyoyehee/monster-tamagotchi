import React from 'react';

interface Props {
  sleeping: boolean;
}

const Ground3D: React.FC<Props> = ({ sleeping }) => {
  return (
    <group>
      {/* Main platform */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
      >
        <circleGeometry args={[3, 32]} />
        <meshStandardMaterial
          color={sleeping ? '#1a3a1a' : '#2a5a2a'}
          roughness={0.9}
          metalness={0.05}
        />
      </mesh>

      {/* Grass ring */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.01, 0]}
      >
        <ringGeometry args={[2.5, 3, 32]} />
        <meshStandardMaterial
          color={sleeping ? '#0f2a0f' : '#1a4a1a'}
          roughness={1}
        />
      </mesh>
    </group>
  );
};

export default React.memo(Ground3D);
