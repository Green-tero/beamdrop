import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Github,
  Info,
  Languages,
  Link2,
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
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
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
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = window.localStorage.getItem('beamdrop_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // Ignore storage access failures
    }
    return 'dark';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem('beamdrop_theme', theme);
    } catch {
      // Ignore storage access failures
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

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
        sendFile(target, e.dataTransfer.files[0]);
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
      icon: <Radio className="h-4 w-4" />,
      badge: peers.length > 0 ? peers.length : undefined
    },
    {
      id: 'transfers',
      label: t.navTransfers,
      icon: <ArrowLeftRight className="h-4 w-4" />,
      badge: transferHistory.length > 0 ? transferHistory.length : undefined
    },
    {
      id: 'pair',
      label: t.navPair,
      icon: <QrCode className="h-4 w-4" />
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
      className="min-h-screen bg-canvas text-ink flex selection:bg-accent/20 selection:text-ink relative overflow-x-hidden"
    >
      {isDesktop && (
        <aside className="w-64 shrink-0 bg-elevated border-e border-line flex flex-col justify-between p-4">
          <div>
            <div className="flex items-center gap-3 px-2 py-2 mb-6">
              <BeamDropLogo className="h-9 w-9 shrink-0" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[17px] font-semibold tracking-[-0.015em] text-ink">
                    {t.appTitle}
                  </span>
                  <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-accent/10 text-accent-ink border border-accent/25">
                    {t.p2pBadge}
                  </span>
                </div>
                <p className="text-[11px] text-ink-muted leading-tight mt-0.5">{t.tagline}</p>
              </div>
            </div>

            <nav className="space-y-1.5">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium border transition-colors duration-150 ease-beam ${
                      active
                        ? 'bg-card border-line-strong text-ink'
                        : 'bg-transparent border-transparent text-ink-muted hover:bg-card/60 hover:text-ink'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className={active ? 'text-accent-ink' : 'text-ink-muted'}>
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span className="font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded-md bg-inset border border-line text-ink-muted">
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

      <div className="flex-1 flex flex-col min-w-0">
        <header
          style={dragStyle}
          className={`w-full border-b border-line bg-elevated/95 ${
            isElectronWin ? 'pr-36' : ''
          }`}
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {!isDesktop && <BeamDropLogo className="h-8 w-8 shrink-0" />}
              <h1 className="text-sm sm:text-base font-semibold text-ink truncate">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h1>
            </div>

            <div style={noDragStyle} className="flex items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={() => setIsRoomOpen(true)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition-colors duration-150 ease-beam ${
                  roomCode
                    ? 'bg-accent/15 border-accent/35 text-accent-ink hover:bg-accent/20'
                    : 'bg-card border-line text-ink-muted hover:bg-card-hover hover:text-ink'
                }`}
                title={t.pairRoomTitle}
              >
                <Link2 className="h-3.5 w-3.5 text-accent-ink" />
                <span className="hidden sm:inline" dir={roomCode ? 'ltr' : undefined}>
                  {roomCode ? t.roomLabel(roomCode) : t.roomLocal}
                </span>
              </button>

              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-card border border-line text-xs">
                <span
                  className={`inline-flex rounded-full h-2 w-2 ${
                    connected ? 'bg-status-lan' : 'bg-status-relay'
                  }`}
                />
                <span className="text-ink-muted font-medium tabular-nums">
                  {connected ? t.peersOnline(peers.length) : t.connecting}
                </span>
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-lg bg-card hover:bg-card-hover border border-line text-ink-muted hover:text-ink transition-colors duration-150 ease-beam"
                title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                aria-label="Toggle color theme"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={toggleLang}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-card hover:bg-card-hover border border-line text-xs font-semibold text-ink-muted hover:text-ink transition-colors duration-150 ease-beam"
                title={lang === 'en' ? 'تغییر زبان به فارسی' : 'Switch to English'}
              >
                <Languages className="h-3.5 w-3.5 text-accent-ink" />
                <span className="uppercase text-[11px] tracking-wider">
                  {lang === 'en' ? 'FA' : 'EN'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsAboutOpen(true)}
                className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-card border border-transparent hover:border-line transition-colors duration-150 ease-beam"
                title={t.about}
                aria-label={t.about}
              >
                <Info className="h-[18px] w-[18px]" />
              </button>

              <a
                href="https://github.com/Green-tero/beamdrop"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-card border border-transparent hover:border-line transition-colors duration-150 ease-beam"
                title={t.viewGithub}
                aria-label="GitHub"
              >
                <Github className="h-[18px] w-[18px]" />
              </a>
            </div>
          </div>

          {!isDesktop && (
            <div style={noDragStyle} className="px-4 pb-3 flex items-center gap-2 overflow-x-auto">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border shrink-0 transition-colors duration-150 ease-beam ${
                      active
                        ? 'bg-cta border-cta text-cta-ink font-semibold'
                        : 'bg-card border-line text-ink-muted'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5">
          {activeTab === 'radar' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch h-full">
              <div className="lg:col-span-7 flex">
                <PeerRadar
                  peers={peers}
                  selectedPeerId={selectedPeer?.id ?? null}
                  peerStates={peerStates}
                  onSelectPeer={(peer) => setSelectedPeerId(peer.id)}
                  onSendFile={sendFile}
                  onRequestTextSend={(peer) => setTargetTextPeer(peer)}
                />
              </div>

              <div className="lg:col-span-5 flex">
                <QuickBeamPanel
                  peers={peers}
                  selectedPeer={selectedPeer}
                  transfers={transfers}
                  onSelectPeer={(peer) => setSelectedPeerId(peer.id)}
                  onSendFile={sendFile}
                  onSendText={sendText}
                  onCancelTransfer={cancelTransfer}
                  onDismissTransfer={handleDismiss}
                />
              </div>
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

        {!isDesktop && <SelfBar self={self} onUpdateName={updateName} />}
      </div>

      {isGlobalDragging && peers.length > 0 && (
        <div className="fixed inset-0 z-40 bg-canvas/85 border-2 border-dashed border-accent flex flex-col items-center justify-center pointer-events-none animate-fade-in">
          <div className="text-center p-6 rounded-2xl bg-elevated border border-line">
            <h3 className="text-lg font-semibold text-ink mb-1.5">{t.globalDropTitle}</h3>
            <p className="text-xs text-accent-ink">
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
