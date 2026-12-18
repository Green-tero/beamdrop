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
import { type ThemeColors } from './theme';
import { ThemeProvider, useTheme } from './themeContext';
import { formatBytes } from './webrtc/protocol';
import type { FileTransferProgress, Peer } from './types';

type MobileTab = 'radar' | 'activity' | 'pair';

const TOP_INSET = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 48;
const BOTTOM_INSET = Platform.OS === 'ios' ? 16 : 10;

const BeamDropMobileScreen: React.FC = () => {
  const { t, isRTL } = useI18n();
  const { theme, colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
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
        multiple: true
      });
      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      await Promise.all(
        result.assets.map((asset) =>
          sendFile(peer, {
            uri: asset.uri,
            name: asset.name,
            size: asset.size ?? 0,
            mimeType: asset.mimeType ?? undefined
          })
        )
      );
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
      <StatusBar
        barStyle={theme === 'light' ? 'dark-content' : 'light-content'}
        backgroundColor={colors.bg}
      />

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
                    <Settings size={14} color={colors.accentInk} />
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
                <Text style={[styles.statVal, { color: colors.accentInk }]}>
                  {formatBytes(totalVolume)}
                </Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>{t.statActive}</Text>
                <Text style={[styles.statVal, { color: colors.emerald }]}>{activeCount}</Text>
              </View>
            </View>

            {history.length === 0 ? (
              <View style={styles.emptyCard}>
                <FileText size={26} color={colors.textMuted} />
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
                            <ArrowUpRight size={16} color={colors.accentInk} />
                          ) : (
                            <ArrowDownLeft size={16} color={colors.accentInk} />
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
                          <CheckCircle2 size={13} color={colors.emerald} />
                        )}
                        {item.status === 'cancelled' && (
                          <XCircle size={13} color={colors.amber} />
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
                          <Share2 size={12} color={colors.accentInk} />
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
                <Settings size={14} color="#ffffff" />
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
          <Radio size={15} color={activeTab === 'radar' ? colors.ctaInk : colors.textSecondary} />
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
            color={activeTab === 'activity' ? colors.ctaInk : colors.textSecondary}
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
          <QrCode size={15} color={activeTab === 'pair' ? colors.ctaInk : colors.textSecondary} />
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
    <ThemeProvider>
      <I18nProvider>
        <BeamDropMobileScreen />
      </I18nProvider>
    </ThemeProvider>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.bg,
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
      color: colors.textSecondary,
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
      color: colors.textPrimary,
      fontSize: 16,
      fontWeight: '700',
      textAlign: 'center'
    },
    emptyDesc: {
      color: colors.textSecondary,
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
      borderRadius: 8,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border
    },
    rowReverse: {
      flexDirection: 'row-reverse'
    },
    serverHintText: {
      color: colors.accentInk,
      fontSize: 12,
      fontWeight: '700'
    },
    statsRow: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 14
    },
    statCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 12
    },
    statLabel: {
      color: colors.textSecondary,
      fontSize: 11
    },
    statVal: {
      color: colors.textPrimary,
      fontSize: 18,
      fontWeight: '700',
      fontFamily: 'monospace',
      fontVariant: ['tabular-nums'],
      marginTop: 4,
      writingDirection: 'ltr'
    },
    emptyCard: {
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 28,
      alignItems: 'center'
    },
    emptyCardTitle: {
      color: colors.textPrimary,
      fontSize: 14,
      fontWeight: '600',
      marginTop: 10
    },
    emptyCardHint: {
      color: colors.textSecondary,
      fontSize: 12,
      textAlign: 'center',
      marginTop: 4
    },
    historyRow: {
      backgroundColor: colors.card,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 12,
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
      borderRadius: 8,
      backgroundColor: colors.inset,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center'
    },
    historyMeta: {
      flex: 1
    },
    historyFile: {
      color: colors.textPrimary,
      fontSize: 13,
      fontWeight: '600',
      writingDirection: 'ltr',
      textAlign: 'left'
    },
    historyPeer: {
      color: colors.textSecondary,
      fontSize: 11,
      marginTop: 2
    },
    historyBytes: {
      color: colors.textSecondary,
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
      color: colors.textSecondary,
      fontSize: 11
    },
    inlineShareBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 6,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border
    },
    inlineShareText: {
      color: colors.textPrimary,
      fontSize: 11,
      fontWeight: '700'
    },
    pairScroll: {
      paddingTop: 12,
      paddingBottom: 20
    },
    pairCard: {
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 24,
      alignItems: 'center'
    },
    pairHint: {
      color: colors.textSecondary,
      fontSize: 12,
      textAlign: 'center',
      marginTop: 16
    },
    urlChip: {
      marginTop: 10,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 8,
      backgroundColor: colors.inset,
      borderWidth: 1.5,
      borderColor: colors.border,
      maxWidth: '100%'
    },
    urlChipText: {
      color: colors.accentInk,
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
      borderRadius: 8,
      backgroundColor: colors.accent,
      borderWidth: 1.5,
      borderColor: colors.border
    },
    pairSettingsText: {
      color: '#ffffff',
      fontSize: 12,
      fontWeight: '800'
    },
    bottomNavWrap: {
      marginHorizontal: 16,
      marginBottom: 4,
      padding: 5,
      borderRadius: 12,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      flexDirection: 'row',
      gap: 6
    },
    navPill: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 9,
      borderRadius: 8
    },
    navPillActive: {
      backgroundColor: colors.cta
    },
    navText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '600'
    },
    navTextActive: {
      color: colors.ctaInk,
      fontWeight: '800'
    }
  });
