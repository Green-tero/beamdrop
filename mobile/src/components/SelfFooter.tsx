import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Check, Edit2, Smartphone } from 'lucide-react-native';
import type { Peer } from '../types';
import { useI18n } from '../i18n';
import { COLORS } from '../theme';

interface SelfFooterProps {
  self: Peer | null;
  onUpdateName: (name: string) => void;
}

export const SelfFooter: React.FC<SelfFooterProps> = ({ self, onUpdateName }) => {
  const { t, isRTL } = useI18n();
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
          <Smartphone size={16} color={COLORS.accentInk} />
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
                <Check size={14} color={COLORS.accentInk} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={[styles.nameRow, isRTL && styles.rowReverse]}>
              <Text style={styles.name}>{self.name}</Text>
              <TouchableOpacity onPress={handleStart} hitSlop={8}>
                <Edit2 size={13} color={COLORS.textMuted} />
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

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginBottom: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    borderRadius: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center'
  },
  label: {
    color: COLORS.textMuted,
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
    color: COLORS.textPrimary,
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
    backgroundColor: COLORS.inset,
    borderWidth: 1,
    borderColor: COLORS.accent,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    color: COLORS.textPrimary,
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
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    writingDirection: 'ltr'
  },
  deviceBrowser: {
    color: COLORS.textMuted,
    fontSize: 11,
    writingDirection: 'ltr'
  }
});
