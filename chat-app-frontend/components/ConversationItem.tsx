import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { RectButton, Swipeable } from "react-native-gesture-handler";
import moment from "moment";
import * as Icons from "phosphor-react-native";

import Avatar from "./Avatar";
import Typo from "./Typo";

import { colors, spacing, radius } from "@/constants/theme";
import { ConversationListItemProps } from "@/types";
import { useAuth } from "@/context/authContext";

const MAX_NAME_LENGTH = 24;

const getDisplayName = (name: string) => {
  if (!name) return "";
  return name.length > MAX_NAME_LENGTH
    ? name.slice(0, MAX_NAME_LENGTH - 1) + "…"
    : name;
};

const ConversationItem = ({
  item,
  showDivider,
  router,
  onArchive,
  onDelete,
  isArchived,
}: ConversationListItemProps) => {
  const { user: currentUser } = useAuth();

  const lastMessage: any = item.lastMessage;
  const isDirect = item.type === "direct";

  // avatar corretto per le chat dirette
  let avatar = item.avatar;
  const otherParticipant = isDirect
    ? item.participants?.find((p: any) => p._id !== currentUser?.id)
    : null;

  if (otherParticipant) {
    avatar = otherParticipant.avatar;
  }

  const getLastMessage = () => {
    if (!lastMessage) return "Say hi";

    if (lastMessage.type === "audio") return "Voice message";

    if (lastMessage.attachment) return "Media";

    if (typeof lastMessage.content === "string" && lastMessage.content.trim()) {
      return lastMessage.content;
    }

    return "Say hi";
  };

  const handleOpen = () => {
    router.push({
      pathname: "/(main)/conversation",
      params: {
        id: item._id,
        name: otherParticipant ? otherParticipant.name : item.name,
        participants: JSON.stringify(item.participants),
        avatar,
        type: item.type,
      },
    });
  };

  const renderRightActions = () => {
    const archiveLabel = isArchived ? "Unarchive" : "Archive";

    return (
      <View style={styles.actionsContainer}>
        <View style={styles.actionsInner}>
          {/* Archive / Unarchive */}
          <RectButton
            style={[styles.actionButton, styles.archiveButton]}
            onPress={() => onArchive?.(item._id)}
          >
            <Icons.Archive size={16} color={colors.white} weight="fill" />
            <Typo
              size={13}
              fontWeight="600"
              color={colors.white}
              style={styles.actionLabel}
            >
              {archiveLabel}
            </Typo>
          </RectButton>

          {/* Delete */}
          <RectButton
            style={[styles.actionButton, styles.deleteButton]}
            onPress={() => onDelete?.(item._id)}
          >
            <Icons.Trash size={16} color={colors.white} weight="fill" />
            <Typo
              size={13}
              fontWeight="600"
              color={colors.white}
              style={styles.actionLabel}
            >
              Delete
            </Typo>
          </RectButton>
        </View>
      </View>
    );
  };

  return (
    <Swipeable renderRightActions={renderRightActions}>
      <View style={styles.rowWrapper}>
        <TouchableOpacity style={styles.container} onPress={handleOpen}>
          <Avatar uri={avatar} size={48} />

          <View style={styles.content}>
            <View style={styles.headerRow}>
              <Typo
                fontWeight="600"
                size={16}
                style={styles.name}
                textProps={{ numberOfLines: 1 }}
              >
                {getDisplayName(
                  otherParticipant ? otherParticipant.name : item.name
                )}
              </Typo>

              {!!lastMessage?.createdAt && (
                <Typo size={12} color={colors.textMuted}>
                  {moment(lastMessage.createdAt).fromNow()}
                </Typo>
              )}
            </View>

            <Typo
              size={14}
              color={colors.textSecondary}
              textProps={{ numberOfLines: 1 }}
            >
              {getLastMessage()}
            </Typo>
          </View>
        </TouchableOpacity>

        {showDivider && <View style={styles.divider} />}
      </View>
    </Swipeable>
  );
};

export default ConversationItem;

const styles = StyleSheet.create({
  rowWrapper: {
    backgroundColor: "transparent",
  },

  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.backgroundSecondary,
  },

  content: {
    flex: 1,
    marginLeft: spacing.md,
  },

  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xs,
  },

  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginLeft: spacing.lg + 48 + spacing.md,
  },

  name: {
    flex: 1,
    marginRight: spacing.sm,
  },

  // Swipe actions

  actionsContainer: {
    width: 200,
    justifyContent: "center",
    alignItems: "flex-end",
    paddingRight: spacing.lg,
  },

  actionsInner: {
    flexDirection: "row",
    gap: spacing.xs,
  },

  actionButton: {
    height: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  archiveButton: {
    backgroundColor: colors.primaryDark,
  },

  deleteButton: {
    backgroundColor: colors.danger,
  },

  actionLabel: {
    marginLeft: 6,
  },
});
