import React from 'react';
import { X, ShieldCheck, HardDrive, Lock, Network } from 'lucide-react';
import { useI18n } from '../i18n';
import { BeamDropLogo } from './BeamDropLogo';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose }) => {
  const { t } = useI18n();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 animate-fade-in">
      <div className="w-full max-w-lg bg-paper border-[1.5px] border-ink rounded-[10px] p-6 relative max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <BeamDropLogo className="h-10 w-10 shrink-0" />
            <div>
              <h3 className="font-bold text-ink text-base">{t.aboutTitle}</h3>
              <p className="text-xs text-muted">{t.aboutSubtitle}</p>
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

        <div className="space-y-4 text-xs leading-relaxed text-muted">
          <p className="text-ink">{t.aboutIntro}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-[10px] bg-canvas border-[1.5px] border-ink">
              <div className="flex items-center gap-2 text-acc font-bold mb-1.5">
                <Network className="h-4 w-4" />
                <span>{t.featureZeroStorageTitle}</span>
              </div>
              <p className="text-muted text-[11px] leading-relaxed">
                {t.featureZeroStorageDesc}
              </p>
            </div>

            <div className="p-3.5 rounded-[10px] bg-canvas border-[1.5px] border-ink">
              <div className="flex items-center gap-2 text-ok font-bold mb-1.5">
                <Lock className="h-4 w-4" />
                <span>{t.featureE2ETitle}</span>
              </div>
              <p className="text-muted text-[11px] leading-relaxed">
                {t.featureE2EDesc}
              </p>
            </div>

            <div className="p-3.5 rounded-[10px] bg-canvas border-[1.5px] border-ink">
              <div className="flex items-center gap-2 text-ink font-bold mb-1.5">
                <HardDrive className="h-4 w-4 text-acc" />
                <span>{t.featureChunkingTitle}</span>
              </div>
              <p className="text-muted text-[11px] leading-relaxed">
                {t.featureChunkingDesc}
              </p>
            </div>

            <div className="p-3.5 rounded-[10px] bg-canvas border-[1.5px] border-ink">
              <div className="flex items-center gap-2 text-ink font-bold mb-1.5">
                <ShieldCheck className="h-4 w-4 text-acc" />
                <span>{t.featureDiscoveryTitle}</span>
              </div>
              <p className="text-muted text-[11px] leading-relaxed">
                {t.featureDiscoveryDesc}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t-[1.5px] border-dashed bd-soft-border flex justify-end">
          <button
            onClick={onClose}
            className="py-2 px-5 rounded-[8px] bg-ink text-bg border-[1.5px] border-ink text-xs font-extrabold transition-transform active:scale-95"
          >
            {t.gotIt}
          </button>
        </div>
      </div>
    </div>
  );
};
