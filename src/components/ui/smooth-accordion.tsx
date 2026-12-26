import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

type SmoothAccordionBodyProps = {
  isOpen: boolean;
  animateOnMount: boolean;
  naturalHeightWhenSettled: boolean;
  onExited: () => void;
  children: React.ReactNode;
};

function SmoothAccordionBody({
  isOpen,
  animateOnMount,
  naturalHeightWhenSettled,
  onExited,
  children,
}: SmoothAccordionBodyProps) {
  const reducedMotion = useReducedMotion();
  const startSettledOpen = naturalHeightWhenSettled && isOpen && (!animateOnMount || reducedMotion);
  const [isSettledOpen, setIsSettledOpen] = useState(startSettledOpen);
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);

  if (prevIsOpen !== isOpen) {
    setPrevIsOpen(isOpen);
    if (isSettledOpen) {
      setIsSettledOpen(false);
    }
  }

  const startOpenImmediate = isOpen && (!animateOnMount || reducedMotion);
  const isOpenRef = useRef(isOpen);
  const measuredHeight = useSharedValue(0);
  const heightProgress = useSharedValue(startOpenImmediate ? 1 : 0);
  const contentOpacity = useSharedValue(startOpenImmediate ? 1 : 0);
  const contentDriftY = useSharedValue(startOpenImmediate ? 0 : -8);
  const isNaturalMode = useSharedValue(startSettledOpen ? 1 : 0);

  const handleSettledOpen = useCallback(() => {
    if (!isOpenRef.current) return;
    setIsSettledOpen(true);
  }, []);

  useLayoutEffect(() => {
    isOpenRef.current = isOpen;
    isNaturalMode.set(isSettledOpen && isOpen && naturalHeightWhenSettled ? 1 : 0);
  }, [isOpen, isSettledOpen, naturalHeightWhenSettled, isNaturalMode]);

  useEffect(() => {
    if (isSettledOpen) return;

    if (reducedMotion) {
      if (isOpen) {
        heightProgress.set(1);
        contentOpacity.set(1);
        contentDriftY.set(0);
        if (naturalHeightWhenSettled) {
          handleSettledOpen();
        }
      } else {
        heightProgress.set(0);
        contentOpacity.set(0);
        contentDriftY.set(-6);
        onExited();
      }
      return;
    }

    if (isOpen) {
      heightProgress.set(
        withTiming(
          1,
          {
            duration: 480,
            easing: Easing.inOut(Easing.quad),
          },
          (finished) => {
            if (finished && naturalHeightWhenSettled) {
              scheduleOnRN(handleSettledOpen);
            }
          }
        )
      );
      contentOpacity.set(
        withDelay(
          90,
          withTiming(1, {
            duration: 540,
            easing: Easing.inOut(Easing.quad),
          })
        )
      );
      contentDriftY.set(
        withDelay(
          90,
          withTiming(0, {
            duration: 540,
            easing: Easing.inOut(Easing.quad),
          })
        )
      );
    } else {
      contentOpacity.set(
        withTiming(0, {
          duration: 240,
          easing: Easing.out(Easing.ease),
        })
      );
      contentDriftY.set(
        withTiming(-6, {
          duration: 240,
          easing: Easing.out(Easing.ease),
        })
      );
      heightProgress.set(
        withDelay(
          60,
          withTiming(
            0,
            {
              duration: 480,
              easing: Easing.inOut(Easing.quad),
            },
            (finished) => {
              if (finished) {
                scheduleOnRN(onExited);
              }
            }
          )
        )
      );
    }
  }, [
    isOpen,
    isSettledOpen,
    naturalHeightWhenSettled,
    reducedMotion,
    heightProgress,
    contentOpacity,
    contentDriftY,
    handleSettledOpen,
    onExited,
  ]);

  const outerStyle = useAnimatedStyle(() => {
    if (isNaturalMode.get() === 1 || reducedMotion) {
      return {
        height: 'auto' as const,
        overflow: 'visible' as const,
      };
    }
    return {
      height: measuredHeight.get() * heightProgress.get(),
      overflow: 'hidden' as const,
    };
  });

  const innerStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.get(),
    transform: [{ translateY: contentDriftY.get() }],
  }));

  return (
    <Animated.View style={[styles.accordionOuter, outerStyle]}>
      <Animated.View
        onLayout={(e) => {
          const h = Math.ceil(e.nativeEvent.layout.height);
          if (h > 0 && Math.abs(h - measuredHeight.get()) > 1) {
            measuredHeight.set(h);
          }
        }}
        style={[
          isSettledOpen || reducedMotion ? styles.accordionInnerNatural : styles.accordionInner,
          innerStyle,
        ]}
      >
        {children}
      </Animated.View>
    </Animated.View>
  );
}

/**
 * 120Hz pure UI-thread Reanimated accordion container.
 * Lazily unmounts collapsed children once the close animation completes.
 */
export const SmoothAccordion = React.memo(function SmoothAccordion({
  isOpen,
  naturalHeightWhenSettled = false,
  children,
}: {
  isOpen: boolean;
  naturalHeightWhenSettled?: boolean;
  children: React.ReactNode;
}) {
  const [hasMounted, setHasMounted] = useState(isOpen);
  const [animateOnMount, setAnimateOnMount] = useState(false);
  const isOpenRef = useRef(isOpen);

  useLayoutEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  if (isOpen && !hasMounted) {
    setHasMounted(true);
    setAnimateOnMount(true);
  }

  const handleExited = useCallback(() => {
    if (isOpenRef.current) return;
    setHasMounted(false);
    setAnimateOnMount(false);
  }, []);

  if (!hasMounted) return null;

  return (
    <SmoothAccordionBody
      isOpen={isOpen}
      animateOnMount={animateOnMount}
      naturalHeightWhenSettled={naturalHeightWhenSettled}
      onExited={handleExited}
    >
      {children}
    </SmoothAccordionBody>
  );
});

/**
 * Smoothly rotates an accordion chevron icon between closed (0deg) and open (180deg).
 */
export const SmoothAccordionChevron = React.memo(function SmoothAccordionChevron({
  isOpen,
  children,
}: {
  isOpen: boolean;
  children: React.ReactNode;
}) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(isOpen ? 1 : 0);

  useEffect(() => {
    const target = isOpen ? 1 : 0;
    if (reducedMotion) {
      progress.set(target);
      return;
    }
    progress.set(
      withTiming(target, {
        duration: 360,
        easing: Easing.inOut(Easing.quad),
      })
    );
  }, [isOpen, progress, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${progress.get() * 180}deg` }],
  }));

  return (
    <Animated.View style={[styles.chevronWrap, animatedStyle]}>
      <View collapsable={false}>{children}</View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  accordionOuter: {
    position: 'relative',
  },
  accordionInner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  accordionInnerNatural: {
    position: 'relative',
  },
  chevronWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
