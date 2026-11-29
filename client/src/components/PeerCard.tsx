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
    const iconColor = selected ? 'text-white' : 'text-ink';
    switch (peer.device.type) {
      case 'mobile':
        return <Smartphone className={`h-5 w-5 ${iconColor}`} />;
      case 'tablet':
        return <Tablet className={`h-5 w-5 ${iconColor}`} />;
      default:
        return peer.device.os.includes('mac') ? (
          <Laptop className={`h-5 w-5 ${iconColor}`} />
        ) : (
          <Monitor className={`h-5 w-5 ${iconColor}`} />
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
      for (const file of Array.from(e.dataTransfer.files)) {
        onSendFile(peer, file);
      }
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      for (const file of Array.from(e.target.files)) {
        onSendFile(peer, file);
      }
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
      className={`group relative flex flex-col justify-between p-3.5 rounded-[10px] border-[1.5px] border-ink transition-colors duration-100 w-full h-full cursor-pointer ${
        isDragOver || selected ? 'bg-canvas' : 'bg-paper bd-hover-soft'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFileInputChange}
      />

      <div className="mb-3 space-y-2">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`h-10 w-10 rounded-[8px] border-[1.5px] border-ink flex items-center justify-center shrink-0 transition-colors ${
              selected ? 'bg-acc text-white' : 'bg-canvas text-ink'
            }`}
          >
            {getDeviceIcon()}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-ink text-sm tracking-tight truncate">
              {peer.name}
            </h3>
            <p className="text-xs text-muted truncate" dir="ltr">
              {peer.device.os} · {peer.device.browser}
            </p>
          </div>
        </div>

        {isConnected && (pathLabel || connectionInfo?.verificationCode) && (
          <div
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[6px] border-[1.5px] text-[11px] font-bold ${
              isRelay
                ? 'bg-warn/10 border-warn text-warn'
                : 'bg-ok/10 border-ok text-ok'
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
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-[8px] border-[1.5px] border-ink text-xs font-extrabold transition-transform active:scale-95 ${
            selected ? 'bg-acc text-white' : 'bg-paper text-ink bd-hover-soft'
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
          className="flex items-center justify-center p-2 rounded-[8px] bg-paper bd-hover-soft border-[1.5px] border-ink text-ink transition-transform active:scale-95"
          title={t.sendText}
          aria-label={t.sendText}
        >
          <MessageSquare className="h-4 w-4" />
        </button>
      </div>

      {isDragOver && (
        <div className="absolute inset-0 rounded-[10px] bg-acc text-white border-[1.5px] border-dashed border-ink flex flex-col items-center justify-center z-10 animate-fade-in pointer-events-none">
          <HardDriveDownload className="h-6 w-6 mb-1.5" />
          <span className="text-xs font-extrabold">{t.dropToSend}</span>
        </div>
      )}
    </div>
  );
};
