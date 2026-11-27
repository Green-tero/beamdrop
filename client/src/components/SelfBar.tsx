import React, { useState } from 'react';
import { Edit2, Check, Monitor, Smartphone, Tablet, Laptop } from 'lucide-react';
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

  const getDeviceIcon = () => {
    switch (self.device.type) {
      case 'mobile':
        return <Smartphone className="h-4 w-4 text-accent-ink" />;
      case 'tablet':
        return <Tablet className="h-4 w-4 text-accent-ink" />;
      default:
        return self.device.os.includes('mac') ? (
          <Laptop className="h-4 w-4 text-ink" />
        ) : (
          <Monitor className="h-4 w-4 text-ink" />
        );
    }
  };

  return (
    <footer className={compact ? 'w-full' : 'w-full max-w-lg mx-auto pb-5 px-4 z-20'}>
      <div
        className={`flex items-center justify-between gap-3 rounded-xl bg-card border border-line ${
          compact ? 'px-3.5 py-3 flex-col items-stretch' : 'px-4 py-3 flex-row'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-lg bg-elevated border border-line shrink-0">
            {getDeviceIcon()}
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[11px] font-medium text-ink-muted block">
              {t.youAreKnownAs}
            </span>

            {isEditing ? (
              <div className="flex items-center gap-1.5 mt-0.5">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  maxLength={32}
                  autoFocus
                  className="w-full min-w-0 bg-inset border border-accent rounded px-2 py-0.5 text-xs text-ink focus:outline-none focus:ring-1 focus:ring-accent"
                />
                <button
                  onClick={handleSave}
                  className="p-1 rounded bg-accent/20 text-accent-ink hover:bg-accent/30 shrink-0 transition-colors duration-150 ease-beam"
                >
                  <Check className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-ink truncate">{self.name}</span>
                <button
                  onClick={handleStartEdit}
                  className="text-ink-subtle hover:text-ink transition-colors duration-150 ease-beam p-0.5 shrink-0"
                  title={t.rename}
                >
                  <Edit2 className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div
          className={
            compact
              ? 'flex items-center justify-between pt-2 border-t border-line text-[11px]'
              : 'text-end shrink-0'
          }
        >
          <span className="text-xs text-ink-muted font-medium" dir="ltr">
            {self.device.os}
          </span>
          <span className="text-[11px] text-ink-subtle block" dir="ltr">
            {self.device.browser}
          </span>
        </div>
      </div>
    </footer>
  );
};
