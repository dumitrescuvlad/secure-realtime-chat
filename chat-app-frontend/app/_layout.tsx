import "@/services/httpInterceptors";

import React from "react";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AuthProvider } from "@/context/authContext";
import { ConversationVisibilityProvider } from "@/context/conversationVisibilityContext";
import SocketQuerySync from "@/lib/reactQuery/SocketQuerySync";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { queryClient, queryPersister } from "@/lib/reactQuery/queryClient";

const StackLayout = () => {
  return (
    <Stack>
      <Stack.Screen name="(main)/home" options={{ headerShown: false }} />
      <Stack.Screen
        name="(main)/conversation"
        options={{ headerShown: false }}
      />
      <Stack.Screen name="(main)/archived" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)/welcome" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)/register" options={{ headerShown: false }} />
      <Stack.Screen
        name="(main)/profileModal"
        options={{ presentation: "modal", headerShown: false }}
      />
      <Stack.Screen
        name="(main)/newConversationModal"
        options={{ presentation: "modal", headerShown: false }}
      />
    </Stack>
  );
};

const RootLayout = () => {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={{
          persister: queryPersister,
          maxAge: 24 * 60 * 60 * 1000, // 24 hours
        }}
      >
        <AuthProvider>
          <ConversationVisibilityProvider>
            {/* Keeps TanStack Query cache in sync with Socket.io real-time events */}
            <SocketQuerySync />
            <StackLayout />
          </ConversationVisibilityProvider>
        </AuthProvider>
      </PersistQueryClientProvider>
    </GestureHandlerRootView>
  );
};

export default RootLayout;
