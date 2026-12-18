import { ApiError } from "../api/api-error.ts";
import type { User, UserLoginResponse } from "../types/user";

export type SessionState =
  | { status: "loading" }
  | { status: "signedOut" }
  | { status: "signedIn"; user: User }
  | { status: "unreachable"; message: string };

export type SessionDeps = {
  tokenStorage: {
    getToken: () => Promise<string | null>;
    saveToken: (token: string) => Promise<void>;
    clearToken: () => Promise<void>;
    getRefreshToken?: () => Promise<string | null>;
    saveRefreshToken?: (token: string) => Promise<void>;
    clearRefreshToken?: () => Promise<void>;
    clearAll?: () => Promise<void>;
  };
  authApi: {
    login: (username: string, password: string) => Promise<UserLoginResponse>;
    register: (username: string, password: string, email?: string) => Promise<unknown>;
    refresh?: (refreshToken: string) => Promise<{ token: string; refresh_token: string }>;
  };
  usersApi: {
    getMe: () => Promise<User>;
  };
};

export function createSessionService(deps: SessionDeps) {
  let inFlightRefresh: Promise<string | null> | null = null;

  async function clearStoredTokens(): Promise<void> {
    if (deps.tokenStorage.clearAll) {
      await deps.tokenStorage.clearAll();
      return;
    }
    await deps.tokenStorage.clearToken();
    if (deps.tokenStorage.clearRefreshToken) {
      await deps.tokenStorage.clearRefreshToken();
    }
  }

  function refresh(): Promise<string | null> {
    if (!deps.tokenStorage.getRefreshToken || !deps.authApi.refresh) {
      return Promise.resolve(null);
    }
    if (!inFlightRefresh) {
      inFlightRefresh = (async () => {
        const refreshToken = await deps.tokenStorage.getRefreshToken!();
        if (!refreshToken) return null;
        try {
          const res = await deps.authApi.refresh!(refreshToken);
          await deps.tokenStorage.saveToken(res.token);
          if (res.refresh_token && deps.tokenStorage.saveRefreshToken) {
            await deps.tokenStorage.saveRefreshToken(res.refresh_token);
          }
          return res.token;
        } catch {
          return null;
        }
      })().finally(() => {
        inFlightRefresh = null;
      });
    }
    return inFlightRefresh;
  }

  async function restore(): Promise<SessionState> {
    const token = await deps.tokenStorage.getToken();
    if (token === null) return { status: "signedOut" };

    try {
      const user = await deps.usersApi.getMe();
      return { status: "signedIn", user };
    } catch (err) {
      if (err instanceof ApiError && err.info.kind === "unauthorized") {
        const refreshed = await refresh();
        if (refreshed) {
          try {
            const user = await deps.usersApi.getMe();
            return { status: "signedIn", user };
          } catch (retryErr) {
            if (retryErr instanceof ApiError && retryErr.info.kind === "unauthorized") {
              await clearStoredTokens();
              return { status: "signedOut" };
            }
            const message =
              retryErr instanceof ApiError ? retryErr.message : "Beklenmeyen bir hata oluştu.";
            return { status: "unreachable", message };
          }
        }
        await clearStoredTokens();
        return { status: "signedOut" };
      }
      const message =
        err instanceof ApiError ? err.message : "Beklenmeyen bir hata oluştu.";
      return { status: "unreachable", message };
    }
  }

  // Token'ı güvenli depoya yazar, durumda yalnızca kullanıcıyı tutar.
  async function completeSignIn(
    token: string,
    user: User,
    refreshToken?: string
  ): Promise<SessionState> {
    await deps.tokenStorage.saveToken(token);
    if (refreshToken && deps.tokenStorage.saveRefreshToken) {
      await deps.tokenStorage.saveRefreshToken(refreshToken);
    }
    return { status: "signedIn", user };
  }

  async function signIn(username: string, password: string): Promise<SessionState> {
    const { token, refresh_token, ...user } = await deps.authApi.login(username, password);
    return completeSignIn(token, user, refresh_token);
  }

  async function register(
    username: string,
    password: string,
    email?: string
  ): Promise<SessionState> {
    await deps.authApi.register(username, password, email);
    return signIn(username, password);
  }

  async function signOut(): Promise<SessionState> {
    await clearStoredTokens();
    return { status: "signedOut" };
  }

  return { restore, refresh, completeSignIn, signIn, register, signOut };
}
