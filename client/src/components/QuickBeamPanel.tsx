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
import type { FileTransferProgress, Peer, PeerConnectionInfo } from '../types';
import { formatBytes, formatSpeed } from '../webrtc/protocol';
import { useI18n } from '../i18n';

interface QuickBeamPanelProps {
  peers: Peer[];
  selectedPeer: Peer | null;
  peerStates: Record<string, PeerConnectionInfo>;
  transfers: FileTransferProgress[];
  onSelectPeer: (peer: Peer) => void;
  onSendFile: (peer: Peer, file: File) => void;
  onSendText: (peer: Peer, text: string) => Promise<void>;
  onCancelTransfer: (transferId: string) => void;
  onDismissTransfer: (transferId: string) => void;
}

export const QuickBeamPanel: React.FC<QuickBeamPanelProps> = ({
  peers,
  selectedPeer,
  peerStates,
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

  const visibleTransfers = transfers.slice(-4).reverse();

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDropActive(false);
    if (!selectedPeer) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      for (const file of Array.from(e.dataTransfer.files)) {
        onSendFile(selectedPeer, file);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (selectedPeer && e.target.files && e.target.files.length > 0) {
      for (const file of Array.from(e.target.files)) {
        onSendFile(selectedPeer, file);
      }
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
      <div className="w-full bg-paper border-[1.5px] border-ink rounded-[10px] p-5 flex flex-col gap-3 h-full">
        {visibleTransfers.map((transfer) => {
          const isSending = transfer.direction === 'send';
          const isFinished =
            transfer.status === 'completed' ||
            transfer.status === 'cancelled' ||
            transfer.status === 'error';

          return (
            <div
              key={transfer.transferId}
              data-testid={`transfer-card-${transfer.transferId}`}
              className="flex flex-col justify-between bg-canvas border-[1.5px] border-ink rounded-[10px] p-4 gap-3"
            >
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-[6px] border-[1.5px] border-ink flex items-center justify-center shrink-0 ${
                      isSending ? 'bg-acc text-white' : 'bg-paper text-ink'
                    }`}
                  >
                    {isSending ? (
                      <ArrowUpRight className="h-4 w-4" />
                    ) : (
                      <ArrowDownLeft className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-ink text-sm">
                      {isSending ? t.sendingFile : t.receivingFile}
                    </h3>
                    <p className="text-xs text-muted truncate">
                      {isSending ? t.toPeer(transfer.peerName) : t.fromPeer(transfer.peerName)}
                    </p>
                  </div>
                </div>

                <span
                  className={`font-mono tabular-nums text-sm font-extrabold shrink-0 ${
                    transfer.status === 'completed' ? 'text-ok' : 'text-ink'
                  }`}
                  dir="ltr"
                >
                  {transfer.percentage}%
                </span>
              </div>

              <div className="flex items-center gap-2.5 px-3 py-2 rounded-[8px] bg-paper border-[1.5px] border-ink">
                <FileText className="h-4 w-4 text-muted shrink-0" />
                <span className="text-xs font-bold text-ink truncate" dir="ltr">
                  {transfer.fileName}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="w-full h-3 rounded-[4px] border-[1.5px] border-ink bg-paper overflow-hidden">
                  <div
                    className={`h-full transition-[width] duration-150 ease-out ${
                      transfer.status === 'completed'
                        ? 'bg-ok'
                        : transfer.status === 'error'
                        ? 'bg-err'
                        : transfer.status === 'cancelled'
                        ? 'bg-warn'
                        : 'bg-acc'
                    }`}
                    style={{ width: `${Math.max(2, transfer.percentage)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] gap-2">
                  <span className="inline-flex items-center gap-1 font-bold truncate">
                    {transfer.status === 'completed' && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-ok shrink-0" />
                    )}
                    {transfer.status === 'cancelled' && (
                      <XCircle className="h-3.5 w-3.5 text-warn shrink-0" />
                    )}
                    {transfer.status === 'error' && (
                      <AlertCircle className="h-3.5 w-3.5 text-err shrink-0" />
                    )}
                    <span
                      className={
                        transfer.status === 'completed'
                          ? 'text-ok'
                          : transfer.status === 'cancelled'
                          ? 'text-warn'
                          : transfer.status === 'error'
                          ? 'text-err'
                          : 'text-muted'
                      }
                    >
                      {transfer.status === 'completed'
                        ? t.transferComplete
                        : transfer.status === 'cancelled'
                        ? t.transferCancelled
                        : transfer.status === 'error'
                        ? transfer.errorMessage || t.transferError
                        : transfer.status === 'pending'
                        ? t.connectingToPeer
                        : `${t.transferringAt} ${formatSpeed(transfer.speed)}`}
                    </span>
                  </span>

                  <span className="font-mono tabular-nums text-muted shrink-0" dir="ltr">
                    {formatBytes(transfer.bytesTransferred)} / {formatBytes(transfer.fileSize)}
                  </span>
                </div>
              </div>

              {!isFinished ? (
                <button
                  type="button"
                  onClick={() => onCancelTransfer(transfer.transferId)}
                  className="w-full py-2 px-4 rounded-[8px] bg-paper bd-hover-soft border-[1.5px] border-ink text-ink text-xs font-extrabold transition-transform active:scale-95"
                >
                  {t.cancelTransfer}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onDismissTransfer(transfer.transferId)}
                  className="w-full py-2 px-4 rounded-[8px] bg-ink text-bg border-[1.5px] border-ink text-xs font-extrabold transition-transform active:scale-95"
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

  const conn = selectedPeer ? peerStates[selectedPeer.id] : undefined;
  const pathLabel =
    conn?.path === 'relay' ? t.relayConnection : conn?.path === 'direct' ? t.directLan : null;

  return (
    <div className="w-full bg-paper border-[1.5px] border-ink rounded-[10px] p-5 flex flex-col gap-4 h-full">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFileChange}
      />

      <div>
        <small className="text-xs font-medium text-muted block">{t.targetPeerLabel}</small>
        {selectedPeer ? (
          <>
            <b className="block text-[22px] sm:text-[24px] font-bold leading-tight tracking-tight text-ink mt-0.5 truncate">
              {selectedPeer.name}
            </b>
            <div className="text-[13px] text-muted mt-0.5 flex items-center gap-1.5 flex-wrap">
              <span dir="ltr">
                {selectedPeer.device.os} · {selectedPeer.device.browser}
              </span>
              {conn?.connected && pathLabel && (
                <>
                  <span>·</span>
                  <span className={conn.path === 'relay' ? 'text-warn font-extrabold' : 'text-ok font-extrabold'}>
                    {pathLabel}
                  </span>
                  {conn.verificationCode && (
                    <span className="font-mono tabular-nums text-ok font-extrabold" dir="ltr">
                      {conn.verificationCode}
                    </span>
                  )}
                </>
              )}
            </div>
          </>
        ) : (
          <b className="block text-base font-bold text-muted mt-1">{t.waitingForPeers}</b>
        )}
      </div>

      {peers.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {peers.map((peer) => {
            const active = peer.id === selectedPeer?.id;
            return (
              <button
                key={peer.id}
                type="button"
                onClick={() => onSelectPeer(peer)}
                className={`px-3 py-1 rounded-[6px] border-[1.5px] border-ink text-xs transition-transform active:scale-95 ${
                  active ? 'bg-ink text-bg font-extrabold' : 'bg-paper text-ink font-medium bd-hover-soft'
                }`}
              >
                {peer.name}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex border-[1.5px] border-ink rounded-[8px] overflow-hidden">
        <button
          type="button"
          onClick={() => setMode('file')}
          className={`flex-1 py-1.5 px-3 text-xs font-extrabold flex items-center justify-center gap-2 transition-colors ${
            mode === 'file' ? 'bg-ink text-bg' : 'bg-paper text-ink bd-hover-soft'
          }`}
        >
          <FolderUp className="h-4 w-4" />
          <span>{t.sendFile}</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('text')}
          className={`flex-1 py-1.5 px-3 text-xs font-extrabold flex items-center justify-center gap-2 border-s-[1.5px] border-ink transition-colors ${
            mode === 'text' ? 'bg-ink text-bg' : 'bg-paper text-ink bd-hover-soft'
          }`}
        >
          <MessageSquare className="h-4 w-4" />
          <span>{t.sendText}</span>
        </button>
      </div>

      {mode === 'file' ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (selectedPeer) setIsDropActive(true);
          }}
          onDragLeave={() => setIsDropActive(false)}
          onDrop={handleDrop}
          onClick={() => selectedPeer && fileInputRef.current?.click()}
          className={`flex-1 min-h-[210px] rounded-[10px] border-[1.5px] border-dashed border-ink flex flex-col items-center justify-center p-5 text-center transition-all ${
            selectedPeer ? 'cursor-pointer' : 'opacity-60'
          } ${isDropActive ? 'bg-acc text-white scale-[1.01]' : 'bg-paper bd-hover-soft'}`}
        >
          <Upload className={`h-10 w-10 mb-2 ${isDropActive ? 'text-white' : 'text-ink'}`} />
          <b className="text-base font-bold">{t.dropzoneTitle}</b>
          <small className={`text-xs mt-1 max-w-xs ${isDropActive ? 'text-white/90' : 'text-muted'}`}>
            {t.dropzoneSubtitle}
          </small>
          <button
            type="button"
            disabled={!selectedPeer}
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            className="mt-4 px-4 py-2 rounded-[8px] bg-acc text-white border-[1.5px] border-ink text-xs font-extrabold transition-transform active:scale-95 disabled:opacity-45 disabled:pointer-events-none"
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
            className="w-full flex-1 min-h-[210px] bg-canvas border-[1.5px] border-ink rounded-[10px] p-3.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-acc resize-none font-mono disabled:opacity-50"
          />

          {textError && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-[8px] bg-err/10 border-[1.5px] border-err text-xs text-err">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{textError}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-xs tabular-nums text-muted">
              {t.charCount(text.length)}
            </span>
            <button
              type="submit"
              disabled={!selectedPeer || !text.trim() || sendingText}
              className="flex items-center gap-2 px-4 py-2 rounded-[8px] bg-acc text-white border-[1.5px] border-ink text-xs font-extrabold transition-transform active:scale-95 disabled:opacity-45 disabled:pointer-events-none"
            >
              <Send className="h-4 w-4" />
              <span>{sendingText ? t.sending : t.send}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
