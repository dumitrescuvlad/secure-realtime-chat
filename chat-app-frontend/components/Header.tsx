import { StyleSheet, View } from "react-native";
import React from "react";
import { HeaderProps } from "@/types";
import Typo from "./Typo";
import { colors, spacing } from "@/constants/theme";

const Header = ({ title = "", leftIcon, rightIcon, style }: HeaderProps) => {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.side}>{leftIcon}</View>

      {title ? (
        <Typo
          size={18}
          fontWeight="600"
          color={colors.text}
          style={styles.title}
          textProps={{ numberOfLines: 1 }}
        >
          {title}
        </Typo>
      ) : null}

      <View style={[styles.side, { alignItems: "flex-end" }]}>{rightIcon}</View>
    </View>
  );
};

export default Header;

const styles = StyleSheet.create({
  container: {
    width: "100%",
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.backgroundSecondary,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },

  side: {
    flex: 1,
    justifyContent: "center",
  },

  title: {
    flex: 2,
    textAlign: "center",
  },
});
