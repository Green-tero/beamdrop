import React, { useState } from 'react';
import { Send, Copy, Check, X, MessageSquare, AlertCircle } from 'lucide-react';
import type { Peer, TextShareMessage } from '../types';
import { useI18n } from '../i18n';

interface SendTextModalProps {
  targetPeer: Peer | null;
  onSend: (peer: Peer, text: string) => Promise<void>;
  onClose: () => void;
}

export const SendTextModal: React.FC<SendTextModalProps> = ({ targetPeer, onSend, onClose }) => {
  const { t } = useI18n();
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!targetPeer) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      await onSend(targetPeer, trimmed);
      setText('');
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.textSendError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 animate-fade-in">
      <div className="w-full max-w-md bg-paper border-[1.5px] border-ink rounded-[10px] p-5 relative">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-[8px] bg-acc text-white border-[1.5px] border-ink">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-bold text-ink text-base">{t.sendTextMessageTitle}</h3>
              <p className="text-xs text-muted">{t.toPeer(targetPeer.name)}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-[8px] text-muted hover:text-ink border-[1.5px] border-transparent hover:border-ink transition-colors"
            aria-label={t.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
            placeholder={t.textPlaceholder}
            rows={5}
            autoFocus
            disabled={submitting}
            className="w-full bg-canvas border-[1.5px] border-ink rounded-[10px] p-3.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-acc resize-none font-mono disabled:opacity-60"
          />

          {error && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-[8px] bg-err/10 border-[1.5px] border-err text-xs text-err">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="font-mono text-xs tabular-nums text-muted">
              {t.charCount(text.length)}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="py-2 px-4 rounded-[8px] bg-paper bd-hover-soft border-[1.5px] border-ink text-ink text-xs font-bold transition-transform active:scale-95 disabled:opacity-50"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={!text.trim() || submitting}
                className="flex items-center gap-1.5 py-2 px-4 rounded-[8px] bg-acc text-white border-[1.5px] border-ink text-xs font-extrabold transition-transform active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{submitting ? t.sending : t.send}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ReceivedTextModalProps {
  message: TextShareMessage | null;
  onClose: () => void;
}

export const ReceivedTextModal: React.FC<ReceivedTextModalProps> = ({ message, onClose }) => {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  if (!message) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = message.text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 animate-fade-in">
      <div className="w-full max-w-md bg-paper border-[1.5px] border-ink rounded-[10px] p-5 relative">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-[8px] bg-acc text-white border-[1.5px] border-ink">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-bold text-ink text-base">{t.messageReceivedTitle}</h3>
              <p className="text-xs text-muted">{t.fromPeer(message.peerName)}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-[8px] text-muted hover:text-ink border-[1.5px] border-transparent hover:border-ink transition-colors"
            aria-label={t.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div
          className="bg-canvas border-[1.5px] border-ink rounded-[10px] p-4 max-h-60 overflow-y-auto mb-5 font-mono text-xs text-ink whitespace-pre-wrap break-words select-all text-left"
          dir="ltr"
        >
          {message.text}
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleCopy}
            className="flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-[8px] bg-acc text-white border-[1.5px] border-ink text-xs font-extrabold transition-transform active:scale-95"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                <span>{t.copied}</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>{t.copyToClipboard}</span>
              </>
            )}
          </button>
          <button
            onClick={onClose}
            className="py-2 px-4 rounded-[8px] bg-paper bd-hover-soft border-[1.5px] border-ink text-ink text-xs font-bold transition-transform active:scale-95"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
};
