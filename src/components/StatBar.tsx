import React from 'react';

interface Props {
  icon: string;
  label: string;
  value: number;
  colorClass: string;
}

const StatBar: React.FC<Props> = ({ icon, label, value, colorClass }) => (
  <div className="stat-box">
    <div className="stat-icon">{icon}</div>
    <div className="stat-label">{label}</div>
    <div className="stat-bar-bg">
      <div
        className={`stat-bar ${colorClass}`}
        style={{
          width: `${value}%`,
          filter: value < 25 ? 'brightness(0.6)' : 'brightness(1)',
        }}
      />
    </div>
  </div>
);

export default React.memo(StatBar);
