import React, { useState } from 'react';
import { Edit2, Check } from 'lucide-react';
import type { Peer } from '../types';
import { useI18n } from '../i18n';

interface SelfBarProps {
  self: Peer | null;
  onUpdateName: (name: string) => void;
  compact?: boolean;
}

export const SelfBar: React.FC<SelfBarProps> = ({ self, onUpdateName, compact = false }) => {
  const { t } = useI18n();
  const [isEditing, setIsEditing] = useState(false);
  const [nameInput, setNameInput] = useState('');

  if (!self) return null;

  const handleStartEdit = () => {
    setNameInput(self.name);
    setIsEditing(true);
  };

  const handleSave = () => {
    const trimmed = nameInput.trim();
    if (trimmed && trimmed !== self.name) {
      onUpdateName(trimmed);
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSave();
    if (e.key === 'Escape') setIsEditing(false);
  };

  return (
    <footer className={compact ? 'w-full' : 'w-full max-w-lg mx-auto pb-4 px-4 z-20'}>
      <div className="rounded-[10px] bg-paper border-[1.5px] border-ink p-3.5">
        <span className="text-[12px] text-muted block">{t.youAreKnownAs}</span>

        {isEditing ? (
          <div className="flex items-center gap-1.5 mt-1 min-h-[30px]">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={handleKeyDown}
              maxLength={32}
              autoFocus
              className="w-full min-w-0 bg-canvas border-[1.5px] border-acc rounded-[6px] px-2 py-0.5 text-sm font-bold text-ink focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSave}
              className="p-1.5 rounded-[6px] bg-acc text-white shrink-0 transition-transform active:scale-95"
            >
              <Check className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 mt-0.5 min-h-[30px]">
            <span className="font-bold text-[16px] text-ink truncate">{self.name}</span>
            <button
              type="button"
              onClick={handleStartEdit}
              className="text-muted hover:text-acc transition-colors p-1 rounded-[6px] shrink-0"
              title={t.rename}
            >
              <Edit2 className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t-[1.5px] border-dashed bd-soft-border text-[12px] text-muted">
          <span dir="ltr">{self.device.os}</span>
          <span dir="ltr">{self.device.browser}</span>
        </div>
      </div>
    </footer>
  );
};
