import React, { useState } from 'react';
import { Check, Copy, Link2, Plus, Wifi } from 'lucide-react';
import { useI18n } from '../i18n';
import { QrCodeCard } from './QrCodeCard';

interface DesktopBridgeWindow extends Window {
  beamdropDesktop?: {
    platform: string;
    getLanIps: () => string[];
  };
}

interface PairViewProps {
  roomCode: string | null;
  onSelectRoom: (code: string | null) => boolean;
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

export function buildInviteUrl(roomCode: string | null): string {
  const url = new URL(window.location.href);
  const bridge = (window as DesktopBridgeWindow).beamdropDesktop;
  if (
    bridge &&
    (url.hostname === '127.0.0.1' || url.hostname === 'localhost')
  ) {
    const lanIps = bridge.getLanIps();
    if (lanIps.length > 0) {
      url.hostname = lanIps[0];
    }
  }
  if (roomCode) {
    url.searchParams.set('room', roomCode);
  } else {
    url.searchParams.delete('room');
  }
  return url.toString();
}

export const PairView: React.FC<PairViewProps> = ({ roomCode, onSelectRoom }) => {
  const { t } = useI18n();
  const [inputCode, setInputCode] = useState(roomCode ?? '');
  const [error, setError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const inviteUrl = React.useMemo(() => buildInviteUrl(roomCode), [roomCode]);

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
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="bg-paper border-[1.5px] border-ink rounded-[10px] p-6 sm:p-7 max-w-[820px] grid grid-cols-1 md:grid-cols-[auto_1fr] gap-7 items-center">
      <div className="flex flex-col items-center text-center">
        <QrCodeCard value={inviteUrl} size={184} />
        <p className="text-xs text-muted mt-3 max-w-[210px]">{t.scanQrHint}</p>
      </div>

      <div className="min-w-0 flex flex-col gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link2 className="h-4 w-4 text-acc" />
            <h2 className="text-[20px] font-bold tracking-tight text-ink">{t.pairRoomTitle}</h2>
          </div>
          <div className="text-xs text-muted" dir={roomCode ? 'ltr' : undefined}>
            {roomCode ? t.roomLabel(roomCode) : t.roomLocal}
          </div>

          {roomCode && (
            <div
              className="mt-2 font-mono tabular-nums text-[32px] sm:text-[36px] font-extrabold tracking-[4px] text-acc leading-none"
              dir="ltr"
            >
              {roomCode}
            </div>
          )}
        </div>

        <p className="text-xs text-muted leading-relaxed">{t.pairRoomDesc}</p>

        <form onSubmit={handleJoin} className="space-y-2">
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
              className="flex-1 min-w-0 bg-canvas border-[1.5px] border-ink rounded-[8px] px-3.5 py-2 text-sm text-ink placeholder:text-muted font-mono focus:outline-none focus:border-acc"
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

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t-[1.5px] border-dashed bd-soft-border">
          <button
            type="button"
            onClick={handleCopyInvite}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-paper bd-hover-soft border-[1.5px] border-ink text-ink text-xs font-extrabold transition-transform active:scale-95"
          >
            {copiedLink ? <Check className="h-3.5 w-3.5 text-ok" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedLink ? t.inviteCopied : t.copyInviteLink}</span>
          </button>

          <button
            type="button"
            onClick={handleCreate}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-ink text-bg border-[1.5px] border-ink text-xs font-extrabold transition-transform active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" />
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
