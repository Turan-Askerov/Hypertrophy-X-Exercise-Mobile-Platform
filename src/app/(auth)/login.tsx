import { Link } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type TextInputInstance,
} from 'react-native';

import { useAuth } from '@/auth/auth-provider';
import {
  AuthActionButton,
  AuthBrandHeader,
  LockFieldIcon,
  UserFieldIcon,
} from '@/components/auth/auth-brand';
import { FormScreen } from '@/components/ui/form-screen';
import { TextField } from '@/components/ui/text-field';
import { authFailureFrom, formatWait } from '@/lib/auth-error';
import { validateLoginPassword, validateLoginUsername } from '@/lib/validators';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const passwordRef = useRef<TextInputInstance>(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  async function handleSubmit() {
    if (busy || cooldown > 0) return;

    const uError = validateLoginUsername(username);
    const pError = validateLoginPassword(password);
    setUsernameError(uError);
    setPasswordError(pError);
    setFormError(null);
    if (uError !== null || pError !== null) return;

    setBusy(true);
    try {
      await signIn(username, password);
    } catch (err) {
      const failure = authFailureFrom(err);
      setFormError(failure.message);
      setCooldown(failure.cooldownSeconds);
      setBusy(false);
    }
  }

  const isReady = username.trim().length > 0 && password.length > 0 && cooldown === 0;

  return (
    <FormScreen
      headerElement={
        <AuthBrandHeader
          titleStart=""
          titleAccent="Hoş Geldiniz"
          subtitle="Bilimsel hipertrofi takibine ve akıllı antrenman planına devam et."
        />
      }
    >
      <TextField
        label="Kullanıcı Adı"
        value={username}
        onChangeText={(text) => {
          setUsername(text);
          setUsernameError(null);
        }}
        error={usernameError}
        leftIcon={(active) => <UserFieldIcon active={active} />}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        returnKeyType="next"
        placeholder="Kullanıcı Adı"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />

      <TextField
        label="Şifre"
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          setPasswordError(null);
        }}
        error={passwordError}
        leftIcon={(active) => <LockFieldIcon active={active} />}
        inputRef={passwordRef}
        passwordToggle
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
        returnKeyType="done"
        placeholder="Şifre"
        onSubmitEditing={handleSubmit}
      />

      <View style={styles.forgotRow}>
        <Link href="/forgot-password" style={styles.forgotLink}>
          Şifremi unuttum?
        </Link>
      </View>

      {formError !== null && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{formError}</Text>
        </View>
      )}

      <AuthActionButton
        title={cooldown > 0 ? `Tekrar denemek için ${formatWait(cooldown)}` : 'Giriş Yap'}
        onPress={handleSubmit}
        loading={busy}
        disabled={cooldown > 0}
        ready={isReady}
        style={styles.loginBtn}
      />

      <View style={styles.footerRow}>
        <Text style={styles.footerMuted}>Henüz hesabın yok mu? </Text>
        <Link href="/register" style={styles.footerAccent}>
          Hesap Oluştur
        </Link>
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  forgotRow: {
    alignItems: 'flex-end',
    marginTop: -4,
    marginBottom: 16,
  },
  forgotLink: {
    fontSize: 13,
    fontWeight: '600',
    color: '#C084FC',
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
  loginBtn: {
    marginTop: 2,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 26,
  },
  footerMuted: {
    fontSize: 13.5,
    color: '#94A3B8',
  },
  footerAccent: {
    fontSize: 13.5,
    color: '#C084FC',
    fontWeight: '700',
  },
});
