import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  QrCode,
  Radio,
  Settings,
  Share2,
  XCircle
} from 'lucide-react-native';
import { Header } from './components/Header';
import { OrbitalRadar } from './components/OrbitalRadar';
import { PeerCard } from './components/PeerCard';
import { QrCodeCard } from './components/QrCodeCard';
import { SelfFooter } from './components/SelfFooter';
import { TransferModal } from './components/TransferModal';
import { ReceivedTextModal, SendTextModal } from './components/TextModal';
import { SettingsModal } from './components/SettingsModal';
import { useSignaling } from './hooks/useSignaling';
import { useWebRTC } from './hooks/useWebRTC';
import { I18nProvider, useI18n } from './i18n';
import { COLORS } from './theme';
import { formatBytes } from './webrtc/protocol';
import type { FileTransferProgress, Peer } from './types';

type MobileTab = 'radar' | 'activity' | 'pair';

const TOP_INSET = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 48;
const BOTTOM_INSET = Platform.OS === 'ios' ? 16 : 10;

const BeamDropMobileScreen: React.FC = () => {
  const { t, isRTL } = useI18n();
  const [activeTab, setActiveTab] = useState<MobileTab>('radar');
  const [targetTextPeer, setTargetTextPeer] = useState<Peer | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [history, setHistory] = useState<FileTransferProgress[]>([]);

  const signalHandlerRef = useRef<(sender: string, payload: unknown) => void>(() => {});

  const {
    serverUrl,
    roomCode,
    self,
    peers,
    connected,
    updateConnectionSettings,
    sendSignal,
    updateName
  } = useSignaling((sender, payload) => {
    signalHandlerRef.current(sender, payload);
  });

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
    serverUrl,
    self,
    peers,
    sendSignal
  });

  signalHandlerRef.current = handleSignal;

  useEffect(() => {
    if (transfers.length === 0) return;
    setHistory((prev) => {
      const map = new Map<string, FileTransferProgress>();
      for (const item of prev) map.set(item.transferId, item);
      for (const item of transfers) map.set(item.transferId, item);
      return Array.from(map.values()).reverse();
    });
  }, [transfers]);

  const handlePickFile = async (peer: Peer) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
        multiple: false
      });
      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      await sendFile(peer, {
        uri: asset.uri,
        name: asset.name,
        size: asset.size ?? 0,
        mimeType: asset.mimeType ?? undefined
      });
    } catch {
      // Ignore document picker cancellation
    }
  };

  const handleShareSavedFile = async (uri: string) => {
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri);
      }
    } catch {
      // Ignore native share sheet cancellation
    }
  };

  const inviteUrl = useMemo(() => {
    const clean = serverUrl.trim().replace(/\/+$/, '');
    return roomCode ? `${clean}/?room=${encodeURIComponent(roomCode)}` : clean;
  }, [serverUrl, roomCode]);

  const totalVolume = history.reduce((sum, item) => sum + item.bytesTransferred, 0);
  const activeCount = history.filter(
    (item) => item.status === 'pending' || item.status === 'transferring'
  ).length;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      <Header
        connected={connected}
        peerCount={peers.length}
        roomCode={roomCode}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <View style={styles.main}>
        {activeTab === 'radar' && (
          <FlatList
            data={peers}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            ListHeaderComponent={
              <>
                <OrbitalRadar
                  peers={peers}
                  peerStates={peerStates}
                  onSelectPeer={handlePickFile}
                />
                {peers.length > 0 && (
                  <Text style={styles.listHeader}>{t.discoveredDevices(peers.length)}</Text>
                )}
              </>
            }
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>{t.scanningTitle}</Text>
                <Text style={styles.emptyDesc}>{t.scanningDesc}</Text>

                {!connected && (
                  <TouchableOpacity
                    style={[styles.serverHintBtn, isRTL && styles.rowReverse]}
                    onPress={() => setSettingsOpen(true)}
                    activeOpacity={0.8}
                  >
                    <Settings size={14} color={COLORS.accentInk} />
                    <Text style={styles.serverHintText}>{t.configureServerBtn}</Text>
                  </TouchableOpacity>
                )}
              </View>
            }
            renderItem={({ item }) => (
              <PeerCard
                peer={item}
                connectionInfo={peerStates[item.id]}
                onPickFile={handlePickFile}
                onRequestText={setTargetTextPeer}
              />
            )}
          />
        )}

        {activeTab === 'activity' && (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.listContent}>
            <View style={[styles.statsRow, isRTL && styles.rowReverse]}>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>{t.statFiles}</Text>
                <Text style={styles.statVal}>{history.length}</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>{t.statVolume}</Text>
                <Text style={[styles.statVal, { color: COLORS.accentInk }]}>
                  {formatBytes(totalVolume)}
                </Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>{t.statActive}</Text>
                <Text style={[styles.statVal, { color: COLORS.emerald }]}>{activeCount}</Text>
              </View>
            </View>

            {history.length === 0 ? (
              <View style={styles.emptyCard}>
                <FileText size={26} color={COLORS.textMuted} />
                <Text style={styles.emptyCardTitle}>{t.noActivityYet}</Text>
                <Text style={styles.emptyCardHint}>{t.noActivityHint}</Text>
              </View>
            ) : (
              history.map((item) => {
                const isSending = item.direction === 'send';
                return (
                  <View key={item.transferId} style={styles.historyRow}>
                    <View style={[styles.historyTop, isRTL && styles.rowReverse]}>
                      <View style={[styles.historyLeft, isRTL && styles.rowReverse]}>
                        <View style={styles.historyIcon}>
                          {isSending ? (
                            <ArrowUpRight size={16} color={COLORS.accentInk} />
                          ) : (
                            <ArrowDownLeft size={16} color={COLORS.accentInk} />
                          )}
                        </View>
                        <View style={styles.historyMeta}>
                          <Text style={styles.historyFile} numberOfLines={1}>
                            {item.fileName}
                          </Text>
                          <Text style={styles.historyPeer} numberOfLines={1}>
                            {isSending ? t.toPeer(item.peerName) : t.fromPeer(item.peerName)}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.historyBytes}>{formatBytes(item.fileSize)}</Text>
                    </View>

                    <View style={[styles.historyBottom, isRTL && styles.rowReverse]}>
                      <View style={styles.statusInline}>
                        {item.status === 'completed' && (
                          <CheckCircle2 size={13} color={COLORS.emerald} />
                        )}
                        {item.status === 'cancelled' && (
                          <XCircle size={13} color={COLORS.amber} />
                        )}
                        <Text style={styles.historyStatus}>
                          {item.status === 'completed'
                            ? t.transferComplete
                            : item.status === 'cancelled'
                            ? t.transferCancelled
                            : item.errorMessage || t.transferError}
                        </Text>
                      </View>

                      {!isSending && item.status === 'completed' && item.savedUri && (
                        <TouchableOpacity
                          style={styles.inlineShareBtn}
                          onPress={() => handleShareSavedFile(item.savedUri!)}
                        >
                          <Share2 size={12} color={COLORS.accentInk} />
                          <Text style={styles.inlineShareText}>{t.shareOrSave}</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>
        )}

        {activeTab === 'pair' && (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.pairScroll}>
            <View style={styles.pairCard}>
              <QrCodeCard value={inviteUrl} size={184} />
              <Text style={styles.pairHint}>{t.scanQrHint}</Text>
              <View style={styles.urlChip}>
                <Text style={styles.urlChipText} numberOfLines={1}>
                  {inviteUrl}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.pairSettingsBtn}
                onPress={() => setSettingsOpen(true)}
                activeOpacity={0.8}
              >
                <Settings size={14} color={COLORS.ctaInk} />
                <Text style={styles.pairSettingsText}>{t.editConnection}</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}
      </View>

      <SelfFooter self={self} onUpdateName={updateName} />

      <View style={[styles.bottomNavWrap, isRTL && styles.rowReverse]}>
        <TouchableOpacity
          style={[styles.navPill, activeTab === 'radar' && styles.navPillActive]}
          onPress={() => setActiveTab('radar')}
          activeOpacity={0.8}
        >
          <Radio size={15} color={activeTab === 'radar' ? COLORS.ctaInk : COLORS.textSecondary} />
          <Text style={[styles.navText, activeTab === 'radar' && styles.navTextActive]}>
            {t.tabRadar}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navPill, activeTab === 'activity' && styles.navPillActive]}
          onPress={() => setActiveTab('activity')}
          activeOpacity={0.8}
        >
          <ArrowLeftRight
            size={15}
            color={activeTab === 'activity' ? COLORS.ctaInk : COLORS.textSecondary}
          />
          <Text style={[styles.navText, activeTab === 'activity' && styles.navTextActive]}>
            {t.tabActivity}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navPill, activeTab === 'pair' && styles.navPillActive]}
          onPress={() => setActiveTab('pair')}
          activeOpacity={0.8}
        >
          <QrCode size={15} color={activeTab === 'pair' ? COLORS.ctaInk : COLORS.textSecondary} />
          <Text style={[styles.navText, activeTab === 'pair' && styles.navTextActive]}>
            {t.tabPair}
          </Text>
        </TouchableOpacity>
      </View>

      <TransferModal
        transfers={transfers}
        onCancel={cancelTransfer}
        onDismiss={dismissTransfer}
      />

      <SendTextModal
        targetPeer={targetTextPeer}
        onSend={sendText}
        onClose={() => setTargetTextPeer(null)}
      />

      <ReceivedTextModal message={incomingText} onClose={dismissText} />

      <SettingsModal
        visible={settingsOpen}
        serverUrl={serverUrl}
        roomCode={roomCode}
        onSave={updateConnectionSettings}
        onClose={() => setSettingsOpen(false)}
      />
    </View>
  );
};

export function App(): React.ReactElement {
  return (
    <I18nProvider>
      <BeamDropMobileScreen />
    </I18nProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
    paddingTop: TOP_INSET,
    paddingBottom: BOTTOM_INSET
  },
  main: {
    flex: 1,
    paddingHorizontal: 16
  },
  listContent: {
    paddingTop: 6,
    paddingBottom: 16
  },
  listHeader: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 12
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 18
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center'
  },
  emptyDesc: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 6
  },
  serverHintBtn: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  rowReverse: {
    flexDirection: 'row-reverse'
  },
  serverHintText: {
    color: COLORS.accentInk,
    fontSize: 12,
    fontWeight: '600'
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12
  },
  statLabel: {
    color: COLORS.textSecondary,
    fontSize: 11
  },
  statVal: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    fontFamily: 'monospace',
    fontVariant: ['tabular-nums'],
    marginTop: 4,
    writingDirection: 'ltr'
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 28,
    alignItems: 'center'
  },
  emptyCardTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 10
  },
  emptyCardHint: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4
  },
  historyRow: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    gap: 10
  },
  historyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  historyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1
  },
  historyIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  historyMeta: {
    flex: 1
  },
  historyFile: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    writingDirection: 'ltr',
    textAlign: 'left'
  },
  historyPeer: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2
  },
  historyBytes: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontFamily: 'monospace',
    fontVariant: ['tabular-nums'],
    writingDirection: 'ltr'
  },
  historyBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  statusInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5
  },
  historyStatus: {
    color: COLORS.textSecondary,
    fontSize: 11
  },
  inlineShareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderLight
  },
  inlineShareText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '600'
  },
  pairScroll: {
    paddingTop: 12,
    paddingBottom: 20
  },
  pairCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 22,
    padding: 24,
    alignItems: 'center'
  },
  pairHint: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 16
  },
  urlChip: {
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.inset,
    borderWidth: 1,
    borderColor: COLORS.border,
    maxWidth: '100%'
  },
  urlChipText: {
    color: COLORS.accentInk,
    fontSize: 11,
    fontFamily: 'monospace',
    writingDirection: 'ltr'
  },
  pairSettingsBtn: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: COLORS.cta
  },
  pairSettingsText: {
    color: COLORS.ctaInk,
    fontSize: 12,
    fontWeight: '700'
  },
  bottomNavWrap: {
    marginHorizontal: 16,
    marginBottom: 4,
    padding: 5,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    gap: 6
  },
  navPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 999
  },
  navPillActive: {
    backgroundColor: COLORS.cta
  },
  navText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600'
  },
  navTextActive: {
    color: COLORS.ctaInk,
    fontWeight: '700'
  }
});
