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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 animate-fade-in">
      <div className="w-full max-w-md bg-paper border-[1.5px] border-ink rounded-[10px] p-5 relative">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-[8px] bg-ink text-bg border-[1.5px] border-ink">
              <Link2 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-bold text-ink text-base">{t.pairRoomTitle}</h3>
              <p className="text-xs text-muted" dir={roomCode ? 'ltr' : undefined}>
                {roomCode ? t.roomLabel(roomCode) : t.roomLocal}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-[8px] text-muted hover:text-ink border-[1.5px] border-transparent hover:border-ink transition-colors"
            aria-label={t.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-xs text-muted leading-relaxed mb-4">{t.pairRoomDesc}</p>

        {roomCode && (
          <div className="flex flex-col items-center gap-3 p-4 rounded-[10px] bg-canvas border-[1.5px] border-ink mb-4">
            <QrCodeCard value={buildInviteUrl(roomCode)} size={136} />
            <div className="flex items-center justify-between gap-2 w-full">
              <span
                className="font-mono tabular-nums text-base font-extrabold tracking-widest text-acc"
                dir="ltr"
              >
                {roomCode}
              </span>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-paper bd-hover-soft border-[1.5px] border-ink text-ink text-xs font-bold transition-transform active:scale-95"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5 text-ok" /> : <Copy className="h-3.5 w-3.5" />}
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
              className="flex-1 bg-canvas border-[1.5px] border-ink rounded-[8px] px-3.5 py-2 text-sm text-ink placeholder:text-muted font-mono focus:outline-none focus:border-acc"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-[8px] bg-acc text-white border-[1.5px] border-ink text-xs font-extrabold transition-transform active:scale-95"
            >
              {t.joinRoom}
            </button>
          </div>

          {error && <p className="text-xs font-bold text-err">{error}</p>}
        </form>

        <div className="mt-4 pt-4 border-t-[1.5px] border-dashed bd-soft-border flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleCreate}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-paper bd-hover-soft border-[1.5px] border-ink text-ink text-xs font-bold transition-transform active:scale-95"
          >
            <Plus className="h-3.5 w-3.5 text-acc" />
            <span>{t.createRoom}</span>
          </button>

          {roomCode && (
            <button
              type="button"
              onClick={handleLeave}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-canvas bd-hover-soft border-[1.5px] border-ink text-muted hover:text-ink text-xs font-bold transition-transform active:scale-95"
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
