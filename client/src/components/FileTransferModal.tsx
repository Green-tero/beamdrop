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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 animate-fade-in">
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
              className="w-full bg-elevated border border-line rounded-2xl p-6 relative"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl border border-line bg-accent/10 text-accent-ink">
                    {isSending ? (
                      <ArrowUpRight className="h-5 w-5" />
                    ) : (
                      <ArrowDownLeft className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold text-ink text-base">
                      {isSending ? t.sendingFile : t.receivingFile}
                    </h3>
                    <p className="text-xs text-ink-muted">
                      {isSending ? t.toPeer(transfer.peerName) : t.fromPeer(transfer.peerName)}
                    </p>
                  </div>
                </div>

                {isFinished && (
                  <button
                    onClick={() => onDismiss(transfer.transferId)}
                    className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-card transition-colors duration-150 ease-beam"
                    aria-label={t.close}
                  >
                    <X className="h-5 w-5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3.5 p-3.5 rounded-xl bg-card border border-line mb-5">
                <div className="p-2.5 rounded-lg bg-elevated border border-line text-ink-muted">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div
                    className="font-medium text-ink text-sm truncate text-left"
                    dir="ltr"
                    title={transfer.fileName}
                  >
                    {transfer.fileName}
                  </div>
                  <div
                    className="font-mono text-xs tabular-nums text-ink-muted mt-0.5 text-left"
                    dir="ltr"
                  >
                    {formatBytes(transfer.bytesTransferred)} / {formatBytes(transfer.fileSize)}
                  </div>
                </div>
              </div>

              <div className="space-y-2 mb-6">
                <div className="flex justify-between items-center text-xs gap-2">
                  <span className="text-ink-muted flex items-center gap-1.5 min-w-0">
                    {transfer.status === 'transferring' && (
                      <>
                        <span className="h-1.5 w-1.5 rounded-full bg-accent shrink-0" />
                        <span className="truncate">{t.transferringAt}</span>
                        <span
                          className="font-mono tabular-nums font-medium text-accent-ink shrink-0"
                          dir="ltr"
                        >
                          {formatSpeed(transfer.speed)}
                        </span>
                      </>
                    )}
                    {transfer.status === 'pending' && t.connectingToPeer}
                    {transfer.status === 'completed' && (
                      <span className="text-status-lan flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {t.transferComplete}
                      </span>
                    )}
                    {transfer.status === 'cancelled' && (
                      <span className="text-status-relay flex items-center gap-1">
                        <XCircle className="h-3.5 w-3.5" /> {t.transferCancelled}
                      </span>
                    )}
                    {transfer.status === 'error' && (
                      <span className="text-status-error flex items-center gap-1">
                        <AlertCircle className="h-3.5 w-3.5" />{' '}
                        {transfer.errorMessage || t.transferError}
                      </span>
                    )}
                  </span>
                  <span
                    className="font-mono tabular-nums font-semibold text-ink text-xs shrink-0"
                    dir="ltr"
                  >
                    {transfer.percentage}%
                  </span>
                </div>

                <div className="w-full h-2 bg-inset border border-line rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width] duration-150 ease-out ${
                      transfer.status === 'completed'
                        ? 'bg-status-lan'
                        : transfer.status === 'error'
                        ? 'bg-status-error'
                        : transfer.status === 'cancelled'
                        ? 'bg-status-relay'
                        : 'bg-accent'
                    }`}
                    style={{ width: `${Math.max(2, transfer.percentage)}%` }}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3">
                {!isFinished ? (
                  <button
                    onClick={() => onCancel(transfer.transferId)}
                    className="w-full py-2.5 px-4 rounded-xl bg-card hover:bg-card-hover border border-line text-ink text-xs font-semibold transition-colors duration-150 ease-beam"
                  >
                    {t.cancelTransfer}
                  </button>
                ) : (
                  <button
                    onClick={() => onDismiss(transfer.transferId)}
                    className="w-full py-2.5 px-4 rounded-xl bg-cta hover:bg-cta-hover text-cta-ink text-xs font-bold transition-colors duration-150 ease-beam"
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
