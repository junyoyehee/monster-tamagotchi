import React from 'react';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';

interface Props {
  evolving: boolean;
  sleeping: boolean;
}

/** Post-processing effects: bloom during evolution, vignette always */
const PostEffects: React.FC<Props> = ({ evolving, sleeping }) => {
  return (
    <EffectComposer>
      <Bloom
        intensity={evolving ? 1.5 : 0.2}
        luminanceThreshold={evolving ? 0.3 : 0.8}
        luminanceSmoothing={0.4}
        mipmapBlur
      />
      <Vignette
        offset={sleeping ? 0.4 : 0.3}
        darkness={sleeping ? 0.8 : 0.5}
      />
    </EffectComposer>
  );
};

export default React.memo(PostEffects);
