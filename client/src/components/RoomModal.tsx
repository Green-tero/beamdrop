import React, { useState } from 'react';
import { X, Link2, Check, Copy, Plus, Wifi } from 'lucide-react';
import { useI18n } from '../i18n';
import { QrCodeCard } from './QrCodeCard';
import { buildInviteUrl } from './PairView';

interface RoomModalProps {
  isOpen: boolean;
  roomCode: string | null;
  onSelectRoom: (code: string | null) => boolean;
  onClose: () => void;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  }
  return out;
}

export const RoomModal: React.FC<RoomModalProps> = ({
  isOpen,
  roomCode,
  onSelectRoom,
  onClose
}) => {
  const { t } = useI18n();
  const [inputCode, setInputCode] = useState(roomCode ?? '');
  const [error, setError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!isOpen) return null;

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputCode.trim();
    if (!trimmed) {
      setError(t.invalidRoomCode);
      return;
    }
    const ok = onSelectRoom(trimmed);
    if (!ok) {
      setError(t.invalidRoomCode);
      return;
    }
    setError(null);
    onClose();
  };

  const handleCreate = () => {
    const code = generateRoomCode();
    setInputCode(code);
    setError(null);
    onSelectRoom(code);
  };

  const handleLeave = () => {
    setInputCode('');
    setError(null);
    onSelectRoom(null);
    onClose();
  };

  const handleCopyInvite = async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(buildInviteUrl(roomCode));
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 animate-fade-in">
      <div className="w-full max-w-md bg-elevated border border-line rounded-2xl p-6 relative">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-accent/10 border border-accent/25 text-accent-ink">
              <Link2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold text-ink text-base">{t.pairRoomTitle}</h3>
              <p className="text-xs text-ink-muted" dir={roomCode ? 'ltr' : undefined}>
                {roomCode ? t.roomLabel(roomCode) : t.roomLocal}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-card transition-colors duration-150 ease-beam"
            aria-label={t.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-xs text-ink-muted leading-relaxed mb-4">{t.pairRoomDesc}</p>

        {roomCode && (
          <div className="flex flex-col items-center gap-3 p-4 rounded-xl bg-card border border-accent/30 mb-4">
            <QrCodeCard value={buildInviteUrl(roomCode)} size={136} />
            <div className="flex items-center justify-between gap-2 w-full">
              <span
                className="font-mono tabular-nums text-sm font-bold tracking-widest text-accent-ink"
                dir="ltr"
              >
                {roomCode}
              </span>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-elevated hover:bg-card-hover border border-line text-ink text-xs font-medium transition-colors duration-150 ease-beam"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedLink ? t.inviteCopied : t.copyInviteLink}</span>
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleJoin} className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={inputCode}
              onChange={(e) => {
                setInputCode(e.target.value);
                if (error) setError(null);
              }}
              placeholder={t.roomCodePlaceholder}
              maxLength={24}
              dir="ltr"
              className="flex-1 bg-inset border border-line rounded-xl px-3.5 py-2 text-sm text-ink placeholder:text-ink-subtle font-mono focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-cta hover:bg-cta-hover text-cta-ink text-xs font-bold transition-colors duration-150 ease-beam"
            >
              {t.joinRoom}
            </button>
          </div>

          {error && <p className="text-xs text-status-error">{error}</p>}
        </form>

        <div className="mt-4 pt-4 border-t border-line flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleCreate}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-card hover:bg-card-hover border border-line text-ink text-xs font-medium transition-colors duration-150 ease-beam"
          >
            <Plus className="h-3.5 w-3.5 text-accent-ink" />
            <span>{t.createRoom}</span>
          </button>

          {roomCode && (
            <button
              type="button"
              onClick={handleLeave}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-card hover:bg-card-hover border border-line text-ink-muted hover:text-ink text-xs font-medium transition-colors duration-150 ease-beam"
            >
              <Wifi className="h-3.5 w-3.5" />
              <span>{t.leaveRoom}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
