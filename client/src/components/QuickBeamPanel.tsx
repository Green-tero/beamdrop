import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  FolderUp,
  MessageSquare,
  Send,
  Upload,
  XCircle
} from 'lucide-react';
import type { FileTransferProgress, Peer } from '../types';
import { formatBytes, formatSpeed } from '../webrtc/protocol';
import { useI18n } from '../i18n';

interface QuickBeamPanelProps {
  peers: Peer[];
  selectedPeer: Peer | null;
  transfers: FileTransferProgress[];
  onSelectPeer: (peer: Peer) => void;
  onSendFile: (peer: Peer, file: File) => void;
  onSendText: (peer: Peer, text: string) => Promise<void>;
  onCancelTransfer: (transferId: string) => void;
  onDismissTransfer: (transferId: string) => void;
}

const RING_RADIUS = 54;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export const QuickBeamPanel: React.FC<QuickBeamPanelProps> = ({
  peers,
  selectedPeer,
  transfers,
  onSelectPeer,
  onSendFile,
  onSendText,
  onCancelTransfer,
  onDismissTransfer
}) => {
  const { t } = useI18n();
  const [mode, setMode] = useState<'file' | 'text'>('file');
  const [text, setText] = useState('');
  const [sendingText, setSendingText] = useState(false);
  const [textError, setTextError] = useState<string | null>(null);
  const [isDropActive, setIsDropActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const visibleTransfers = transfers.slice(-2).reverse();

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDropActive(false);
    if (!selectedPeer) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onSendFile(selectedPeer, e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (selectedPeer && e.target.files && e.target.files.length > 0) {
      onSendFile(selectedPeer, e.target.files[0]);
      e.target.value = '';
    }
  };

  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!selectedPeer || !trimmed || sendingText) return;

    setSendingText(true);
    setTextError(null);
    try {
      await onSendText(selectedPeer, trimmed);
      setText('');
    } catch (err: unknown) {
      setTextError(err instanceof Error ? err.message : t.textSendError);
    } finally {
      setSendingText(false);
    }
  };

  if (visibleTransfers.length > 0) {
    return (
      <div className="w-full bg-elevated border border-line rounded-2xl p-5 flex flex-col gap-4 h-full">
        {visibleTransfers.map((transfer) => {
          const isSending = transfer.direction === 'send';
          const isFinished =
            transfer.status === 'completed' ||
            transfer.status === 'cancelled' ||
            transfer.status === 'error';
          const strokeDashoffset =
            RING_CIRCUMFERENCE - (RING_CIRCUMFERENCE * transfer.percentage) / 100;
          const ringColor =
            transfer.status === 'completed'
              ? '#34d399'
              : transfer.status === 'error'
              ? '#f87171'
              : transfer.status === 'cancelled'
              ? '#f59e0b'
              : 'rgb(var(--accent))';

          return (
            <div
              key={transfer.transferId}
              data-testid={`transfer-card-${transfer.transferId}`}
              className="flex flex-col justify-between flex-1 bg-card border border-line rounded-xl p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 rounded-lg bg-elevated border border-line text-accent-ink">
                    {isSending ? (
                      <ArrowUpRight className="h-4 w-4" />
                    ) : (
                      <ArrowDownLeft className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-ink text-sm">
                      {isSending ? t.sendingFile : t.receivingFile}
                    </h3>
                    <p className="text-xs text-ink-muted truncate">
                      {isSending ? t.toPeer(transfer.peerName) : t.fromPeer(transfer.peerName)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="my-5 flex flex-col items-center justify-center">
                <div className="relative w-[132px] h-[132px] flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 132 132">
                    <circle
                      cx="66"
                      cy="66"
                      r={RING_RADIUS}
                      stroke="rgb(var(--border-line))"
                      strokeWidth="8"
                      fill="none"
                    />
                    <circle
                      cx="66"
                      cy="66"
                      r={RING_RADIUS}
                      stroke={ringColor}
                      strokeWidth="8"
                      strokeLinecap="round"
                      fill="none"
                      strokeDasharray={RING_CIRCUMFERENCE}
                      strokeDashoffset={strokeDashoffset}
                      className="transition-[stroke-dashoffset] duration-150 ease-out"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span
                      className="font-mono tabular-nums text-xl font-bold text-ink"
                      dir="ltr"
                    >
                      {transfer.percentage}%
                    </span>
                    <span className="text-[11px] text-ink-muted mt-0.5">
                      {transfer.status === 'completed'
                        ? t.transferComplete
                        : transfer.status === 'cancelled'
                        ? t.transferCancelled
                        : transfer.status === 'error'
                        ? t.transferError
                        : transfer.status === 'pending'
                        ? t.connectingToPeer
                        : formatSpeed(transfer.speed)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-elevated border border-line mb-3">
                <FileText className="h-4 w-4 text-ink-muted shrink-0" />
                <span className="text-xs font-medium text-ink truncate" dir="ltr">
                  {transfer.fileName}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="p-2.5 rounded-xl bg-elevated border border-line">
                  <span className="block text-[10px] text-ink-subtle">{t.transferredLabel}</span>
                  <span
                    className="block font-mono tabular-nums text-[11px] font-medium text-ink mt-0.5 truncate"
                    dir="ltr"
                  >
                    {formatBytes(transfer.bytesTransferred)} / {formatBytes(transfer.fileSize)}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-elevated border border-line">
                  <span className="block text-[10px] text-ink-subtle">{t.speedLabel}</span>
                  <span
                    className="block font-mono tabular-nums text-[11px] font-semibold text-accent-ink mt-0.5 truncate"
                    dir="ltr"
                  >
                    {formatSpeed(transfer.speed)}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-elevated border border-line">
                  <span className="block text-[10px] text-ink-subtle">{t.statusLabel}</span>
                  <span className="flex items-center gap-1 text-[11px] font-medium mt-0.5 truncate">
                    {transfer.status === 'completed' && (
                      <CheckCircle2 className="h-3 w-3 text-status-lan shrink-0" />
                    )}
                    {transfer.status === 'cancelled' && (
                      <XCircle className="h-3 w-3 text-status-relay shrink-0" />
                    )}
                    {transfer.status === 'error' && (
                      <AlertCircle className="h-3 w-3 text-status-error shrink-0" />
                    )}
                    <span className="text-ink truncate">
                      {transfer.status === 'completed'
                        ? t.transferComplete
                        : transfer.status === 'cancelled'
                        ? t.transferCancelled
                        : transfer.status === 'error'
                        ? transfer.errorMessage || t.transferError
                        : t.transferringAt}
                    </span>
                  </span>
                </div>
              </div>

              {!isFinished ? (
                <button
                  type="button"
                  onClick={() => onCancelTransfer(transfer.transferId)}
                  className="w-full py-2.5 px-4 rounded-xl bg-elevated hover:bg-card-hover border border-line text-ink text-xs font-semibold transition-colors duration-150 ease-beam"
                >
                  {t.cancelTransfer}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onDismissTransfer(transfer.transferId)}
                  className="w-full py-2.5 px-4 rounded-xl bg-cta hover:bg-cta-hover text-cta-ink text-xs font-bold transition-colors duration-150 ease-beam"
                >
                  {t.done}
                </button>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="w-full bg-elevated border border-line rounded-2xl p-5 flex flex-col justify-between gap-4 h-full">
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleFileChange}
      />

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-ink">{t.quickBeamTitle}</h2>
          <div className="inline-flex p-1 rounded-xl bg-inset border border-line">
            <button
              type="button"
              onClick={() => setMode('file')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 ease-beam ${
                mode === 'file'
                  ? 'bg-card text-ink border border-line-strong'
                  : 'text-ink-muted hover:text-ink border border-transparent'
              }`}
            >
              <FolderUp className="h-3.5 w-3.5 text-accent-ink" />
              <span>{t.sendFile}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('text')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 ease-beam ${
                mode === 'text'
                  ? 'bg-card text-ink border border-line-strong'
                  : 'text-ink-muted hover:text-ink border border-transparent'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5 text-accent-ink" />
              <span>{t.sendText}</span>
            </button>
          </div>
        </div>

        <div className="mb-4">
          <span className="block text-[11px] font-medium text-ink-muted mb-2">
            {t.targetPeerLabel}
          </span>
          {peers.length === 0 ? (
            <div className="px-3.5 py-2.5 rounded-xl bg-inset border border-line text-xs text-ink-subtle">
              {t.waitingForPeers}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {peers.map((peer) => {
                const active = peer.id === selectedPeer?.id;
                return (
                  <button
                    key={peer.id}
                    type="button"
                    onClick={() => onSelectPeer(peer)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors duration-150 ease-beam ${
                      active
                        ? 'bg-cta border-cta text-cta-ink font-semibold'
                        : 'bg-card border-line text-ink-muted hover:text-ink hover:bg-card-hover'
                    }`}
                  >
                    {peer.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {mode === 'file' ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (selectedPeer) setIsDropActive(true);
          }}
          onDragLeave={() => setIsDropActive(false)}
          onDrop={handleDrop}
          className={`flex-1 min-h-[240px] rounded-xl border border-dashed flex flex-col items-center justify-center p-6 text-center transition-colors duration-150 ease-beam ${
            isDropActive
              ? 'border-accent bg-card-hover'
              : 'border-line-strong bg-inset'
          }`}
        >
          <div className="h-12 w-12 rounded-xl bg-card border border-line flex items-center justify-center mb-3">
            <Upload className="h-5 w-5 text-accent-ink" />
          </div>
          <p className="text-sm font-medium text-ink">{t.dropzoneTitle}</p>
          <p className="text-xs text-ink-muted mt-1 max-w-xs">{t.dropzoneSubtitle}</p>
          <button
            type="button"
            disabled={!selectedPeer}
            onClick={() => fileInputRef.current?.click()}
            className="mt-5 px-5 py-2.5 rounded-xl bg-cta hover:bg-cta-hover disabled:opacity-40 disabled:pointer-events-none text-cta-ink text-xs font-bold transition-colors duration-150 ease-beam"
          >
            {selectedPeer ? t.browseFiles : t.selectPeerPrompt}
          </button>
        </div>
      ) : (
        <form onSubmit={handleTextSubmit} className="flex-1 flex flex-col justify-between gap-3">
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (textError) setTextError(null);
            }}
            placeholder={t.textPlaceholder}
            rows={7}
            disabled={!selectedPeer || sendingText}
            className="w-full flex-1 bg-inset border border-line rounded-xl p-3.5 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent resize-none font-mono disabled:opacity-50"
          />

          {textError && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-status-error/10 border border-status-error/25 text-xs text-status-error">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{textError}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-xs tabular-nums text-ink-subtle">
              {t.charCount(text.length)}
            </span>
            <button
              type="submit"
              disabled={!selectedPeer || !text.trim() || sendingText}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-cta hover:bg-cta-hover disabled:opacity-40 disabled:pointer-events-none text-cta-ink text-xs font-bold transition-colors duration-150 ease-beam"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{sendingText ? t.sending : t.send}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
