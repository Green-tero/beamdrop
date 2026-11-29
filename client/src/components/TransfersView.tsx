import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  FileText,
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
    <div className="space-y-5 max-w-[920px]">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-[10px] bg-paper border-[1.5px] border-ink">
          <span className="text-xs text-muted font-medium">{t.statFiles}</span>
          <div className="font-mono tabular-nums text-2xl font-black text-ink mt-1" dir="ltr">
            {merged.length}
          </div>
        </div>

        <div className="p-4 rounded-[10px] bg-paper border-[1.5px] border-ink">
          <span className="text-xs text-muted font-medium">{t.statVolume}</span>
          <div className="font-mono tabular-nums text-2xl font-black text-acc mt-1" dir="ltr">
            {formatBytes(totalVolume)}
          </div>
        </div>

        <div className="p-4 rounded-[10px] bg-paper border-[1.5px] border-ink">
          <span className="text-xs text-muted font-medium">{t.statActive}</span>
          <div className="font-mono tabular-nums text-2xl font-black text-ok mt-1" dir="ltr">
            {activeCount}
          </div>
        </div>
      </div>

      <div className="bg-paper border-[1.5px] border-ink rounded-[10px] overflow-hidden">
        {merged.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <div className="mx-auto mb-3 h-11 w-11 rounded-[8px] bg-canvas border-[1.5px] border-ink flex items-center justify-center text-muted">
              <FileText className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-bold text-ink">{t.noTransfersYet}</h3>
            <p className="text-xs text-muted mt-1">{t.noTransfersHint}</p>
          </div>
        ) : (
          <div>
            {merged.map((item, idx) => {
              const isSending = item.direction === 'send';
              const isActive = item.status === 'pending' || item.status === 'transferring';

              return (
                <div
                  key={item.transferId}
                  className={`grid grid-cols-[28px_1fr_auto] sm:grid-cols-[28px_1.5fr_1fr_140px_1.1fr_auto] gap-3 sm:gap-3.5 items-center px-4 py-3 animate-fade-in ${
                    idx > 0 ? 'border-t-[1.5px] border-ink' : ''
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-[6px] border-[1.5px] border-ink flex items-center justify-center ${
                      isSending ? 'bg-acc text-white' : 'bg-canvas text-ink'
                    }`}
                  >
                    {isSending ? (
                      <ArrowUpRight className="h-4 w-4" />
                    ) : (
                      <ArrowDownLeft className="h-4 w-4" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="text-sm font-bold text-ink truncate" dir="ltr">
                      {item.fileName}
                    </div>
                    <div className="text-xs text-muted sm:hidden truncate">
                      {isSending ? t.directionSend : t.directionReceive} · {item.peerName}
                    </div>
                  </div>

                  <div className="hidden sm:block text-xs text-muted truncate">
                    {isSending ? t.toPeer(item.peerName) : t.fromPeer(item.peerName)}
                  </div>

                  <div className="hidden sm:block font-mono tabular-nums text-xs text-muted truncate" dir="ltr">
                    {formatBytes(item.bytesTransferred)} / {formatBytes(item.fileSize)}
                    {item.status === 'transferring' ? ` · ${formatSpeed(item.speed)}` : ''}
                  </div>

                  <div className="col-span-3 sm:col-span-1 flex items-center gap-2">
                    <div className="flex-1 h-3 rounded-[4px] bg-canvas border-[1.5px] border-ink overflow-hidden">
                      <div
                        className={`h-full transition-[width] duration-100 ease-out ${
                          item.status === 'completed'
                            ? 'bg-ok'
                            : item.status === 'error'
                            ? 'bg-err'
                            : item.status === 'cancelled'
                            ? 'bg-warn'
                            : 'bg-acc'
                        }`}
                        style={{ width: `${Math.max(2, item.percentage)}%` }}
                      />
                    </div>
                  </div>

                  <div className="col-start-3 row-start-1 sm:col-start-auto sm:row-start-auto flex items-center gap-2 justify-end">
                    <span
                      className={`font-mono tabular-nums text-xs font-extrabold ${
                        item.status === 'completed'
                          ? 'text-ok'
                          : item.status === 'error'
                          ? 'text-err'
                          : item.status === 'cancelled'
                          ? 'text-warn'
                          : 'text-ink'
                      }`}
                      dir="ltr"
                    >
                      {item.status === 'completed' ? `${item.percentage}%` : `${item.percentage}%`}
                    </span>

                    {isActive ? (
                      <button
                        type="button"
                        onClick={() => onCancel(item.transferId)}
                        className="px-2.5 py-1 rounded-[6px] bg-canvas bd-hover-soft border-[1.5px] border-ink text-[11px] font-extrabold text-ink transition-transform active:scale-95"
                      >
                        {t.cancel}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onDismiss(item.transferId)}
                        className="p-1 rounded-[6px] text-muted hover:text-ink transition-colors"
                        aria-label={t.close}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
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
