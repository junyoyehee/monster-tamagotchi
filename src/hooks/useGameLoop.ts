import { useRef, useCallback, useEffect } from 'react';
import { GameState } from '../systems/types';
import { dispatchTick } from '../systems/actions';
import { renderFrame } from '../systems/renderer';

/**
 * Drives the game loop: requestAnimationFrame rendering + 1-second tick.
 */
export function useGameLoop(
  canvasRef: React.RefObject<HTMLCanvasElement>,
  stateRef: React.MutableRefObject<GameState>,
  onTick: () => void,
) {
  const lastTimeRef = useRef(0);
  const tickAccRef = useRef(0);
  const rafRef = useRef<number>(0);

  const loop = useCallback((timestamp: number) => {
    const s = stateRef.current;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) { rafRef.current = requestAnimationFrame(loop); return; }

    if (!lastTimeRef.current) lastTimeRef.current = timestamp;
    const dt = timestamp - lastTimeRef.current;
    lastTimeRef.current = timestamp;

    // Tick every 1 second
    if (s.started && !s.dead) {
      tickAccRef.current += dt;
      while (tickAccRef.current >= 1000) {
        tickAccRef.current -= 1000;
        dispatchTick(s);
        onTick(); // notify React of state change
      }
    }

    renderFrame(ctx, s);
    rafRef.current = requestAnimationFrame(loop);
  }, [canvasRef, stateRef, onTick]);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [loop]);
}
