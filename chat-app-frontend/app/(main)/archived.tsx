import { Alert, ScrollView, StyleSheet, View } from "react-native";
import React from "react";
import ScreenWrapper from "@/components/ScreenWrapper";
import Typo from "@/components/Typo";
import { colors, spacing } from "@/constants/theme";
import { useRouter } from "expo-router";
import ConversationItem from "@/components/ConversationItem";
import Loading from "@/components/Loading";
import { ConversationProps } from "@/types";
import { useConversationVisibility } from "@/context/conversationVisibilityContext";
import BackButton from "@/components/BackButton";
import { useQuery } from "@tanstack/react-query";
import { fetchConversations } from "@/lib/reactQuery/socketFetchers";

const Archived = () => {
  const router = useRouter();

  const { archivedIds, deletedIds, unarchiveConversation, deleteConversation } =
    useConversationVisibility();

  const { data: conversations = [], isFetching } = useQuery({
    queryKey: ["conversations"],
    queryFn: fetchConversations,
  });

  const archivedConversations = conversations
    .filter(
      (item) => archivedIds.includes(item._id) && !deletedIds.includes(item._id)
    )
    .sort((a: ConversationProps, b: ConversationProps) => {
      const aDate = a?.lastMessage?.createdAt || a.createdAt;
      const bDate = b?.lastMessage?.createdAt || b.createdAt;
      return new Date(bDate).getTime() - new Date(aDate).getTime();
    });

  const handleUnarchive = (id: string) => {
    unarchiveConversation(id);
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      "Delete conversation",
      "Are you sure you want to permanently delete this archived chat for you? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteConversation(id),
        },
      ]
    );
  };

  return (
    <ScreenWrapper>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <BackButton />
          <Typo
            size={20}
            fontWeight="700"
            color={colors.text}
            style={{ marginLeft: spacing.sm }}
          >
            Archived chats
          </Typo>
        </View>

        {/* Content */}
        <View style={styles.content}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.conversationList}>
              {archivedConversations.map(
                (item: ConversationProps, index: number) => (
                  <ConversationItem
                    key={item._id}
                    item={item}
                    router={router}
                    showDivider={archivedConversations.length !== index + 1}
                    onArchive={handleUnarchive}
                    onDelete={handleDelete}
                    isArchived
                  />
                )
              )}
            </View>

            {!isFetching && archivedConversations.length === 0 && (
              <Typo
                style={{ textAlign: "center", marginTop: spacing.xl }}
                color={colors.textSecondary}
              >
                You do not have any archived chats
              </Typo>
            )}

            {isFetching && <Loading />}
          </ScrollView>
        </View>
      </View>
    </ScreenWrapper>
  );
};

export default Archived;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },

  content: {
    flex: 1,
  },

  scrollContent: {
    paddingBottom: spacing.xl,
  },

  conversationList: {
    backgroundColor: colors.backgroundSecondary,
  },
});
