import React, { useMemo, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { AlertCircle, Check, Copy, MessageSquare, Send, X } from 'lucide-react-native';
import type { Peer, TextShareMessage } from '../types';
import { useI18n } from '../i18n';
import { type ThemeColors } from '../theme';
import { useTheme } from '../themeContext';

interface SendTextModalProps {
  targetPeer: Peer | null;
  onSend: (peer: Peer, text: string) => Promise<void>;
  onClose: () => void;
}

export const SendTextModal: React.FC<SendTextModalProps> = ({ targetPeer, onSend, onClose }) => {
  const { t, isRTL } = useI18n();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!targetPeer) return null;

  const handleSubmit = async () => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setError(null);
    try {
      await onSend(targetPeer, trimmed);
      setText('');
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.textSendError);
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={[styles.headerRow, isRTL && styles.rowReverse]}>
            <View style={[styles.titleGroup, isRTL && styles.rowReverse]}>
              <View style={styles.iconBox}>
                <MessageSquare size={18} color={colors.accentInk} />
              </View>
              <View>
                <Text style={styles.title}>{t.sendTextTitle}</Text>
                <Text style={styles.subtitle}>{t.toPeer(targetPeer.name)}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <TextInput
            value={text}
            onChangeText={(val) => {
              setText(val);
              if (error) setError(null);
            }}
            placeholder={t.textPlaceholder}
            placeholderTextColor={colors.textMuted}
            multiline
            numberOfLines={5}
            editable={!sending}
            style={[styles.textArea, isRTL && { textAlign: 'right' }]}
          />

          {error && (
            <View style={styles.errorBox}>
              <AlertCircle size={15} color={colors.rose} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={[styles.actionsRow, isRTL && styles.rowReverse]}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={sending}>
              <Text style={styles.cancelText}>{t.cancel}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.primaryBtn, (!text.trim() || sending) && styles.disabled]}
              onPress={handleSubmit}
              disabled={!text.trim() || sending}
            >
              <Send size={14} color="#ffffff" />
              <Text style={styles.primaryText}>{sending ? t.sending : t.send}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

interface ReceivedTextModalProps {
  message: TextShareMessage | null;
  onClose: () => void;
}

export const ReceivedTextModal: React.FC<ReceivedTextModalProps> = ({ message, onClose }) => {
  const { t, isRTL } = useI18n();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [copied, setCopied] = useState(false);

  if (!message) return null;

  const handleCopy = async () => {
    await Clipboard.setStringAsync(message.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={[styles.headerRow, isRTL && styles.rowReverse]}>
            <View style={[styles.titleGroup, isRTL && styles.rowReverse]}>
              <View style={styles.iconBox}>
                <MessageSquare size={18} color={colors.accentInk} />
              </View>
              <View>
                <Text style={styles.title}>{t.messageReceivedTitle}</Text>
                <Text style={styles.subtitle}>{t.fromPeer(message.peerName)}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.receivedBox}>
            <Text selectable style={styles.receivedText}>
              {message.text}
            </Text>
          </ScrollView>

          <View style={[styles.actionsRow, isRTL && styles.rowReverse]}>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleCopy}>
              {copied ? <Check size={15} color="#ffffff" /> : <Copy size={15} color="#ffffff" />}
              <Text style={styles.primaryText}>{copied ? t.copied : t.copyToClipboard}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>{t.close}</Text>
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
      marginBottom: 14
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
    subtitle: {
      color: colors.textSecondary,
      fontSize: 12
    },
    textArea: {
      backgroundColor: colors.inset,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 10,
      padding: 12,
      minHeight: 110,
      textAlignVertical: 'top',
      color: colors.textPrimary,
      fontSize: 13,
      marginBottom: 12
    },
    errorBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      padding: 10,
      borderRadius: 8,
      backgroundColor: 'rgba(220, 38, 38, 0.1)',
      borderWidth: 1.5,
      borderColor: colors.rose,
      marginBottom: 12
    },
    errorText: {
      color: colors.rose,
      fontSize: 12,
      flex: 1
    },
    receivedBox: {
      backgroundColor: colors.inset,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 10,
      padding: 14,
      maxHeight: 200,
      marginBottom: 14
    },
    receivedText: {
      color: colors.textPrimary,
      fontSize: 13,
      fontFamily: 'monospace'
    },
    actionsRow: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: 8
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
    primaryBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 16,
      paddingVertical: 11,
      borderRadius: 8,
      backgroundColor: colors.accent,
      borderWidth: 1.5,
      borderColor: colors.border
    },
    primaryText: {
      color: '#ffffff',
      fontSize: 12,
      fontWeight: '800'
    },
    disabled: {
      opacity: 0.5
    }
  });
