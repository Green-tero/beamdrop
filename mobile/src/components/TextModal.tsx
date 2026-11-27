import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { AlertCircle, Check, Copy, MessageSquare, Send, X } from 'lucide-react-native';
import type { Peer, TextShareMessage } from '../types';
import { useI18n } from '../i18n';
import { COLORS } from '../theme';

interface SendTextModalProps {
  targetPeer: Peer | null;
  onSend: (peer: Peer, text: string) => Promise<void>;
  onClose: () => void;
}

export const SendTextModal: React.FC<SendTextModalProps> = ({ targetPeer, onSend, onClose }) => {
  const { t, isRTL } = useI18n();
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
                <MessageSquare size={18} color={COLORS.accentInk} />
              </View>
              <View>
                <Text style={styles.title}>{t.sendTextTitle}</Text>
                <Text style={styles.subtitle}>{t.toPeer(targetPeer.name)}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <TextInput
            value={text}
            onChangeText={(val) => {
              setText(val);
              if (error) setError(null);
            }}
            placeholder={t.textPlaceholder}
            placeholderTextColor={COLORS.textMuted}
            multiline
            numberOfLines={5}
            editable={!sending}
            style={[styles.textArea, isRTL && { textAlign: 'right' }]}
          />

          {error && (
            <View style={styles.errorBox}>
              <AlertCircle size={15} color={COLORS.rose} />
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
              <Send size={14} color={COLORS.ctaInk} />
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
                <MessageSquare size={18} color={COLORS.accentInk} />
              </View>
              <View>
                <Text style={styles.title}>{t.messageReceivedTitle}</Text>
                <Text style={styles.subtitle}>{t.fromPeer(message.peerName)}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.receivedBox}>
            <Text selectable style={styles.receivedText}>
              {message.text}
            </Text>
          </ScrollView>

          <View style={[styles.actionsRow, isRTL && styles.rowReverse]}>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleCopy}>
              {copied ? (
                <Check size={15} color={COLORS.ctaInk} />
              ) : (
                <Copy size={15} color={COLORS.ctaInk} />
              )}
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

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'center',
    padding: 16
  },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 22,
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
    borderRadius: 10,
    backgroundColor: 'rgba(232, 106, 56, 0.12)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700'
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 12
  },
  textArea: {
    backgroundColor: COLORS.inset,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: 14,
    padding: 12,
    minHeight: 110,
    textAlignVertical: 'top',
    color: COLORS.textPrimary,
    fontSize: 13,
    marginBottom: 12
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(248, 113, 113, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.25)',
    marginBottom: 12
  },
  errorText: {
    color: COLORS.rose,
    fontSize: 12,
    flex: 1
  },
  receivedBox: {
    backgroundColor: COLORS.inset,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: 14,
    padding: 14,
    maxHeight: 200,
    marginBottom: 14
  },
  receivedText: {
    color: COLORS.textPrimary,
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
    borderRadius: 12,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  cancelText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '600'
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: COLORS.cta
  },
  primaryText: {
    color: COLORS.ctaInk,
    fontSize: 12,
    fontWeight: '700'
  },
  disabled: {
    opacity: 0.5
  }
});
