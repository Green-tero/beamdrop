import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Laptop, Monitor, Radio, Smartphone, Tablet } from 'lucide-react-native';
import type { Peer, PeerConnectionInfo } from '../types';
import { useI18n } from '../i18n';
import { type ThemeColors } from '../theme';
import { useTheme } from '../themeContext';
import { BeamDropLogo } from './BeamDropLogo';

interface OrbitalRadarProps {
  peers: Peer[];
  peerStates: Record<string, PeerConnectionInfo>;
  onSelectPeer: (peer: Peer) => void;
}

const SLOTS = [
  { angleDeg: -135, radius: 74 },
  { angleDeg: -45, radius: 74 },
  { angleDeg: 145, radius: 82 },
  { angleDeg: 35, radius: 82 },
  { angleDeg: -90, radius: 96 },
  { angleDeg: 90, radius: 96 }
];

function getNodeOffset(index: number, total: number): { x: number; y: number } {
  if (total <= SLOTS.length) {
    const slot = SLOTS[index];
    const rad = (slot.angleDeg * Math.PI) / 180;
    return { x: Math.cos(rad) * slot.radius, y: Math.sin(rad) * slot.radius };
  }
  const rad = ((index * (360 / total) - 90) * Math.PI) / 180;
  return { x: Math.cos(rad) * 86, y: Math.sin(rad) * 86 };
}

function renderMiniIcon(peer: Peer, colors: ThemeColors) {
  switch (peer.device.type) {
    case 'mobile':
      return <Smartphone size={15} color={colors.accentInk} />;
    case 'tablet':
      return <Tablet size={15} color={colors.accentInk} />;
    default:
      return peer.device.os.toLowerCase().includes('mac') ? (
        <Laptop size={15} color={colors.textPrimary} />
      ) : (
        <Monitor size={15} color={colors.textPrimary} />
      );
  }
}

export const OrbitalRadar: React.FC<OrbitalRadarProps> = ({
  peers,
  peerStates,
  onSelectPeer
}) => {
  const { t } = useI18n();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.container}>
      <View style={styles.ringOuter} />
      <View style={styles.ringMid} />
      <View style={styles.ringInner} />

      <View style={styles.centerHub}>
        {peers.length === 0 ? (
          <View style={styles.centerIconBox}>
            <Radio size={24} color={colors.accent} />
          </View>
        ) : (
          <BeamDropLogo size={38} />
        )}
        <Text style={styles.youLabel}>{t.youLabel}</Text>
      </View>

      {peers.map((peer, idx) => {
        const offset = getNodeOffset(idx, peers.length);
        const isConnected = peerStates[peer.id]?.connected;
        return (
          <TouchableOpacity
            key={peer.id}
            activeOpacity={0.8}
            onPress={() => onSelectPeer(peer)}
            style={[
              styles.peerNodeWrap,
              {
                transform: [{ translateX: offset.x }, { translateY: offset.y }]
              }
            ]}
          >
            <View style={styles.peerAvatar}>
              {renderMiniIcon(peer, colors)}
              {isConnected && <View style={styles.connectedDot} />}
            </View>
            <Text style={styles.peerName} numberOfLines={1}>
              {peer.name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      height: 236,
      borderRadius: 12,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      marginBottom: 14
    },
    ringOuter: {
      position: 'absolute',
      width: 210,
      height: 210,
      borderRadius: 105,
      borderWidth: 1,
      borderColor: colors.soft
    },
    ringMid: {
      position: 'absolute',
      width: 148,
      height: 148,
      borderRadius: 74,
      borderWidth: 1,
      borderColor: colors.soft
    },
    ringInner: {
      position: 'absolute',
      width: 86,
      height: 86,
      borderRadius: 43,
      borderWidth: 1,
      borderColor: colors.soft
    },
    centerHub: {
      alignItems: 'center',
      zIndex: 2
    },
    centerIconBox: {
      width: 48,
      height: 48,
      borderRadius: 14,
      backgroundColor: colors.inset,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center'
    },
    youLabel: {
      marginTop: 4,
      paddingHorizontal: 8,
      paddingVertical: 1,
      borderRadius: 4,
      backgroundColor: colors.cta,
      color: colors.ctaInk,
      fontSize: 10,
      fontWeight: '800'
    },
    peerNodeWrap: {
      position: 'absolute',
      alignItems: 'center',
      zIndex: 5,
      maxWidth: 96
    },
    peerAvatar: {
      width: 36,
      height: 36,
      borderRadius: 8,
      backgroundColor: colors.card,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center'
    },
    connectedDot: {
      position: 'absolute',
      top: -4,
      right: -4,
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: colors.emerald,
      borderWidth: 1.5,
      borderColor: colors.border
    },
    peerName: {
      marginTop: 3,
      paddingHorizontal: 6,
      paddingVertical: 1,
      borderRadius: 4,
      backgroundColor: colors.cta,
      color: colors.ctaInk,
      fontSize: 10,
      fontWeight: '700'
    }
  });
