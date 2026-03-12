import React from 'react';
import { ModelStatus } from '../hooks/useTripoModel';

interface Props {
  status: ModelStatus;
  progress: number;
  currentStep: string;
  error: string | null;
  onRetry?: () => void;
}

const STEP_LABELS: Record<string, string> = {
  generate: '3D 모델 생성',
  rig: '골격 장착',
  animate: '애니메이션 적용',
  complete: '완료!',
};

const GenerationProgress: React.FC<Props> = ({ status, progress, currentStep, error, onRetry }) => {
  if (status === 'idle' || status === 'ready') return null;

  return (
    <div className="generation-progress">
      {status === 'error' ? (
        <>
          <div className="gen-title">⚠ 생성 실패</div>
          <div className="gen-error">{error}</div>
          {onRetry && (
            <button className="gen-retry-btn" onClick={onRetry}>다시 시도</button>
          )}
        </>
      ) : (
        <>
          <div className="gen-title">🔮 몬스터를 만들고 있어요...</div>
          <div className="gen-bar-bg">
            <div className="gen-bar" style={{ width: `${progress}%` }} />
          </div>
          <div className="gen-percent">{progress}%</div>
          <div className="gen-steps">
            {['generate', 'rig', 'animate'].map(step => {
              const done = getStepDone(step, currentStep);
              const active = step === currentStep;
              return (
                <div key={step} className={`gen-step ${done ? 'done' : ''} ${active ? 'active' : ''}`}>
                  {done ? '✅' : active ? '⏳' : '⬜'} {STEP_LABELS[step]}
                  {active && '...'}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

function getStepDone(step: string, current: string): boolean {
  const order = ['generate', 'rig', 'animate', 'complete'];
  return order.indexOf(step) < order.indexOf(current);
}

export default React.memo(GenerationProgress);
