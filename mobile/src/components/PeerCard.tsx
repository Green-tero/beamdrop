import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  Laptop,
  MessageSquare,
  Monitor,
  Send,
  ShieldCheck,
  Smartphone,
  Tablet
} from 'lucide-react-native';
import type { Peer, PeerConnectionInfo } from '../types';
import { useI18n } from '../i18n';
import { type ThemeColors } from '../theme';
import { useTheme } from '../themeContext';

interface PeerCardProps {
  peer: Peer;
  connectionInfo?: PeerConnectionInfo;
  onPickFile: (peer: Peer) => void;
  onRequestText: (peer: Peer) => void;
}

export const PeerCard: React.FC<PeerCardProps> = ({
  peer,
  connectionInfo,
  onPickFile,
  onRequestText
}) => {
  const { t, isRTL } = useI18n();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const renderIcon = () => {
    switch (peer.device.type) {
      case 'mobile':
        return <Smartphone size={24} color={colors.accentInk} />;
      case 'tablet':
        return <Tablet size={24} color={colors.accentInk} />;
      default:
        return peer.device.os.toLowerCase().includes('mac') ? (
          <Laptop size={24} color={colors.textPrimary} />
        ) : (
          <Monitor size={24} color={colors.textPrimary} />
        );
    }
  };

  const isRelay = connectionInfo?.path === 'relay';
  const pathLabel = isRelay
    ? t.relayConnection
    : connectionInfo?.path === 'direct'
    ? t.directLan
    : null;

  return (
    <View style={styles.card}>
      <View style={styles.avatarRing}>{renderIcon()}</View>

      <Text style={styles.name} numberOfLines={1}>
        {peer.name}
      </Text>
      <Text style={styles.deviceMeta} numberOfLines={1}>
        {peer.device.os} · {peer.device.browser}
      </Text>

      {connectionInfo?.connected && (pathLabel || connectionInfo.verificationCode) && (
        <View style={[styles.verifiedBadge, isRelay && styles.relayBadge]}>
          <ShieldCheck size={12} color={isRelay ? colors.amber : colors.emerald} />
          {pathLabel && (
            <Text style={[styles.verifiedText, isRelay && styles.relayText]}>{pathLabel}</Text>
          )}
          {pathLabel && connectionInfo.verificationCode && (
            <Text style={[styles.verifiedText, isRelay && styles.relayText]}>·</Text>
          )}
          {connectionInfo.verificationCode && (
            <Text style={[styles.codeText, isRelay && styles.relayText]}>
              {connectionInfo.verificationCode}
            </Text>
          )}
        </View>
      )}

      <View style={[styles.buttonsRow, isRTL && styles.rowReverse]}>
        <TouchableOpacity
          style={styles.sendFileBtn}
          onPress={() => onPickFile(peer)}
          activeOpacity={0.8}
        >
          <Send size={14} color="#ffffff" />
          <Text style={styles.sendFileText}>{t.sendFile}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.sendTextBtn}
          onPress={() => onRequestText(peer)}
          activeOpacity={0.8}
        >
          <MessageSquare size={16} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 18,
      alignItems: 'center',
      marginBottom: 12
    },
    avatarRing: {
      width: 52,
      height: 52,
      borderRadius: 10,
      backgroundColor: colors.inset,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12
    },
    name: {
      color: colors.textPrimary,
      fontSize: 15,
      fontWeight: '700'
    },
    deviceMeta: {
      color: colors.textSecondary,
      fontSize: 12,
      marginTop: 3,
      writingDirection: 'ltr',
      textAlign: 'left'
    },
    verifiedBadge: {
      marginTop: 8,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 6,
      backgroundColor: 'rgba(22, 138, 74, 0.1)',
      borderWidth: 1.5,
      borderColor: colors.emerald
    },
    relayBadge: {
      backgroundColor: 'rgba(245, 158, 11, 0.12)',
      borderColor: colors.amber
    },
    verifiedText: {
      color: colors.emerald,
      fontSize: 11,
      fontWeight: '700'
    },
    relayText: {
      color: colors.amber
    },
    codeText: {
      color: colors.emerald,
      fontSize: 11,
      fontWeight: '700',
      fontFamily: 'monospace',
      fontVariant: ['tabular-nums'],
      writingDirection: 'ltr'
    },
    buttonsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      width: '100%',
      marginTop: 14
    },
    rowReverse: {
      flexDirection: 'row-reverse'
    },
    sendFileBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 10,
      borderRadius: 8,
      backgroundColor: colors.accent,
      borderWidth: 1.5,
      borderColor: colors.border
    },
    sendFileText: {
      color: '#ffffff',
      fontSize: 13,
      fontWeight: '800'
    },
    sendTextBtn: {
      padding: 10,
      borderRadius: 8,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border
    }
  });
