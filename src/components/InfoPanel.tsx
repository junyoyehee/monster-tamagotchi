import React from 'react';

interface Props {
  name: string;
  stageLabel: string;
  age: number;
  visible: boolean;
}

const InfoPanel: React.FC<Props> = ({ name, stageLabel, age, visible }) => (
  <div className="info-panel" style={{ opacity: visible ? 1 : 0.3 }}>
    <div>
      <div className="monster-name">{name}</div>
      <div className="monster-stage">단계: {stageLabel}</div>
    </div>
    <div className="age-display">AGE: {Math.floor(age / 60)}분</div>
  </div>
);

export default React.memo(InfoPanel);
