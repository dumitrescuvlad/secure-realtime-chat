import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  refreshAccessToken,
  clearSessionTokens,
} from "@/services/sessionService";

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

let refreshPromise: Promise<string | null> | null = null;

async function getAccessToken(): Promise<string | null> {
  return AsyncStorage.getItem("token");
}

async function ensureSingleRefresh(): Promise<string | null> {
  // This ensures only one refresh request is in-flight at a time
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

axios.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const status = error.response?.status;
    const originalRequest = error.config as RetriableRequestConfig | undefined;

    // Only handle HTTP 401 once per request to avoid infinite loops
    if (status !== 401 || !originalRequest || originalRequest._retry) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    const nextAccessToken = await ensureSingleRefresh();
    if (!nextAccessToken) {
      // Refresh failed: clear tokens defensively to avoid repeated 401 loops.
      await clearSessionTokens();
      return Promise.reject(error);
    }

    // Attach the new access token and retry once
    originalRequest.headers = originalRequest.headers ?? {};
    originalRequest.headers.Authorization = `Bearer ${nextAccessToken}`;

    return axios(originalRequest);
  }
);

// This keeps existing calls working without requiring per-request header wiring.
axios.interceptors.request.use(async (config: RetriableRequestConfig) => {
  const token = await getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    if (!config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});
