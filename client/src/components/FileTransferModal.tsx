import React from 'react';
import {
  ArrowUpRight,
  ArrowDownLeft,
  FileText,
  CheckCircle2,
  AlertCircle,
  XCircle,
  X
} from 'lucide-react';
import type { FileTransferProgress } from '../types';
import { formatBytes, formatSpeed } from '../webrtc/protocol';
import { useI18n } from '../i18n';

interface FileTransferModalProps {
  transfers: FileTransferProgress[];
  onCancel: (transferId: string) => void;
  onDismiss: (transferId: string) => void;
}

export const FileTransferModal: React.FC<FileTransferModalProps> = ({
  transfers,
  onCancel,
  onDismiss
}) => {
  const { t } = useI18n();

  if (transfers.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 animate-fade-in">
      <div className="w-full max-w-md space-y-3 max-h-[85vh] overflow-y-auto">
        {transfers.map((transfer) => {
          const isSending = transfer.direction === 'send';
          const isFinished =
            transfer.status === 'completed' ||
            transfer.status === 'cancelled' ||
            transfer.status === 'error';

          return (
            <div
              key={transfer.transferId}
              data-testid={`transfer-card-${transfer.transferId}`}
              className="w-full bg-paper border-[1.5px] border-ink rounded-[10px] p-5 relative"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`p-2 rounded-[8px] border-[1.5px] border-ink ${
                      isSending ? 'bg-acc text-white' : 'bg-canvas text-ink'
                    }`}
                  >
                    {isSending ? (
                      <ArrowUpRight className="h-5 w-5" />
                    ) : (
                      <ArrowDownLeft className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-ink text-base">
                      {isSending ? t.sendingFile : t.receivingFile}
                    </h3>
                    <p className="text-xs text-muted">
                      {isSending ? t.toPeer(transfer.peerName) : t.fromPeer(transfer.peerName)}
                    </p>
                  </div>
                </div>

                {isFinished && (
                  <button
                    onClick={() => onDismiss(transfer.transferId)}
                    className="p-1.5 rounded-[8px] text-muted hover:text-ink border-[1.5px] border-transparent hover:border-ink transition-colors"
                    aria-label={t.close}
                  >
                    <X className="h-5 w-5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3 p-3 rounded-[8px] bg-canvas border-[1.5px] border-ink mb-4">
                <FileText className="h-5 w-5 text-muted shrink-0" />
                <div className="min-w-0 flex-1">
                  <div
                    className="font-bold text-ink text-sm truncate text-left"
                    dir="ltr"
                    title={transfer.fileName}
                  >
                    {transfer.fileName}
                  </div>
                  <div
                    className="font-mono text-xs tabular-nums text-muted mt-0.5 text-left"
                    dir="ltr"
                  >
                    {formatBytes(transfer.bytesTransferred)} / {formatBytes(transfer.fileSize)}
                  </div>
                </div>
              </div>

              <div className="space-y-2 mb-5">
                <div className="flex justify-between items-center text-xs gap-2">
                  <span className="text-muted flex items-center gap-1.5 min-w-0">
                    {transfer.status === 'transferring' && (
                      <>
                        <span className="h-2 w-2 rounded-full bg-acc shrink-0" />
                        <span className="truncate">{t.transferringAt}</span>
                        <span
                          className="font-mono tabular-nums font-bold text-acc shrink-0"
                          dir="ltr"
                        >
                          {formatSpeed(transfer.speed)}
                        </span>
                      </>
                    )}
                    {transfer.status === 'pending' && t.connectingToPeer}
                    {transfer.status === 'completed' && (
                      <span className="text-ok font-bold flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {t.transferComplete}
                      </span>
                    )}
                    {transfer.status === 'cancelled' && (
                      <span className="text-warn font-bold flex items-center gap-1">
                        <XCircle className="h-3.5 w-3.5" /> {t.transferCancelled}
                      </span>
                    )}
                    {transfer.status === 'error' && (
                      <span className="text-err font-bold flex items-center gap-1">
                        <AlertCircle className="h-3.5 w-3.5" />{' '}
                        {transfer.errorMessage || t.transferError}
                      </span>
                    )}
                  </span>
                  <span
                    className="font-mono tabular-nums font-extrabold text-ink text-xs shrink-0"
                    dir="ltr"
                  >
                    {transfer.percentage}%
                  </span>
                </div>

                <div className="w-full h-3 bg-canvas border-[1.5px] border-ink rounded-[4px] overflow-hidden">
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
              </div>

              <div className="flex justify-end gap-3">
                {!isFinished ? (
                  <button
                    onClick={() => onCancel(transfer.transferId)}
                    className="w-full py-2 px-4 rounded-[8px] bg-paper bd-hover-soft border-[1.5px] border-ink text-ink text-xs font-extrabold transition-transform active:scale-95"
                  >
                    {t.cancelTransfer}
                  </button>
                ) : (
                  <button
                    onClick={() => onDismiss(transfer.transferId)}
                    className="w-full py-2 px-4 rounded-[8px] bg-ink text-bg border-[1.5px] border-ink text-xs font-extrabold transition-transform active:scale-95"
                  >
                    {t.done}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
