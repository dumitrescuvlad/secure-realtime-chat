import React from "react";
import { StyleSheet, View, Image, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";

import ScreenWrapper from "@/components/ScreenWrapper";
import Button from "@/components/Button";
import Typo from "@/components/Typo";
import { colors, spacing } from "@/constants/theme";

const Welcome = () => {
  const router = useRouter();

  return (
    <ScreenWrapper>
      <View style={styles.container}>
        {/* Top section: logo / title */}
        <View style={styles.top}>
          <Image
            source={require("../../assets/images/welcome.png")}
            style={styles.image}
            resizeMode="contain"
          />
          <Typo size={24} fontWeight="700" style={styles.title}>
            Welcome to Chat App
          </Typo>
          <Typo
            size={14}
            color={colors.textSecondary}
            style={{ textAlign: "center", marginTop: spacing.sm }}
          >
            A simple way to stay in touch with your friends and contacts.
          </Typo>
        </View>

        {/* Bottom: actions */}
        <View style={styles.bottom}>
          <Button onPress={() => router.push("/(auth)/register")}>
            <Typo size={16} fontWeight="600" color={colors.white}>
              Create account
            </Typo>
          </Button>

          <View style={styles.loginRow}>
            <Typo size={14} color={colors.textSecondary}>
              Already have an account?
            </Typo>
            <TouchableOpacity onPress={() => router.push("/(auth)/login")}>
              <Typo
                size={14}
                fontWeight="700"
                color={colors.primaryDark}
                style={{ marginLeft: 6 }}
              >
                Log in
              </Typo>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScreenWrapper>
  );
};

export default Welcome;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    justifyContent: "space-between",
    paddingBottom: spacing.xl,
  },
  top: {
    marginTop: spacing.xl,
    alignItems: "center",
  },
  image: {
    width: 220,
    height: 220,
    marginBottom: spacing.lg,
  },
  title: {
    textAlign: "center",
  },
  bottom: {
    gap: spacing.md,
  },
  loginRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
});
