import React from 'react';

interface Props {
  visible: boolean;
  onStart: () => void;
}

const StartOverlay: React.FC<Props> = ({ visible, onStart }) => {
  if (!visible) return null;

  return (
    <div className="start-overlay" onClick={onStart}>
      <div className="start-title">MONSTER<br />TAMAGOTCHI</div>
      <div className="start-sub">TAP TO START</div>
    </div>
  );
};

export default React.memo(StartOverlay);
