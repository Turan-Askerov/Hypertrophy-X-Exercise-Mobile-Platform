import { useEffect, useState } from 'react';
import {
  Animated,
  DimensionValue,
  Platform,
  StyleProp,
  StyleSheet,
  ViewStyle,
} from 'react-native';

import { AppColors, Radius } from '@/constants/theme';
import { useAppTheme } from '@/providers/theme-provider';

export type SkeletonProps = {
  width?: DimensionValue;
  height?: DimensionValue;
  borderRadius?: number;
  radius?: number; // Geriye dönük uyumluluk alias'ı
  style?: StyleProp<ViewStyle>;
};

export function Skeleton({
  width = '100%',
  height = 20,
  borderRadius,
  radius,
  style,
}: SkeletonProps) {
  const { theme, isCyborg } = useAppTheme();
  const [opacity] = useState(() => new Animated.Value(0.4));
  const effectiveRadius = borderRadius ?? radius ?? Radius.sm;

  useEffect(() => {
    const useNativeDriver = Platform.OS !== 'web';

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.8,
          duration: 750,
          useNativeDriver,
        }),
        Animated.timing(opacity, {
          toValue: 0.4,
          duration: 750,
          useNativeDriver,
        }),
      ])
    );
    pulse.start();

    return () => pulse.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.skeleton,
        !isCyborg && { backgroundColor: theme.surfaceElevated },
        {
          width,
          height,
          borderRadius: effectiveRadius,
          opacity,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: AppColors.muted,
  },
});
