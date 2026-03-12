import React from 'react';
import StatBar from './StatBar';

interface Props {
  hunger: number;
  happiness: number;
  energy: number;
  cleanliness: number;
  visible: boolean;
}

const STATS = [
  { icon: '🍖', label: '배고픔', colorClass: 'hunger', key: 'hunger' as const },
  { icon: '😊', label: '행복', colorClass: 'happy', key: 'happiness' as const },
  { icon: '⚡', label: '에너지', colorClass: 'energy', key: 'energy' as const },
  { icon: '✨', label: '청결', colorClass: 'clean', key: 'cleanliness' as const },
];

const StatusPanel: React.FC<Props> = ({ hunger, happiness, energy, cleanliness, visible }) => {
  const values = { hunger, happiness, energy, cleanliness };

  return (
    <div className="status-panel" style={{ opacity: visible ? 1 : 0.3 }}>
      {STATS.map(({ icon, label, colorClass, key }) => (
        <StatBar
          key={key}
          icon={icon}
          label={label}
          value={values[key]}
          colorClass={colorClass}
        />
      ))}
    </div>
  );
};

export default React.memo(StatusPanel);
