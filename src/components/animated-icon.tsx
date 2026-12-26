import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { Dimensions, Platform, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  Keyframe,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { MOTION_EASING, safeEntering } from '@/lib/motion';

const INITIAL_SCALE_FACTOR = Dimensions.get('screen').height / 90;
const DURATION = 600;

export function AnimatedSplashOverlay() {
  const reducedMotion = useReducedMotion();
  const [animate, setAnimate] = useState(false);
  const [visible, setVisible] = useState(true);
  const overlayOpacity = useSharedValue(1);

  useEffect(() => {
    if (!animate || !visible || reducedMotion) return;
    overlayOpacity.set(
      withTiming(
        0,
        { duration: 420, easing: MOTION_EASING.easeOut },
        (finished) => {
          'worklet';
          if (finished) {
            scheduleOnRN(setVisible, false);
          }
        }
      )
    );
    // Safety fallback so the splash overlay can never stall on any Android OEM/ROM.
    const fallbackTimer = setTimeout(() => {
      setVisible(false);
    }, 750);
    return () => clearTimeout(fallbackTimer);
  }, [animate, overlayOpacity, reducedMotion, visible]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.get(),
  }));

  if (Platform.OS === 'web' || !visible || (animate && reducedMotion)) return null;

  const image = <Image style={styles.image} source={require('@/assets/images/icon.png')} contentFit="contain" />;

  return animate ? (
    <Animated.View style={[styles.splashOverlay, overlayStyle]}>
      {image}
    </Animated.View>
  ) : (
    <View
      onLayout={() => {
        SplashScreen.hideAsync().finally(() => {
          if (reducedMotion) {
            setVisible(false);
          } else {
            setAnimate(true);
          }
        });
      }}
      style={styles.splashOverlay}>
      {image}
    </View>
  );
}

const keyframe = new Keyframe({
  0: {
    transform: [{ scale: INITIAL_SCALE_FACTOR }],
  },
  100: {
    transform: [{ scale: 1 }],
    easing: Easing.elastic(0.7),
  },
});

const logoKeyframe = new Keyframe({
  0: {
    transform: [{ scale: 1.3 }],
    opacity: 0,
  },
  40: {
    transform: [{ scale: 1.3 }],
    opacity: 0,
    easing: Easing.elastic(0.7),
  },
  100: {
    opacity: 1,
    transform: [{ scale: 1 }],
    easing: Easing.elastic(0.7),
  },
});

const glowKeyframe = new Keyframe({
  0: {
    transform: [{ rotateZ: '0deg' }],
  },
  100: {
    transform: [{ rotateZ: '7200deg' }],
  },
});

export function AnimatedIcon() {
  const reducedMotion = useReducedMotion();
  return (
    <View style={styles.iconContainer}>
      <Animated.View
        entering={safeEntering(reducedMotion, glowKeyframe.duration(60 * 1000 * 4))}
        style={styles.glow}>
        <Image style={styles.glow} source={require('@/assets/images/logo-glow.png')} />
      </Animated.View>

      <Animated.View
        entering={safeEntering(reducedMotion, keyframe.duration(DURATION))}
        style={styles.background}
      />
      <Animated.View
        style={styles.imageContainer}
        entering={safeEntering(reducedMotion, logoKeyframe.duration(DURATION))}>
        <Image style={styles.image} source={require('@/assets/images/icon.png')} contentFit="contain" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  imageContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  glow: {
    width: 201,
    height: 201,
    position: 'absolute',
  },
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 128,
    height: 128,
    zIndex: 100,
  },
  image: {
    width: 76,
    height: 71,
  },
  background: {
    borderRadius: 40,
    experimental_backgroundImage: `linear-gradient(180deg, #3C9FFE, #0274DF)`,
    width: 128,
    height: 128,
    position: 'absolute',
  },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#0C0F18',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
});
