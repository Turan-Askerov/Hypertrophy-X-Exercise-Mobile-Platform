import { Platform } from 'react-native';
import Constants from 'expo-constants';

const PLACEHOLDER_MARKER = 'BURAYA-CLOUD-RUN-URL';

function isDevRuntime(): boolean {
  return typeof __DEV__ === 'undefined' ? true : __DEV__;
}

function isLocalUrl(url: string): boolean {
  return url.includes('localhost') || url.includes('127.0.0.1');
}

function isValidRemoteUrl(url: string): boolean {
  return (
    url.length > 0 &&
    !url.includes(PLACEHOLDER_MARKER) &&
    (url.startsWith('https://') || (url.startsWith('http://') && !isLocalUrl(url)))
  );
}

export function normalizeBaseUrl(raw: string | undefined): string {
  const value = (raw ?? '').trim();
  const isDev = isDevRuntime();

  // 1. Web tarayıcısında açıkça bir HTTPS veya uzak HTTP adresi verilmişse onu kullan
  if (Platform.OS === 'web') {
    if (isValidRemoteUrl(value)) {
      return value.replace(/\/+$/, '');
    }
    if (!isDev) {
      console.warn(
        '[API Config] Üretim web derlemesinde geçerli bir EXPO_PUBLIC_API_URL tanımlı değil. Lütfen Cloud Run HTTPS adresini ayarlayın.'
      );
    }
    return 'http://localhost:8000';
  }

  // 2. Eğer açıkça bir genel tünel veya HTTPS adresi verilmişse (placeholder değilse) onu kullan
  if (isValidRemoteUrl(value)) {
    return value.replace(/\/+$/, '');
  }

  // 3. Üretim (non-dev) mobil derlemelerinde eksik / placeholder / localhost URL için açık uyarı ver
  if (!isDev) {
    console.warn(
      '[API Config] Üretim derlemesinde EXPO_PUBLIC_API_URL eksik, placeholder içeriyor veya localhost adresine işaret ediyor. ' +
        'Lütfen eas.json veya .env içinde geçerli bir HTTPS backend URL tanımlayın.'
    );
    if (value.startsWith('http://') || value.startsWith('https://')) {
      return value.replace(/\/+$/, '');
    }
    return 'http://localhost:8000';
  }

  // 4. Geliştirme modunda telefondaysa Expo'nun bağlandığı bilgisayar IP'sini otomatik algıla
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const ip = hostUri.split(':')[0];
    if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
      return `http://${ip}:8000`;
    }
  }

  if (value.startsWith('http://') || value.startsWith('https://')) {
    return value.replace(/\/+$/, '');
  }

  return 'http://localhost:8000';
}
