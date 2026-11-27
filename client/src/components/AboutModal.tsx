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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 animate-fade-in">
      <div className="w-full max-w-lg bg-elevated border border-line rounded-2xl p-6 relative max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <BeamDropLogo className="h-9 w-9 shrink-0" />
            <div>
              <h3 className="font-semibold text-ink text-base">{t.aboutTitle}</h3>
              <p className="text-xs text-ink-muted">{t.aboutSubtitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-card transition-colors duration-150 ease-beam"
            aria-label={t.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 text-xs leading-relaxed text-ink-muted">
          <p>{t.aboutIntro}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-xl bg-card border border-line">
              <div className="flex items-center gap-2 text-accent-ink font-medium mb-1.5">
                <Network className="h-4 w-4" />
                <span>{t.featureZeroStorageTitle}</span>
              </div>
              <p className="text-ink-muted text-[11px] leading-relaxed">
                {t.featureZeroStorageDesc}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-card border border-line">
              <div className="flex items-center gap-2 text-status-lan font-medium mb-1.5">
                <Lock className="h-4 w-4" />
                <span>{t.featureE2ETitle}</span>
              </div>
              <p className="text-ink-muted text-[11px] leading-relaxed">
                {t.featureE2EDesc}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-card border border-line">
              <div className="flex items-center gap-2 text-ink font-medium mb-1.5">
                <HardDrive className="h-4 w-4 text-accent-ink" />
                <span>{t.featureChunkingTitle}</span>
              </div>
              <p className="text-ink-muted text-[11px] leading-relaxed">
                {t.featureChunkingDesc}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-card border border-line">
              <div className="flex items-center gap-2 text-ink font-medium mb-1.5">
                <ShieldCheck className="h-4 w-4 text-accent-ink" />
                <span>{t.featureDiscoveryTitle}</span>
              </div>
              <p className="text-ink-muted text-[11px] leading-relaxed">
                {t.featureDiscoveryDesc}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-line flex justify-end">
          <button
            onClick={onClose}
            className="py-2 px-5 rounded-xl bg-cta hover:bg-cta-hover text-cta-ink text-xs font-bold transition-colors duration-150 ease-beam"
          >
            {t.gotIt}
          </button>
        </div>
      </div>
    </div>
  );
};
