import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Github,
  Globe,
  Info,
  Moon,
  QrCode,
  Radio,
  Sun
} from 'lucide-react';
import { BeamDropLogo } from './components/BeamDropLogo';
import { PeerRadar } from './components/PeerRadar';
import { QuickBeamPanel } from './components/QuickBeamPanel';
import { TransfersView } from './components/TransfersView';
import { PairView } from './components/PairView';
import { SelfBar } from './components/SelfBar';
import { FileTransferModal } from './components/FileTransferModal';
import { SendTextModal, ReceivedTextModal } from './components/TextShareModal';
import { AboutModal } from './components/AboutModal';
import { RoomModal } from './components/RoomModal';
import { useSignaling } from './hooks/useSignaling';
import { useWebRTC } from './hooks/useWebRTC';
import { useI18n } from './i18n';
import type { FileTransferProgress, Peer } from './types';

type WorkspaceTab = 'radar' | 'transfers' | 'pair';

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 821 : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 821px)');
    const onChange = () => setIsDesktop(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}

export const App: React.FC = () => {
  const { lang, toggleLang, t } = useI18n();
  const isDesktop = useIsDesktop();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('radar');
  const [selectedPeerId, setSelectedPeerId] = useState<string | null>(null);
  const [targetTextPeer, setTargetTextPeer] = useState<Peer | null>(null);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isRoomOpen, setIsRoomOpen] = useState(false);
  const [isGlobalDragging, setIsGlobalDragging] = useState(false);
  const [transferHistory, setTransferHistory] = useState<FileTransferProgress[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = window.localStorage.getItem('beamdrop_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // Ignore storage access failures
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem('beamdrop_theme', theme);
    } catch {
      // Ignore storage access failures
    }
    const bridge = (
      window as Window & { beamdropDesktop?: { setTheme?: (mode: 'light' | 'dark') => void } }
    ).beamdropDesktop;
    bridge?.setTheme?.(theme);
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  const signalHandlerRef = useRef<(sender: string, payload: unknown) => void>(() => {});

  const { self, peers, connected, roomCode, setRoomCode, sendSignal, updateName } = useSignaling(
    (sender, payload) => {
      signalHandlerRef.current(sender, payload);
    }
  );

  const {
    transfers,
    peerStates,
    incomingText,
    handleSignal,
    sendFile,
    sendText,
    cancelTransfer,
    dismissTransfer,
    dismissText
  } = useWebRTC({
    self,
    peers,
    sendSignal
  });

  signalHandlerRef.current = handleSignal;

  useEffect(() => {
    if (transfers.length === 0) return;
    setTransferHistory((prev) => {
      const map = new Map<string, FileTransferProgress>();
      for (const item of prev) map.set(item.transferId, item);
      for (const item of transfers) map.set(item.transferId, item);
      return Array.from(map.values());
    });
  }, [transfers]);

  useEffect(() => {
    if (peers.length === 0) {
      setSelectedPeerId(null);
      return;
    }
    if (!selectedPeerId || !peers.some((p) => p.id === selectedPeerId)) {
      setSelectedPeerId(peers[0].id);
    }
  }, [peers, selectedPeerId]);

  const selectedPeer = useMemo(
    () => peers.find((p) => p.id === selectedPeerId) ?? peers[0] ?? null,
    [peers, selectedPeerId]
  );

  const handleGlobalDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsGlobalDragging(true);
  };

  const handleGlobalDragLeave = (e: React.DragEvent) => {
    if (
      e.clientX <= 0 ||
      e.clientY <= 0 ||
      e.clientX >= window.innerWidth ||
      e.clientY >= window.innerHeight
    ) {
      setIsGlobalDragging(false);
    }
  };

  const handleGlobalDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsGlobalDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const target = peers.length === 1 ? peers[0] : selectedPeer;
      if (target) {
        for (const file of Array.from(e.dataTransfer.files)) {
          sendFile(target, file);
        }
      }
    }
  };

  const navItems: Array<{
    id: WorkspaceTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: 'radar',
      label: t.navRadar,
      icon: <Radio className="h-[18px] w-[18px]" />,
      badge: peers.length > 0 ? peers.length : undefined
    },
    {
      id: 'transfers',
      label: t.navTransfers,
      icon: <ArrowLeftRight className="h-[18px] w-[18px]" />,
      badge: transferHistory.length > 0 ? transferHistory.length : undefined
    },
    {
      id: 'pair',
      label: t.navPair,
      icon: <QrCode className="h-[18px] w-[18px]" />
    }
  ];

  const handleDismiss = (transferId: string) => {
    dismissTransfer(transferId);
  };

  const isElectronWin =
    typeof window !== 'undefined' &&
    (window as Window & { beamdropDesktop?: { platform?: string } }).beamdropDesktop?.platform ===
      'win32';
  const dragStyle = isElectronWin ? ({ WebkitAppRegion: 'drag' } as React.CSSProperties) : undefined;
  const noDragStyle = isElectronWin
    ? ({ WebkitAppRegion: 'no-drag' } as React.CSSProperties)
    : undefined;

  return (
    <div
      onDragOver={handleGlobalDragOver}
      onDragLeave={handleGlobalDragLeave}
      onDrop={handleGlobalDrop}
      className="min-h-screen bg-canvas text-ink flex relative overflow-x-hidden"
    >
      {isDesktop && (
        <aside className="w-[250px] shrink-0 sticky top-0 h-screen bg-paper border-e-[1.5px] border-ink px-4 py-5 flex flex-col justify-between gap-6 z-30">
          <div className="space-y-6">
            <div className="flex items-center gap-3 px-1">
              <BeamDropLogo className="w-[46px] h-[46px] shrink-0" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[20px] font-extrabold tracking-tight text-ink leading-none">
                    {t.appTitle}
                  </span>
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-[4px] border-[1.5px] border-acc text-acc leading-tight">
                    {t.p2pBadge}
                  </span>
                </div>
                <p className="text-[12px] text-muted leading-snug mt-1">{t.tagline}</p>
              </div>
            </div>

            <nav className="flex flex-col gap-2">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-[8px] text-sm border-[1.5px] transition-all active:scale-[0.98] ${
                      active
                        ? 'bg-ink text-bg border-ink font-extrabold'
                        : 'bg-transparent border-transparent text-ink font-medium hover:border-ink'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                    {item.badge !== undefined && (
                      <span className="ms-auto font-mono tabular-nums min-w-[24px] text-center text-xs font-extrabold px-1.5 py-0 rounded-[6px] border-[1.5px] border-current leading-snug">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <SelfBar self={self} onUpdateName={updateName} compact />
        </aside>
      )}

      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-8">
        <header
          style={dragStyle}
          className={`w-full max-w-[1180px] mx-auto px-4 sm:px-7 pt-5 pb-4 flex items-center gap-2.5 flex-wrap ${
            isElectronWin ? 'pr-36' : ''
          }`}
        >
          {!isDesktop && (
            <div className="flex items-center gap-2.5 me-auto">
              <BeamDropLogo className="w-9 h-9 shrink-0" />
              <b className="text-[18px] font-extrabold text-ink">{t.appTitle}</b>
            </div>
          )}

          {isDesktop && (
            <h1 className="text-[20px] font-extrabold tracking-tight text-ink me-auto truncate">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
          )}

          <div style={noDragStyle} className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setIsRoomOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[8px] border-[1.5px] border-ink bg-ink text-bg text-xs sm:text-sm font-extrabold transition-transform active:scale-95"
              title={t.pairRoomTitle}
            >
              <QrCode className="h-4 w-4 shrink-0" />
              <span dir={roomCode ? 'ltr' : undefined}>
                {roomCode ? t.roomLabel(roomCode) : t.roomLocal}
              </span>
            </button>

            <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-[8px] border-[1.5px] border-ink bg-paper text-xs sm:text-sm font-medium text-ink">
              <span
                className={`inline-block w-2.5 h-2.5 rounded-full ${
                  connected ? 'bg-ok' : 'bg-warn'
                }`}
              />
              <span className="tabular-nums">
                {connected ? t.peersOnline(peers.length) : t.connecting}
              </span>
            </div>

            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[8px] border-[1.5px] border-ink bg-paper bd-hover-soft text-xs sm:text-sm font-extrabold text-ink transition-transform active:scale-95"
              title={lang === 'en' ? 'تغییر زبان به فارسی' : 'Switch to English'}
            >
              <Globe className="h-4 w-4" />
              <span className="uppercase">{lang === 'en' ? 'FA' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="w-9 h-9 inline-flex items-center justify-center rounded-[8px] border-[1.5px] border-ink bg-paper bd-hover-soft text-ink transition-transform active:scale-95"
              title={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
              aria-label="Toggle color theme"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setIsAboutOpen(true)}
              className="w-9 h-9 inline-flex items-center justify-center rounded-[8px] border-[1.5px] border-ink bg-paper bd-hover-soft text-ink transition-transform active:scale-95"
              title={t.about}
              aria-label={t.about}
            >
              <Info className="h-4 w-4" />
            </button>

            <a
              href="https://github.com/Green-tero/beamdrop"
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 inline-flex items-center justify-center rounded-[8px] border-[1.5px] border-ink bg-paper bd-hover-soft text-ink transition-transform active:scale-95"
              title={t.viewGithub}
              aria-label="GitHub"
            >
              <Github className="h-4 w-4" />
            </a>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1180px] mx-auto px-4 sm:px-7">
          {activeTab === 'radar' && (
            <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-5 items-stretch">
              <PeerRadar
                peers={peers}
                selectedPeerId={selectedPeer?.id ?? null}
                peerStates={peerStates}
                onSelectPeer={(peer) => setSelectedPeerId(peer.id)}
                onSendFile={sendFile}
                onRequestTextSend={(peer) => setTargetTextPeer(peer)}
              />

              <QuickBeamPanel
                peers={peers}
                selectedPeer={selectedPeer}
                peerStates={peerStates}
                transfers={transfers}
                onSelectPeer={(peer) => setSelectedPeerId(peer.id)}
                onSendFile={sendFile}
                onSendText={sendText}
                onCancelTransfer={cancelTransfer}
                onDismissTransfer={handleDismiss}
              />
            </div>
          )}

          {activeTab === 'transfers' && (
            <TransfersView
              transfers={transfers}
              history={transferHistory}
              onCancel={cancelTransfer}
              onDismiss={(id) => {
                handleDismiss(id);
                setTransferHistory((prev) => prev.filter((item) => item.transferId !== id));
              }}
            />
          )}

          {activeTab === 'pair' && <PairView roomCode={roomCode} onSelectRoom={setRoomCode} />}
        </main>

        {!isDesktop && (
          <div className="mt-5">
            <SelfBar self={self} onUpdateName={updateName} />
          </div>
        )}
      </div>

      {!isDesktop && (
        <nav className="fixed inset-x-0 bottom-0 z-30 bg-paper border-t-[1.5px] border-ink px-2 py-1.5 flex gap-1.5">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-[8px] border-[1.5px] text-xs transition-colors ${
                  active
                    ? 'bg-ink text-bg border-ink font-extrabold'
                    : 'bg-transparent border-transparent text-ink font-medium'
                }`}
              >
                {item.icon}
                <span className="mt-0.5">{item.label}</span>
                {item.badge !== undefined && (
                  <span className="absolute -top-2 font-mono tabular-nums min-w-[18px] text-[10px] font-extrabold px-1 rounded-[5px] bg-paper text-ink border-[1.5px] border-ink">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      )}

      {isGlobalDragging && peers.length > 0 && (
        <div className="fixed inset-0 z-40 bg-canvas/85 border-[2px] border-dashed border-acc flex flex-col items-center justify-center pointer-events-none animate-fade-in">
          <div className="text-center p-6 rounded-[10px] bg-paper border-[1.5px] border-ink">
            <h3 className="text-lg font-extrabold text-ink mb-1.5">{t.globalDropTitle}</h3>
            <p className="text-xs font-bold text-acc">
              {peers.length === 1
                ? t.globalDropSingle(peers[0].name)
                : selectedPeer
                ? t.globalDropSingle(selectedPeer.name)
                : t.globalDropMulti}
            </p>
          </div>
        </div>
      )}

      {activeTab !== 'radar' && (
        <FileTransferModal
          transfers={transfers}
          onCancel={cancelTransfer}
          onDismiss={handleDismiss}
        />
      )}

      <SendTextModal
        targetPeer={targetTextPeer}
        onSend={sendText}
        onClose={() => setTargetTextPeer(null)}
      />

      <ReceivedTextModal message={incomingText} onClose={dismissText} />

      <RoomModal
        isOpen={isRoomOpen}
        roomCode={roomCode}
        onSelectRoom={setRoomCode}
        onClose={() => setIsRoomOpen(false)}
      />

      <AboutModal isOpen={isAboutOpen} onClose={() => setIsAboutOpen(false)} />
    </div>
  );
};
