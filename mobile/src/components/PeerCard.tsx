import React from 'react';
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
import { COLORS } from '../theme';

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

  const renderIcon = () => {
    switch (peer.device.type) {
      case 'mobile':
        return <Smartphone size={24} color={COLORS.accentInk} />;
      case 'tablet':
        return <Tablet size={24} color={COLORS.accentInk} />;
      default:
        return peer.device.os.toLowerCase().includes('mac') ? (
          <Laptop size={24} color={COLORS.textPrimary} />
        ) : (
          <Monitor size={24} color={COLORS.textPrimary} />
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
          <ShieldCheck size={12} color={isRelay ? COLORS.amber : COLORS.emerald} />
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
          <Send size={14} color={COLORS.ctaInk} />
          <Text style={styles.sendFileText}>{t.sendFile}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.sendTextBtn}
          onPress={() => onRequestText(peer)}
          activeOpacity={0.8}
        >
          <MessageSquare size={16} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 18,
    alignItems: 'center',
    marginBottom: 12
  },
  avatarRing: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12
  },
  name: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700'
  },
  deviceMeta: {
    color: COLORS.textSecondary,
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
    borderRadius: 999,
    backgroundColor: 'rgba(52, 211, 153, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.25)'
  },
  relayBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderColor: 'rgba(245, 158, 11, 0.28)'
  },
  verifiedText: {
    color: COLORS.emerald,
    fontSize: 11,
    fontWeight: '600'
  },
  relayText: {
    color: '#fbbf24'
  },
  codeText: {
    color: COLORS.emerald,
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
    borderRadius: 12,
    backgroundColor: COLORS.cta
  },
  sendFileText: {
    color: COLORS.ctaInk,
    fontSize: 13,
    fontWeight: '700'
  },
  sendTextBtn: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border
  }
});
