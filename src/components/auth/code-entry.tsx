import { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  type TextInputInstance,
} from 'react-native';

import { AuthActionButton, ShieldLockIcon } from '@/components/auth/auth-brand';
import { useCooldown } from '@/hooks/use-cooldown';
import { validateResetCode } from '@/lib/validators';

const RESEND_WAIT_SECONDS = 45;

type Props = {
  busy: boolean;
  error: string | null;
  submitLabel: string;
  onSubmit: (code: string) => void;
  onResend: () => void;
  onBack?: () => void;
  backLabel?: string;
  expiresInMinutes?: number;
};

export function CodeEntry({
  busy,
  error,
  submitLabel,
  onSubmit,
  onResend,
  onBack,
  backLabel,
  expiresInMinutes = 5,
}: Props) {
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const inputRef = useRef<TextInputInstance>(null);
  const { seconds, start } = useCooldown();

  useEffect(() => {
    start(RESEND_WAIT_SECONDS);
  }, [start]);

  function handleSubmit() {
    if (busy) return;
    const problem = validateResetCode(code);
    setCodeError(problem);
    if (problem === null) onSubmit(code.trim());
  }

  const digits = Array.from({ length: 6 }, (_, i) => code[i] || '');
  const isComplete = code.length === 6;

  return (
    <View style={styles.container}>
      {/* 6 Haneli OTP Kutuları */}
      <Pressable
        style={styles.boxesRow}
        onPress={() => inputRef.current?.focus()}
        accessibilityRole="button"
        accessibilityLabel="Doğrulama kodu kutuları"
      >
        {digits.map((digit, index) => {
          const isCurrent = index === code.length;
          const isFilled = Boolean(digit);
          return (
            <View
              key={index}
              style={[
                styles.codeBox,
                isFilled && styles.codeBoxFilled,
                isCurrent && styles.codeBoxCurrent,
                Boolean(codeError) && styles.codeBoxError,
              ]}
            >
              <Text style={[styles.digitText, !isFilled && styles.dashText]}>
                {digit || '—'}
              </Text>
            </View>
          );
        })}
      </Pressable>

      {/* Gizli Gerçek TextInput */}
      <TextInput
        ref={inputRef}
        value={code}
        onChangeText={(text) => {
          setCode(text.replace(/\D/g, '').slice(0, 6));
          setCodeError(null);
        }}
        keyboardType="number-pad"
        maxLength={6}
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        style={styles.hiddenInput}
        autoFocus
      />

      {codeError !== null && <Text style={styles.validationError}>{codeError}</Text>}

      {error !== null && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* Tekrar Gönder & Geri Sayım */}
      <View style={styles.resendSection}>
        <View style={styles.resendTextRow}>
          <Text style={styles.resendMuted}>Kodu almadın mı? </Text>
          <TouchableOpacity
            disabled={seconds > 0 || busy}
            onPress={() => {
              start(RESEND_WAIT_SECONDS);
              onResend();
            }}
            activeOpacity={0.75}
          >
            <Text style={[styles.resendAction, seconds > 0 && styles.resendActionDisabled]}>
              Tekrar Gönder
            </Text>
          </TouchableOpacity>
        </View>

        {seconds > 0 ? (
          <Text style={styles.countdownText}>
            Tekrar gönderim: 00:{seconds < 10 ? `0${seconds}` : seconds}
          </Text>
        ) : null}
      </View>

      {/* Ana Doğrulama Butonu */}
      <AuthActionButton
        title={submitLabel}
        onPress={handleSubmit}
        loading={busy}
        ready={isComplete}
        style={styles.submitBtn}
      />

      {onBack && backLabel ? (
        <TouchableOpacity
          onPress={onBack}
          disabled={busy}
          style={styles.backBtnWrap}
          activeOpacity={0.7}
        >
          <Text style={styles.backBtnText}>← {backLabel}</Text>
        </TouchableOpacity>
      ) : null}

      {/* Güvenlik Notu */}
      <View style={styles.securityBox}>
        <View style={styles.securityIconWrap}>
          <ShieldLockIcon color="#C084FC" size={18} />
        </View>
        <Text style={styles.securityText}>
          Doğrulama kodun güvendedir ve{' '}
          <Text style={styles.securityHighlight}>{expiresInMinutes} dakika</Text> içinde
          geçerliliğini yitirir.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 4,
  },
  boxesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginVertical: 20,
  },
  codeBox: {
    flex: 1,
    height: 62,
    borderRadius: 14,
    backgroundColor: '#0E1322',
    borderWidth: 1.4,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeBoxFilled: {
    borderColor: 'rgba(192, 132, 252, 0.70)',
    backgroundColor: '#141B30',
  },
  codeBoxCurrent: {
    borderColor: '#C084FC',
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
  },
  codeBoxError: {
    borderColor: '#FB7185',
  },
  digitText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  dashText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#475569',
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  validationError: {
    color: '#FB7185',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 10,
  },
  errorBox: {
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.35)',
  },
  errorText: {
    color: '#FB7185',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  resendSection: {
    alignItems: 'center',
    marginBottom: 22,
    gap: 6,
  },
  resendTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  resendMuted: {
    fontSize: 13.5,
    color: '#94A3B8',
  },
  resendAction: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#C084FC',
  },
  resendActionDisabled: {
    color: '#64748B',
  },
  countdownText: {
    fontSize: 12.5,
    color: '#64748B',
    fontWeight: '500',
  },
  submitBtn: {
    marginTop: 2,
  },
  backBtnWrap: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  backBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#94A3B8',
  },
  securityBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.06)',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.18)',
    marginTop: 20,
    gap: 10,
  },
  securityIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: 'rgba(139, 92, 246, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  securityText: {
    flex: 1,
    fontSize: 12,
    color: '#94A3B8',
    lineHeight: 17,
  },
  securityHighlight: {
    color: '#C084FC',
    fontWeight: '700',
  },
});
