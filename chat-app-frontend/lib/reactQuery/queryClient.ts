import { QueryClient } from "@tanstack/react-query";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import AsyncStorage from "@react-native-async-storage/async-storage";

// This file centralizes QueryClient creation.
// Persistence configuration is exported separately for explicit wiring.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      gcTime: 5 * 60 * 1000,
      refetchOnMount: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      retry: 1,
    },
    mutations: {
      retry: 1,
    },
  },
});

// AsyncStorage-based persister for React Native.
// This persists only TanStack Query server-state.
export const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: "CHAT_APP_QUERY_CACHE",
});
