import {
  Alert,
  StyleSheet,
  TouchableOpacity,
  View,
  FlatList,
} from "react-native";
import React, { useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import ScreenWrapper from "@/components/ScreenWrapper";
import { colors, spacing, radius } from "@/constants/theme";
import Header from "@/components/Header";
import BackButton from "@/components/BackButton";
import Avatar from "@/components/Avatar";
import * as ImagePicker from "expo-image-picker";
import Input from "@/components/Input";
import Typo from "@/components/Typo";
import { useAuth } from "@/context/authContext";
import Button from "@/components/Button";
import { getContacts, newConversation } from "@/sockets/socketEvents";
import { uploadFileToCloudinary } from "@/services/imageService";

const MAX_CONTACT_NAME_LENGTH = 24;

const getContactDisplayName = (name: string) => {
  if (!name) return "";
  return name.length > MAX_CONTACT_NAME_LENGTH
    ? name.slice(0, MAX_CONTACT_NAME_LENGTH - 1) + "…"
    : name;
};

const NewConversationModal = () => {
  const { isGroup } = useLocalSearchParams();
  const isGroupMode = isGroup === "1";

  const [groupAvatar, setGroupAvatar] = useState<{ uri: string } | null>(null);
  const [groupName, setGroupName] = useState("");
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>(
    []
  );
  const [isLoading, setIsLoading] = useState(false);
  const [contacts, setContacts] = useState<any[]>([]);

  const { user: currentUser } = useAuth();
  const router = useRouter();

  useEffect(() => {
    getContacts(processGetContacts);
    newConversation(processNewConversations);
    getContacts(null);

    return () => {
      getContacts(processGetContacts, true);
      newConversation(processNewConversations, true);
    };
  }, []);

  const processGetContacts = (res: any) => {
    if (res.success) {
      setContacts(res.data);
    }
  };

  const processNewConversations = (res: any) => {
    setIsLoading(false);
    if (res.success) {
      router.back();
      router.push({
        pathname: "/(main)/conversation",
        params: {
          id: res.data._id,
          name: res.data.name,
          avatar: res.data.avatar,
          type: res.data.type,
          participants: JSON.stringify(res.data.participants),
        },
      });
    } else {
      console.log("Error fetching conversation: ", res.msg);
      Alert.alert("Error", res.msg);
    }
  };

  const onPickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      aspect: [4, 3],
      quality: 0.5,
    });

    if (!result.canceled) {
      setGroupAvatar(result.assets[0]);
    }
  };

  const toggleParticipant = (user: any) => {
    setSelectedParticipants((prev: any) => {
      if (prev.includes(user.id)) {
        return prev.filter((id: string) => id !== user.id);
      }
      return [...prev, user.id];
    });
  };

  const onSelectUser = (user: any) => {
    if (!currentUser) {
      Alert.alert("Authentication", "Please login to start a conversation");
      return;
    }
    if (isGroupMode) {
      toggleParticipant(user);
    } else {
      newConversation({
        type: "direct",
        participants: [currentUser.id, user.id],
      });
    }
  };

  const createGroup = async () => {
    if (!groupName.trim() || !currentUser || selectedParticipants.length < 2) {
      return;
    }

    setIsLoading(true);

    try {
      let avatar = null;
      if (groupAvatar) {
        const uploadResult = await uploadFileToCloudinary(
          groupAvatar,
          "group-avatars"
        );
        if (uploadResult.success) avatar = uploadResult.data;
      }

      newConversation({
        type: "group",
        participants: [currentUser.id, ...selectedParticipants],
        name: groupName,
        avatar,
      });
    } catch (error: any) {
      console.log("Error creating group: ", error);
      Alert.alert("Error", error.message || "Could not create group");
      setIsLoading(false);
    }
  };

  return (
    <ScreenWrapper isModal={true}>
      <View style={styles.container}>
        <Header
          title={isGroupMode ? "New Group" : "Select users"}
          leftIcon={<BackButton color={colors.text} />}
        />

        {/* Group creation section */}
        {isGroupMode && (
          <View style={styles.groupInfoContainer}>
            <View style={styles.avatarContainer}>
              <TouchableOpacity onPress={onPickImage}>
                <Avatar uri={groupAvatar?.uri || null} isGroup size={100} />
              </TouchableOpacity>
            </View>

            <View style={styles.groupNameContainer}>
              <Input
                placeholder="Group name"
                value={groupName}
                onChangeText={setGroupName}
              />
            </View>
          </View>
        )}

        {/* Contacts list */}
        <FlatList
          data={contacts}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.contactList}
          renderItem={({ item }) => {
            const isSelected = selectedParticipants.includes(item.id);

            return (
              <TouchableOpacity
                style={[
                  styles.contactRow,
                  isSelected && styles.selectedContact,
                ]}
                onPress={() => onSelectUser(item)}
              >
                <Avatar size={45} uri={item.avatar} />
                <Typo
                  fontWeight="500"
                  textProps={{ numberOfLines: 1 }}
                  style={styles.contactName}
                >
                  {getContactDisplayName(item.name)}
                </Typo>

                {isGroupMode && (
                  <View style={styles.selectionIndicator}>
                    <View
                      style={[styles.checkbox, isSelected && styles.checked]}
                    />
                  </View>
                )}
              </TouchableOpacity>
            );
          }}
        />

        {/* Create group button */}
        {isGroupMode && selectedParticipants.length >= 2 && (
          <View style={styles.createGroupButton}>
            <Button onPress={createGroup} loading={isLoading}>
              <Typo fontWeight="700" size={16} color={colors.white}>
                Create group
              </Typo>
            </Button>
          </View>
        )}
      </View>
    </ScreenWrapper>
  );
};

export default NewConversationModal;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },

  groupInfoContainer: {
    alignItems: "center",
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },

  avatarContainer: {
    marginBottom: spacing.md,
  },

  groupNameContainer: {
    width: "100%",
  },

  contactList: {
    paddingTop: spacing.sm,
    paddingBottom: 120,
  },

  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.lg,
  },

  selectedContact: {
    backgroundColor: colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },

  contactName: {
    marginLeft: spacing.md,
    flex: 1,
  },

  selectionIndicator: {
    marginLeft: spacing.md,
    marginRight: spacing.sm,
  },

  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.primary,
  },

  checked: {
    backgroundColor: colors.primary,
  },

  createGroupButton: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.lg,
    backgroundColor: colors.backgroundSecondary,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
  },
});
