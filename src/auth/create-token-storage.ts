export type StorageAdapter = {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string) => Promise<void>;
  remove: (key: string) => Promise<void>;
};

export function createTokenStorage(
  adapter: StorageAdapter,
  key = "hx_token",
  refreshKey = "auth_refresh_token"
) {
  // undefined = henüz okunmadı, null = token yok
  let cached: string | null | undefined;
  let cachedRefresh: string | null | undefined;

  async function getToken(): Promise<string | null> {
    if (cached !== undefined) return cached;
    try {
      cached = await adapter.get(key);
    } catch {
      return null;
    }
    return cached;
  }

  async function saveToken(token: string): Promise<void> {
    if (token.trim() === "") {
      throw new Error("Boş token kaydedilemez.");
    }
    await adapter.set(key, token);
    cached = token;
  }

  async function clearToken(): Promise<void> {
    cached = null;
    try {
      await adapter.remove(key);
    } catch {
      // silme başarısız olsa da bu oturumda token artık kullanılmaz
    }
  }

  async function getRefreshToken(): Promise<string | null> {
    if (cachedRefresh !== undefined) return cachedRefresh;
    try {
      cachedRefresh = await adapter.get(refreshKey);
    } catch {
      return null;
    }
    return cachedRefresh;
  }

  async function saveRefreshToken(token: string): Promise<void> {
    if (token.trim() === "") {
      throw new Error("Boş refresh token kaydedilemez.");
    }
    await adapter.set(refreshKey, token);
    cachedRefresh = token;
  }

  async function clearRefreshToken(): Promise<void> {
    cachedRefresh = null;
    try {
      await adapter.remove(refreshKey);
    } catch {
      // silme başarısız olsa da bu oturumda token artık kullanılmaz
    }
  }

  async function clearAll(): Promise<void> {
    await Promise.all([clearToken(), clearRefreshToken()]);
  }

  return {
    getToken,
    saveToken,
    clearToken,
    getRefreshToken,
    saveRefreshToken,
    clearRefreshToken,
    clearAll,
  };
}
