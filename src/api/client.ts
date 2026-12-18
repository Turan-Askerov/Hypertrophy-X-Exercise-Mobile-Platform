import { tokenStorage } from "../auth/token-storage";
import { API_BASE_URL } from "../config/env";
import { createApiClient } from "./api-client";

let unauthorizedHandler: () => void = () => {};
let refreshSessionHandler: (() => Promise<string | null>) | null = null;
let inFlightClientRefresh: Promise<string | null> | null = null;

export function setUnauthorizedHandler(handler: () => void) {
  unauthorizedHandler = handler;
}

export function setRefreshSessionHandler(handler: (() => Promise<string | null>) | null) {
  refreshSessionHandler = handler;
}

export function refreshAccessToken(): Promise<string | null> {
  if (!refreshSessionHandler) {
    return Promise.resolve(null);
  }
  if (!inFlightClientRefresh) {
    inFlightClientRefresh = Promise.resolve()
      .then(() => refreshSessionHandler!())
      .catch(() => null)
      .finally(() => {
        inFlightClientRefresh = null;
      });
  }
  return inFlightClientRefresh;
}

export const api = createApiClient({
  baseUrl: API_BASE_URL,
  fetchImpl: (input, init) => fetch(input, init),
  getToken: () => tokenStorage.getToken(),
  refreshSession: refreshAccessToken,
  onUnauthorized: () => unauthorizedHandler(),
});
