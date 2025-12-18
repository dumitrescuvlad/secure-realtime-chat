import React, { useEffect, useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Audio, AVPlaybackStatus } from "expo-av";
import * as Icons from "phosphor-react-native";

import Typo from "@/components/Typo";
import { colors, spacing } from "@/constants/theme";

type Props = {
  uri: string | null;
  durationSeconds?: number | null;
  isMe: boolean;
  formattedDate: string;
};

const AudioBubble = ({ uri, durationSeconds, isMe, formattedDate }: Props) => {
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentPosition, setCurrentPosition] = useState(0);

  useEffect(() => {
    return () => {
      if (sound) {
        sound.unloadAsync().catch(() => {});
      }
    };
  }, [sound]);

  const onPlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (!status.isLoaded) return;

    setCurrentPosition(status.positionMillis || 0);

    if (status.didJustFinish) {
      setIsPlaying(false);
      setCurrentPosition(0);
    }
  };

  const togglePlayPause = async () => {
    if (!uri) return;

    try {
      if (!sound) {
        const { sound: newSound } = await Audio.Sound.createAsync(
          { uri },
          { shouldPlay: true },
          onPlaybackStatusUpdate
        );
        setSound(newSound);
        setIsPlaying(true);
        return;
      }

      const status = await sound.getStatusAsync();

      if (!status.isLoaded) {
        await sound.unloadAsync();
        const { sound: newSound } = await Audio.Sound.createAsync(
          { uri },
          { shouldPlay: true },
          onPlaybackStatusUpdate
        );
        setSound(newSound);
        setIsPlaying(true);
        return;
      }

      if (status.isPlaying) {
        await sound.pauseAsync();
        setIsPlaying(false);
        return;
      }

      const durationMillis =
        typeof status.durationMillis === "number"
          ? status.durationMillis
          : null;

      const positionMillis =
        typeof status.positionMillis === "number" ? status.positionMillis : 0;

      const isAtEnd =
        durationMillis !== null &&
        positionMillis >= durationMillis &&
        durationMillis > 0;

      if (isAtEnd || status.didJustFinish) {
        await sound.replayAsync();
      } else {
        await sound.playAsync();
      }

      setIsPlaying(true);
    } catch (error) {
      console.log("Audio error:", error);
    }
  };

  const seconds =
    typeof durationSeconds === "number" && durationSeconds > 0
      ? durationSeconds
      : Math.round(currentPosition / 1000);

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  const timeLabel = `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;

  return (
    <View style={styles.audioContainer}>
      <View style={styles.audioRow}>
        <TouchableOpacity
          style={styles.audioPlayButton}
          onPress={togglePlayPause}
        >
          {isPlaying ? (
            <Icons.Pause size={18} color={colors.white} weight="fill" />
          ) : (
            <Icons.Play size={18} color={colors.white} weight="fill" />
          )}
        </TouchableOpacity>

        <View style={styles.waveform}>
          <View style={styles.wave} />
          <View style={[styles.wave, { height: 11 }]} />
          <View style={styles.wave} />
          <View style={[styles.wave, { height: 8 }]} />
          <View style={styles.wave} />
        </View>

        <Typo
          size={12}
          color={isMe ? colors.bubbleOutgoingText : colors.textSecondary}
        >
          {timeLabel}
        </Typo>
      </View>

      <Typo
        size={11}
        color={colors.textMuted}
        style={{ alignSelf: "flex-end" }}
      >
        {formattedDate}
      </Typo>
    </View>
  );
};

export default AudioBubble;

const styles = StyleSheet.create({
  audioContainer: {
    width: "100%",
    gap: spacing.xs,
  },

  audioRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },

  audioPlayButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primaryDark,
    justifyContent: "center",
    alignItems: "center",
  },

  waveform: {
    flexDirection: "row",
    flex: 1,
    gap: 3,
    alignItems: "flex-end",
  },

  wave: {
    width: 3,
    height: 14,
    borderRadius: 2,
    backgroundColor: colors.textMuted,
  },
});
