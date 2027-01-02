import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path } from 'react-native-svg';

import { useAppTheme } from '@/providers/theme-provider';

export type ProfileAvatarViewerModalProps = {
  visible: boolean;
  avatarUri?: string | null;
  displayName: string;
  username?: string | null;
  onClose: () => void;
  onEditPress?: () => void;
};

type ProfileAvatarViewerBodyProps = {
  visible: boolean;
  cleanAvatarUri: string | null;
  cleanName: string;
  handleText: string;
  onExited: (shouldEdit: boolean) => void;
  hasEditAction: boolean;
};

function CloseIcon({ size = 20, color = '#F8FAFC' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.2}
        d="M18 6L6 18M6 6l12 12"
      />
    </Svg>
  );
}

function ProfileAvatarViewerBody({
  visible,
  cleanAvatarUri,
  cleanName,
  handleText,
  onExited,
  hasEditAction,
}: ProfileAvatarViewerBodyProps) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const { theme, isCyborg } = useAppTheme();

  const [isClosing, setIsClosing] = useState(false);
  const pendingEditRef = useRef(false);

  const initials = cleanName.slice(0, 2).toUpperCase();
  const circleSize = Math.min(windowWidth - 64, 290);
  const effectiveClosing = isClosing || !visible;

  const openProgress = useSharedValue(reducedMotion ? 1 : 0);

  const handleExitComplete = useCallback(() => {
    const shouldEdit = pendingEditRef.current;
    pendingEditRef.current = false;
    onExited(shouldEdit);
  }, [onExited]);

  useEffect(() => {
    if (effectiveClosing) {
      if (reducedMotion) {
        openProgress.set(0);
        const timer = setTimeout(handleExitComplete, 0);
        return () => clearTimeout(timer);
      }
      openProgress.set(
        withTiming(
          0,
          {
            duration: 210,
            easing: Easing.in(Easing.cubic),
          },
          (finished) => {
            if (finished) {
              scheduleOnRN(handleExitComplete);
            }
          }
        )
      );
    } else if (reducedMotion) {
      openProgress.set(1);
    } else {
      openProgress.set(
        withSpring(1, {
          damping: 20,
          stiffness: 230,
          mass: 0.72,
        })
      );
    }
  }, [effectiveClosing, reducedMotion, openProgress, handleExitComplete]);

  const handleRequestClose = () => {
    if (effectiveClosing) return;
    setIsClosing(true);
  };

  const handleEditAvatar = () => {
    if (effectiveClosing) return;
    pendingEditRef.current = true;
    setIsClosing(true);
  };

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: openProgress.get(),
  }));

  const avatarFrameStyle = useAnimatedStyle(() => {
    const p = openProgress.get();
    return {
      width: circleSize,
      height: circleSize,
      borderRadius: circleSize / 2,
      borderWidth: 2.5,
      opacity: interpolate(p, [0, 0.35, 1], [0, 1, 1], 'clamp'),
      transform: [{ scale: interpolate(p, [0, 1], [0.42, 1]) }],
    };
  });

  const captionStyle = useAnimatedStyle(() => {
    const p = openProgress.get();
    return {
      opacity: interpolate(p, [0, 0.5, 1], [0, 0, 1], 'clamp'),
      transform: [{ translateY: interpolate(p, [0, 1], [14, 0], 'clamp') }],
    };
  });

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleRequestClose}
    >
      <View style={styles.root}>
        {/* Bulanık ve koyulaştırılmış arka plan */}
        <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]} pointerEvents="none">
          <BlurView
            intensity={Platform.OS === 'ios' ? 42 : 28}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />
          <View
            style={[
              StyleSheet.absoluteFill,
              styles.circleBackdropTint,
              { backgroundColor: isCyborg ? 'rgba(6, 9, 18, 0.72)' : 'rgba(4, 5, 8, 0.82)' },
            ]}
          />
        </Animated.View>

        {/* Dışa dokununca kapatma alanı */}
        <Pressable
          style={[StyleSheet.absoluteFill, styles.dismissArea]}
          onPress={handleRequestClose}
          accessibilityLabel="Profil fotoğrafı önizlemesini kapat"
        >
          {/* Merkezdeki büyük dairesel fotoğraf / avatar çerçevesi */}
          <Pressable onPress={(e) => e.stopPropagation()}>
            <Animated.View
              style={[
                styles.avatarFrame,
                {
                  backgroundColor: isCyborg ? '#13192D' : theme.surface,
                  borderColor: isCyborg ? 'rgba(192, 132, 252, 0.72)' : theme.primaryBorder,
                  shadowColor: isCyborg ? '#8B5CF6' : '#000000',
                  shadowOpacity: isCyborg ? 0.35 : 0.55,
                },
                avatarFrameStyle,
              ]}
            >
              {cleanAvatarUri ? (
                <Image
                  source={{ uri: cleanAvatarUri }}
                  style={styles.avatarImage}
                  contentFit="cover"
                />
              ) : (
                <View style={[styles.initialsFallback, { backgroundColor: theme.primaryBg }]}>
                  <Text style={[styles.initialsText, { color: theme.text }]}>{initials}</Text>
                </View>
              )}
            </Animated.View>
          </Pressable>
        </Pressable>

        {/* Alt bilgi alanı */}
        <Animated.View
          style={[
            styles.captionOverlay,
            { top: windowHeight / 2 + circleSize / 2 + 18 },
            captionStyle,
          ]}
          pointerEvents="box-none"
        >
          <Text style={[styles.captionName, { color: theme.text }]} numberOfLines={1}>
            {cleanName}
          </Text>
          {handleText ? (
            <Text style={[styles.captionHandle, { color: theme.primaryLight }]} numberOfLines={1}>
              {handleText}
            </Text>
          ) : null}

          {!cleanAvatarUri && hasEditAction ? (
            <TouchableOpacity
              style={[
                styles.addPhotoBtn,
                { backgroundColor: theme.primaryBg, borderColor: theme.primaryBorder },
              ]}
              activeOpacity={0.8}
              onPress={handleEditAvatar}
            >
              <Text style={styles.addPhotoBtnText}>Profil Fotoğrafı Ekle</Text>
            </TouchableOpacity>
          ) : null}
        </Animated.View>

        {/* Üst kapatma barı */}
        <Animated.View
          style={[
            styles.topBar,
            { top: Math.max(insets.top, 14) + 8 },
            backdropStyle,
          ]}
          pointerEvents="box-none"
        >
          <TouchableOpacity
            style={[
              styles.closeBtn,
              {
                backgroundColor: isCyborg ? 'rgba(15, 23, 42, 0.78)' : 'rgba(18, 19, 24, 0.88)',
                borderColor: theme.borderStrong,
              },
            ]}
            onPress={handleRequestClose}
            activeOpacity={0.78}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Kapat"
          >
            <CloseIcon size={20} color={theme.text} />
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

/**
 * Tek aşamalı dairesel profil fotoğrafı büyütme panosu:
 * Bulanık arka plan üzerinde ekranın ortasında büyük dairesel önizleme açılır;
 * dışa veya kapatma (X) butonuna dokunularak kapatılır.
 */
export function ProfileAvatarViewerModal({
  visible,
  avatarUri,
  displayName,
  username,
  onClose,
  onEditPress,
}: ProfileAvatarViewerModalProps) {
  const [hasMounted, setHasMounted] = useState(visible);

  if (visible && !hasMounted) {
    setHasMounted(true);
  }

  const handleExited = useCallback(
    (shouldEdit: boolean) => {
      setHasMounted(false);
      onClose();
      if (shouldEdit && onEditPress) {
        onEditPress();
      }
    },
    [onClose, onEditPress]
  );

  if (!hasMounted) {
    return null;
  }

  const cleanAvatarUri = avatarUri?.trim() || null;
  const cleanName = displayName.trim() || username?.trim() || 'Sporcu';
  const handleText = username?.trim() ? `@${username.trim()}` : '';

  return (
    <ProfileAvatarViewerBody
      visible={visible}
      cleanAvatarUri={cleanAvatarUri}
      cleanName={cleanName}
      handleText={handleText}
      onExited={handleExited}
      hasEditAction={Boolean(onEditPress)}
    />
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  circleBackdropTint: {
    backgroundColor: 'rgba(6, 9, 18, 0.72)',
  },
  dismissArea: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarFrame: {
    overflow: 'hidden',
    backgroundColor: '#13192D',
    borderColor: 'rgba(192, 132, 252, 0.72)',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 14,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  initialsFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
  },
  initialsText: {
    fontSize: 84,
    fontWeight: '900',
    color: '#F8FAFC',
    letterSpacing: 2,
  },
  captionOverlay: {
    position: 'absolute',
    left: 24,
    right: 24,
    alignItems: 'center',
    gap: 4,
  },
  captionName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#F8FAFC',
    textAlign: 'center',
  },
  captionHandle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#C084FC',
    marginBottom: 4,
  },
  addPhotoBtn: {
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.45)',
  },
  addPhotoBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#E9D5FF',
  },
  topBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
