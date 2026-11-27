import React from 'react';
import { Wifi, Radio, Laptop, Monitor, Smartphone, Tablet } from 'lucide-react';
import type { Peer, PeerConnectionInfo } from '../types';
import { PeerCard } from './PeerCard';
import { BeamDropLogo } from './BeamDropLogo';
import { useI18n } from '../i18n';

interface PeerRadarProps {
  peers: Peer[];
  selectedPeerId: string | null;
  peerStates: Record<string, PeerConnectionInfo>;
  onSelectPeer: (peer: Peer) => void;
  onSendFile: (peer: Peer, file: File) => void;
  onRequestTextSend: (peer: Peer) => void;
}

const ORBIT_SLOTS = [
  { angleDeg: -138, radiusPct: 36 },
  { angleDeg: -42, radiusPct: 36 },
  { angleDeg: 138, radiusPct: 38 },
  { angleDeg: 42, radiusPct: 38 },
  { angleDeg: -90, radiusPct: 43 },
  { angleDeg: 90, radiusPct: 43 }
];

function getOrbitPosition(index: number, total: number): { left: string; top: string } {
  const slot = ORBIT_SLOTS[index % ORBIT_SLOTS.length];
  const angleRad =
    total <= ORBIT_SLOTS.length
      ? (slot.angleDeg * Math.PI) / 180
      : ((index * (360 / total) - 90) * Math.PI) / 180;
  const radius = total <= ORBIT_SLOTS.length ? slot.radiusPct : 38;
  const x = 50 + Math.cos(angleRad) * radius;
  const y = 50 + Math.sin(angleRad) * radius;
  return { left: `${x.toFixed(1)}%`, top: `${y.toFixed(1)}%` };
}

function renderMiniIcon(peer: Peer, active: boolean) {
  const color = active ? 'text-cta-ink' : 'text-ink-muted';
  switch (peer.device.type) {
    case 'mobile':
      return <Smartphone className={`h-4 w-4 ${color}`} />;
    case 'tablet':
      return <Tablet className={`h-4 w-4 ${color}`} />;
    default:
      return peer.device.os.includes('mac') ? (
        <Laptop className={`h-4 w-4 ${color}`} />
      ) : (
        <Monitor className={`h-4 w-4 ${color}`} />
      );
  }
}

export const PeerRadar: React.FC<PeerRadarProps> = ({
  peers,
  selectedPeerId,
  peerStates,
  onSelectPeer,
  onSendFile,
  onRequestTextSend
}) => {
  const { t } = useI18n();

  return (
    <div className="w-full bg-elevated border border-line rounded-2xl p-5 flex flex-col gap-5 h-full">
      <div className="relative h-[280px] sm:h-[310px] w-full rounded-xl bg-inset border border-line overflow-hidden flex items-center justify-center">
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="absolute w-[120px] h-[120px] rounded-full border border-line" />
          <div className="absolute w-[210px] h-[210px] rounded-full border border-line/80" />
          <div className="absolute w-[300px] h-[300px] rounded-full border border-line/55" />
          <div className="absolute w-[400px] h-[400px] rounded-full border border-line/35 hidden sm:block" />
          <div className="absolute inset-x-0 top-1/2 h-px bg-line/45" />
          <div className="absolute inset-y-0 left-1/2 w-px bg-line/45" />
        </div>

        <div className="relative z-10 flex flex-col items-center">
          <div className="relative w-14 h-14 rounded-2xl bg-elevated border border-line flex items-center justify-center">
            {peers.length === 0 && (
              <div className="absolute inset-0 rounded-2xl border border-accent animate-radar-pulse pointer-events-none" />
            )}
            {peers.length === 0 ? (
              <Radio className="h-6 w-6 text-accent" />
            ) : (
              <BeamDropLogo className="h-8 w-8" />
            )}
          </div>
          <span className="mt-1.5 px-2 py-0.5 rounded-full bg-elevated border border-line text-[10px] font-medium text-ink-muted">
            {t.youLabel}
          </span>
        </div>

        {peers.map((peer, index) => {
          const pos = getOrbitPosition(index, peers.length);
          const isSelected = peer.id === selectedPeerId;
          const isConnected = peerStates[peer.id]?.connected;

          return (
            <button
              key={peer.id}
              type="button"
              onClick={() => onSelectPeer(peer)}
              style={{ left: pos.left, top: pos.top }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center group focus:outline-none"
            >
              <div
                className={`relative h-10 w-10 rounded-full border flex items-center justify-center transition-colors duration-150 ease-beam ${
                  isSelected
                    ? 'bg-cta border-accent ring-2 ring-accent/25'
                    : 'bg-card border-line group-hover:border-line-strong'
                }`}
              >
                {renderMiniIcon(peer, isSelected)}
                {isConnected && (
                  <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-status-lan border-2 border-inset" />
                )}
              </div>
              <span
                className={`mt-1 px-2 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap border transition-colors duration-150 ease-beam ${
                  isSelected
                    ? 'bg-card border-accent/50 text-ink'
                    : 'bg-elevated/95 border-line text-ink-muted'
                }`}
              >
                {peer.name}
              </span>
            </button>
          );
        })}
      </div>

      {peers.length === 0 ? (
        <div className="flex flex-col items-center text-center py-4 px-2">
          <h2 className="text-base font-semibold text-ink tracking-tight">
            {t.scanningTitle}
          </h2>
          <p className="text-xs text-ink-muted mt-1.5 max-w-md leading-relaxed">
            {t.scanningDesc}
          </p>
          <div className="mt-4 flex items-center gap-6 text-xs text-ink-subtle">
            <div className="flex items-center gap-1.5">
              <Wifi className="h-3.5 w-3.5 text-ink-muted" />
              <span>{t.sameWifi}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Laptop className="h-3.5 w-3.5 text-ink-muted" />
              <span>{t.noInstall}</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink-muted tabular-nums">
              {t.discoveredDevices(peers.length)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
            {peers.map((peer) => (
              <PeerCard
                key={peer.id}
                peer={peer}
                selected={peer.id === selectedPeerId}
                connectionInfo={peerStates[peer.id]}
                onSelect={onSelectPeer}
                onSendFile={onSendFile}
                onRequestTextSend={onRequestTextSend}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
