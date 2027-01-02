import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';

import { supportApi } from '@/api/support';
import { buildSubScreenColors, type SubScreenColors } from '@/lib/app-theme';
import { useFeedback } from '@/providers/feedback-provider';
import { useAppTheme } from '@/providers/theme-provider';

export function BackIcon({ color = '#F8FAFC', size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 19l-7-7 7-7" />
    </Svg>
  );
}

export function FeatureRequestIcon({
  color = '#FBBF24',
  size = 22,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
      />
    </Svg>
  );
}

export function HelpIcon({ color = '#34D399', size = 22 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="12" r="9" strokeWidth={2} />
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3m.08 4h.01"
      />
    </Svg>
  );
}

export interface SupportAccentTheme {
  main: string;
  light: string;
  bg: string;
  border: string;
}

export interface SupportMessageScreenProps {
  category: 'feature_request' | 'help';
  headerTitle: string;
  placeholder: string;
  submitLabel?: string;
  subject: string;
  successToastMessage: string;
  topics: readonly string[];
  accent: SupportAccentTheme;
  icon: React.ReactNode;
}

/** Özellik İsteği ve Yardım Alın sayfaları için tam ekran mesaj gönderme kabuğu. */
export function SupportMessageScreen({
  category,
  headerTitle,
  placeholder,
  submitLabel = 'Gönder',
  subject,
  successToastMessage,
  topics,
  accent,
  icon,
}: SupportMessageScreenProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();
  const C = useMemo(() => buildSubScreenColors(theme), [theme]);
  const styles = useMemo(() => createStyles(C), [C]);
  const { showToast, showErrorNotice } = useFeedback();

  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [messageText, setMessageText] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates?.height || 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const canSubmit = Boolean(messageText.trim()) && !isSubmitting;

  const topicRows: string[][] = [];
  for (let i = 0; i < topics.length; i += 4) {
    topicRows.push(topics.slice(i, i + 4));
  }

  const handleSubmit = async () => {
    const clean = messageText.trim();
    if (!clean) {
      showToast({
        tone: 'warning',
        title: 'Eksik Bilgi',
        message: 'Lütfen göndermeden önce mesajınızı yazın.',
      });
      return;
    }

    Keyboard.dismiss();
    setIsSubmitting(true);
    try {
      const metadata: Record<string, string> = {
        platform: Platform.OS,
        os_version: String(Platform.Version ?? ''),
        app_version: String(Constants.expoConfig?.version ?? '1.0.0'),
      };
      if (selectedTopic) {
        metadata.topic = selectedTopic;
      }

      await supportApi.createTicket({
        category,
        subject,
        message: clean,
        metadata,
      });

      setIsSubmitting(false);
      showToast({
        tone: 'success',
        message: successToastMessage,
      });
      router.back();
    } catch (err: unknown) {
      setIsSubmitting(false);
      showErrorNotice(err, {
        title: 'Mesaj Gönderilemedi',
        fallbackMessage:
          'Mesajınız gönderilirken bir sorun oluştu. Bağlantını kontrol edip tekrar dene.',
      });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      {/* Üst Başlık */}
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={styles.headerCircleBtn}
          onPress={() => {
            Keyboard.dismiss();
            router.back();
          }}
          activeOpacity={0.7}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Geri dön"
        >
          <BackIcon size={20} color={C.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          {icon}
          <Text style={styles.headerTitle}>{headerTitle}</Text>
        </View>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[
          styles.flexOne,
          Platform.OS === 'android' &&
            keyboardHeight > 0 && {
              paddingBottom: Math.max(0, keyboardHeight - insets.bottom),
            },
        ]}
      >
        <View style={styles.body}>
          {/* Konu Seçici (İsteğe Bağlı) */}
          {topicRows.length > 0 ? (
            <View style={styles.topicsSection}>
              <Text style={styles.sectionLabel}>KONU (İSTEĞE BAĞLI)</Text>
              <View style={styles.topicsGrid}>
                {topicRows.map((row, rowIndex) => (
                  <View key={rowIndex} style={styles.topicsRow}>
                    {row.map((topic) => {
                      const isSelected = selectedTopic === topic;
                      return (
                        <TouchableOpacity
                          key={topic}
                          style={[
                            styles.topicChip,
                            isSelected && {
                              backgroundColor: accent.bg,
                              borderColor: accent.main,
                            },
                          ]}
                          activeOpacity={0.75}
                          onPress={() => setSelectedTopic((curr) => (curr === topic ? null : topic))}
                        >
                          <Text
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.78}
                            style={[
                              styles.topicChipText,
                              isSelected && { color: accent.light, fontWeight: '800' },
                            ]}
                          >
                            {topic}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* Mesaj Giriş Kartı */}
          <View style={styles.inputSection}>
            <Text style={styles.sectionLabel}>MESAJINIZ</Text>
            <View
              style={[
                styles.inputCard,
                isFocused && { borderColor: accent.border },
              ]}
            >
              <TextInput
                style={styles.textArea}
                multiline
                scrollEnabled
                placeholder={placeholder}
                placeholderTextColor={C.dim}
                value={messageText}
                onChangeText={setMessageText}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                maxLength={1200}
                textAlignVertical="top"
                selectionColor={accent.light}
                keyboardAppearance="dark"
                autoFocus
              />
              <View style={styles.charCounterRow}>
                <Text style={styles.charCounterText}>{messageText.length} / 1200</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Sabit Alt Gönderim Çubuğu */}
        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={[
              styles.submitBtn,
              {
                borderColor: accent.main,
                backgroundColor: accent.bg,
              },
              !canSubmit && styles.submitBtnDisabled,
            ]}
            onPress={() => void handleSubmit()}
            activeOpacity={0.8}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color={accent.light} />
            ) : (
              <Text style={[styles.submitBtnText, { color: accent.light }]}>{submitLabel}</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function createStyles(C: SubScreenColors) {
  return StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.bg,
  },
  flexOne: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.divider,
  },
  headerCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.subtleFill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.border,
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: C.text,
    letterSpacing: 0.2,
  },
  headerSpacer: {
    width: 40,
  },
  body: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    gap: 16,
  },
  topicsSection: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    color: C.dim,
  },
  topicsGrid: {
    gap: 8,
  },
  topicsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  topicChip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderRadius: 11,
    backgroundColor: C.cardBg,
    borderWidth: 1,
    borderColor: C.border,
  },
  topicChipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: C.muted,
  },
  inputSection: {
    flex: 1,
    gap: 8,
  },
  inputCard: {
    flex: 1,
    minHeight: 160,
    maxHeight: 360,
    overflow: 'hidden',
    backgroundColor: C.cardBg,
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: C.border,
    padding: 14,
  },
  textArea: {
    flex: 1,
    fontSize: 15,
    color: C.text,
    lineHeight: 22,
  },
  charCounterRow: {
    alignItems: 'flex-end',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: C.divider,
  },
  charCounterText: {
    fontSize: 11.5,
    color: C.dim,
    fontWeight: '600',
  },
  bottomBar: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14,
    backgroundColor: C.bg,
    borderTopWidth: 1,
    borderTopColor: C.divider,
  },
  submitBtn: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1.6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnDisabled: {
    opacity: 0.48,
  },
  submitBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  });
}
