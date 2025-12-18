import {
  RefreshControl,
  FlatList,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import React, { useState } from "react";
import ScreenWrapper from "@/components/ScreenWrapper";
import Typo from "@/components/Typo";
import { colors, radius, spacing } from "@/constants/theme";
import { useAuth } from "@/context/authContext";
import Button from "@/components/Button";
import * as Icons from "phosphor-react-native";
import { useRouter, useFocusEffect } from "expo-router";
import ConversationItem from "@/components/ConversationItem";
import Loading from "@/components/Loading";
import { ConversationProps } from "@/types";
import { useConversationVisibility } from "@/context/conversationVisibilityContext";
import { useQuery } from "@tanstack/react-query";
import { fetchConversations } from "@/lib/reactQuery/socketFetchers";
import { queryKeys } from "@/lib/reactQuery/queryKeys";

const Home = () => {
  const { user: currentUser } = useAuth();
  const router = useRouter();

  const [selectedTab, setSelectedTab] = useState(0); // 0 = Direct, 1 = Groups
  const [searchQuery, setSearchQuery] = useState("");

  const { archivedIds, deletedIds, archiveConversation, deleteConversation } =
    useConversationVisibility();

  const {
    data: conversations = [],
    isFetching,
    refetch,
  } = useQuery({
    queryKey: currentUser?.id
      ? queryKeys.conversations(currentUser.id as string)
      : ["conversations", "no-user"],
    queryFn: fetchConversations,
    enabled: !!currentUser?.id,
  });

  useFocusEffect(
    React.useCallback(() => {
      return () => setSearchQuery("");
    }, [])
  );

  const archivedConversationIds = new Set(
    conversations
      .filter(
        (item: ConversationProps) =>
          archivedIds.includes(item._id) && !deletedIds.includes(item._id)
      )
      .map((item) => item._id)
  );
  const archivedCount = archivedConversationIds.size;

  const visibleConversations = conversations.filter(
    (item: ConversationProps) =>
      !deletedIds.includes(item._id) && !archivedConversationIds.has(item._id)
  );
  const filterConversation = (item: ConversationProps) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();

    return (
      item.name?.toLowerCase().includes(q) ||
      item.lastMessage?.content?.toLowerCase().includes(q) ||
      item.participants
        .map((p) => p.name.toLowerCase())
        .join(" ")
        .includes(q)
    );
  };

  const directConversations = visibleConversations
    .filter((i) => i.type === "direct")
    .filter(filterConversation)
    .sort((a, b) => {
      const aDate = a?.lastMessage?.createdAt || a.createdAt;
      const bDate = b?.lastMessage?.createdAt || b.createdAt;
      return new Date(bDate).getTime() - new Date(aDate).getTime();
    });

  const groupConversations = visibleConversations
    .filter((i) => i.type === "group")
    .filter(filterConversation)
    .sort((a, b) => {
      const aDate = a?.lastMessage?.createdAt || a.createdAt;
      const bDate = b?.lastMessage?.createdAt || b.createdAt;
      return new Date(bDate).getTime() - new Date(aDate).getTime();
    });

  const currentList =
    selectedTab === 0 ? directConversations : groupConversations;

  return (
    <ScreenWrapper>
      <View style={styles.container}>
        <View style={styles.header}>
          <View>
            <Typo size={18} fontWeight="700">
              {currentUser?.name || "User"}
            </Typo>
            <Typo size={13} color={colors.textSecondary}>
              Chats
            </Typo>
          </View>

          <TouchableOpacity
            style={styles.settingIcon}
            onPress={() => router.push("/(main)/profileModal")}
          >
            <Icons.GearSix
              color={colors.iconInactive}
              weight="fill"
              size={20}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.searchContainer}>
          <Icons.MagnifyingGlass size={18} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search"
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <View style={styles.tabsRow}>
          <TouchableOpacity
            onPress={() => setSelectedTab(0)}
            style={styles.tabWrapper}
          >
            <Typo
              size={14}
              fontWeight={selectedTab === 0 ? "700" : "400"}
              color={selectedTab === 0 ? colors.text : colors.textSecondary}
            >
              Direct
            </Typo>
            {selectedTab === 0 && <View style={styles.tabUnderline} />}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSelectedTab(1)}
            style={styles.tabWrapper}
          >
            <Typo
              size={14}
              fontWeight={selectedTab === 1 ? "700" : "400"}
              color={selectedTab === 1 ? colors.text : colors.textSecondary}
            >
              Groups
            </Typo>
            {selectedTab === 1 && <View style={styles.tabUnderline} />}
          </TouchableOpacity>
        </View>

        {archivedCount > 0 && (
          <TouchableOpacity
            style={styles.archivedRow}
            onPress={() => router.push("/(main)/archived")}
          >
            <View style={styles.archivedLeft}>
              <Icons.Archive
                size={18}
                color={colors.iconInactive}
                weight="fill"
              />
              <Typo
                size={14}
                color={colors.textSecondary}
                style={{ marginLeft: spacing.sm }}
              >
                Archived
              </Typo>
            </View>

            <Typo size={13} color={colors.textMuted}>
              {archivedCount}
            </Typo>
          </TouchableOpacity>
        )}

        <FlatList
          data={currentList}
          keyExtractor={(item) => item._id}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isFetching}
              onRefresh={() => refetch()}
            />
          }
          contentContainerStyle={{
            paddingBottom: 80,
            paddingTop: spacing.sm,
          }}
          renderItem={({ item, index }) => (
            <ConversationItem
              key={item._id}
              item={item}
              router={router}
              showDivider={index !== currentList.length - 1}
              onArchive={archiveConversation}
              onDelete={deleteConversation}
              isArchived={archivedIds.includes(item._id)}
            />
          )}
          ListEmptyComponent={
            !isFetching ? (
              <Typo
                style={{ textAlign: "center", marginTop: spacing.xl }}
                color={colors.textSecondary}
              >
                No conversations yet
              </Typo>
            ) : null
          }
          ListFooterComponent={isFetching ? <Loading /> : null}
        />
        <Button
          style={styles.floatingButton}
          onPress={() =>
            router.push({
              pathname: "/(main)/newConversationModal",
              params: { isGroup: selectedTab },
            })
          }
        >
          <Icons.ChatCenteredText
            color={colors.white}
            weight="fill"
            size={22}
          />
        </Button>
      </View>
    </ScreenWrapper>
  );
};

export default Home;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },

  settingIcon: {
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.backgroundSecondary,
  },

  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.backgroundSecondary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    marginHorizontal: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },

  searchInput: {
    flex: 1,
    marginLeft: spacing.sm,
    color: colors.text,
    fontSize: 15,
  },

  tabsRow: {
    flexDirection: "row",
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },

  tabWrapper: {
    marginRight: spacing.xl,
    paddingVertical: spacing.sm,
  },

  tabUnderline: {
    marginTop: 2,
    height: 2,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },

  archivedRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.backgroundSecondary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },

  archivedLeft: {
    flexDirection: "row",
    alignItems: "center",
  },

  floatingButton: {
    position: "absolute",
    bottom: 24,
    right: 24,
    height: 56,
    width: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
  },
});
