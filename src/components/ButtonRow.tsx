import React from 'react';
import ActionButton from './ActionButton';
import { ActionType } from '../systems/types';

interface Props {
  canEvolve: boolean;
  onAction: (action: ActionType) => void;
}

const BUTTONS = [
  { action: 'feed' as ActionType, icon: '🍖', label: '먹이기', className: 'btn-feed' },
  { action: 'play' as ActionType, icon: '🎮', label: '놀기', className: 'btn-play' },
  { action: 'sleep' as ActionType, icon: '💤', label: '재우기', className: 'btn-sleep' },
  { action: 'clean' as ActionType, icon: '🛁', label: '씻기기', className: 'btn-clean' },
  { action: 'pet' as ActionType, icon: '💕', label: '쓰다듬기', className: 'btn-pet' },
];

const ButtonRow: React.FC<Props> = ({ canEvolve, onAction }) => (
  <div className="button-row">
    {BUTTONS.map(btn => (
      <ActionButton key={btn.action} {...btn} onClick={onAction} />
    ))}
    <ActionButton
      action="evolve"
      icon="⬆"
      label="진화"
      className="btn-evolve"
      visible={canEvolve}
      onClick={onAction}
    />
  </div>
);

export default React.memo(ButtonRow);
