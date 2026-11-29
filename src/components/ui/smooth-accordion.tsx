import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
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
  const [isSettledOpen, setIsSettledOpen] = useState(
    naturalHeightWhenSettled && isOpen && !animateOnMount
  );
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);

  if (prevIsOpen !== isOpen) {
    setPrevIsOpen(isOpen);
    if (isSettledOpen) {
      setIsSettledOpen(false);
    }
  }

  const startOpenImmediate = isOpen && !animateOnMount;
  const measuredHeight = useSharedValue(0);
  const heightProgress = useSharedValue(startOpenImmediate ? 1 : 0);
  const contentOpacity = useSharedValue(startOpenImmediate ? 1 : 0);
  const contentDriftY = useSharedValue(startOpenImmediate ? 0 : -8);

  useEffect(() => {
    if (isSettledOpen) return;

    if (isOpen) {
      heightProgress.value = withTiming(1, {
        duration: 480,
        easing: Easing.inOut(Easing.quad),
      });
      contentOpacity.value = withDelay(
        90,
        withTiming(
          1,
          {
            duration: 540,
            easing: Easing.inOut(Easing.quad),
          },
          (finished) => {
            if (finished && naturalHeightWhenSettled) {
              scheduleOnRN(setIsSettledOpen, true);
            }
          }
        )
      );
      contentDriftY.value = withDelay(
        90,
        withTiming(0, {
          duration: 540,
          easing: Easing.inOut(Easing.quad),
        })
      );
    } else {
      contentOpacity.value = withTiming(0, {
        duration: 240,
        easing: Easing.out(Easing.ease),
      });
      contentDriftY.value = withTiming(-6, {
        duration: 240,
        easing: Easing.out(Easing.ease),
      });
      heightProgress.value = withDelay(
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
      );
    }
  }, [
    isOpen,
    isSettledOpen,
    naturalHeightWhenSettled,
    heightProgress,
    contentOpacity,
    contentDriftY,
    onExited,
  ]);

  const outerStyle = useAnimatedStyle(() => ({
    height: measuredHeight.value * heightProgress.value,
    overflow: 'hidden',
  }));

  const innerStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
    transform: [{ translateY: contentDriftY.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.accordionOuter,
        isSettledOpen ? styles.accordionOuterNatural : outerStyle,
      ]}
    >
      <Animated.View
        onLayout={(e) => {
          const h = Math.ceil(e.nativeEvent.layout.height);
          if (h > 0 && Math.abs(h - measuredHeight.value) > 1) {
            measuredHeight.value = h;
          }
        }}
        style={[
          isSettledOpen ? styles.accordionInnerNatural : styles.accordionInner,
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

  if (isOpen && !hasMounted) {
    setHasMounted(true);
    setAnimateOnMount(true);
  }

  const handleExited = useCallback(() => {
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
  const progress = useSharedValue(isOpen ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(isOpen ? 1 : 0, {
      duration: 360,
      easing: Easing.inOut(Easing.quad),
    });
  }, [isOpen, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${progress.value * 180}deg` }],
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
    overflow: 'hidden',
  },
  accordionOuterNatural: {
    overflow: 'visible',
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
