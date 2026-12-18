import React, { useMemo } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import * as Sharing from 'expo-sharing';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  Share2,
  X,
  XCircle
} from 'lucide-react-native';
import type { FileTransferProgress } from '../types';
import { formatBytes, formatSpeed } from '../webrtc/protocol';
import { useI18n } from '../i18n';
import { type ThemeColors } from '../theme';
import { useTheme } from '../themeContext';

interface TransferModalProps {
  transfers: FileTransferProgress[];
  onCancel: (transferId: string) => void;
  onDismiss: (transferId: string) => void;
}

const RING_RADIUS = 48;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export const TransferModal: React.FC<TransferModalProps> = ({
  transfers,
  onCancel,
  onDismiss
}) => {
  const { t, isRTL } = useI18n();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  if (transfers.length === 0) return null;

  const handleShareFile = async (uri: string) => {
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri);
      }
    } catch {
      // Ignore native share sheet cancellation
    }
  };

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.backdrop}>
        <ScrollView contentContainerStyle={styles.scrollContent} style={styles.scroll}>
          {transfers.map((transfer) => {
            const isSending = transfer.direction === 'send';
            const isFinished =
              transfer.status === 'completed' ||
              transfer.status === 'cancelled' ||
              transfer.status === 'error';

            const strokeDashoffset =
              RING_CIRCUMFERENCE - (RING_CIRCUMFERENCE * transfer.percentage) / 100;
            const ringColor =
              transfer.status === 'completed'
                ? colors.emerald
                : transfer.status === 'error'
                ? colors.rose
                : transfer.status === 'cancelled'
                ? colors.amber
                : colors.accent;

            return (
              <View key={transfer.transferId} style={styles.card}>
                <View style={[styles.headerRow, isRTL && styles.rowReverse]}>
                  <View style={[styles.titleGroup, isRTL && styles.rowReverse]}>
                    <View style={styles.dirIcon}>
                      {isSending ? (
                        <ArrowUpRight size={18} color={colors.accentInk} />
                      ) : (
                        <ArrowDownLeft size={18} color={colors.accentInk} />
                      )}
                    </View>
                    <View>
                      <Text style={styles.title}>
                        {isSending ? t.sendingFile : t.receivingFile}
                      </Text>
                      <Text style={styles.subtitle}>
                        {isSending ? t.toPeer(transfer.peerName) : t.fromPeer(transfer.peerName)}
                      </Text>
                    </View>
                  </View>

                  {isFinished && (
                    <TouchableOpacity onPress={() => onDismiss(transfer.transferId)}>
                      <X size={20} color={colors.textSecondary} />
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.ringWrap}>
                  <View style={styles.ringBox}>
                    <Svg width={116} height={116} viewBox="0 0 116 116">
                      <Circle
                        cx={58}
                        cy={58}
                        r={RING_RADIUS}
                        stroke={colors.soft}
                        strokeWidth={7}
                        fill="none"
                      />
                      <Circle
                        cx={58}
                        cy={58}
                        r={RING_RADIUS}
                        stroke={ringColor}
                        strokeWidth={7}
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray={RING_CIRCUMFERENCE}
                        strokeDashoffset={strokeDashoffset}
                        transform="rotate(-90 58 58)"
                      />
                    </Svg>
                    <View style={styles.ringCenter}>
                      <Text style={styles.pct}>{transfer.percentage}%</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.fileBox}>
                  <FileText size={20} color={colors.textSecondary} />
                  <View style={styles.fileMeta}>
                    <Text style={styles.fileName} numberOfLines={1}>
                      {transfer.fileName}
                    </Text>
                  </View>
                </View>

                <View style={[styles.statsGrid, isRTL && styles.rowReverse]}>
                  <View style={styles.statTile}>
                    <Text style={styles.statLabel}>{t.transferredLabel}</Text>
                    <Text style={styles.statValue} numberOfLines={1}>
                      {formatBytes(transfer.bytesTransferred)} / {formatBytes(transfer.fileSize)}
                    </Text>
                  </View>
                  <View style={styles.statTile}>
                    <Text style={styles.statLabel}>{t.speedLabel}</Text>
                    <Text style={[styles.statValue, { color: colors.accentInk }]} numberOfLines={1}>
                      {formatSpeed(transfer.speed)}
                    </Text>
                  </View>
                  <View style={styles.statTile}>
                    <Text style={styles.statLabel}>{t.statusLabel}</Text>
                    <View style={styles.statusInline}>
                      {transfer.status === 'completed' && (
                        <CheckCircle2 size={12} color={colors.emerald} />
                      )}
                      {transfer.status === 'cancelled' && (
                        <XCircle size={12} color={colors.amber} />
                      )}
                      {transfer.status === 'error' && (
                        <AlertCircle size={12} color={colors.rose} />
                      )}
                      <Text style={styles.statusInlineText} numberOfLines={1}>
                        {transfer.status === 'completed'
                          ? t.transferComplete
                          : transfer.status === 'cancelled'
                          ? t.transferCancelled
                          : transfer.status === 'error'
                          ? transfer.errorMessage || t.transferError
                          : transfer.status === 'pending'
                          ? t.connectingToPeer
                          : t.transferringAt}
                      </Text>
                    </View>
                  </View>
                </View>

                {!isFinished ? (
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => onCancel(transfer.transferId)}
                  >
                    <Text style={styles.cancelBtnText}>{t.cancelTransfer}</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.doneRow}>
                    {!isSending && transfer.status === 'completed' && transfer.savedUri && (
                      <TouchableOpacity
                        style={styles.shareBtn}
                        onPress={() => handleShareFile(transfer.savedUri!)}
                      >
                        <Share2 size={14} color={colors.accentInk} />
                        <Text style={styles.shareBtnText}>{t.shareOrSave}</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={styles.doneBtn}
                      onPress={() => onDismiss(transfer.transferId)}
                    >
                      <Text style={styles.doneBtnText}>{t.done}</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
};

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.65)',
      justifyContent: 'center',
      padding: 16
    },
    scroll: {
      maxHeight: '88%'
    },
    scrollContent: {
      gap: 12
    },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 14,
      padding: 18
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10
    },
    rowReverse: {
      flexDirection: 'row-reverse'
    },
    titleGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10
    },
    dirIcon: {
      width: 36,
      height: 36,
      borderRadius: 8,
      backgroundColor: colors.inset,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center'
    },
    title: {
      color: colors.textPrimary,
      fontSize: 15,
      fontWeight: '700'
    },
    subtitle: {
      color: colors.textSecondary,
      fontSize: 12
    },
    ringWrap: {
      alignItems: 'center',
      marginVertical: 10
    },
    ringBox: {
      width: 116,
      height: 116,
      alignItems: 'center',
      justifyContent: 'center'
    },
    ringCenter: {
      position: 'absolute',
      alignItems: 'center',
      justifyContent: 'center'
    },
    pct: {
      color: colors.textPrimary,
      fontSize: 20,
      fontWeight: '700',
      fontFamily: 'monospace',
      fontVariant: ['tabular-nums'],
      writingDirection: 'ltr'
    },
    fileBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: colors.inset,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 10,
      padding: 11,
      marginBottom: 10
    },
    fileMeta: {
      flex: 1
    },
    fileName: {
      color: colors.textPrimary,
      fontSize: 13,
      fontWeight: '600',
      writingDirection: 'ltr',
      textAlign: 'left'
    },
    statsGrid: {
      flexDirection: 'row',
      gap: 8,
      marginBottom: 16
    },
    statTile: {
      flex: 1,
      backgroundColor: colors.inset,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 10,
      padding: 10
    },
    statLabel: {
      color: colors.textMuted,
      fontSize: 10,
      marginBottom: 3
    },
    statValue: {
      color: colors.textPrimary,
      fontSize: 11,
      fontWeight: '700',
      fontFamily: 'monospace',
      fontVariant: ['tabular-nums'],
      writingDirection: 'ltr',
      textAlign: 'left'
    },
    statusInline: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4
    },
    statusInlineText: {
      color: colors.textPrimary,
      fontSize: 11,
      fontWeight: '600',
      flex: 1
    },
    cancelBtn: {
      paddingVertical: 11,
      borderRadius: 8,
      backgroundColor: colors.card,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: 'center'
    },
    cancelBtnText: {
      color: colors.textPrimary,
      fontSize: 12,
      fontWeight: '700'
    },
    doneRow: {
      flexDirection: 'row',
      gap: 8
    },
    shareBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 11,
      borderRadius: 8,
      backgroundColor: colors.card,
      borderWidth: 1.5,
      borderColor: colors.border
    },
    shareBtnText: {
      color: colors.textPrimary,
      fontSize: 12,
      fontWeight: '700'
    },
    doneBtn: {
      flex: 1,
      paddingVertical: 11,
      borderRadius: 8,
      backgroundColor: colors.cta,
      alignItems: 'center'
    },
    doneBtnText: {
      color: colors.ctaInk,
      fontSize: 12,
      fontWeight: '800'
    }
  });
