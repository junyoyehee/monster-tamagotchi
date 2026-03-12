import React from 'react';
import GameCanvas from './GameCanvas';
import StartOverlay from './StartOverlay';

interface Props {
  canvasRef: React.RefObject<HTMLCanvasElement>;
  mood: string;
  started: boolean;
  onStart: () => void;
  evolving: boolean;
}

const Screen: React.FC<Props> = ({ canvasRef, mood, started, onStart, evolving }) => (
  <div className="screen-bezel">
    <div className={`screen${evolving ? ' flash' : ''}`}>
      <GameCanvas canvasRef={canvasRef} />
      <div className="mood-indicator">{mood}</div>
      <StartOverlay visible={!started} onStart={onStart} />
    </div>
  </div>
);

export default React.memo(Screen);
