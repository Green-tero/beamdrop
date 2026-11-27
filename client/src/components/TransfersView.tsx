import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  XCircle,
  AlertCircle,
  X
} from 'lucide-react';
import type { FileTransferProgress } from '../types';
import { formatBytes, formatSpeed } from '../webrtc/protocol';
import { useI18n } from '../i18n';

interface TransfersViewProps {
  transfers: FileTransferProgress[];
  history: FileTransferProgress[];
  onCancel: (transferId: string) => void;
  onDismiss: (transferId: string) => void;
}

export const TransfersView: React.FC<TransfersViewProps> = ({
  transfers,
  history,
  onCancel,
  onDismiss
}) => {
  const { t } = useI18n();

  const merged = React.useMemo(() => {
    const byId = new Map<string, FileTransferProgress>();
    for (const item of history) byId.set(item.transferId, item);
    for (const item of transfers) byId.set(item.transferId, item);
    return Array.from(byId.values()).reverse();
  }, [history, transfers]);

  const totalVolume = merged.reduce((acc, item) => acc + item.bytesTransferred, 0);
  const activeCount = merged.filter(
    (item) => item.status === 'pending' || item.status === 'transferring'
  ).length;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-elevated border border-line">
          <span className="text-xs text-ink-muted">{t.statFiles}</span>
          <div className="font-mono tabular-nums text-2xl font-bold text-ink mt-1" dir="ltr">
            {merged.length}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-elevated border border-line">
          <span className="text-xs text-ink-muted">{t.statVolume}</span>
          <div
            className="font-mono tabular-nums text-2xl font-bold text-accent-ink mt-1"
            dir="ltr"
          >
            {formatBytes(totalVolume)}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-elevated border border-line">
          <span className="text-xs text-ink-muted">{t.statActive}</span>
          <div
            className="font-mono tabular-nums text-2xl font-bold text-status-lan mt-1"
            dir="ltr"
          >
            {activeCount}
          </div>
        </div>
      </div>

      <div className="bg-elevated border border-line rounded-2xl p-5">
        {merged.length === 0 ? (
          <div className="py-12 text-center">
            <div className="mx-auto mb-3 h-11 w-11 rounded-xl bg-card border border-line flex items-center justify-center text-ink-muted">
              <FileText className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-semibold text-ink">{t.noTransfersYet}</h3>
            <p className="text-xs text-ink-muted mt-1">{t.noTransfersHint}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {merged.map((item) => {
              const isSending = item.direction === 'send';
              const isActive = item.status === 'pending' || item.status === 'transferring';

              return (
                <div
                  key={item.transferId}
                  className="p-4 rounded-xl bg-card border border-line flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 rounded-lg bg-elevated border border-line text-accent-ink">
                        {isSending ? (
                          <ArrowUpRight className="h-4 w-4" />
                        ) : (
                          <ArrowDownLeft className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-ink truncate" dir="ltr">
                          {item.fileName}
                        </div>
                        <div className="text-xs text-ink-muted flex items-center gap-2 mt-0.5">
                          <span>{isSending ? t.directionSend : t.directionReceive}</span>
                          <span>·</span>
                          <span>{item.peerName}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-end">
                        <div
                          className="font-mono tabular-nums text-xs text-ink"
                          dir="ltr"
                        >
                          {formatBytes(item.bytesTransferred)} / {formatBytes(item.fileSize)}
                        </div>
                        <div
                          className="font-mono tabular-nums text-[11px] text-accent-ink"
                          dir="ltr"
                        >
                          {item.status === 'transferring'
                            ? formatSpeed(item.speed)
                            : `${item.percentage}%`}
                        </div>
                      </div>

                      {isActive ? (
                        <button
                          type="button"
                          onClick={() => onCancel(item.transferId)}
                          className="px-3 py-1.5 rounded-lg bg-elevated hover:bg-card-hover border border-line text-xs font-medium text-ink transition-colors duration-150 ease-beam"
                        >
                          {t.cancel}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onDismiss(item.transferId)}
                          className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-elevated transition-colors duration-150 ease-beam"
                          aria-label={t.close}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-1.5 rounded-full bg-inset border border-line overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          item.status === 'completed'
                            ? 'bg-status-lan'
                            : item.status === 'error'
                            ? 'bg-status-error'
                            : item.status === 'cancelled'
                            ? 'bg-status-relay'
                            : 'bg-accent'
                        }`}
                        style={{ width: `${Math.max(2, item.percentage)}%` }}
                      />
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted shrink-0">
                      {item.status === 'completed' && (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-status-lan" />
                          <span className="text-status-lan">{t.transferComplete}</span>
                        </>
                      )}
                      {item.status === 'cancelled' && (
                        <>
                          <XCircle className="h-3.5 w-3.5 text-status-relay" />
                          <span className="text-status-relay">{t.transferCancelled}</span>
                        </>
                      )}
                      {item.status === 'error' && (
                        <>
                          <AlertCircle className="h-3.5 w-3.5 text-status-error" />
                          <span className="text-status-error">
                            {item.errorMessage || t.transferError}
                          </span>
                        </>
                      )}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
