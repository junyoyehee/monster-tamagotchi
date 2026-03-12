import React, { useRef, useEffect, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations } from '@react-three/drei';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import * as THREE from 'three';

interface Props {
  url: string;
  animationUrls?: Record<string, string>;
  currentAnimation?: string;
  squashX: number;
  squashY: number;
  positionX: number;
  positionY: number;
  sleeping: boolean;
  evolving: boolean;
  actionAnim?: string | null;
  emotionBubble?: string | null;
}

/** Load a GLB and extract its first animation clip */
function useExternalClip(url: string | null, name: string): THREE.AnimationClip | null {
  const [clip, setClip] = useState<THREE.AnimationClip | null>(null);

  useEffect(() => {
    if (!url) { setClip(null); return; }

    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        if (gltf.animations && gltf.animations.length > 0) {
          const c = gltf.animations[0].clone();
          c.name = name;
          setClip(c);
        }
      },
      undefined,
      () => setClip(null),
    );
  }, [url, name]);

  return clip;
}

const FADE_DURATION = 0.35;

const MonsterModel: React.FC<Props> = ({
  url,
  animationUrls = {},
  currentAnimation = 'idle',
  squashX,
  squashY,
  positionX,
  positionY,
  sleeping,
  evolving,
  actionAnim,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const prevAnimRef = useRef<string>('idle');
  const gltf = useGLTF(url);

  // Load external animation clips
  const idleClip = useExternalClip(animationUrls['idle'] || null, 'idle');
  const walkClip = useExternalClip(animationUrls['walk'] || null, 'walk');
  const jumpClip = useExternalClip(animationUrls['jump'] || null, 'jump');
  const fallClip = useExternalClip(animationUrls['fall'] || null, 'fall');

  // Merge all clips: embedded + external
  const animClips = useMemo(() => {
    const clips: THREE.AnimationClip[] = [...(gltf.animations || [])];
    [idleClip, walkClip, jumpClip, fallClip].forEach(c => {
      if (c) clips.push(c);
    });
    return clips;
  }, [gltf.animations, idleClip, walkClip, jumpClip, fallClip]);

  const { actions, mixer } = useAnimations(animClips, groupRef);

  // Normalize model: fit into a ~2 unit height box, centered on ground
  const normalizedScene = useMemo(() => {
    const scene = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = 2 / maxDim;
    scene.scale.setScalar(scale);

    scene.position.set(
      -center.x * scale,
      -box.min.y * scale,
      -center.z * scale,
    );

    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    return scene;
  }, [gltf.scene]);

  // Determine the best animation to play based on game state
  const resolvedAnimation = useMemo(() => {
    // Action animations take priority
    if (actionAnim === 'feed') return 'jump'; // bounce for eating
    if (actionAnim === 'play') return 'walk';  // run/dance for playing
    if (actionAnim === 'clean') return 'idle';
    if (actionAnim === 'pet') return 'idle';
    return currentAnimation;
  }, [actionAnim, currentAnimation]);

  // Play animation with crossfade when it changes
  useEffect(() => {
    if (!actions || Object.keys(actions).length === 0) return;

    const prevName = prevAnimRef.current;
    const nextName = resolvedAnimation;
    if (prevName === nextName && actions[nextName]?.isRunning()) return;

    const target = actions[nextName] || actions[Object.keys(actions)[0]];
    if (!target) return;

    // Fade out all others
    Object.entries(actions).forEach(([name, action]) => {
      if (action && name !== nextName) {
        action.fadeOut(FADE_DURATION);
      }
    });

    // Configure and play
    target.reset().fadeIn(FADE_DURATION).play();

    // Set loop mode
    if (nextName === 'jump' || nextName === 'fall') {
      target.setLoop(THREE.LoopOnce, 1);
      target.clampWhenFinished = true;
    } else {
      target.setLoop(THREE.LoopRepeat, Infinity);
    }

    prevAnimRef.current = nextName;
  }, [resolvedAnimation, actions]);

  // Adjust mixer timeScale for sleeping
  useEffect(() => {
    if (mixer) {
      mixer.timeScale = sleeping ? 0.3 : 1.0;
    }
  }, [sleeping, mixer]);

  // Per-frame updates: squash, position, breathing, effects
  useFrame(({ clock }, delta) => {
    if (!groupRef.current) return;
    const g = groupRef.current;
    const t = clock.getElapsedTime();

    // Update animation mixer
    if (mixer) mixer.update(delta);

    // Position (from game state walkX/jumpY)
    const targetX = positionX * 0.025;
    const targetY = positionY * -0.025;
    g.position.x += (targetX - g.position.x) * 0.1;
    g.position.y += (targetY - g.position.y) * 0.15;

    // Breathing
    const breatheSpeed = sleeping ? 1.2 : 2.5;
    const breatheAmp = sleeping ? 0.025 : 0.015;
    const breathe = Math.sin(t * breatheSpeed) * breatheAmp;

    // Squash & stretch (lerp toward target)
    const lerpSpeed = 0.12;
    const sx = squashX + breathe;
    const sy = squashY - breathe;

    if (!evolving) {
      g.scale.x += (sx - g.scale.x) * lerpSpeed;
      g.scale.y += (sy - g.scale.y) * lerpSpeed;
      g.scale.z += (sx - g.scale.z) * lerpSpeed;
    }

    // Floating (idle bob)
    if (!sleeping) {
      g.position.y += Math.sin(t * 3) * 0.005;
    }

    // Action-specific per-frame effects
    if (actionAnim === 'feed') {
      // Chomping bounce
      const chomp = Math.sin(t * 12) * 0.03;
      g.scale.y += chomp;
    } else if (actionAnim === 'play') {
      // Spin during play
      g.rotation.y += delta * 3;
    } else if (actionAnim === 'clean') {
      // Wobble during cleaning
      g.rotation.z = Math.sin(t * 6) * 0.1;
    } else if (actionAnim === 'pet') {
      // Gentle tilt
      g.rotation.z = Math.sin(t * 3) * 0.05;
      g.position.y += Math.sin(t * 4) * 0.01;
    } else {
      // Reset rotation toward 0
      g.rotation.y += (0 - g.rotation.y) * 0.05;
      g.rotation.z += (0 - g.rotation.z) * 0.1;
    }

    // Evolution glow pulse
    if (evolving) {
      const pulse = (Math.sin(t * 8) + 1) * 0.5;
      const evoScale = 1 + pulse * 0.15;
      g.scale.set(evoScale, evoScale, evoScale);
      g.rotation.y += delta * 2;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      <primitive object={normalizedScene} />
    </group>
  );
};

MonsterModel.displayName = 'MonsterModel';
export default MonsterModel;
