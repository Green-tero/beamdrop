import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Languages, Link2, Moon, Settings, Sun } from 'lucide-react-native';
import { useI18n } from '../i18n';
import { type ThemeColors } from '../theme';
import { useTheme } from '../themeContext';
import { BeamDropLogo } from './BeamDropLogo';

interface HeaderProps {
  connected: boolean;
  peerCount: number;
  roomCode: string | null;
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  connected,
  peerCount,
  roomCode,
  onOpenSettings
}) => {
  const { lang, toggleLang, t, isRTL } = useI18n();
  const { theme, colors, toggleTheme } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={[styles.container, isRTL && styles.rowReverse]}>
      <View style={[styles.brand, isRTL && styles.rowReverse]}>
        <BeamDropLogo size={36} />
        <View>
          <View style={[styles.titleRow, isRTL && styles.rowReverse]}>
            <Text style={styles.title}>{t.appTitle}</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{t.p2pBadge}</Text>
            </View>
          </View>
          <Text style={styles.tagline}>{t.tagline}</Text>
        </View>
      </View>

      <View style={[styles.actions, isRTL && styles.rowReverse]}>
        <TouchableOpacity
          style={[styles.pill, roomCode ? styles.pillActive : null]}
          onPress={onOpenSettings}
          activeOpacity={0.75}
        >
          <Link2 size={13} color={roomCode ? colors.ctaInk : colors.accentInk} />
          <Text
            style={[
              styles.pillText,
              roomCode ? styles.pillTextActive : null,
              roomCode ? styles.ltrText : null
            ]}
          >
            {roomCode ? t.roomBadge(roomCode) : t.roomLocal}
          </Text>
        </TouchableOpacity>

        <View style={styles.statusPill}>
          <View
            style={[
              styles.dot,
              { backgroundColor: connected ? colors.emerald : colors.amber }
            ]}
          />
          <Text style={styles.statusText}>
            {connected ? t.peersOnline(peerCount) : t.connecting}
          </Text>
        </View>

        <TouchableOpacity style={styles.iconBtn} onPress={toggleLang} activeOpacity={0.75}>
          <Languages size={15} color={colors.accentInk} />
          <Text style={styles.langText}>{lang === 'en' ? 'FA' : 'EN'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.iconBtn} onPress={toggleTheme} activeOpacity={0.75}>
          {theme === 'light' ? (
            <Moon size={15} color={colors.textPrimary} />
          ) : (
            <Sun size={15} color={colors.textPrimary} />
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.iconBtn} onPress={onOpenSettings} activeOpacity={0.75}>
          <Settings size={16} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      paddingHorizontal: 16,
      paddingTop: 8,
      paddingBottom: 8,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: 10
    },
    rowReverse: {
      flexDirection: 'row-reverse'
    },
    brand: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6
    },
    title: {
      color: colors.textPrimary,
      fontSize: 17,
      fontWeight: '700'
    },
    badge: {
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 5,
      backgroundColor: 'rgba(255, 90, 31, 0.1)',
      borderWidth: 1,
      borderColor: colors.accent
    },
    badgeText: {
      color: colors.accentInk,
      fontSize: 10,
      fontWeight: '700'
    },
    tagline: {
      color: colors.textSecondary,
      fontSize: 11,
      marginTop: 1
    },
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flexWrap: 'wrap'
    },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border
    },
    pillActive: {
      backgroundColor: colors.cta,
      borderColor: colors.cta
    },
    pillText: {
      color: colors.textPrimary,
      fontSize: 11,
      fontWeight: '700'
    },
    pillTextActive: {
      color: colors.ctaInk
    },
    ltrText: {
      writingDirection: 'ltr'
    },
    statusPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border
    },
    dot: {
      width: 7,
      height: 7,
      borderRadius: 4
    },
    statusText: {
      color: colors.textPrimary,
      fontSize: 11,
      fontWeight: '600',
      fontVariant: ['tabular-nums']
    },
    iconBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 6,
      borderRadius: 8,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border
    },
    langText: {
      color: colors.textPrimary,
      fontSize: 11,
      fontWeight: '700'
    }
  });
