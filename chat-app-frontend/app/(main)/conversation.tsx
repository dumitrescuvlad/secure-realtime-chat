import {
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import React, { useMemo, useState } from "react";
import Typo from "@/components/Typo";
import ScreenWrapper from "@/components/ScreenWrapper";
import { colors, radius, spacing } from "@/constants/theme";
import { useLocalSearchParams } from "expo-router/build/hooks";
import { useAuth } from "@/context/authContext";
import Header from "@/components/Header";
import BackButton from "@/components/BackButton";
import Avatar from "@/components/Avatar";
import * as Icons from "phosphor-react-native";
import MessageItem from "@/components/MessageItem";
import Input from "@/components/Input";
import * as ImagePicker from "expo-image-picker";
import Loading from "@/components/Loading";
import { uploadFileToCloudinary } from "@/services/imageService";
import { uploadAudioToCloudinary } from "@/services/audioService";
import { deleteMessage, editMessage, newMessage } from "@/sockets/socketEvents";
import { MessageProps } from "@/types";
import { Audio } from "expo-av";
import {
  InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { fetchMessagesPage } from "@/lib/reactQuery/socketFetchers";
import { queryKeys } from "@/lib/reactQuery/queryKeys";

const MAX_TITLE_LENGTH = 28;
const PAGE_LIMIT = 50;

const getDisplayName = (name?: string | null) => {
  if (!name) return "";
  return name.length > MAX_TITLE_LENGTH
    ? name.slice(0, MAX_TITLE_LENGTH - 1) + "…"
    : name;
};

const getOldestCreatedAt = (messages: MessageProps[]) => {
  if (!messages || messages.length === 0) return undefined;

  const oldest = messages.reduce((o, m) => {
    if (!o) return m;
    const oT = new Date(o.createdAt || 0).getTime();
    const mT = new Date(m.createdAt || 0).getTime();
    return mT < oT ? m : o;
  }, messages[0]);

  return oldest?.createdAt || undefined;
};

const getStableMessageId = (m: any): string => {
  return String(m?.id ?? m?._id ?? "");
};

const dedupeByIdKeepOrder = <T,>(list: T[]) => {
  const seen = new Set<string>();
  const out: T[] = [];

  for (const item of list) {
    const id = getStableMessageId(item as any);
    if (!id) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(item);
  }

  return out;
};

type OptimisticExtras = {
  optimistic?: boolean;
  clientMessageId?: string;
};

type MessageWithOptimistic = MessageProps & OptimisticExtras;

const Conversation = () => {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();

  const {
    id: rawConversationId,
    name,
    participants: stringfiedParticipants,
    avatar,
    type,
  } = useLocalSearchParams();

  const conversationId = rawConversationId as string;

  const [message, setMessage] = useState("");
  const [selectedFile, setSelectedFile] = useState<{ uri: string } | null>(
    null
  );

  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);

  const [editingMessage, setEditingMessage] = useState<MessageProps | null>(
    null
  );

  const participants = JSON.parse(stringfiedParticipants as string);

  let conversationAvatar = avatar;
  const isDirect = type === "direct";
  const otherParticipant = isDirect
    ? participants.find((p: any) => p._id !== currentUser?.id)
    : null;

  if (isDirect && otherParticipant) {
    conversationAvatar = otherParticipant?.avatar;
  }

  const conversationName = isDirect ? otherParticipant?.name : name;

  const { data, isFetching, isFetchingNextPage, hasNextPage, fetchNextPage } =
    useInfiniteQuery({
      queryKey: queryKeys.messages(conversationId),
      enabled: !!conversationId && !!currentUser?.id,
      initialPageParam: null as string | null,
      queryFn: ({ pageParam }) =>
        fetchMessagesPage({
          conversationId,
          limit: PAGE_LIMIT,
          before: pageParam,
        }),
      getNextPageParam: (lastPage) => {
        if (!lastPage || lastPage.length === 0) return undefined;
        return getOldestCreatedAt(lastPage);
      },
    });

  const messages: MessageProps[] = useMemo(() => {
    const pages = data?.pages ?? [];
    const all = pages.flat();
    const unique = dedupeByIdKeepOrder(all);

    return [...unique].sort((a, b) => {
      const aT = new Date((a as any).createdAt || 0).getTime();
      const bT = new Date((b as any).createdAt || 0).getTime();
      return bT - aT;
    });
  }, [data]);

  const onPickFile = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      aspect: [4, 3],
      quality: 0.7,
    });

    if (!result.canceled) {
      setSelectedFile(result.assets[0]);
    }
  };

  const loadMore = async () => {
    if (!hasNextPage) return;

    try {
      await fetchNextPage();
    } catch {
      // Pagination failure should not block chat usage.
    }
  };

  const sendTextMutation = useMutation({
    mutationKey: ["sendTextMessage", conversationId],
    mutationFn: async (payload: {
      content: string;
      clientMessageId: string;
    }) => {
      if (!currentUser) throw new Error("No current user");
      newMessage({
        conversationId,
        clientMessageId: payload.clientMessageId,
        sender: {
          id: currentUser.id as string,
          name: currentUser.name,
          avatar: currentUser.avatar,
        },
        content: payload.content,
        attachment: null,
        type: "text",
      });

      return true;
    },
    onMutate: async (vars) => {
      await queryClient.cancelQueries({
        queryKey: queryKeys.messages(conversationId),
      });

      const previous = queryClient.getQueryData<any>(
        queryKeys.messages(conversationId)
      );

      const optimisticId = `temp-${vars.clientMessageId}`;
      const optimisticMsg: MessageWithOptimistic = {
        id: optimisticId,
        conversationId,
        sender: {
          id: currentUser?.id as string,
          name: currentUser?.name,
          avatar: currentUser?.avatar,
        },
        content: vars.content,
        attachment: null,
        type: "text",
        audioUrl: null,
        audioDuration: null,
        isEdited: false,
        isDeletedForEveryone: false,
        createdAt: new Date().toISOString(),
        optimistic: true,
        clientMessageId: vars.clientMessageId,
      } as any;

      queryClient.setQueryData(
        queryKeys.messages(conversationId),
        (old: InfiniteData<MessageProps[]> | undefined) => {
          if (!old) {
            return {
              pageParams: [null],
              pages: [[optimisticMsg]],
            };
          }

          const pages = Array.isArray(old.pages) ? old.pages : [];
          const page0 = Array.isArray(pages[0]) ? pages[0] : [];
          const nextPages = [[optimisticMsg, ...page0], ...pages.slice(1)];

          return { ...old, pages: nextPages };
        }
      );

      return { previous, optimisticId };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(
          queryKeys.messages(conversationId),
          ctx.previous
        );
      }
      Alert.alert("Error", "Failed to send message");
    },
  });

  const onSendTextOrImage = async () => {
    const trimmed = message.trim();
    if (!trimmed && !selectedFile && !editingMessage) return;
    if (!currentUser || !conversationId) return;

    if (editingMessage) {
      if (!trimmed) return;

      try {
        editMessage({
          messageId: editingMessage.id,
          conversationId,
          content: trimmed,
        });

        setEditingMessage(null);
        setMessage("");
      } catch {
        Alert.alert("Error", "Failed to edit message");
      }
      return;
    }

    // Optimistic update for text-only messages
    if (trimmed && !selectedFile) {
      const clientMessageId = `${Date.now()}-${Math.random()
        .toString(16)
        .slice(2)}`;

      setMessage("");
      await sendTextMutation.mutateAsync({ content: trimmed, clientMessageId });
      return;
    }

    // Fallback: attachment flow (upload dominates perceived latency)
    try {
      let attachment: string | null = null;

      if (selectedFile) {
        const uploadResult = await uploadFileToCloudinary(
          selectedFile,
          "message-attachments"
        );

        if (uploadResult.success) {
          attachment = uploadResult.data as string;
        } else {
          Alert.alert("Error", "Could not upload attachment");
          return;
        }
      }

      const msgType: "text" | "image" | "file" | "audio" =
        attachment && !trimmed ? "image" : "text";

      const clientMessageId = `${Date.now()}-${Math.random()
        .toString(16)
        .slice(2)}`;

      newMessage({
        conversationId,
        clientMessageId,
        sender: {
          id: currentUser.id as string,
          name: currentUser.name,
          avatar: currentUser.avatar,
        },
        content: trimmed,
        attachment,
        type: msgType,
      });

      setMessage("");
      setSelectedFile(null);
    } catch {
      Alert.alert("Error", "Failed to send message");
    }
  };

  const startRecording = async () => {
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("Microphone", "Permission is required to record audio");
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      setIsRecording(true);

      const rec = new Audio.Recording();
      await rec.prepareToRecordAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      await rec.startAsync();

      setRecording(rec);
    } catch {
      setIsRecording(false);
      Alert.alert("Error", "Could not start recording");
    }
  };

  const stopRecordingAndSend = async () => {
    if (!recording || !currentUser || !conversationId) return;

    try {
      setIsRecording(false);
      await recording.stopAndUnloadAsync();

      const uri = recording.getURI();
      if (!uri) {
        Alert.alert("Error", "No audio file generated");
        setRecording(null);
        return;
      }

      const status = await recording.getStatusAsync();
      const durationMs =
        typeof status.durationMillis === "number" ? status.durationMillis : 0;
      const durationSeconds = Math.round(durationMs / 1000);

      const uploadResult = await uploadAudioToCloudinary(
        { uri } as any,
        "voice-messages"
      );

      if (!uploadResult.success) {
        Alert.alert("Error", uploadResult.msg || "Could not upload audio");
        setRecording(null);
        return;
      }

      const audioUrl = uploadResult.data as string;

      const clientMessageId = `${Date.now()}-${Math.random()
        .toString(16)
        .slice(2)}`;

      newMessage({
        conversationId,
        clientMessageId,
        sender: {
          id: currentUser.id as string,
          name: currentUser.name,
          avatar: currentUser.avatar,
        },
        content: "",
        attachment: null,
        type: "audio",
        audioUrl,
        audioDuration: durationSeconds || 0,
      });

      setRecording(null);
    } catch {
      Alert.alert("Error", "Could not finish recording");
    }
  };

  const handleMainAction = () => {
    if (message.trim() || selectedFile || editingMessage) {
      onSendTextOrImage();
    } else {
      if (isRecording) stopRecordingAndSend();
      else startRecording();
    }
  };

  const handleMessageLongPress = (item: MessageProps) => {
    if (!currentUser) return;

    const isMe = item.sender.id === currentUser.id;
    const buttons: any[] = [];

    buttons.push({
      text: "Delete for me",
      onPress: () => {
        deleteMessage({
          messageId: item.id,
          conversationId,
          mode: "me",
        });
      },
      style: "destructive",
    });

    if (isMe && !item.isDeletedForEveryone) {
      if (item.type === "text" && item.content) {
        buttons.push({
          text: "Edit",
          onPress: () => {
            setEditingMessage(item);
            setMessage(item.content);
            setSelectedFile(null);
          },
        });
      }

      buttons.push({
        text: "Delete for everyone",
        onPress: () => {
          deleteMessage({
            messageId: item.id,
            conversationId,
            mode: "everyone",
          });
        },
        style: "destructive",
      });
    }

    buttons.push({ text: "Cancel", style: "cancel" });

    Alert.alert("Message options", "", buttons);
  };

  const isSending = sendTextMutation.isPending;

  return (
    <ScreenWrapper>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        <Header
          style={styles.header}
          leftIcon={
            <View style={styles.headerLeft}>
              <BackButton />
              <Avatar
                size={36}
                uri={conversationAvatar as string}
                isGroup={type === "group"}
              />
              <View style={styles.headerText}>
                <Typo
                  size={16}
                  fontWeight="600"
                  textProps={{ numberOfLines: 1 }}
                >
                  {getDisplayName(conversationName as string)}
                </Typo>
                <Typo size={12} color={colors.textSecondary}>
                  Online
                </Typo>
              </View>
            </View>
          }
          rightIcon={null}
        />

        <FlatList
          data={messages}
          keyExtractor={(item) => getStableMessageId(item)}
          inverted
          removeClippedSubviews={true}
          windowSize={10}
          initialNumToRender={15}
          maxToRenderPerBatch={10}
          updateCellsBatchingPeriod={50}
          contentContainerStyle={styles.messagesContainer}
          onEndReached={loadMore}
          onEndReachedThreshold={0.2}
          renderItem={({ item }) => (
            <MessageItem
              item={item}
              isDirect={isDirect}
              onLongPress={() => handleMessageLongPress(item)}
            />
          )}
          ListFooterComponent={
            isFetching || isFetchingNextPage ? (
              <View style={{ paddingVertical: spacing.md }}>
                <Loading />
              </View>
            ) : null
          }
        />

        {selectedFile?.uri && (
          <View style={styles.previewContainer}>
            <Image
              source={{ uri: selectedFile.uri }}
              style={styles.previewImage}
            />
            <TouchableOpacity
              onPress={() => setSelectedFile(null)}
              style={styles.removePreview}
            >
              <Icons.X size={18} color={colors.white} weight="bold" />
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.inputRow}>
          <TouchableOpacity onPress={onPickFile} style={styles.iconButton}>
            <Icons.Image size={22} color={colors.textSecondary} weight="fill" />
          </TouchableOpacity>

          <Input
            containerStyle={styles.inputContainer}
            inputStyle={styles.input}
            placeholder={editingMessage ? "Edit message..." : "Message"}
            value={message}
            onChangeText={setMessage}
          />

          <TouchableOpacity
            onPress={handleMainAction}
            style={[styles.sendButton, (isSending as any) && { opacity: 0.7 }]}
            disabled={isSending}
          >
            {isSending ? (
              <Loading size="small" color={colors.white} />
            ) : message.trim() || selectedFile || editingMessage ? (
              <Icons.PaperPlaneRight
                size={20}
                color={colors.white}
                weight="fill"
              />
            ) : isRecording ? (
              <Icons.Square size={20} color={colors.white} weight="fill" />
            ) : (
              <Icons.Microphone size={20} color={colors.white} weight="fill" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
};

export default Conversation;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },

  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },

  headerText: {
    marginLeft: spacing.sm,
    flex: 1,
  },

  messagesContainer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },

  previewContainer: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },

  previewImage: {
    height: 160,
    borderRadius: radius.lg,
  },

  removePreview: {
    position: "absolute",
    right: spacing.lg + 10,
    top: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.danger,
    alignItems: "center",
    justifyContent: "center",
  },

  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
    backgroundColor: colors.backgroundSecondary,
  },

  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.sm,
  },

  inputContainer: {
    flex: 1,
    marginRight: spacing.sm,
  },

  input: {
    paddingVertical: 10,
  },

  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryDark,
    alignItems: "center",
    justifyContent: "center",
  },
});
