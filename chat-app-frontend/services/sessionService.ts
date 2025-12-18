import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "@/constants";
import {
  getRefreshToken,
  removeRefreshToken,
  setRefreshToken,
} from "@/services/refreshTokenStorage";

type RefreshResponse = {
  success: boolean;
  accessToken: string;
  refreshToken: string;
};

export async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return null;

  try {
    const res = await axios.post<RefreshResponse>(`${API_URL}/auth/refresh`, {
      refreshToken,
    });

    if (!res.data?.success || !res.data.accessToken || !res.data.refreshToken) {
      return null;
    }

    await AsyncStorage.setItem("token", res.data.accessToken);
    await setRefreshToken(res.data.refreshToken);

    return res.data.accessToken;
  } catch {
    // If refresh fails, clear refresh token to avoid infinite retry loops
    await removeRefreshToken();
    return null;
  }
}

export async function clearSessionTokens(): Promise<void> {
  await AsyncStorage.removeItem("token");
  await removeRefreshToken();
}
