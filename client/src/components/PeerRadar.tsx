import React from 'react';
import { Wifi, Laptop, Monitor, Smartphone, Tablet } from 'lucide-react';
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
  { x: 20, y: 28 },
  { x: 80, y: 27 },
  { x: 30, y: 77 },
  { x: 74, y: 74 },
  { x: 50, y: 18 },
  { x: 50, y: 84 }
];

function getOrbitPosition(index: number, total: number): { x: number; y: number } {
  if (total <= ORBIT_SLOTS.length) {
    return ORBIT_SLOTS[index];
  }
  const rad = ((index * (360 / total) - 90) * Math.PI) / 180;
  return {
    x: Number((50 + Math.cos(rad) * 34).toFixed(1)),
    y: Number((50 + Math.sin(rad) * 34).toFixed(1))
  };
}

function renderMiniIcon(peer: Peer, active: boolean) {
  const color = active ? 'text-white' : 'text-ink';
  switch (peer.device.type) {
    case 'mobile':
      return <Smartphone className={`h-6 w-6 ${color}`} />;
    case 'tablet':
      return <Tablet className={`h-6 w-6 ${color}`} />;
    default:
      return peer.device.os.includes('mac') ? (
        <Laptop className={`h-6 w-6 ${color}`} />
      ) : (
        <Monitor className={`h-6 w-6 ${color}`} />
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

  const selectedIndex = peers.findIndex((p) => p.id === selectedPeerId);
  const selectedPos =
    selectedIndex >= 0 ? getOrbitPosition(selectedIndex, peers.length) : { x: 50, y: 50 };

  return (
    <div className="w-full bg-paper border-[1.5px] border-ink rounded-[10px] p-5 flex flex-col gap-4 h-full">
      <div className="relative min-h-[300px] sm:min-h-[340px] w-full rounded-[8px] border-[1.5px] border-ink bg-paper overflow-hidden flex items-center justify-center">
        <span className="absolute top-3 start-3.5 text-[12px] font-extrabold text-muted z-10">
          {t.discoveredDevices(peers.length)}
        </span>

        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[22%] aspect-square rounded-full border bd-soft-border" />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[42%] aspect-square rounded-full border bd-soft-border" />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[64%] aspect-square rounded-full border bd-soft-border" />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[88%] aspect-square rounded-full border bd-soft-border" />
        </div>

        <svg
          className="absolute inset-0 w-full h-full pointer-events-none z-0"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <line
            x1="50"
            y1="50"
            x2={selectedPos.x}
            y2={selectedPos.y}
            className="bd-beam-line"
          />
        </svg>

        <div className="relative z-10 flex flex-col items-center gap-1.5">
          <div className="relative">
            {peers.length === 0 && (
              <div className="absolute inset-0 rounded-2xl border-[1.5px] border-acc animate-radar-pulse pointer-events-none" />
            )}
            <BeamDropLogo className="w-14 h-14" />
          </div>
          <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-[4px] bg-ink text-bg whitespace-nowrap">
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
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center gap-1.5 group focus:outline-none"
            >
              <div
                className={`relative w-14 h-14 rounded-[10px] border-[1.5px] border-ink flex items-center justify-center transition-all duration-100 active:scale-95 ${
                  isSelected
                    ? 'bg-acc text-white'
                    : 'bg-paper text-ink group-hover:border-acc'
                }`}
              >
                {renderMiniIcon(peer, isSelected)}
                {isConnected && (
                  <span className="absolute -top-1.5 -end-1.5 w-3.5 h-3.5 rounded-full bg-ok border-[1.5px] border-ink" />
                )}
              </div>
              <span
                className={`text-[11px] font-extrabold px-2 py-0.5 rounded-[4px] whitespace-nowrap transition-colors ${
                  isSelected ? 'bg-acc text-white' : 'bg-ink text-bg'
                }`}
              >
                {peer.name}
              </span>
            </button>
          );
        })}
      </div>

      {peers.length === 0 ? (
        <div className="flex flex-col items-center text-center py-3 px-2">
          <h2 className="text-base font-bold text-ink tracking-tight">
            {t.scanningTitle}
          </h2>
          <p className="text-xs text-muted mt-1 max-w-md leading-relaxed">
            {t.scanningDesc}
          </p>
          <div className="mt-3 flex items-center gap-6 text-xs text-muted">
            <div className="flex items-center gap-1.5">
              <Wifi className="h-3.5 w-3.5" />
              <span>{t.sameWifi}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Laptop className="h-3.5 w-3.5" />
              <span>{t.noInstall}</span>
            </div>
          </div>
        </div>
      ) : (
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
      )}
    </div>
  );
};
