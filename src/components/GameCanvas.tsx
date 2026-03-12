import React from 'react';
import { CANVAS_W, CANVAS_H } from '../constants/config';

interface Props {
  canvasRef: React.RefObject<HTMLCanvasElement>;
}

const GameCanvas: React.FC<Props> = ({ canvasRef }) => (
  <canvas
    ref={canvasRef}
    id="game-canvas"
    width={CANVAS_W}
    height={CANVAS_H}
    style={{ width: '100%', height: '100%', display: 'block' }}
  />
);

export default React.memo(GameCanvas);
