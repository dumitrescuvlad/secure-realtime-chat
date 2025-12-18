import { login, logout, register } from "@/services/authService";
import { AuthContextProps, DecodedTokenProps, UserProps } from "@/types";
import { useRouter } from "expo-router";
import React, {
  createContext,
  ReactNode,
  useCallback,
  useEffect,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { jwtDecode } from "jwt-decode";
import { connectSocket, disconnectSocket } from "@/sockets/socket";
import {
  getRefreshToken,
  setRefreshToken,
} from "@/services/refreshTokenStorage";
import {
  clearSessionTokens,
  refreshAccessToken,
} from "@/services/sessionService";

export const AuthContext = createContext<AuthContextProps>({
  token: null,
  user: null,
  signIn: async () => {},
  signUp: async () => {},
  signOut: async () => {},
  updateToken: async () => {},
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProps | null>(null);
  const router = useRouter();

  const gotoHomePage = useCallback(() => {
    setTimeout(() => {
      router.replace("/(main)/home");
    }, 1500);
  }, [router]);

  const gotoWelcomePage = useCallback(() => {
    setTimeout(() => {
      router.replace("/(auth)/welcome");
    }, 1500);
  }, [router]);

  const updateToken = useCallback(async (newToken: string) => {
    if (typeof newToken !== "string" || newToken.length === 0) return;

    setToken(newToken);
    await AsyncStorage.setItem("token", newToken);

    const decoded = jwtDecode<DecodedTokenProps>(newToken);
    setUser(decoded.user);
  }, []);

  const loadToken = useCallback(async () => {
    const storedToken = await AsyncStorage.getItem("token");
    const storedRefresh = await getRefreshToken();

    if (!storedToken && !storedRefresh) {
      gotoWelcomePage();
      return;
    }

    // If we have an access token, validate it -> If expired, try refresh
    if (storedToken) {
      try {
        const decoded = jwtDecode<DecodedTokenProps>(storedToken);
        const isExpired = decoded.exp ? decoded.exp < Date.now() / 1000 : true;

        if (!isExpired) {
          setToken(storedToken);
          setUser(decoded.user);

          try {
            await connectSocket();
            gotoHomePage();
            return;
          } catch {
            // If socket fails, attempt refresh once before logging out
          }
        }
      } catch {
        // If token decoding fails, attempt refresh once below
      }
    }

    // Attempt silent refresh if refresh token exists
    if (storedRefresh) {
      const nextAccessToken = await refreshAccessToken();
      if (nextAccessToken) {
        await updateToken(nextAccessToken);

        try {
          await connectSocket();
          gotoHomePage();
          return;
        } catch {
          await clearSessionTokens();
          setToken(null);
          setUser(null);
          gotoWelcomePage();
          return;
        }
      }
    }

    await clearSessionTokens();
    setToken(null);
    setUser(null);
    gotoWelcomePage();
  }, [gotoHomePage, gotoWelcomePage, updateToken]);

  useEffect(() => {
    // Load session tokens on app start
    void loadToken();
  }, [loadToken]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      try {
        const response = await login(email, password);

        await setRefreshToken(response.refreshToken);
        await updateToken(response.accessToken);

        await connectSocket();
        router.replace("/(main)/home");
      } catch {
        await clearSessionTokens();
        setToken(null);
        setUser(null);
        throw new Error("An error occurred during login.");
      }
    },
    [router, updateToken]
  );

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      name: string,
      avatar?: string | null
    ) => {
      try {
        const response = await register(email, password, name, avatar);

        await setRefreshToken(response.refreshToken);
        await updateToken(response.accessToken);

        await connectSocket();
        router.replace("/(main)/home");
      } catch {
        await clearSessionTokens();
        setToken(null);
        setUser(null);
        throw new Error("An error occurred during registration.");
      }
    },
    [router, updateToken]
  );

  const signOut = useCallback(async () => {
    // Revoke refresh token server-side then clear locally
    const rt = await getRefreshToken();
    if (rt) {
      await logout(rt);
    }

    setToken(null);
    setUser(null);

    await clearSessionTokens();
    disconnectSocket();

    router.replace("/(auth)/welcome");
  }, [router]);

  return (
    <AuthContext.Provider
      value={{ token, user, signIn, signUp, signOut, updateToken }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => React.useContext(AuthContext);
