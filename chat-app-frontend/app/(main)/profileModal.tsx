import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import React, { useEffect, useState } from "react";
import { colors, radius, spacing } from "@/constants/theme";
import ScreenWrapper from "@/components/ScreenWrapper";
import Header from "@/components/Header";
import BackButton from "@/components/BackButton";
import Avatar from "@/components/Avatar";
import * as Icons from "phosphor-react-native";
import Input from "@/components/Input";
import Typo from "@/components/Typo";
import { useAuth } from "@/context/authContext";
import { UserDataProps } from "@/types";
import Button from "@/components/Button";
import { useRouter } from "expo-router";
import { updateProfile } from "@/sockets/socketEvents";
import * as ImagePicker from "expo-image-picker";
import { uploadFileToCloudinary } from "@/services/imageService";

const ProfileModal = () => {
  const { user, signOut, updateToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const [userData, setUserData] = useState<UserDataProps>({
    name: "",
    email: "",
    avatar: null,
  });

  useEffect(() => {
    updateProfile(processUpdateProfile);
    return () => {
      updateProfile(processUpdateProfile, true);
    };
  }, []);

  const processUpdateProfile = (res: any) => {
    console.log("update profile response: ", res);
    setLoading(false);

    if (res.success) {
      updateToken(res.data.token);
      router.back();
    } else {
      Alert.alert("User", res.msg || "Error updating profile");
    }
  };

  useEffect(() => {
    setUserData({
      name: user?.name || "",
      email: user?.email || "",
      avatar: user?.avatar,
    });
  }, [user]);

  const onPickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      aspect: [4, 3],
      quality: 0.5,
    });

    if (!result.canceled) {
      setUserData({ ...userData, avatar: result.assets[0] });
    }
  };

  const handleLogout = async () => {
    router.back();
    await signOut();
  };

  const showLogoutAlert = () => {
    Alert.alert("Confirm", "Are you sure you want to logout?", [
      {
        text: "Cancel",
        onPress: () => {},
        style: "cancel",
      },
      {
        text: "Logout",
        onPress: () => handleLogout(),
        style: "destructive",
      },
    ]);
  };

  const onSubmit = async () => {
    let { name, avatar } = userData;
    if (!name.trim()) {
      Alert.alert("User", "Enter your name");
      return;
    }

    const data: { name: string; avatar: any } = {
      name,
      avatar,
    };

    if (avatar && avatar?.uri) {
      setLoading(true);
      const res = await uploadFileToCloudinary(avatar, "profiles");
      if (res.success) {
        data.avatar = res.data;
      } else {
        Alert.alert("User", res.msg);
        setLoading(false);
        return;
      }
    }

    setLoading(true);
    updateProfile(data);
  };

  return (
    <ScreenWrapper isModal={true}>
      <View style={styles.container}>
        <Header
          title="Update profile"
          leftIcon={
            Platform.OS === "android" && <BackButton color={colors.text} />
          }
          style={{ marginVertical: spacing.md }}
        />

        {/* Form */}
        <ScrollView contentContainerStyle={styles.form}>
          <View style={styles.avatarContainer}>
            <Avatar uri={userData.avatar} size={170} />
            <TouchableOpacity style={styles.editIcon} onPress={onPickImage}>
              <Icons.Pencil size={18} color={colors.text} />
            </TouchableOpacity>
          </View>

          <View style={{ gap: spacing.lg }}>
            <View style={styles.inputContainer}>
              <Typo style={{ paddingLeft: spacing.sm }} color={colors.text}>
                Email
              </Typo>
              <Input
                value={userData.email}
                containerStyle={{
                  borderColor: colors.cardBorder,
                  paddingLeft: spacing.lg,
                  backgroundColor: colors.backgroundSecondary,
                }}
                onChangeText={(value) =>
                  setUserData({ ...userData, email: value })
                }
                editable={false}
              />
            </View>

            <View style={styles.inputContainer}>
              <Typo style={{ paddingLeft: spacing.sm }} color={colors.text}>
                Name
              </Typo>
              <Input
                value={userData.name}
                containerStyle={{
                  borderColor: colors.cardBorder,
                  paddingLeft: spacing.lg,
                }}
                onChangeText={(value) =>
                  setUserData({ ...userData, name: value })
                }
              />
            </View>
          </View>
        </ScrollView>
      </View>

      <View style={styles.footer}>
        {!loading && (
          <Button style={styles.logoutButton} onPress={showLogoutAlert}>
            <Icons.SignOut size={22} color={colors.white} weight="bold" />
          </Button>
        )}
        <Button style={{ flex: 1 }} onPress={onSubmit} loading={loading}>
          <Typo color={colors.white} fontWeight="700">
            Update
          </Typo>
        </Button>
      </View>
    </ScreenWrapper>
  );
};

export default ProfileModal;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
  },

  form: {
    gap: spacing.xl,
    marginTop: spacing.md,
    paddingBottom: spacing.lg,
  },

  avatarContainer: {
    position: "relative",
    alignSelf: "center",
  },

  editIcon: {
    position: "absolute",
    bottom: spacing.xs,
    right: spacing.xs,
    borderRadius: radius.lg,
    backgroundColor: colors.backgroundSecondary,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 3,
    padding: spacing.xs,
  },

  inputContainer: {
    gap: spacing.xs,
  },

  footer: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    borderTopColor: colors.cardBorder,
    borderTopWidth: 1,
    backgroundColor: colors.backgroundSecondary,
  },

  logoutButton: {
    backgroundColor: colors.danger,
    height: 52,
    width: 52,
    borderRadius: 26,
    justifyContent: "center",
    alignItems: "center",
  },
});
