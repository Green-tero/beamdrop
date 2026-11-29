import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Laptop, Monitor, Radio, Smartphone, Tablet } from 'lucide-react-native';
import type { Peer, PeerConnectionInfo } from '../types';
import { useI18n } from '../i18n';
import { COLORS } from '../theme';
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

function renderMiniIcon(peer: Peer) {
  switch (peer.device.type) {
    case 'mobile':
      return <Smartphone size={15} color={COLORS.accentInk} />;
    case 'tablet':
      return <Tablet size={15} color={COLORS.accentInk} />;
    default:
      return peer.device.os.toLowerCase().includes('mac') ? (
        <Laptop size={15} color={COLORS.textPrimary} />
      ) : (
        <Monitor size={15} color={COLORS.textPrimary} />
      );
  }
}

export const OrbitalRadar: React.FC<OrbitalRadarProps> = ({
  peers,
  peerStates,
  onSelectPeer
}) => {
  const { t } = useI18n();

  return (
    <View style={styles.container}>
      <View style={styles.ringOuter} />
      <View style={styles.ringMid} />
      <View style={styles.ringInner} />
      <View style={styles.crossHairH} />
      <View style={styles.crossHairV} />

      <View style={styles.centerHub}>
        {peers.length === 0 ? (
          <View style={styles.centerIconBox}>
            <Radio size={24} color={COLORS.accent} />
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
              {renderMiniIcon(peer)}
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

const styles = StyleSheet.create({
  container: {
    height: 236,
    borderRadius: 20,
    backgroundColor: COLORS.inset,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    borderColor: COLORS.borderLight
  },
  ringMid: {
    position: 'absolute',
    width: 148,
    height: 148,
    borderRadius: 74,
    borderWidth: 1,
    borderColor: 'rgba(22, 21, 19, 0.16)'
  },
  ringInner: {
    position: 'absolute',
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 1,
    borderColor: 'rgba(22, 21, 19, 0.14)'
  },
  crossHairH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(22, 21, 19, 0.1)'
  },
  crossHairV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(22, 21, 19, 0.1)'
  },
  centerHub: {
    alignItems: 'center',
    zIndex: 2
  },
  centerIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  youLabel: {
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '600'
  },
  peerNodeWrap: {
    position: 'absolute',
    alignItems: 'center',
    zIndex: 5,
    maxWidth: 96
  },
  peerAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center'
  },
  connectedDot: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.emerald,
    borderWidth: 2,
    borderColor: COLORS.inset
  },
  peerName: {
    marginTop: 3,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.textPrimary,
    fontSize: 10,
    fontWeight: '600'
  }
});
