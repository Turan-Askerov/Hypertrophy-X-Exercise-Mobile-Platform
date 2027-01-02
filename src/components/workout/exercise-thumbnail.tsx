import { Image } from 'expo-image';
import { memo, useCallback } from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { getExerciseMedia } from '@/lib/exercise-media';
import { useAppTheme } from '@/providers/theme-provider';
import type { Exercise } from '@/types/exercise';

import { useExerciseDemo } from './exercise-demo-context';

export interface ExerciseThumbnailProps {
  exerciseId?: string | null;
  exerciseName?: string | null;
  exercise?: Exercise | null;
  size?: number;
  borderColor?: string;
  style?: StyleProp<ViewStyle>;
}

export const ExerciseThumbnail = memo(function ExerciseThumbnail({
  exerciseId,
  exerciseName,
  exercise,
  size = 40,
  borderColor,
  style,
}: ExerciseThumbnailProps) {
  const { openExerciseDemo } = useExerciseDemo();
  const { theme, isCyborg } = useAppTheme();
  const media = getExerciseMedia(exerciseId, exerciseName);

  const handlePress = useCallback(
    (e: GestureResponderEvent) => {
      e.stopPropagation();
      openExerciseDemo({
        exerciseId,
        exerciseName,
        exercise,
      });
    },
    [exercise, exerciseId, exerciseName, openExerciseDemo]
  );

  const frameStyle = [
    styles.frame,
    !isCyborg && {
      backgroundColor: theme.surfaceInner,
      borderColor: theme.borderStrong,
    },
    {
      width: size,
      height: size,
      borderRadius: Math.max(8, Math.round(size * 0.22)),
    },
    borderColor ? { borderColor } : null,
    style,
  ];

  if (!media) {
    return <View style={frameStyle} />;
  }

  return (
    <TouchableOpacity
      style={[
        frameStyle,
        styles.frameWithMedia,
        !isCyborg && {
          backgroundColor: theme.itemBg,
          borderColor: borderColor ?? theme.borderStrong,
        },
      ]}
      onPress={handlePress}
      activeOpacity={0.8}
      hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
      accessibilityRole="button"
      accessibilityLabel={`${exerciseName || 'Egzersiz'} görselini aç`}
    >
      <Image
        source={media.thumb}
        contentFit="contain"
        cachePolicy="memory-disk"
        recyclingKey={media.id}
        style={styles.thumbImage}
      />
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  frame: {
    backgroundColor: '#101424',
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  frameWithMedia: {
    backgroundColor: '#131A2E',
    borderColor: 'rgba(167, 139, 250, 0.50)',
  },
  thumbImage: {
    width: '98%',
    height: '98%',
  },
});
