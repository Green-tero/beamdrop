import React, { useEffect, useMemo, useState } from 'react';
import { Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Link2, Sparkles, Wifi, X } from 'lucide-react-native';
import { useI18n } from '../i18n';
import { type ThemeColors } from '../theme';
import { useTheme } from '../themeContext';

interface SettingsModalProps {
  visible: boolean;
  serverUrl: string;
  roomCode: string | null;
  onSave: (serverUrl: string, roomCode: string | null) => boolean;
  onClose: () => void;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateCode(): string {
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  visible,
  serverUrl,
  roomCode,
  onSave,
  onClose
}) => {
  const { t, isRTL } = useI18n();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [urlInput, setUrlInput] = useState(serverUrl);
  const [roomInput, setRoomInput] = useState(roomCode ?? '');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setUrlInput(serverUrl);
      setRoomInput(roomCode ?? '');
      setError(null);
    }
  }, [visible, serverUrl, roomCode]);

  const handleSave = () => {
    const cleanedUrl = urlInput.trim();
    if (!/^https?:\/\/.+/i.test(cleanedUrl)) {
      setError(t.invalidServerUrl);
      return;
    }

    const cleanedRoom = roomInput.trim() || null;
    const ok = onSave(cleanedUrl, cleanedRoom);
    if (!ok) {
      setError(t.invalidRoomCode);
      return;
    }
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={[styles.headerRow, isRTL && styles.rowReverse]}>
            <View style={[styles.titleGroup, isRTL && styles.rowReverse]}>
              <View style={styles.iconBox}>
                <Link2 size={18} color={colors.accentInk} />
              </View>
              <Text style={styles.title}>{t.settingsTitle}</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.label, isRTL && styles.textRight]}>{t.serverUrlLabel}</Text>
          <TextInput
            value={urlInput}
            onChangeText={(val) => {
              setUrlInput(val);
              if (error) setError(null);
            }}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            style={styles.input}
          />
          <Text style={[styles.hint, isRTL && styles.textRight]}>{t.serverUrlHint}</Text>

          <Text style={[styles.label, { marginTop: 14 }, isRTL && styles.textRight]}>
            {t.roomCodeLabel}
          </Text>
          <TextInput
            value={roomInput}
            onChangeText={(val) => {
              setRoomInput(val);
              if (error) setError(null);
            }}
            placeholder={t.roomCodePlaceholder}
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={24}
            style={styles.input}
          />

          <View style={[styles.quickRow, isRTL && styles.rowReverse]}>
            <TouchableOpacity
              style={styles.quickBtn}
              onPress={() => setRoomInput(generateCode())}
            >
              <Sparkles size={13} color={colors.accentInk} />
              <Text style={styles.quickText}>{t.createRoom}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickBtn}
              onPress={() => setRoomInput('')}
            >
              <Wifi size={13} color={colors.textSecondary} />
              <Text style={styles.quickText}>{t.leaveRoom}</Text>
            </TouchableOpacity>
          </View>

          {error && <Text style={styles.error}>{error}</Text>}

          <View style={[styles.footerRow, isRTL && styles.rowReverse]}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>{t.cancel}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveText}>{t.save}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.62)',
      justifyContent: 'center',
      padding: 16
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
      marginBottom: 16
    },
    rowReverse: {
      flexDirection: 'row-reverse'
    },
    titleGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10
    },
    iconBox: {
      width: 36,
      height: 36,
      borderRadius: 8,
      backgroundColor: 'rgba(255, 90, 31, 0.12)',
      alignItems: 'center',
      justifyContent: 'center'
    },
    title: {
      color: colors.textPrimary,
      fontSize: 15,
      fontWeight: '700'
    },
    label: {
      color: colors.textPrimary,
      fontSize: 12,
      fontWeight: '600',
      marginBottom: 6
    },
    textRight: {
      textAlign: 'right'
    },
    input: {
      backgroundColor: colors.inset,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 10,
      color: colors.textPrimary,
      fontSize: 13,
      fontFamily: 'monospace'
    },
    hint: {
      color: colors.textMuted,
      fontSize: 11,
      marginTop: 5
    },
    quickRow: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 10
    },
    quickBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: colors.card,
      borderWidth: 1.5,
      borderColor: colors.border
    },
    quickText: {
      color: colors.textPrimary,
      fontSize: 12,
      fontWeight: '600'
    },
    error: {
      color: colors.rose,
      fontSize: 12,
      marginTop: 10
    },
    footerRow: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 18
    },
    cancelBtn: {
      paddingHorizontal: 16,
      paddingVertical: 11,
      borderRadius: 8,
      backgroundColor: colors.card,
      borderWidth: 1.5,
      borderColor: colors.border
    },
    cancelText: {
      color: colors.textPrimary,
      fontSize: 12,
      fontWeight: '700'
    },
    saveBtn: {
      flex: 1,
      paddingVertical: 11,
      borderRadius: 8,
      backgroundColor: colors.accent,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: 'center'
    },
    saveText: {
      color: '#ffffff',
      fontSize: 12,
      fontWeight: '800'
    }
  });
