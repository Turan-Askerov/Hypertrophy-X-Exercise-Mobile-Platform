import assert from "node:assert/strict";
import { createApiClient, type ApiCallOptions } from "../src/api/api-client.ts";
import { ApiError } from "../src/api/api-error.ts";
import { createAuthApi, type ApiCaller } from "../src/api/create-auth-api.ts";
import { createSessionService } from "../src/auth/create-session-service.ts";
import { createTokenStorage, type StorageAdapter } from "../src/auth/create-token-storage.ts";
import type { User } from "../src/types/user.ts";
import { sampleUser, userLogin } from "./fixtures.ts";

function memoryAdapter(initial?: Record<string, string>) {
  const data = new Map<string, string>(Object.entries(initial ?? {}));
  const adapter: StorageAdapter = {
    get: async (key) => data.get(key) ?? null,
    set: async (key, value) => {
      data.set(key, value);
    },
    remove: async (key) => {
      data.delete(key);
    },
  };
  return { adapter, data };
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status });
}

// 1. tokenStorage refresh token & clearAll
{
  const mem = memoryAdapter();
  const storage = createTokenStorage(mem.adapter);
  assert.equal(await storage.getRefreshToken(), null);
  await storage.saveToken("access-1");
  await storage.saveRefreshToken("refresh-1");
  assert.equal(mem.data.get("hx_token"), "access-1");
  assert.equal(mem.data.get("auth_refresh_token"), "refresh-1");
  assert.equal(await storage.getRefreshToken(), "refresh-1");

  await assert.rejects(storage.saveRefreshToken("   "), /Boş refresh token/);

  await storage.clearAll();
  assert.equal(await storage.getToken(), null);
  assert.equal(await storage.getRefreshToken(), null);
  assert.equal(mem.data.size, 0);
}

// 2. createAuthApi.refresh POST /api/auth/refresh with auth: false
{
  const calls: { path: string; options?: ApiCallOptions }[] = [];
  const fakeCaller: ApiCaller = {
    call: async (path, options) => {
      calls.push({ path, options });
      return { token: "new-access", refresh_token: "new-refresh" } as never;
    },
  };
  const res = await createAuthApi(fakeCaller).refresh("old-refresh");
  assert.deepEqual(res, { token: "new-access", refresh_token: "new-refresh" });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, "/api/auth/refresh");
  assert.equal(calls[0].options?.method, "POST");
  assert.equal(calls[0].options?.auth, false);
  assert.deepEqual(calls[0].options?.body, { refresh_token: "old-refresh" });
}

// 3. Single-flight 401 refresh + retry on concurrent requests
{
  let currentToken = "expired-token";
  let refreshCalls = 0;
  let unauthorizedCalls = 0;
  const authHeadersSeen: string[] = [];

  const fetchImpl: typeof fetch = async (url, init) => {
    const auth = (init?.headers as Record<string, string>)?.Authorization ?? "";
    authHeadersSeen.push(`${url}:${auth}`);
    if (auth === "Bearer expired-token") {
      return json({ detail: "Token expired" }, 401);
    }
    if (auth === "Bearer fresh-token") {
      return json({ ok: true, path: String(url) }, 200);
    }
    return json({ detail: "Unexpected" }, 401);
  };

  const client = createApiClient({
    baseUrl: "http://x:8000",
    fetchImpl,
    getToken: () => currentToken,
    refreshSession: async () => {
      refreshCalls += 1;
      await new Promise((r) => setTimeout(r, 20));
      currentToken = "fresh-token";
      return "fresh-token";
    },
    onUnauthorized: () => {
      unauthorizedCalls += 1;
    },
  });

  const [r1, r2] = await Promise.all([
    client.call<{ ok: boolean; path: string }>("/api/a"),
    client.call<{ ok: boolean; path: string }>("/api/b"),
  ]);

  assert.equal(r1.ok, true);
  assert.equal(r2.ok, true);
  assert.equal(refreshCalls, 1); // coalesced single-flight!
  assert.equal(unauthorizedCalls, 0);
  assert.ok(authHeadersSeen.includes("http://x:8000/api/a:Bearer fresh-token"));
  assert.ok(authHeadersSeen.includes("http://x:8000/api/b:Bearer fresh-token"));
}

// 4. Refresh returns null -> onUnauthorized called & original 401 thrown
{
  let unauthorizedCalls = 0;
  const client = createApiClient({
    baseUrl: "http://x:8000",
    fetchImpl: async () => json({ detail: "Expired" }, 401),
    getToken: () => "expired-token",
    refreshSession: async () => null,
    onUnauthorized: () => {
      unauthorizedCalls += 1;
    },
  });

  await assert.rejects(client.call("/api/user"), (err: unknown) => {
    assert.ok(err instanceof ApiError);
    assert.equal(err.info.kind, "unauthorized");
    return true;
  });
  assert.equal(unauthorizedCalls, 1);
}

// 5. Refresh throws -> treated as failed refresh -> onUnauthorized called
{
  let unauthorizedCalls = 0;
  const client = createApiClient({
    baseUrl: "http://x:8000",
    fetchImpl: async () => json({ detail: "Expired" }, 401),
    getToken: () => "expired-token",
    refreshSession: async () => {
      throw new Error("network down");
    },
    onUnauthorized: () => {
      unauthorizedCalls += 1;
    },
  });

  await assert.rejects(client.call("/api/user"), ApiError);
  assert.equal(unauthorizedCalls, 1);
}

// 6. Retry fails with 500 -> do NOT call onUnauthorized
{
  let unauthorizedCalls = 0;
  let attempts = 0;
  const client = createApiClient({
    baseUrl: "http://x:8000",
    fetchImpl: async () => {
      attempts += 1;
      return attempts === 1
        ? json({ detail: "Expired" }, 401)
        : json({ detail: "Server boom" }, 500);
    },
    getToken: () => "expired-token",
    refreshSession: async () => "fresh-token",
    onUnauthorized: () => {
      unauthorizedCalls += 1;
    },
  });

  await assert.rejects(client.call("/api/user"), (err: unknown) => {
    assert.ok(err instanceof ApiError);
    assert.equal(err.info.kind, "server");
    return true;
  });
  assert.equal(unauthorizedCalls, 0);
}

// 7. SessionService signIn persists refresh_token, signOut clears both
{
  const mem = memoryAdapter();
  const storage = createTokenStorage(mem.adapter);
  const service = createSessionService({
    tokenStorage: storage,
    usersApi: { getMe: async () => sampleUser },
    authApi: {
      login: async () => ({ ...userLogin(), token: "acc-1", refresh_token: "ref-1" }),
      register: async () => ({ message: "ok" }),
      refresh: async () => ({ token: "acc-2", refresh_token: "ref-2" }),
    },
  });

  const signedIn = await service.signIn("ali", "pw");
  assert.equal(signedIn.status, "signedIn");
  if (signedIn.status === "signedIn") {
    assert.equal("token" in signedIn.user, false);
    assert.equal("refresh_token" in signedIn.user, false);
  }
  assert.equal(mem.data.get("hx_token"), "acc-1");
  assert.equal(mem.data.get("auth_refresh_token"), "ref-1");

  const signedOut = await service.signOut();
  assert.deepEqual(signedOut, { status: "signedOut" });
  assert.equal(mem.data.has("hx_token"), false);
  assert.equal(mem.data.has("auth_refresh_token"), false);
}

// 8. SessionService restore() refreshes when access token gets 401 and refresh token exists
{
  const mem = memoryAdapter({ hx_token: "old-acc", auth_refresh_token: "old-ref" });
  const storage = createTokenStorage(mem.adapter);
  let getMeCalls = 0;
  let refreshCalls = 0;

  const service = createSessionService({
    tokenStorage: storage,
    usersApi: {
      getMe: async (): Promise<User> => {
        getMeCalls += 1;
        if (getMeCalls === 1) {
          throw new ApiError({ kind: "unauthorized", message: "Expired", status: 401 });
        }
        return sampleUser;
      },
    },
    authApi: {
      login: async () => userLogin({}),
      register: async () => ({ message: "ok" }),
      refresh: async (rt) => {
        refreshCalls += 1;
        assert.equal(rt, "old-ref");
        return { token: "new-acc", refresh_token: "new-ref" };
      },
    },
  });

  const state = await service.restore();
  assert.deepEqual(state, { status: "signedIn", user: sampleUser });
  assert.equal(refreshCalls, 1);
  assert.equal(getMeCalls, 2);
  assert.equal(mem.data.get("hx_token"), "new-acc");
  assert.equal(mem.data.get("auth_refresh_token"), "new-ref");
}

// 9. SessionService restore() clears both tokens when refresh fails
{
  const mem = memoryAdapter({ hx_token: "old-acc", auth_refresh_token: "bad-ref" });
  const storage = createTokenStorage(mem.adapter);

  const service = createSessionService({
    tokenStorage: storage,
    usersApi: {
      getMe: async (): Promise<User> => {
        throw new ApiError({ kind: "unauthorized", message: "Expired", status: 401 });
      },
    },
    authApi: {
      login: async () => userLogin({}),
      register: async () => ({ message: "ok" }),
      refresh: async () => {
        throw new ApiError({ kind: "unauthorized", message: "Revoked", status: 401 });
      },
    },
  });

  const state = await service.restore();
  assert.deepEqual(state, { status: "signedOut" });
  assert.equal(mem.data.has("hx_token"), false);
  assert.equal(mem.data.has("auth_refresh_token"), false);
}

console.log("session-refresh testleri geçti ✅");
