import React, { useState, useCallback } from 'react';

interface Props {
  visible: boolean;
  onGenerate: (mode: 'text' | 'image' | 'random', prompt?: string, imageFile?: File) => void;
  onClose: () => void;
}

const EXAMPLES = [
  '뿔이 두 개 달린 귀여운 파란 드래곤',
  '무지개색 날개를 가진 고양이',
  '불꽃 갈기를 가진 작은 사자',
  '수정으로 된 거북이',
  '구름처럼 생긴 하얀 슬라임',
];

const MonsterCreator: React.FC<Props> = ({ visible, onGenerate, onClose }) => {
  const [tab, setTab] = useState<'text' | 'image' | 'random'>('text');
  const [prompt, setPrompt] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const handleImageChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  }, []);

  const handleSubmit = useCallback(() => {
    if (tab === 'text' && prompt.trim()) {
      onGenerate('text', prompt.trim());
    } else if (tab === 'image' && imageFile) {
      onGenerate('image', undefined, imageFile);
    } else if (tab === 'random') {
      onGenerate('random');
    }
  }, [tab, prompt, imageFile, onGenerate]);

  const handleExample = useCallback((ex: string) => {
    setPrompt(ex);
  }, []);

  if (!visible) return null;

  const canSubmit =
    (tab === 'text' && prompt.trim().length > 0) ||
    (tab === 'image' && imageFile !== null) ||
    tab === 'random';

  return (
    <div className="creator-overlay">
      <div className="creator-modal">
        <div className="creator-header">
          <span>🥚 새 몬스터 만들기</span>
          <button className="creator-close" onClick={onClose}>✕</button>
        </div>

        {/* Tabs */}
        <div className="creator-tabs">
          {(['text', 'image', 'random'] as const).map(t => (
            <button
              key={t}
              className={`creator-tab ${tab === t ? 'active' : ''}`}
              onClick={() => setTab(t)}
            >
              {t === 'text' ? '✏️ 텍스트' : t === 'image' ? '🖼️ 이미지' : '🎲 랜덤'}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="creator-body">
          {tab === 'text' && (
            <>
              <label className="creator-label">어떤 몬스터를 키울까요?</label>
              <textarea
                className="creator-input"
                placeholder="예: 귀여운 파란 드래곤..."
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                maxLength={200}
                rows={3}
              />
              <div className="creator-examples">
                {EXAMPLES.map(ex => (
                  <button key={ex} className="creator-example" onClick={() => handleExample(ex)}>
                    {ex}
                  </button>
                ))}
              </div>
            </>
          )}

          {tab === 'image' && (
            <>
              <label className="creator-label">몬스터 이미지를 업로드하세요</label>
              <div className="creator-upload-area">
                {imagePreview ? (
                  <img src={imagePreview} alt="preview" className="creator-preview" />
                ) : (
                  <div className="creator-upload-placeholder">
                    📷 클릭하거나 드래그하여 업로드
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="creator-file-input"
                />
              </div>
            </>
          )}

          {tab === 'random' && (
            <div className="creator-random">
              <div className="creator-random-icon">🎲</div>
              <p>AI가 랜덤으로 귀여운 몬스터를 만들어줘요!</p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="creator-actions">
          <button className="creator-cancel" onClick={onClose}>취소</button>
          <button
            className="creator-submit"
            disabled={!canSubmit}
            onClick={handleSubmit}
          >
            생성하기 ✨
          </button>
        </div>
      </div>
    </div>
  );
};

export default React.memo(MonsterCreator);
