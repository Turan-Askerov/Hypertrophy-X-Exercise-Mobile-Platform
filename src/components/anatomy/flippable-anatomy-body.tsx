import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Body from 'react-native-body-highlighter';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { AnatomyBodyPartEntry } from '@/lib/anatomy-map';

const ANATOMY_COLORS = ['#E8833A', '#E64532'] as const;
const SPRING_CONFIG = {
  duration: 360,
  dampingRatio: 0.85,
};

export interface FlippableAnatomyBodyProps {
  bodyData: readonly AnatomyBodyPartEntry[];
  gender: 'male' | 'female';
  side: 'front' | 'back';
  scale: number;
  width: number;
  height: number;
  interactivePan?: boolean;
  onSideChange?: (nextSide: 'front' | 'back') => void;
  onTap?: () => void;
}

/**
 * 3D perspective (`rotateY`) Anterior <-> Posterior anatomical muscle map.
 * Uses pure JS MIT `react-native-body-highlighter` + `react-native-svg`
 * with Reanimated + Gesture Handler horizontal swipe-to-flip.
 */
export const FlippableAnatomyBody = React.memo(function FlippableAnatomyBody({
  bodyData,
  gender,
  side,
  scale,
  width,
  height,
  interactivePan = true,
  onSideChange,
  onTap,
}: FlippableAnatomyBodyProps) {
  const reducedMotion = useReducedMotion();
  const rotationY = useSharedValue(side === 'back' ? 180 : 0);
  const startRotationY = useSharedValue(side === 'back' ? 180 : 0);

  useEffect(() => {
    const target = side === 'back' ? 180 : 0;
    const currentNorm = ((rotationY.get() % 360) + 360) % 360;
    const currentSide: 'front' | 'back' =
      currentNorm > 90 && currentNorm < 270 ? 'back' : 'front';
    if (currentSide !== side) {
      rotationY.set(reducedMotion ? target : withSpring(target, SPRING_CONFIG));
    }
  }, [reducedMotion, rotationY, side]);

  const notifySide = (next: 'front' | 'back') => {
    onSideChange?.(next);
  };

  const panGesture = Gesture.Pan()
    .enabled(interactivePan)
    .activeOffsetX([-8, 8])
    .failOffsetY([-12, 12])
    .onStart(() => {
      startRotationY.set(rotationY.get());
    })
    .onUpdate((e) => {
      const dragSpan = Math.max(60, width * 0.8);
      rotationY.set(startRotationY.get() + (e.translationX / dragSpan) * 180);
    })
    .onEnd((e) => {
      const projected = rotationY.get() + e.velocityX * 0.08;
      const snapped = Math.round(projected / 180) * 180;
      const norm = ((snapped % 360) + 360) % 360;
      const nextSide: 'front' | 'back' = norm === 180 ? 'back' : 'front';
      rotationY.set(reducedMotion ? snapped : withSpring(snapped, SPRING_CONFIG));
      if (onSideChange) {
        scheduleOnRN(notifySide, nextSide);
      }
    });

  const tapGesture = Gesture.Tap()
    .enabled(Boolean(onTap))
    .maxDuration(250)
    .onEnd((_e, success) => {
      if (success && onTap) {
        scheduleOnRN(onTap);
      }
    });

  const composedGesture = onTap
    ? Gesture.Exclusive(panGesture, tapGesture)
    : panGesture;

  const frontStyle = useAnimatedStyle(() => {
    const norm = ((rotationY.get() % 360) + 360) % 360;
    const isFrontVisible = norm <= 90 || norm >= 270;
    return {
      opacity: isFrontVisible ? 1 : 0,
      transform: [{ perspective: 900 }, { rotateY: `${norm}deg` }],
    };
  });

  const backStyle = useAnimatedStyle(() => {
    const norm = ((rotationY.get() % 360) + 360) % 360;
    const isBackVisible = norm > 90 && norm < 270;
    const backAngle = norm + 180;
    return {
      opacity: isBackVisible ? 1 : 0,
      transform: [{ perspective: 900 }, { rotateY: `${backAngle}deg` }],
    };
  });

  return (
    <GestureDetector gesture={composedGesture}>
      <View style={[styles.stage, { width, height }]}>
        <Animated.View style={[styles.face, frontStyle]}>
          <Body
            data={bodyData}
            gender={gender}
            side="front"
            scale={scale}
            colors={ANATOMY_COLORS}
            defaultFill="#3A465C"
            defaultStroke="#141C2E"
            defaultStrokeWidth={1.1}
            border="#1F2B44"
          />
        </Animated.View>

        <Animated.View style={[styles.face, backStyle]}>
          <Body
            data={bodyData}
            gender={gender}
            side="back"
            scale={scale}
            colors={ANATOMY_COLORS}
            defaultFill="#3A465C"
            defaultStroke="#141C2E"
            defaultStrokeWidth={1.1}
            border="#1F2B44"
          />
        </Animated.View>
      </View>
    </GestureDetector>
  );
});

const styles = StyleSheet.create({
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  face: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backfaceVisibility: 'hidden',
  },
});
