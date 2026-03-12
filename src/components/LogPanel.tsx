import React from 'react';

interface Props {
  logs: string[];
}

const LogPanel: React.FC<Props> = ({ logs }) => (
  <div className="log-panel">
    <div className="log-text">
      {logs.length > 0
        ? logs.map((log, i) => <div key={i}>{log}</div>)
        : '게임을 시작하려면 화면을 탭하세요...'}
    </div>
  </div>
);

export default React.memo(LogPanel);
