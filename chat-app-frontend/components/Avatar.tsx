import { StyleSheet, View } from "react-native";
import React from "react";
import { AvatarProps } from "@/types";
import { colors, radius } from "@/constants/theme";
import { Image } from "expo-image";
import { getAvatarPath } from "@/services/imageService";

const Avatar = ({ uri, size = 40, style, isGroup = false }: AvatarProps) => {
  return (
    <View
      style={[
        styles.avatar,
        {
          height: size,
          width: size,
          borderRadius: size / 2,
        },
        style,
      ]}
    >
      <Image
        style={styles.image}
        source={getAvatarPath(uri, isGroup)}
        contentFit="cover"
        transition={80}
      />
    </View>
  );
};

export default Avatar;

const styles = StyleSheet.create({
  avatar: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    overflow: "hidden",
  },

  image: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
});
