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

const Register = () => {
  const nameRef = useRef("");
  const emailRef = useRef("");
  const passwordRef = useRef("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { signUp } = useAuth();

  const handleSubmit = async () => {
    if (!nameRef.current || !emailRef.current || !passwordRef.current) {
      Alert.alert("Register", "Please fill all fields");
      return;
    }

    try {
      setIsLoading(true);
      await signUp(emailRef.current, passwordRef.current, nameRef.current);
    } catch (error: any) {
      Alert.alert("Registration error", error.message || "An error occurred");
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
              Need some help?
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
                  Create your account
                </Typo>
                <Typo size={14} color={colors.textSecondary}>
                  It will only take a moment
                </Typo>
              </View>

              <Input
                placeholder="Name"
                icon={
                  <Icons.User
                    size={20}
                    color={colors.textSecondary}
                    weight="bold"
                  />
                }
                onChangeText={(v) => (nameRef.current = v)}
              />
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
                  Sign up
                </Typo>
              </Button>

              <View style={styles.footer}>
                <Typo size={14} color={colors.textSecondary}>
                  Already have an account?
                </Typo>
                <Pressable onPress={() => router.push("/(auth)/login")}>
                  <Typo
                    size={14}
                    fontWeight="700"
                    color={colors.primaryDark}
                    style={{ marginLeft: 6 }}
                  >
                    Log in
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

export default Register;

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
