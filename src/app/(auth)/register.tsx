import { Link, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type TextInputInstance,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { authApi } from '@/api/auth';
import { useAuth } from '@/auth/auth-provider';
import {
  createRegistrationFlow,
  type RegistrationCodeStep,
} from '@/auth/create-registration-flow';
import {
  AppleIcon,
  AuthActionButton,
  AuthBrandHeader,
  GoogleIcon,
  LockFieldIcon,
  MailFieldIcon,
  UserFieldIcon,
} from '@/components/auth/auth-brand';
import { CodeEntry } from '@/components/auth/code-entry';
import { FormScreen } from '@/components/ui/form-screen';
import { TextField } from '@/components/ui/text-field';
import { TopNeonToast } from '@/components/ui/top-neon-toast';
import { useCooldown } from '@/hooks/use-cooldown';
import { authFailureFrom } from '@/lib/auth-error';
import {
  validateRegisterForm,
  type RegisterErrors,
  type RegisterValues,
} from '@/lib/validators';

const registrationFlow = createRegistrationFlow({ authApi });

function CheckboxIcon({ checked }: { checked: boolean }) {
  return (
    <View style={[styles.checkboxBox, checked && styles.checkboxBoxChecked]}>
      {checked ? (
        <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
          <Path
            d="M20 6L9 17l-5-5"
            stroke="#FFFFFF"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      ) : null}
    </View>
  );
}

export default function RegisterScreen() {
  const router = useRouter();
  const { completeSignIn } = useAuth();
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);

  const [codeStep, setCodeStep] = useState<RegistrationCodeStep | null>(null);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [socialInfo, setSocialInfo] = useState<string | null>(null);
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

  function clearError(field: keyof RegisterValues) {
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function handleStart() {
    if (busy || cooldown.seconds > 0) return;

    if (!termsAccepted) {
      setFormError('Lütfen Kullanım Koşulları ve Gizlilik Politikasını onaylayın.');
      return;
    }

    const found = validateRegisterForm({ username, email, password, confirm });
    setErrors(found);
    setFormError(null);
    setSocialInfo(null);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      setCodeStep(await registrationFlow.start({ username, password, email }));
      showToast('Doğrulama kodu gönderildi');
    } catch (err) {
      const failure = authFailureFrom(err);
      setFormError(failure.message);
      cooldown.start(failure.cooldownSeconds);
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirm(code: string) {
    if (codeStep === null || busy) return;

    setBusy(true);
    setFormError(null);
    try {
      const result = await registrationFlow.confirm(codeStep, code);
      await completeSignIn(result.token, result.user, { showVerifiedWelcome: true });
    } catch (err) {
      setFormError(authFailureFrom(err).message);
      setBusy(false);
    }
  }

  async function handleResend() {
    if (codeStep === null || busy) return;

    setBusy(true);
    setFormError(null);
    try {
      setCodeStep(await registrationFlow.resend(codeStep));
      showToast('Doğrulama kodu gönderildi');
    } catch (err) {
      setFormError(authFailureFrom(err).message);
    } finally {
      setBusy(false);
    }
  }

  function handleSocialNotice(provider: 'Google' | 'Apple') {
    setSocialInfo(`${provider} ile hızlı kayıt yakında aktif olacak.`);
  }

  // ─── 2. ADIM: E-POSTA DOĞRULAMA (VertificationCodeSent.png) ───
  let screenContent: ReactNode;

  if (codeStep !== null) {
    screenContent = (
      <FormScreen
        headerElement={
          <AuthBrandHeader
            onBack={() => {
              setCodeStep(null);
              setFormError(null);
            }}
            titleStart="Hesap "
            titleAccent="Doğrulama"
            subtitle={
              <>
                6 haneli doğrulama kodunu{'\n'}
                <Text style={styles.emailHighlight}>{codeStep.maskedEmail}</Text> adresine
                gönderdik.
              </>
            }
          />
        }
      >
        <CodeEntry
          key={codeStep.ticket}
          busy={busy}
          error={formError}
          submitLabel="Hesabı Doğrula"
          onSubmit={handleConfirm}
          onResend={handleResend}
          onBack={() => {
            setCodeStep(null);
            setFormError(null);
          }}
          backLabel="Bilgileri Güncelle"
          expiresInMinutes={5}
        />
      </FormScreen>
    );
  } else {
    const isReady =
      username.trim().length > 0 &&
      email.trim().length > 0 &&
      password.length > 0 &&
      confirm.length > 0 &&
      termsAccepted &&
      cooldown.seconds === 0;

    // ─── 1. ADIM: KAYIT FORMU (RegistrationPage.png) ───
    screenContent = (
      <FormScreen
        headerElement={
          <AuthBrandHeader
            compact
            onBack={() =>
              router.canGoBack() ? router.back() : router.replace('/(auth)/login')
            }
            titleStart="Oluştur"
            titleAccent="Hesabını "
            accentFirst
            subtitle="Hypertrophy-X ailesine katıl ve akıllı antrenman yolculuğuna bugün başla."
          />
        }
      >
      <TextField
        label="Kullanıcı Adı"
        value={username}
        onChangeText={(text) => {
          setUsername(text);
          clearError('username');
          setSocialInfo(null);
        }}
        error={errors.username}
        leftIcon={(active) => <UserFieldIcon active={active} />}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        returnKeyType="next"
        placeholder="Kullanıcı Adı"
        onSubmitEditing={() => emailRef.current?.focus()}
      />

      <TextField
        label="E-posta Adresi"
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          clearError('email');
          setSocialInfo(null);
        }}
        error={errors.email}
        leftIcon={(active) => <MailFieldIcon active={active} />}
        inputRef={emailRef}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        returnKeyType="next"
        placeholder="E-posta Adresi"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />

      <TextField
        label="Şifre"
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          clearError('password');
          setSocialInfo(null);
        }}
        error={errors.password}
        leftIcon={(active) => <LockFieldIcon active={active} />}
        inputRef={passwordRef}
        passwordToggle
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        returnKeyType="next"
        placeholder="Şifre"
        hint="Şifren en az 6 karakter uzunluğunda olmalıdır."
        onSubmitEditing={() => confirmRef.current?.focus()}
      />

      <TextField
        label="Şifreyi Onayla"
        value={confirm}
        onChangeText={(text) => {
          setConfirm(text);
          clearError('confirm');
          setSocialInfo(null);
        }}
        error={errors.confirm}
        leftIcon={(active) => <LockFieldIcon active={active} />}
        inputRef={confirmRef}
        passwordToggle
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        returnKeyType="done"
        placeholder="Şifreyi Onayla"
        onSubmitEditing={handleStart}
      />

      {/* Şartlar ve Koşullar Onayı */}
      <Pressable
        style={styles.termsRow}
        onPress={() => {
          setTermsAccepted((prev) => !prev);
          setFormError(null);
        }}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: termsAccepted }}
      >
        <CheckboxIcon checked={termsAccepted} />
        <Text style={styles.termsText}>
          <Text style={styles.termsAccent}>Kullanım Koşulları</Text> ve{' '}
          <Text style={styles.termsAccent}>Gizlilik Politikası</Text> metnini kabul ediyorum.
        </Text>
      </Pressable>

      {formError !== null && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{formError}</Text>
        </View>
      )}

      {socialInfo !== null && (
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>{socialInfo}</Text>
        </View>
      )}

      <AuthActionButton
        title={
          cooldown.seconds > 0
            ? `Tekrar denemek için ${cooldown.seconds} sn`
            : 'Hesap Oluştur'
        }
        onPress={handleStart}
        loading={busy}
        disabled={cooldown.seconds > 0}
        ready={isReady}
        style={styles.submitBtn}
      />

      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>veya</Text>
        <View style={styles.dividerLine} />
      </View>

      <View style={styles.socialButtonsRow}>
        <TouchableOpacity
          style={styles.socialHalfBtn}
          activeOpacity={0.8}
          onPress={() => handleSocialNotice('Google')}
        >
          <GoogleIcon />
          <Text style={styles.socialHalfBtnText}>Google</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.socialHalfBtn}
          activeOpacity={0.8}
          onPress={() => handleSocialNotice('Apple')}
        >
          <AppleIcon />
          <Text style={styles.socialHalfBtnText}>Apple</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.loginLinkRow}>
        <Text style={styles.loginLinkMuted}>Zaten hesabın var mı? </Text>
        <Link href="/login" style={styles.loginLinkAccent}>
          Giriş Yap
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
  termsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 16,
    gap: 10,
  },
  checkboxBox: {
    width: 21,
    height: 21,
    borderRadius: 6,
    borderWidth: 1.4,
    borderColor: 'rgba(192, 132, 252, 0.45)',
    backgroundColor: '#0E1322',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBoxChecked: {
    backgroundColor: '#8B5CF6',
    borderColor: '#C084FC',
  },
  termsText: {
    flex: 1,
    fontSize: 12.5,
    color: '#94A3B8',
    lineHeight: 17,
  },
  termsAccent: {
    color: '#C084FC',
    fontWeight: '600',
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
  infoBox: {
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.32)',
  },
  infoText: {
    color: '#E9D5FF',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  submitBtn: {
    marginTop: 2,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  dividerText: {
    fontSize: 12.5,
    color: '#64748B',
    marginHorizontal: 14,
  },
  socialButtonsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  socialHalfBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0E1322',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    height: 50,
    borderRadius: 14,
    gap: 10,
  },
  socialHalfBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  loginLinkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 22,
  },
  loginLinkMuted: {
    fontSize: 13.5,
    color: '#94A3B8',
  },
  loginLinkAccent: {
    fontSize: 13.5,
    color: '#C084FC',
    fontWeight: '700',
  },
});
