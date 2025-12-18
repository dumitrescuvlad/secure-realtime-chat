import { StyleSheet, View, TouchableOpacity } from "react-native";
import React from "react";
import { Image } from "expo-image";
import moment from "moment";

import { MessageProps } from "@/types";
import { useAuth } from "@/context/authContext";
import { colors, spacing, radius } from "@/constants/theme";
import Typo from "./Typo";
import AudioBubble from "@/components/chat/AudioBubble";

const MessageItem = ({
  item,
  isDirect,
  onLongPress,
}: {
  item: MessageProps;
  isDirect: boolean;
  onLongPress?: (message: MessageProps) => void;
}) => {
  const { user: currentUser } = useAuth();
  const isMe = currentUser?.id === item?.sender?.id;

  const formattedDate = moment(item.createdAt).isSame(moment(), "day")
    ? moment(item.createdAt).format("H:mm")
    : moment(item.createdAt).format("MMM D, H:mm");

  const renderContent = () => {
    if (item.isDeletedForEveryone) {
      return (
        <Typo
          size={13}
          color={colors.textMuted}
          style={{ fontStyle: "italic" }}
        >
          This message was deleted
        </Typo>
      );
    }

    if (item.type === "audio") {
      return (
        <AudioBubble
          uri={item.audioUrl || null}
          durationSeconds={
            typeof item.audioDuration === "number" ? item.audioDuration : null
          }
          isMe={!!isMe}
          formattedDate={formattedDate}
        />
      );
    }

    if (item.attachment && item.type === "image") {
      return (
        <Image
          source={item.attachment}
          contentFit="cover"
          style={styles.image}
          transition={80}
        />
      );
    }

    if (item.content) {
      return (
        <Typo
          size={15}
          color={isMe ? colors.bubbleOutgoingText : colors.bubbleIncomingText}
        >
          {item.content}
        </Typo>
      );
    }

    return null;
  };

  return (
    <View
      style={[
        styles.messageWrapper,
        isMe ? styles.myWrapper : styles.theirWrapper,
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.85}
        onLongPress={() => onLongPress?.(item)}
        delayLongPress={300}
        style={[
          styles.bubble,
          isMe ? styles.myBubble : styles.theirBubble,
          item.type === "audio" && styles.audioBubbleWider,
        ]}
      >
        {renderContent()}

        {item.type !== "audio" && (
          <View style={styles.metaRow}>
            {item.isEdited && !item.isDeletedForEveryone && (
              <Typo
                size={10}
                color={colors.textMuted}
                style={{ marginRight: 4 }}
              >
                edited
              </Typo>
            )}

            <Typo size={11} color={colors.textMuted}>
              {formattedDate}
            </Typo>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
};

export default MessageItem;

const styles = StyleSheet.create({
  messageWrapper: {
    maxWidth: "80%",
    marginVertical: spacing.xs,
  },

  myWrapper: {
    alignSelf: "flex-end",
  },

  theirWrapper: {
    alignSelf: "flex-start",
  },

  bubble: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.xl,
    borderWidth: 1,
    gap: spacing.xs,
  },

  myBubble: {
    backgroundColor: colors.bubbleOutgoing,
    borderColor: "rgba(0,0,0,0.05)",
  },

  theirBubble: {
    backgroundColor: colors.bubbleIncoming,
    borderColor: "rgba(0,0,0,0.06)",
  },

  image: {
    height: 200,
    width: 200,
    borderRadius: radius.lg,
  },

  metaRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    marginTop: 4,
  },

  audioBubbleWider: {
    minWidth: "65%",
  },
});
