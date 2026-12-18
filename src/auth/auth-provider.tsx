import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { User } from "@/types/user";
import { authApi } from "@/api/auth";
import { setRefreshSessionHandler, setUnauthorizedHandler } from "@/api/client";
import { usersApi } from "@/api/users";
import { USER_QUERY_KEY } from "@/hooks/use-user";
import { resetPersistedAIChatState } from "@/lib/ai-chat-state";
import { clearWorkoutDraft } from "@/lib/workout-draft-storage";

import { createSessionService, type SessionState } from "./create-session-service";
import { tokenStorage } from "./token-storage";

const service = createSessionService({ tokenStorage, authApi, usersApi });

export function refreshAccessToken(): Promise<string | null> {
  return service.refresh();
}

type CompleteSignInOptions = {
  showVerifiedWelcome?: boolean;
  refreshToken?: string;
};

type AuthContextValue = {
  state: SessionState;
  showVerifiedWelcome: boolean;
  clearVerifiedWelcome: () => void;
  updateSessionUser: (user: User) => void;
  signIn: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string, email?: string) => Promise<void>;
  signOut: () => Promise<void>;
  completeSignIn: (token: string, user: User, options?: CompleteSignInOptions) => Promise<void>;
  retry: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<SessionState>({ status: "loading" });
  const [showVerifiedWelcome, setShowVerifiedWelcome] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // Açılışta (ve "tekrar dene"de) oturumu geri yükle
  useEffect(() => {
    let cancelled = false;
    service.restore().then((next) => {
      if (cancelled) return;
      if (next.status === "signedIn") {
        queryClient.setQueryData(USER_QUERY_KEY, next.user);
      }
      setState(next);
    });
    return () => {
      cancelled = true;
    };
  }, [attempt, queryClient]);

  // Tüm API istekleri için tekil refresh token yenileyici ve 401 çıkış işleyicisi
  useEffect(() => {
    setRefreshSessionHandler(() => service.refresh());
    setUnauthorizedHandler(() => {
      const currentUserId = queryClient.getQueryData<User>(USER_QUERY_KEY)?.id ?? null;
      service.signOut().then((next) => {
        queryClient.clear();
        resetPersistedAIChatState(null);
        void clearWorkoutDraft(currentUserId);
        setShowVerifiedWelcome(false);
        setState(next);
      });
    });
    return () => {
      setRefreshSessionHandler(null);
      setUnauthorizedHandler(() => {});
    };
  }, [queryClient]);

  const applySignedInState = (next: SessionState) => {
    queryClient.clear();
    resetPersistedAIChatState(next.status === "signedIn" ? next.user.id : null);
    if (next.status === "signedIn") {
      queryClient.setQueryData(USER_QUERY_KEY, next.user);
    }
    setState(next);
  };

  const clearVerifiedWelcome = useCallback(() => {
    setShowVerifiedWelcome(false);
  }, []);

  const updateSessionUser = useCallback(
    (user: User) => {
      queryClient.setQueryData(USER_QUERY_KEY, user);
      setState((prev) => (prev.status === "signedIn" ? { status: "signedIn", user } : prev));
    },
    [queryClient],
  );

  const value: AuthContextValue = {
    state,
    showVerifiedWelcome,
    clearVerifiedWelcome,
    updateSessionUser,
    signIn: async (username, password) => {
      setShowVerifiedWelcome(false);
      applySignedInState(await service.signIn(username, password));
    },
    register: async (username, password, email) => {
      setShowVerifiedWelcome(false);
      applySignedInState(await service.register(username, password, email));
    },
    completeSignIn: async (token, user, options) => {
      setShowVerifiedWelcome(Boolean(options?.showVerifiedWelcome));
      applySignedInState(await service.completeSignIn(token, user, options?.refreshToken));
    },
    signOut: async () => {
      const currentUserId = queryClient.getQueryData<User>(USER_QUERY_KEY)?.id ?? null;
      const next = await service.signOut();
      queryClient.clear();
      resetPersistedAIChatState(null);
      void clearWorkoutDraft(currentUserId);
      setShowVerifiedWelcome(false);
      setState(next);
    },
    retry: () => {
      setState({ status: "loading" });
      setAttempt((n) => n + 1);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (ctx === null) throw new Error("useAuth, AuthProvider içinde kullanılmalı.");
  return ctx;
}
