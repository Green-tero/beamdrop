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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-7 bg-elevated border border-line rounded-2xl p-6 flex flex-col justify-between gap-5">
        <div>
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2.5 rounded-xl bg-accent/10 border border-accent/25 text-accent-ink">
              <Link2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">{t.pairRoomTitle}</h2>
              <p className="text-xs text-ink-muted" dir={roomCode ? 'ltr' : undefined}>
                {roomCode ? t.roomLabel(roomCode) : t.roomLocal}
              </p>
            </div>
          </div>

          <p className="text-xs text-ink-muted leading-relaxed mb-5">{t.pairRoomDesc}</p>

          {roomCode && (
            <div className="flex items-center justify-between gap-2 p-3.5 rounded-xl bg-card border border-accent/35 mb-5">
              <span
                className="font-mono tabular-nums text-base font-bold tracking-widest text-accent-ink"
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
                className="flex-1 bg-inset border border-line rounded-xl px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle font-mono focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-cta hover:bg-cta-hover text-cta-ink text-xs font-bold transition-colors duration-150 ease-beam"
              >
                {t.joinRoom}
              </button>
            </div>
            {error && <p className="text-xs text-status-error">{error}</p>}
          </form>
        </div>

        <div className="pt-4 border-t border-line flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCreate}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-card hover:bg-card-hover border border-line text-ink text-xs font-medium transition-colors duration-150 ease-beam"
          >
            <Plus className="h-3.5 w-3.5 text-accent-ink" />
            <span>{t.createRoom}</span>
          </button>

          {roomCode && (
            <button
              type="button"
              onClick={handleLeave}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-card hover:bg-card-hover border border-line text-ink-muted hover:text-ink text-xs font-medium transition-colors duration-150 ease-beam"
            >
              <Wifi className="h-3.5 w-3.5" />
              <span>{t.leaveRoom}</span>
            </button>
          )}
        </div>
      </div>

      <div className="lg:col-span-5 bg-elevated border border-line rounded-2xl p-6 flex flex-col items-center justify-center text-center">
        <QrCodeCard value={inviteUrl} size={172} />
        <p className="text-xs text-ink-muted mt-4 max-w-xs">{t.scanQrHint}</p>
        <div
          className="mt-2 px-3 py-1.5 rounded-lg bg-inset border border-line font-mono text-[11px] text-accent-ink max-w-full truncate"
          dir="ltr"
        >
          {inviteUrl}
        </div>
      </div>
    </div>
  );
};
