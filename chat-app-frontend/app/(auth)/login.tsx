import React, { useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import * as Icons from "phosphor-react-native";
import { useRouter } from "expo-router";

import ScreenWrapper from "@/components/ScreenWrapper";
import BackButton from "@/components/BackButton";
import Button from "@/components/Button";
import Input from "@/components/Input";
import Typo from "@/components/Typo";
import { colors, radius, spacing } from "@/constants/theme";
import { useAuth } from "@/context/authContext";

const Login = () => {
  const emailRef = useRef("");
  const passwordRef = useRef("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { signIn } = useAuth();

  const handleSubmit = async () => {
    if (!emailRef.current || !passwordRef.current) {
      Alert.alert("Login", "Please fill all the fields");
      return;
    }

    try {
      setIsLoading(true);
      await signIn(emailRef.current, passwordRef.current);
    } catch (error: any) {
      Alert.alert("Login error", error.message || "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScreenWrapper>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <BackButton />
            <Typo size={15} color={colors.textSecondary}>
              Forgot your password?
            </Typo>
          </View>

          {/* Form card */}
          <View style={styles.formCard}>
            <ScrollView
              contentContainerStyle={styles.form}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.titleBlock}>
                <Typo size={22} fontWeight="700">
                  Welcome back
                </Typo>
                <Typo size={14} color={colors.textSecondary}>
                  Log in to continue chatting
                </Typo>
              </View>

              <Input
                placeholder="Email"
                keyboardType="email-address"
                autoCapitalize="none"
                icon={
                  <Icons.At
                    size={20}
                    color={colors.textSecondary}
                    weight="bold"
                  />
                }
                onChangeText={(v) => (emailRef.current = v)}
              />

              <Input
                placeholder="Password"
                secureTextEntry
                icon={
                  <Icons.Lock
                    size={20}
                    color={colors.textSecondary}
                    weight="bold"
                  />
                }
                onChangeText={(v) => (passwordRef.current = v)}
              />

              <Button loading={isLoading} onPress={handleSubmit}>
                <Typo size={16} fontWeight="600" color={colors.white}>
                  Log in
                </Typo>
              </Button>

              <View style={styles.footer}>
                <Typo size={14} color={colors.textSecondary}>
                  Do not have an account?
                </Typo>
                <Pressable onPress={() => router.push("/(auth)/register")}>
                  <Typo
                    size={14}
                    fontWeight="700"
                    color={colors.primaryDark}
                    style={{ marginLeft: 6 }}
                  >
                    Sign up
                  </Typo>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </ScreenWrapper>
    </KeyboardAvoidingView>
  );
};

export default Login;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  formCard: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  form: {
    gap: spacing.md,
  },
  titleBlock: {
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: spacing.lg,
    alignItems: "center",
  },
});
