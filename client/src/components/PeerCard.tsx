import React, { useState } from 'react';
import {
  Monitor,
  Smartphone,
  Tablet,
  Laptop,
  Send,
  MessageSquare,
  HardDriveDownload,
  ShieldCheck
} from 'lucide-react';
import type { Peer, PeerConnectionInfo } from '../types';
import { useI18n } from '../i18n';

interface PeerCardProps {
  peer: Peer;
  selected?: boolean;
  connectionInfo?: PeerConnectionInfo;
  onSelect?: (peer: Peer) => void;
  onSendFile: (peer: Peer, file: File) => void;
  onRequestTextSend: (peer: Peer) => void;
}

export const PeerCard: React.FC<PeerCardProps> = ({
  peer,
  selected = false,
  connectionInfo,
  onSelect,
  onSendFile,
  onRequestTextSend
}) => {
  const { t } = useI18n();
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const getDeviceIcon = () => {
    switch (peer.device.type) {
      case 'mobile':
        return <Smartphone className="h-5 w-5 text-accent-ink" />;
      case 'tablet':
        return <Tablet className="h-5 w-5 text-accent-ink" />;
      default:
        return peer.device.os.includes('mac') ? (
          <Laptop className="h-5 w-5 text-ink" />
        ) : (
          <Monitor className="h-5 w-5 text-ink" />
        );
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onSendFile(peer, e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onSendFile(peer, e.target.files[0]);
      e.target.value = '';
    }
  };

  const isConnected = connectionInfo?.connected;
  const isRelay = connectionInfo?.path === 'relay';
  const pathLabel = isRelay
    ? t.relayConnection
    : connectionInfo?.path === 'direct'
    ? t.directLan
    : null;

  return (
    <div
      onClick={() => onSelect?.(peer)}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      data-testid={`peer-card-${peer.id}`}
      className={`group relative flex flex-col justify-between p-4 rounded-2xl border transition-colors duration-150 ease-beam w-full h-full cursor-pointer ${
        isDragOver
          ? 'border-accent bg-card-hover'
          : selected
          ? 'border-accent/60 bg-card-hover'
          : 'border-line bg-card hover:bg-card-hover hover:border-line-strong'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleFileInputChange}
      />

      <div className="mb-3 space-y-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-elevated border border-line flex items-center justify-center shrink-0">
            {getDeviceIcon()}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-ink text-sm tracking-tight truncate">
              {peer.name}
            </h3>
            <p className="text-xs text-ink-muted truncate" dir="ltr">
              {peer.device.os} · {peer.device.browser}
            </p>
          </div>
        </div>

        {isConnected && (pathLabel || connectionInfo?.verificationCode) && (
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${
              isRelay
                ? 'bg-[#f59e0b]/10 border-[#f59e0b]/25 text-[#f59e0b]'
                : 'bg-[#10b981]/10 border-[#10b981]/25 text-status-lan'
            }`}
          >
            <ShieldCheck className="h-3 w-3 shrink-0" />
            {pathLabel && <span>{pathLabel}</span>}
            {pathLabel && connectionInfo?.verificationCode && <span>·</span>}
            {connectionInfo?.verificationCode && (
              <span
                className="font-mono tabular-nums tracking-wider"
                dir="ltr"
                title={t.dtlsCodeLabel}
              >
                {connectionInfo.verificationCode}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 w-full">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect?.(peer);
            fileInputRef.current?.click();
          }}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition-colors duration-150 ease-beam ${
            selected
              ? 'bg-cta hover:bg-cta-hover text-cta-ink'
              : 'bg-elevated hover:bg-inset border border-line text-ink'
          }`}
          title={t.sendFile}
        >
          <Send className="h-3.5 w-3.5" />
          <span>{t.sendFile}</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect?.(peer);
            onRequestTextSend(peer);
          }}
          className="flex items-center justify-center p-2 rounded-xl bg-elevated hover:bg-inset border border-line text-ink-muted hover:text-ink transition-colors duration-150 ease-beam"
          title={t.sendText}
          aria-label={t.sendText}
        >
          <MessageSquare className="h-4 w-4" />
        </button>
      </div>

      {isDragOver && (
        <div className="absolute inset-0 rounded-2xl bg-elevated/95 border-2 border-dashed border-accent flex flex-col items-center justify-center text-accent-ink z-10 animate-fade-in pointer-events-none">
          <HardDriveDownload className="h-6 w-6 mb-1.5" />
          <span className="text-xs font-semibold">{t.dropToSend}</span>
        </div>
      )}
    </div>
  );
};
