import { Link, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { authApi } from '@/api/auth';
import { createResetFlow, type ResetStep } from '@/auth/create-reset-flow';
import {
  AuthActionButton,
  AuthBrandHeader,
  LockFieldIcon,
  UserFieldIcon,
} from '@/components/auth/auth-brand';
import { CodeEntry } from '@/components/auth/code-entry';
import { FormScreen } from '@/components/ui/form-screen';
import { TextField } from '@/components/ui/text-field';
import { TopNeonToast } from '@/components/ui/top-neon-toast';
import { useCooldown } from '@/hooks/use-cooldown';
import { authFailureFrom, formatWait } from '@/lib/auth-error';
import {
  validateIdentifier,
  validatePassword,
  validatePasswordConfirm,
} from '@/lib/validators';

const resetFlow = createResetFlow({ authApi });

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [step, setStep] = useState<ResetStep>({ step: 'identify' });
  const [identifier, setIdentifier] = useState('');
  const [identifierError, setIdentifierError] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cooldown = useCooldown();

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastVisible(false);
  }, []);

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToastMessage(message);
    setToastVisible(true);
    toastTimerRef.current = setTimeout(() => {
      setToastVisible(false);
      toastTimerRef.current = null;
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  async function handleRequestCode() {
    if (busy || cooldown.seconds > 0) return;

    const problem = validateIdentifier(identifier);
    setIdentifierError(problem);
    setFormError(null);
    if (problem !== null) return;

    setBusy(true);
    try {
      setStep(await resetFlow.requestCode(identifier));
      showToast('Doğrulama kodu gönderildi');
    } catch (err) {
      const failure = authFailureFrom(err);
      setFormError(failure.message);
      cooldown.start(failure.cooldownSeconds);
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmitCode(code: string) {
    if (step.step !== 'code' || busy) return;

    setBusy(true);
    setFormError(null);
    try {
      setStep(await resetFlow.submitCode(step, code));
    } catch (err) {
      setFormError(authFailureFrom(err).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    if (step.step !== 'code' || busy) return;

    setBusy(true);
    setFormError(null);
    try {
      setStep(await resetFlow.resend(step));
      showToast('Doğrulama kodu gönderildi');
    } catch (err) {
      setFormError(authFailureFrom(err).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleNewPassword() {
    if (step.step !== 'newPassword' || busy) return;

    const pError = validatePassword(newPassword);
    const cError = validatePasswordConfirm(newPassword, confirm);
    setPasswordError(pError);
    setConfirmError(cError);
    setFormError(null);
    if (pError !== null || cError !== null) return;

    setBusy(true);
    try {
      setStep(await resetFlow.submitNewPassword(step, newPassword));
    } catch (err) {
      setFormError(authFailureFrom(err).message);
    } finally {
      setBusy(false);
    }
  }

  const errorBox =
    formError !== null ? (
      <View style={styles.errorBox}>
        <Text style={styles.errorText}>{formError}</Text>
      </View>
    ) : null;

  let screenContent: ReactNode;

  if (step.step === 'code') {
    screenContent = (
      <FormScreen
        headerElement={
          <AuthBrandHeader
            onBack={() => {
              setStep({ step: 'identify' });
              setFormError(null);
            }}
            titleStart="Kod "
            titleAccent="Doğrulama"
            subtitle={
              <>
                Hesap bulunursa{' '}
                <Text style={styles.emailHighlight}>{step.maskedEmail}</Text> adresine bir
                kod gönderdik.
              </>
            }
          />
        }
      >
        <CodeEntry
          key={step.resetToken}
          busy={busy}
          error={formError}
          submitLabel="Kodu Doğrula"
          onSubmit={handleSubmitCode}
          onResend={handleResend}
          onBack={() => {
            setStep({ step: 'identify' });
            setFormError(null);
          }}
          backLabel="Başka bir hesap dene"
          expiresInMinutes={step.expiresInMinutes}
        />
      </FormScreen>
    );
  } else if (step.step === 'newPassword') {
    const isPasswordReady = newPassword.length >= 6 && confirm.length >= 6;
    screenContent = (
      <FormScreen
        headerElement={
          <AuthBrandHeader
            titleStart="Yeni "
            titleAccent="Şifre Belirle"
            subtitle="Kod doğrulandı. Şimdi hesabın için yeni şifreni yaz."
          />
        }
      >
        <TextField
          label="Yeni Şifre"
          value={newPassword}
          onChangeText={(text) => {
            setNewPassword(text);
            setPasswordError(null);
          }}
          error={passwordError}
          leftIcon={(active) => <LockFieldIcon active={active} />}
          passwordToggle
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          returnKeyType="next"
          placeholder="Yeni Şifre"
        />
        <TextField
          label="Yeni Şifre Tekrarı"
          value={confirm}
          onChangeText={(text) => {
            setConfirm(text);
            setConfirmError(null);
          }}
          error={confirmError}
          leftIcon={(active) => <LockFieldIcon active={active} />}
          passwordToggle
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          returnKeyType="done"
          placeholder="Yeni Şifre Tekrarı"
          onSubmitEditing={handleNewPassword}
        />
        {errorBox}
        <AuthActionButton
          title="Şifreyi Güncelle"
          onPress={handleNewPassword}
          loading={busy}
          ready={isPasswordReady}
        />
      </FormScreen>
    );
  } else if (step.step === 'done') {
    screenContent = (
      <FormScreen
        headerElement={
          <AuthBrandHeader
            titleStart="Şifren "
            titleAccent="Güncellendi"
            subtitle="Yeni şifrenle hemen giriş yapabilirsin."
          />
        }
      >
        <AuthActionButton
          title="Giriş Yap"
          onPress={() => router.replace('/login')}
          ready
        />
      </FormScreen>
    );
  } else {
    const isIdentifyReady = identifier.trim().length > 0 && cooldown.seconds === 0;

    screenContent = (
      <FormScreen
        headerElement={
          <AuthBrandHeader
            onBack={() =>
              router.canGoBack() ? router.back() : router.replace('/(auth)/login')
            }
            titleStart="Şifreni "
            titleAccent="Sıfırla"
            subtitle="Kullanıcı adını ya da e-posta adresini yaz, sana doğrulama kodu gönderelim."
          />
        }
      >
        <TextField
          label="Kullanıcı adı ya da e-posta"
          value={identifier}
          onChangeText={(text) => {
            setIdentifier(text);
            setIdentifierError(null);
          }}
          error={identifierError}
          leftIcon={(active) => <UserFieldIcon active={active} />}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="done"
          placeholder="Kullanıcı adı ya da e-posta"
          onSubmitEditing={handleRequestCode}
        />
        {errorBox}
        <AuthActionButton
          title={
            cooldown.seconds > 0
              ? `Tekrar denemek için ${formatWait(cooldown.seconds)}`
              : 'Kod Gönder'
          }
          onPress={handleRequestCode}
          loading={busy}
          disabled={cooldown.seconds > 0}
          ready={isIdentifyReady}
        />
        <View style={styles.links}>
          <Link href="/login" replace style={styles.link}>
            ← Girişe dön
          </Link>
        </View>
      </FormScreen>
    );
  }

  return (
    <View style={styles.root}>
      {screenContent}
      <TopNeonToast visible={toastVisible} message={toastMessage} onDismiss={dismissToast} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#080B14',
  },
  emailHighlight: {
    color: '#C084FC',
    fontWeight: '700',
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
  },
  links: {
    alignItems: 'center',
    marginTop: 22,
  },
  link: {
    color: '#C084FC',
    fontSize: 14,
    fontWeight: '700',
  },
});
