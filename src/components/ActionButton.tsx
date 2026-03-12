import React from 'react';
import { ActionType } from '../systems/types';

interface Props {
  action: ActionType;
  icon: string;
  label: string;
  className: string;
  visible?: boolean;
  onClick: (action: ActionType) => void;
}

const ActionButton: React.FC<Props> = ({ action, icon, label, className, visible = true, onClick }) => {
  if (!visible) return null;

  return (
    <button
      className={`game-btn ${className}`}
      onClick={() => onClick(action)}
    >
      {icon}
      <span className="btn-label">{label}</span>
    </button>
  );
};

export default React.memo(ActionButton);
