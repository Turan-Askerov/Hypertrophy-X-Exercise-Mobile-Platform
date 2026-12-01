import React, { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Reanimated, {
  Easing as ReanimatedEasing,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

export interface ModernSwitchProps {
  value: boolean;
  onValueChange: (val: boolean) => void;
  disabled?: boolean;
  activeColor?: string;
  inactiveColor?: string;
  activeTrackBg?: string;
  inactiveTrackBg?: string;
  activeBorderColor?: string;
  inactiveBorderColor?: string;
  activeThumbColor?: string;
  inactiveThumbColor?: string;
}

const SWITCH_TIMING = {
  duration: 210,
  easing: ReanimatedEasing.bezier(0.25, 0.1, 0.25, 1),
};

export function ModernSwitch({
  value,
  onValueChange,
  disabled = false,
  activeColor = '#10B981',
  inactiveColor = '#64748B',
  activeTrackBg = 'rgba(16, 185, 129, 0.10)',
  inactiveTrackBg = 'rgba(255, 255, 255, 0.03)',
  activeBorderColor,
  inactiveBorderColor = 'rgba(255, 255, 255, 0.12)',
  activeThumbColor,
  inactiveThumbColor,
}: ModernSwitchProps) {
  const progress = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    progress.set(withTiming(value ? 1 : 0, SWITCH_TIMING));
  }, [value, progress]);

  const resolvedActiveBorder = activeBorderColor ?? activeColor;
  const resolvedActiveThumb = activeThumbColor ?? activeColor;
  const resolvedInactiveThumb = inactiveThumbColor ?? inactiveColor;

  const trackAnimatedStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      backgroundColor: interpolateColor(p, [0, 1], [inactiveTrackBg, activeTrackBg]),
      borderColor: interpolateColor(p, [0, 1], [inactiveBorderColor, resolvedActiveBorder]),
    };
  });

  const thumbAnimatedStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      backgroundColor: interpolateColor(p, [0, 1], [resolvedInactiveThumb, resolvedActiveThumb]),
      transform: [{ translateX: interpolate(p, [0, 1], [3, 23]) }],
    };
  });

  const handlePress = () => {
    if (disabled) return;
    const nextValue = !value;
    // Dokunma anında 120Hz UI thread'de başlat; ağ/React beklemeden akıcı kayma sağla
    progress.set(withTiming(nextValue ? 1 : 0, SWITCH_TIMING));
    onValueChange(nextValue);
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
    >
      <Reanimated.View style={[styles.track, trackAnimatedStyle]}>
        <Reanimated.View style={[styles.thumb, thumbAnimatedStyle]} />
      </Reanimated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 48,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
  },
  thumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 2.5,
    elevation: 1,
  },
});
