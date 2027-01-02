import type { ReactNode } from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/providers/theme-provider';

export type CardProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  variant?: 'default' | 'elevated' | 'outlined';
};

export function Card({
  children,
  style,
  onPress,
  padding = 'md',
  variant = 'default',
}: CardProps) {
  const { theme } = useAppTheme();

  const paddingStyle =
    padding === 'none'
      ? styles.paddingNone
      : padding === 'sm'
      ? styles.paddingSm
      : padding === 'lg'
      ? styles.paddingLg
      : styles.paddingMd;

  const variantStyle =
    variant === 'elevated'
      ? [styles.elevated, { backgroundColor: theme.surface, borderColor: theme.border }]
      : variant === 'outlined'
      ? [styles.outlined, { borderColor: theme.border }]
      : [styles.default, { backgroundColor: theme.surface, borderColor: theme.border }];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.base,
          variantStyle,
          paddingStyle,
          pressed && styles.pressed,
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View style={[styles.base, variantStyle, paddingStyle, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.md,
  },
  default: {
    borderWidth: 1,
  },
  outlined: {
    borderWidth: 1.5,
    backgroundColor: 'transparent',
  },
  elevated: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
  },
  paddingNone: {
    padding: 0,
  },
  paddingSm: {
    padding: Spacing.two,
  },
  paddingMd: {
    padding: Spacing.three,
  },
  paddingLg: {
    padding: Spacing.four,
  },
  pressed: {
    opacity: 0.85,
  },
});
