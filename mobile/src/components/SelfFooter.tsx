import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Check, Edit2, Smartphone } from 'lucide-react-native';
import type { Peer } from '../types';
import { useI18n } from '../i18n';
import { type ThemeColors } from '../theme';
import { useTheme } from '../themeContext';

interface SelfFooterProps {
  self: Peer | null;
  onUpdateName: (name: string) => void;
}

export const SelfFooter: React.FC<SelfFooterProps> = ({ self, onUpdateName }) => {
  const { t, isRTL } = useI18n();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState('');

  if (!self) return null;

  const handleStart = () => {
    setNameInput(self.name);
    setEditing(true);
  };

  const handleSave = () => {
    const trimmed = nameInput.trim();
    if (trimmed && trimmed !== self.name) {
      onUpdateName(trimmed);
    }
    setEditing(false);
  };

  return (
    <View style={[styles.container, isRTL && styles.rowReverse]}>
      <View style={[styles.leftGroup, isRTL && styles.rowReverse]}>
        <View style={styles.iconBox}>
          <Smartphone size={16} color={colors.accentInk} />
        </View>
        <View>
          <Text style={[styles.label, isRTL && styles.textRight]}>{t.youAreKnownAs}</Text>
          {editing ? (
            <View style={[styles.editRow, isRTL && styles.rowReverse]}>
              <TextInput
                value={nameInput}
                onChangeText={setNameInput}
                onSubmitEditing={handleSave}
                maxLength={32}
                autoFocus
                style={styles.input}
              />
              <TouchableOpacity style={styles.checkBtn} onPress={handleSave}>
                <Check size={14} color={colors.accentInk} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={[styles.nameRow, isRTL && styles.rowReverse]}>
              <Text style={styles.name}>{self.name}</Text>
              <TouchableOpacity onPress={handleStart} hitSlop={8}>
                <Edit2 size={13} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      <View style={isRTL ? styles.alignStart : styles.alignEnd}>
        <Text style={styles.deviceOs}>{self.device.os}</Text>
        <Text style={styles.deviceBrowser}>{self.device.browser}</Text>
      </View>
    </View>
  );
};

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      marginHorizontal: 16,
      marginBottom: 14,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 12,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between'
    },
    rowReverse: {
      flexDirection: 'row-reverse'
    },
    leftGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10
    },
    iconBox: {
      width: 34,
      height: 34,
      borderRadius: 8,
      backgroundColor: colors.inset,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center'
    },
    label: {
      color: colors.textMuted,
      fontSize: 10,
      textTransform: 'uppercase'
    },
    textRight: {
      textAlign: 'right'
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 2
    },
    name: {
      color: colors.textPrimary,
      fontSize: 14,
      fontWeight: '700'
    },
    editRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 2
    },
    input: {
      backgroundColor: colors.inset,
      borderWidth: 1.5,
      borderColor: colors.accent,
      borderRadius: 6,
      paddingHorizontal: 8,
      paddingVertical: 2,
      color: colors.textPrimary,
      fontSize: 13,
      minWidth: 120
    },
    checkBtn: {
      padding: 4,
      borderRadius: 6,
      backgroundColor: 'rgba(255, 90, 31, 0.14)'
    },
    alignEnd: {
      alignItems: 'flex-end'
    },
    alignStart: {
      alignItems: 'flex-start'
    },
    deviceOs: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '600',
      writingDirection: 'ltr'
    },
    deviceBrowser: {
      color: colors.textMuted,
      fontSize: 11,
      writingDirection: 'ltr'
    }
  });
