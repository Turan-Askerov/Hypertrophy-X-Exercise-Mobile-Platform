import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Keyboard,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import {
  APP_THEME_OPTIONS,
  type AppThemeId,
  type AppThemeTokens,
  type SelectableAppThemeId,
  isAppThemeSelectable,
} from '@/lib/app-theme';
import { useAppTheme } from '@/providers/theme-provider';

const defaultModalColors = {
  purpleLight: '#C084FC',
  amberLight: '#FBBF24',
  cyan: '#38BDF8',
};

function DumbbellIcon({
  color = defaultModalColors.cyan,
  size = 20,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M6 5v14M18 5v14M2 9v6M22 9v6M6 12h12"
      />
    </Svg>
  );
}

function ScaleIcon({
  color = defaultModalColors.purpleLight,
  size = 20,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M3 6l9-4 9 4M12 2v20M5 18h14M6 18l-3-7h6l-3 7zm12 0l-3-7h6l-3 7z"
      />
    </Svg>
  );
}

function RulerIcon({
  color = defaultModalColors.cyan,
  size = 18,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Rect x="2" y="7" width="20" height="10" rx="2" strokeWidth="2" />
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M6 7v4M10 7v3M14 7v4M18 7v3"
      />
    </Svg>
  );
}

function CyborgIcon({
  color = '#C084FC',
  size = 20,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Rect x="5" y="5" width="14" height="14" rx="3" strokeWidth="2" />
      <Rect x="9" y="9" width="6" height="6" rx="1.2" strokeWidth="2" />
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"
      />
    </Svg>
  );
}

function MoonIcon({
  color = defaultModalColors.amberLight,
  size = 20,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
      />
    </Svg>
  );
}

function SunIcon({
  color = defaultModalColors.amberLight,
  size = 20,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="12" r="5" strokeWidth="2" />
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M12 1v2m0 18v2M4.22 4.22l1.42 1.42m12.72 12.72l1.42 1.42M1 12h2m18 0h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"
      />
    </Svg>
  );
}

function LockMiniIcon({
  color = '#94A3B8',
  size = 12,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Rect x="5" y="11" width="14" height="10" rx="2" strokeWidth="2.2" />
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
        d="M8 11V7a4 4 0 018 0v4"
      />
    </Svg>
  );
}

function ThemePaletteIcon({
  color = defaultModalColors.purpleLight,
  size = 20,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"
      />
    </Svg>
  );
}

// ─── Otomatik Klavye Kaydırma Hesaplayıcı ───
function calculateAutoKeyboardShift(params: {
  keyboardScreenY?: number;
  keyboardHeight: number;
  containerLayoutY: number;
  containerHeight: number;
  sheetHeight: number;
  statusBarInset?: number;
}): number {
  const {
    keyboardScreenY = 0,
    keyboardHeight,
    containerLayoutY,
    containerHeight,
    sheetHeight,
    statusBarInset = 44,
  } = params;

  if (keyboardHeight <= 0) return 0;

  const screenH = Dimensions.get('screen').height;
  const windowH = Dimensions.get('window').height;
  const baseScreenHeight = Math.max(screenH, windowH);

  const isAlreadyResizedBySystem = containerHeight <= baseScreenHeight - keyboardHeight * 0.7;
  if (isAlreadyResizedBySystem) {
    return 0;
  }

  const actualKeyboardTop =
    keyboardScreenY > 0 && keyboardScreenY < baseScreenHeight
      ? keyboardScreenY
      : baseScreenHeight - keyboardHeight;

  const containerScreenBottom = containerLayoutY + containerHeight;
  const overlap = Math.max(0, containerScreenBottom - actualKeyboardTop);
  if (overlap <= 0) return 0;

  const maxAllowedShift = Math.max(0, containerHeight - sheetHeight - statusBarInset);
  return Math.min(overlap, maxAllowedShift);
}

// ─── Sürüklenebilir Hakkında Alt Panosu ───
export function AboutBottomSheetModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { theme } = useAppTheme();
  const sheetStyles = useMemo(() => createSheetStyles(theme), [theme]);
  const estimatedSheetHeight = 360;
  const [sheetHeight, setSheetHeight] = useState(estimatedSheetHeight);

  const [translateY] = useState(() => new Animated.Value(estimatedSheetHeight));
  const [backdropAnim] = useState(() => new Animated.Value(0));

  const openSheet = useCallback(() => {
    translateY.setValue(sheetHeight || estimatedSheetHeight);
    backdropAnim.setValue(0);

    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 1,
        duration: 250,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        damping: 24,
        mass: 0.8,
        stiffness: 220,
        restDisplacementThreshold: 0.1,
        restSpeedThreshold: 0.1,
        useNativeDriver: false,
      }),
    ]).start();
  }, [backdropAnim, estimatedSheetHeight, sheetHeight, translateY]);

  const closeSheet = useCallback(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: sheetHeight || estimatedSheetHeight,
        duration: 220,
        easing: Easing.bezier(0.25, 0.1, 0.25, 1),
        useNativeDriver: false,
      }),
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        onClose();
      }
    });
  }, [backdropAnim, estimatedSheetHeight, onClose, sheetHeight, translateY]);

  useEffect(() => {
    if (visible) {
      openSheet();
    }
  }, [visible, openSheet]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return gestureState.dy > 1 || Math.abs(gestureState.dy) > 2;
        },
        onMoveShouldSetPanResponderCapture: (_, gestureState) => {
          return gestureState.dy > 1 || Math.abs(gestureState.dy) > 2;
        },
        onPanResponderGrant: () => {
          translateY.stopAnimation();
        },
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dy > 0) {
            translateY.setValue(gestureState.dy);
            const fade = Math.max(0.2, 1 - gestureState.dy / (sheetHeight * 1.1));
            backdropAnim.setValue(fade);
          } else {
            translateY.setValue(gestureState.dy * 0.18);
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          const shouldDismiss = gestureState.dy > 70 || gestureState.vy > 0.4;
          if (shouldDismiss) {
            closeSheet();
          } else {
            Animated.parallel([
              Animated.spring(translateY, {
                toValue: 0,
                damping: 22,
                mass: 0.8,
                stiffness: 240,
                useNativeDriver: false,
              }),
              Animated.timing(backdropAnim, {
                toValue: 1,
                duration: 160,
                easing: Easing.out(Easing.quad),
                useNativeDriver: false,
              }),
            ]).start();
          }
        },
      }),
    [backdropAnim, closeSheet, sheetHeight, translateY]
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeSheet}
      statusBarTranslucent
    >
      <View style={sheetStyles.modalRootContainer}>
        <Animated.View style={[sheetStyles.modalBackdrop, { opacity: backdropAnim }]}>
          <Pressable style={sheetStyles.modalBackdropTapInner} onPress={closeSheet} />
        </Animated.View>

        <Animated.View
          style={[
            sheetStyles.modalSheet,
            {
              transform: [{ translateY }],
            },
          ]}
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height;
            if (h > 0 && Math.abs(h - sheetHeight) > 2) {
              setSheetHeight(h);
            }
          }}
        >
          <View {...panResponder.panHandlers} style={sheetStyles.modalDragHandleZone}>
            <View style={sheetStyles.modalHandle} />
          </View>

          <View style={sheetStyles.modalHeaderRow}>
            <View {...panResponder.panHandlers} style={sheetStyles.flexOne}>
              <Text style={sheetStyles.modalTitle}>Hypertrophy-X Hakkında</Text>
              <Text style={sheetStyles.modalDesc}>Aşağı sürükleyerek kapatabilirsiniz</Text>
            </View>
          </View>

          <Text style={sheetStyles.aboutIntroText}>
            Hipertrofi odaklı bilimsel antrenman, RIR/RPE takibi, progresif aşırı yükleme ve hacim
            optimizasyon platformu.
          </Text>

          <View style={sheetStyles.aboutRow}>
            <Text style={sheetStyles.aboutLabel}>Sürüm</Text>
            <Text style={sheetStyles.aboutVal}>v4.0.0 (Production)</Text>
          </View>
          <View style={sheetStyles.aboutRow}>
            <Text style={sheetStyles.aboutLabel}>Framework</Text>
            <Text style={sheetStyles.aboutVal}>Expo SDK 58 / React Native</Text>
          </View>
          <View style={sheetStyles.aboutRow}>
            <Text style={sheetStyles.aboutLabel}>Geliştirici</Text>
            <Text style={sheetStyles.aboutVal}>Turan Asgarlı</Text>
          </View>

          <View style={sheetStyles.sheetBottomExtension} pointerEvents="none" />
        </Animated.View>
      </View>
    </Modal>
  );
}

// ─── Modern & Sürüklenebilir Tema Tercihi Alt Panosu ───
export function ThemeBottomSheetModal({
  visible,
  onClose,
  currentTheme,
  onSelectTheme,
}: {
  visible: boolean;
  onClose: () => void;
  currentTheme: SelectableAppThemeId;
  onSelectTheme: (theme: SelectableAppThemeId) => void;
}) {
  const { theme } = useAppTheme();
  const sheetStyles = useMemo(() => createSheetStyles(theme), [theme]);
  const themeModalStyles = useMemo(() => createThemeModalStyles(theme), [theme]);
  const estimatedSheetHeight = 490;
  const [sheetHeight, setSheetHeight] = useState(estimatedSheetHeight);
  const [containerHeight, setContainerHeight] = useState(0);
  const [containerLayoutY, setContainerLayoutY] = useState(0);

  const [translateY] = useState(() => new Animated.Value(estimatedSheetHeight));
  const [backdropAnim] = useState(() => new Animated.Value(0));
  const [keyboardShiftAnim] = useState(() => new Animated.Value(0));

  const openSheet = useCallback(() => {
    translateY.setValue(sheetHeight || estimatedSheetHeight);
    backdropAnim.setValue(0);
    keyboardShiftAnim.setValue(0);

    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 1,
        duration: 250,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        damping: 24,
        mass: 0.8,
        stiffness: 220,
        restDisplacementThreshold: 0.1,
        restSpeedThreshold: 0.1,
        useNativeDriver: false,
      }),
    ]).start();
  }, [backdropAnim, estimatedSheetHeight, keyboardShiftAnim, sheetHeight, translateY]);

  const closeSheet = useCallback(() => {
    Keyboard.dismiss();
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: sheetHeight || estimatedSheetHeight,
        duration: 220,
        easing: Easing.bezier(0.25, 0.1, 0.25, 1),
        useNativeDriver: false,
      }),
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
      Animated.timing(keyboardShiftAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        onClose();
      }
    });
  }, [backdropAnim, estimatedSheetHeight, keyboardShiftAnim, onClose, sheetHeight, translateY]);

  useEffect(() => {
    if (visible) {
      openSheet();
    }
  }, [visible, openSheet]);

  useEffect(() => {
    if (!visible) {
      keyboardShiftAnim.setValue(0);
      return;
    }

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (e: {
      endCoordinates?: { height?: number; screenY?: number };
      duration?: number;
    }) => {
      const kHeight = e?.endCoordinates?.height || 0;
      const kScreenY = e?.endCoordinates?.screenY;
      const duration = e?.duration || 220;

      const targetShift = calculateAutoKeyboardShift({
        keyboardScreenY: kScreenY,
        keyboardHeight: kHeight,
        containerLayoutY,
        containerHeight,
        sheetHeight,
        statusBarInset: 44,
      });

      Animated.timing(keyboardShiftAnim, {
        toValue: targetShift,
        duration: Math.max(160, duration),
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    };

    const onHide = (e: { duration?: number }) => {
      const duration = e?.duration || 200;
      Animated.timing(keyboardShiftAnim, {
        toValue: 0,
        duration: Math.max(140, duration),
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    };

    const subShow = Keyboard.addListener(showEvent, onShow);
    const subHide = Keyboard.addListener(hideEvent, onHide);

    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, [containerHeight, containerLayoutY, keyboardShiftAnim, sheetHeight, visible]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return gestureState.dy > 1 || Math.abs(gestureState.dy) > 2;
        },
        onMoveShouldSetPanResponderCapture: (_, gestureState) => {
          return gestureState.dy > 1 || Math.abs(gestureState.dy) > 2;
        },
        onPanResponderGrant: () => {
          translateY.stopAnimation();
        },
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dy > 0) {
            translateY.setValue(gestureState.dy);
            const fade = Math.max(0.2, 1 - gestureState.dy / (sheetHeight * 1.1));
            backdropAnim.setValue(fade);
          } else {
            translateY.setValue(gestureState.dy * 0.18);
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          const shouldDismiss = gestureState.dy > 70 || gestureState.vy > 0.4;
          if (shouldDismiss) {
            closeSheet();
          } else {
            Animated.parallel([
              Animated.spring(translateY, {
                toValue: 0,
                damping: 22,
                mass: 0.8,
                stiffness: 240,
                useNativeDriver: false,
              }),
              Animated.timing(backdropAnim, {
                toValue: 1,
                duration: 160,
                easing: Easing.out(Easing.quad),
                useNativeDriver: false,
              }),
            ]).start();
          }
        },
      }),
    [backdropAnim, closeSheet, sheetHeight, translateY]
  );

  const themeVisualConfig: Record<
    AppThemeId,
    {
      badgeBg: string;
      badgeBorder: string;
      badgeColor: string;
      iconBg: string;
      iconBorder: string;
      icon: () => React.ReactNode;
      preview: () => React.ReactNode;
    }
  > = {
    cyborg: {
      badgeBg: 'rgba(139, 92, 246, 0.14)',
      badgeBorder: 'rgba(139, 92, 246, 0.40)',
      badgeColor: '#C084FC',
      iconBg: 'rgba(139, 92, 246, 0.14)',
      iconBorder: 'rgba(139, 92, 246, 0.38)',
      icon: () => <CyborgIcon color="#C084FC" size={22} />,
      preview: () => (
        <View style={themeModalStyles.previewCyborgBox}>
          <View style={themeModalStyles.previewCyborgHeader} />
          <View style={themeModalStyles.previewCyborgLine1} />
          <View style={themeModalStyles.previewCyborgLine2} />
        </View>
      ),
    },
    dark: {
      badgeBg: 'rgba(167, 139, 250, 0.12)',
      badgeBorder: 'rgba(167, 139, 250, 0.28)',
      badgeColor: '#A78BFA',
      iconBg: 'rgba(255, 255, 255, 0.06)',
      iconBorder: 'rgba(255, 255, 255, 0.14)',
      icon: () => <MoonIcon color="#A78BFA" size={21} />,
      preview: () => (
        <View style={themeModalStyles.previewMatteDarkBox}>
          <View style={themeModalStyles.previewMatteDarkHeader} />
          <View style={themeModalStyles.previewMatteDarkLine1} />
          <View style={themeModalStyles.previewMatteDarkLine2} />
        </View>
      ),
    },
    light: {
      badgeBg: 'rgba(245, 158, 11, 0.14)',
      badgeBorder: 'rgba(245, 158, 11, 0.35)',
      badgeColor: '#FBBF24',
      iconBg: 'rgba(245, 158, 11, 0.10)',
      iconBorder: 'rgba(245, 158, 11, 0.28)',
      icon: () => <SunIcon color="#FBBF24" size={22} />,
      preview: () => (
        <View style={themeModalStyles.previewLightBox}>
          <View style={themeModalStyles.previewLightHeader} />
          <View style={themeModalStyles.previewLightLine1} />
          <View style={themeModalStyles.previewLightLine2} />
        </View>
      ),
    },
  };

  const handleSelect = (id: AppThemeId) => {
    if (!isAppThemeSelectable(id)) {
      return;
    }
    onSelectTheme(id);
    setTimeout(() => {
      closeSheet();
    }, 180);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeSheet}
      statusBarTranslucent
    >
      <View
        style={sheetStyles.modalRootContainer}
        onLayout={(e) => {
          const { y, height } = e.nativeEvent.layout;
          setContainerLayoutY(y);
          setContainerHeight(height);
        }}
      >
        <Animated.View style={[sheetStyles.modalBackdrop, { opacity: backdropAnim }]}>
          <Pressable style={sheetStyles.modalBackdropTapInner} onPress={closeSheet} />
        </Animated.View>

        <Animated.View
          style={[
            sheetStyles.modalSheet,
            {
              transform: [
                {
                  translateY: Animated.subtract(translateY, keyboardShiftAnim),
                },
              ],
            },
          ]}
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height;
            if (h > 0 && Math.abs(h - sheetHeight) > 2) {
              setSheetHeight(h);
            }
          }}
        >
          <View {...panResponder.panHandlers} style={sheetStyles.modalDragHandleZone}>
            <View style={sheetStyles.modalHandle} />
          </View>

          <View style={sheetStyles.modalHeaderRow}>
            <View {...panResponder.panHandlers} style={sheetStyles.flexOne}>
              <View style={sheetStyles.titleIconRow}>
                <ThemePaletteIcon size={20} color={theme.primaryLight} />
                <Text style={sheetStyles.modalTitle}>Tema Tercihi</Text>
              </View>
              <Text style={sheetStyles.modalDesc}>
                Uygulama arayüzünün görsel görünümünü seçin
              </Text>
            </View>
          </View>

          <View style={themeModalStyles.optionsList}>
            {APP_THEME_OPTIONS.map((opt) => {
              const visual = themeVisualConfig[opt.id];
              const isSelected = opt.selectable && currentTheme === opt.id;
              const isDisabled = !opt.selectable;

              return (
                <TouchableOpacity
                  key={opt.id}
                  style={[
                    themeModalStyles.themeCard,
                    isSelected && themeModalStyles.themeCardSelected,
                    isDisabled && themeModalStyles.themeCardDisabled,
                  ]}
                  onPress={() => handleSelect(opt.id)}
                  disabled={isDisabled}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected, disabled: isDisabled }}
                >
                  <View
                    style={[
                      themeModalStyles.themeIconBox,
                      { backgroundColor: visual.iconBg, borderColor: visual.iconBorder },
                    ]}
                  >
                    {visual.icon()}
                  </View>

                  <View style={themeModalStyles.themeInfoCol}>
                    <View style={themeModalStyles.themeTitleRow}>
                      <Text
                        style={[
                          themeModalStyles.themeTitle,
                          isDisabled && themeModalStyles.themeTitleDisabled,
                        ]}
                      >
                        {opt.title}
                      </Text>
                      {opt.badge ? (
                        <View
                          style={[
                            themeModalStyles.themeBadge,
                            {
                              backgroundColor: visual.badgeBg,
                              borderColor: visual.badgeBorder,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              themeModalStyles.themeBadgeText,
                              { color: visual.badgeColor },
                            ]}
                          >
                            {opt.badge}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={themeModalStyles.themeSubtitle} numberOfLines={2}>
                      {opt.subtitle}
                    </Text>
                  </View>

                  <View style={themeModalStyles.previewContainer}>{visual.preview()}</View>

                  {isDisabled ? (
                    <View style={themeModalStyles.radioLockedWrap}>
                      <LockMiniIcon color={theme.textDim} size={12} />
                    </View>
                  ) : (
                    <View
                      style={[
                        themeModalStyles.radioOuter,
                        isSelected && themeModalStyles.radioOuterSelected,
                      ]}
                    >
                      {isSelected ? <View style={themeModalStyles.radioInner} /> : null}
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={themeModalStyles.tipBox}>
            <Text style={themeModalStyles.tipIcon}>💡</Text>
            <Text style={themeModalStyles.tipText}>
              {currentTheme === 'cyborg'
                ? 'Cyborg teması siber-lacivert zemin ve neon mor vurgularıyla Hypertrophy-X imza görünümünü sunar.'
                : 'Koyu tema, parlayan neon çerçevelerden arındırılmış saf obsidyen siyahı ve sade grafit yüzeylerle odaklanma ve AMOLED pil tasarrufu sunar.'}
            </Text>
          </View>

          <View style={sheetStyles.sheetBottomExtension} pointerEvents="none" />
        </Animated.View>
      </View>
    </Modal>
  );
}

// ─── Modern & Sürüklenebilir Birim Tercihleri Alt Panosu ───
export function UnitsBottomSheetModal({
  visible,
  onClose,
  weightUnit,
  bodyMeasurementUnit,
  onSave,
}: {
  visible: boolean;
  onClose: () => void;
  weightUnit: 'kg' | 'lbs';
  bodyMeasurementUnit: 'cm' | 'in';
  onSave: (units: { weight: 'kg' | 'lbs'; body: 'cm' | 'in' }) => void;
}) {
  const { theme } = useAppTheme();
  const sheetStyles = useMemo(() => createSheetStyles(theme), [theme]);
  const unitsModalStyles = useMemo(() => createUnitsModalStyles(theme), [theme]);
  const estimatedSheetHeight = 310;
  const [sheetHeight, setSheetHeight] = useState(estimatedSheetHeight);
  const [containerHeight, setContainerHeight] = useState(0);
  const [containerLayoutY, setContainerLayoutY] = useState(0);

  const [selectedWeight, setSelectedWeight] = useState<'kg' | 'lbs'>(weightUnit);
  const [selectedBody, setSelectedBody] = useState<'cm' | 'in'>(bodyMeasurementUnit);

  const [translateY] = useState(() => new Animated.Value(estimatedSheetHeight));
  const [backdropAnim] = useState(() => new Animated.Value(0));
  const [keyboardShiftAnim] = useState(() => new Animated.Value(0));

  const openSheet = useCallback(() => {
    translateY.setValue(sheetHeight || estimatedSheetHeight);
    backdropAnim.setValue(0);
    keyboardShiftAnim.setValue(0);

    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 1,
        duration: 250,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        damping: 24,
        mass: 0.8,
        stiffness: 220,
        restDisplacementThreshold: 0.1,
        restSpeedThreshold: 0.1,
        useNativeDriver: false,
      }),
    ]).start();
  }, [backdropAnim, estimatedSheetHeight, keyboardShiftAnim, sheetHeight, translateY]);

  const closeSheet = useCallback(() => {
    Keyboard.dismiss();
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: sheetHeight || estimatedSheetHeight,
        duration: 220,
        easing: Easing.bezier(0.25, 0.1, 0.25, 1),
        useNativeDriver: false,
      }),
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
      Animated.timing(keyboardShiftAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        onClose();
      }
    });
  }, [backdropAnim, estimatedSheetHeight, keyboardShiftAnim, onClose, sheetHeight, translateY]);

  useEffect(() => {
    if (visible) {
      openSheet();
    }
  }, [visible, openSheet]);

  useEffect(() => {
    if (!visible) {
      keyboardShiftAnim.setValue(0);
      return;
    }

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (e: {
      endCoordinates?: { height?: number; screenY?: number };
      duration?: number;
    }) => {
      const kHeight = e?.endCoordinates?.height || 0;
      const kScreenY = e?.endCoordinates?.screenY;
      const duration = e?.duration || 220;

      const targetShift = calculateAutoKeyboardShift({
        keyboardScreenY: kScreenY,
        keyboardHeight: kHeight,
        containerLayoutY,
        containerHeight,
        sheetHeight,
        statusBarInset: 44,
      });

      Animated.timing(keyboardShiftAnim, {
        toValue: targetShift,
        duration: Math.max(160, duration),
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    };

    const onHide = (e: { duration?: number }) => {
      const duration = e?.duration || 200;
      Animated.timing(keyboardShiftAnim, {
        toValue: 0,
        duration: Math.max(140, duration),
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    };

    const subShow = Keyboard.addListener(showEvent, onShow);
    const subHide = Keyboard.addListener(hideEvent, onHide);

    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, [containerHeight, containerLayoutY, keyboardShiftAnim, sheetHeight, visible]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return gestureState.dy > 1 || Math.abs(gestureState.dy) > 2;
        },
        onMoveShouldSetPanResponderCapture: (_, gestureState) => {
          return gestureState.dy > 1 || Math.abs(gestureState.dy) > 2;
        },
        onPanResponderGrant: () => {
          translateY.stopAnimation();
        },
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dy > 0) {
            translateY.setValue(gestureState.dy);
            const fade = Math.max(0.2, 1 - gestureState.dy / (sheetHeight * 1.1));
            backdropAnim.setValue(fade);
          } else {
            translateY.setValue(gestureState.dy * 0.18);
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          const shouldDismiss = gestureState.dy > 70 || gestureState.vy > 0.4;
          if (shouldDismiss) {
            closeSheet();
          } else {
            Animated.parallel([
              Animated.spring(translateY, {
                toValue: 0,
                damping: 22,
                mass: 0.8,
                stiffness: 240,
                useNativeDriver: false,
              }),
              Animated.timing(backdropAnim, {
                toValue: 1,
                duration: 160,
                easing: Easing.out(Easing.quad),
                useNativeDriver: false,
              }),
            ]).start();
          }
        },
      }),
    [backdropAnim, closeSheet, sheetHeight, translateY]
  );

  const handleSave = () => {
    onSave({
      weight: selectedWeight,
      body: selectedBody,
    });
    closeSheet();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeSheet}
      statusBarTranslucent
    >
      <View
        style={sheetStyles.modalRootContainer}
        onLayout={(e) => {
          const { y, height } = e.nativeEvent.layout;
          setContainerLayoutY(y);
          setContainerHeight(height);
        }}
      >
        <Animated.View style={[sheetStyles.modalBackdrop, { opacity: backdropAnim }]}>
          <Pressable style={sheetStyles.modalBackdropTapInner} onPress={closeSheet} />
        </Animated.View>

        <Animated.View
          style={[
            sheetStyles.modalSheet,
            {
              transform: [
                {
                  translateY: Animated.subtract(translateY, keyboardShiftAnim),
                },
              ],
            },
          ]}
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height;
            if (h > 0 && Math.abs(h - sheetHeight) > 2) {
              setSheetHeight(h);
            }
          }}
        >
          <View {...panResponder.panHandlers} style={sheetStyles.modalDragHandleZone}>
            <View style={sheetStyles.modalHandle} />
          </View>

          <View style={sheetStyles.modalHeaderRow}>
            <View {...panResponder.panHandlers} style={sheetStyles.flexOne}>
              <View style={sheetStyles.titleIconRow}>
                <ScaleIcon size={20} color={theme.primaryLight} />
                <Text style={sheetStyles.modalTitle}>Birim Tercihleri</Text>
              </View>
              <Text style={sheetStyles.modalDesc}>
                Ağırlık ve vücut ölçüleri formatını seçin
              </Text>
            </View>
          </View>

          <View style={unitsModalStyles.groupsContainer}>
            <View style={unitsModalStyles.groupBlock}>
              <View style={unitsModalStyles.groupHeader}>
                <DumbbellIcon size={14} color={theme.amberLight} />
                <Text style={unitsModalStyles.groupTitle}>AĞIRLIK BİRİMİ</Text>
              </View>
              <View style={unitsModalStyles.optionsRow}>
                <TouchableOpacity
                  style={[
                    unitsModalStyles.unitBtn,
                    selectedWeight === 'kg' && unitsModalStyles.unitBtnSelected,
                  ]}
                  onPress={() => setSelectedWeight('kg')}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      unitsModalStyles.unitBtnSymbol,
                      selectedWeight === 'kg' && unitsModalStyles.unitBtnSymbolSelected,
                    ]}
                  >
                    kg
                  </Text>
                  <Text
                    style={[
                      unitsModalStyles.unitBtnName,
                      selectedWeight === 'kg' && unitsModalStyles.unitBtnNameSelected,
                    ]}
                  >
                    Kilogram
                  </Text>
                  {selectedWeight === 'kg' ? (
                    <Text style={unitsModalStyles.unitBtnCheck}>✓</Text>
                  ) : null}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    unitsModalStyles.unitBtn,
                    selectedWeight === 'lbs' && unitsModalStyles.unitBtnSelected,
                  ]}
                  onPress={() => setSelectedWeight('lbs')}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      unitsModalStyles.unitBtnSymbol,
                      selectedWeight === 'lbs' && unitsModalStyles.unitBtnSymbolSelected,
                    ]}
                  >
                    lbs
                  </Text>
                  <Text
                    style={[
                      unitsModalStyles.unitBtnName,
                      selectedWeight === 'lbs' && unitsModalStyles.unitBtnNameSelected,
                    ]}
                  >
                    Pound
                  </Text>
                  {selectedWeight === 'lbs' ? (
                    <Text style={unitsModalStyles.unitBtnCheck}>✓</Text>
                  ) : null}
                </TouchableOpacity>
              </View>
            </View>

            <View style={unitsModalStyles.groupBlock}>
              <View style={unitsModalStyles.groupHeader}>
                <RulerIcon size={14} color={theme.cyan} />
                <Text style={unitsModalStyles.groupTitle}>VÜCUT ÖLÇÜLERİ</Text>
              </View>
              <View style={unitsModalStyles.optionsRow}>
                <TouchableOpacity
                  style={[
                    unitsModalStyles.unitBtn,
                    selectedBody === 'cm' && unitsModalStyles.unitBtnSelected,
                  ]}
                  onPress={() => setSelectedBody('cm')}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      unitsModalStyles.unitBtnSymbol,
                      selectedBody === 'cm' && unitsModalStyles.unitBtnSymbolSelected,
                    ]}
                  >
                    cm
                  </Text>
                  <Text
                    style={[
                      unitsModalStyles.unitBtnName,
                      selectedBody === 'cm' && unitsModalStyles.unitBtnNameSelected,
                    ]}
                  >
                    Santimetre
                  </Text>
                  {selectedBody === 'cm' ? (
                    <Text style={unitsModalStyles.unitBtnCheck}>✓</Text>
                  ) : null}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    unitsModalStyles.unitBtn,
                    selectedBody === 'in' && unitsModalStyles.unitBtnSelected,
                  ]}
                  onPress={() => setSelectedBody('in')}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      unitsModalStyles.unitBtnSymbol,
                      selectedBody === 'in' && unitsModalStyles.unitBtnSymbolSelected,
                    ]}
                  >
                    in
                  </Text>
                  <Text
                    style={[
                      unitsModalStyles.unitBtnName,
                      selectedBody === 'in' && unitsModalStyles.unitBtnNameSelected,
                    ]}
                  >
                    İnç
                  </Text>
                  {selectedBody === 'in' ? (
                    <Text style={unitsModalStyles.unitBtnCheck}>✓</Text>
                  ) : null}
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={unitsModalStyles.actionBox}>
            <TouchableOpacity
              style={unitsModalStyles.saveBtnGreen}
              onPress={handleSave}
              activeOpacity={0.75}
            >
              <Text style={unitsModalStyles.saveBtnGreenText}>Kaydet</Text>
            </TouchableOpacity>
          </View>

          <View style={sheetStyles.sheetBottomExtension} pointerEvents="none" />
        </Animated.View>
      </View>
    </Modal>
  );
}

function createSheetStyles(theme: AppThemeTokens) {
  return StyleSheet.create({
    flexOne: {
      flex: 1,
    },
    titleIconRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    modalRootContainer: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    modalBackdrop: {
      ...StyleSheet.absoluteFill,
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
    },
    modalBackdropTapInner: {
      ...StyleSheet.absoluteFill,
    },
    modalDragHandleZone: {
      width: '100%',
      paddingTop: 8,
      paddingBottom: 8,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalSheet: {
      backgroundColor: theme.modalSheetBg,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      paddingHorizontal: 20,
      paddingTop: 10,
      paddingBottom: 36,
      maxHeight: '90%',
      borderTopWidth: 1.5,
      borderLeftWidth: 1.5,
      borderRightWidth: 1.5,
      borderBottomWidth: 0,
      borderColor: theme.sheetSideBorder,
      borderTopColor: theme.sheetTopBorder,
      shadowColor: theme.sheetShadowColor,
      shadowOffset: { width: 0, height: -6 },
      shadowOpacity: theme.sheetShadowOpacity,
      shadowRadius: 16,
      elevation: 20,
    },
    sheetBottomExtension: {
      position: 'absolute',
      bottom: -1000,
      left: -1.5,
      right: -1.5,
      height: 1000,
      backgroundColor: theme.modalSheetBg,
      borderLeftWidth: 1.5,
      borderRightWidth: 1.5,
      borderColor: theme.sheetSideBorder,
      borderTopWidth: 0,
      borderBottomWidth: 0,
    },
    modalHandle: {
      width: 44,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.handleColor,
      shadowColor: theme.handleColor,
      shadowOpacity: theme.handleGlowOpacity,
      shadowRadius: 6,
      alignSelf: 'center',
      marginBottom: 14,
    },
    modalHeaderRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      marginBottom: 14,
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: '800',
      color: theme.text,
    },
    modalDesc: {
      fontSize: 12,
      color: theme.textSecondary,
      lineHeight: 16,
      marginTop: 3,
    },
    aboutIntroText: {
      fontSize: 13,
      color: theme.textSecondary,
      lineHeight: 18,
      marginBottom: 14,
    },
    aboutRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    aboutLabel: {
      fontSize: 13,
      color: theme.textSecondary,
    },
    aboutVal: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.text,
    },
  });
}

function createThemeModalStyles(theme: AppThemeTokens) {
  return StyleSheet.create({
    optionsList: {
      gap: 10,
      marginTop: 4,
      marginBottom: 14,
    },
    themeCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.surfaceInner,
      borderRadius: 16,
      borderWidth: 1.2,
      borderColor: theme.border,
      padding: 12,
      gap: 12,
    },
    themeCardSelected: {
      backgroundColor: theme.primaryBg,
      borderColor: theme.primaryBorder,
    },
    themeCardDisabled: {
      opacity: 0.56,
    },
    themeIconBox: {
      width: 44,
      height: 44,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
    },
    themeInfoCol: {
      flex: 1,
      marginRight: 6,
    },
    themeTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 6,
      marginBottom: 3,
    },
    themeTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.text,
    },
    themeTitleDisabled: {
      color: theme.textSecondary,
    },
    themeBadge: {
      paddingHorizontal: 6,
      paddingVertical: 1.5,
      borderRadius: 5,
      borderWidth: 1,
    },
    themeBadgeText: {
      fontSize: 9.5,
      fontWeight: '800',
    },
    themeSubtitle: {
      fontSize: 12,
      color: theme.textSecondary,
      lineHeight: 16,
    },
    previewContainer: {
      flexShrink: 0,
      marginLeft: 6,
      marginRight: -4,
    },
    previewCyborgBox: {
      width: 38,
      height: 28,
      borderRadius: 6,
      backgroundColor: '#080B14',
      borderWidth: 1,
      borderColor: 'rgba(139, 92, 246, 0.45)',
      padding: 3,
      justifyContent: 'space-between',
    },
    previewCyborgHeader: {
      height: 3.5,
      width: '60%',
      backgroundColor: '#8B5CF6',
      borderRadius: 1.5,
    },
    previewCyborgLine1: {
      height: 2.5,
      width: '80%',
      backgroundColor: '#38BDF8',
      borderRadius: 1,
    },
    previewCyborgLine2: {
      height: 2.5,
      width: '45%',
      backgroundColor: '#10B981',
      borderRadius: 1,
    },
    previewMatteDarkBox: {
      width: 38,
      height: 28,
      borderRadius: 6,
      backgroundColor: '#07080C',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.14)',
      padding: 3,
      justifyContent: 'space-between',
    },
    previewMatteDarkHeader: {
      height: 3.5,
      width: '60%',
      backgroundColor: '#A78BFA',
      borderRadius: 1.5,
    },
    previewMatteDarkLine1: {
      height: 2.5,
      width: '80%',
      backgroundColor: 'rgba(255, 255, 255, 0.28)',
      borderRadius: 1,
    },
    previewMatteDarkLine2: {
      height: 2.5,
      width: '45%',
      backgroundColor: '#34D399',
      borderRadius: 1,
    },
    previewLightBox: {
      width: 38,
      height: 28,
      borderRadius: 6,
      backgroundColor: '#F8FAFC',
      borderWidth: 1,
      borderColor: '#CBD5E1',
      padding: 3,
      justifyContent: 'space-between',
    },
    previewLightHeader: {
      height: 3.5,
      width: '60%',
      backgroundColor: '#334155',
      borderRadius: 1.5,
    },
    previewLightLine1: {
      height: 2.5,
      width: '80%',
      backgroundColor: '#94A3B8',
      borderRadius: 1,
    },
    previewLightLine2: {
      height: 2.5,
      width: '45%',
      backgroundColor: '#64748B',
      borderRadius: 1,
    },
    radioOuter: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 2,
      borderColor: 'rgba(255, 255, 255, 0.22)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioOuterSelected: {
      borderColor: theme.primary,
    },
    radioInner: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: theme.primaryLight,
    },
    radioLockedWrap: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 1.4,
      borderStyle: 'dashed',
      borderColor: 'rgba(255, 255, 255, 0.16)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    tipBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: theme.primaryBg,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.primaryBorder,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    tipIcon: {
      fontSize: 16,
    },
    tipText: {
      flex: 1,
      fontSize: 12,
      color: theme.textSecondary,
      lineHeight: 17,
    },
  });
}

function createUnitsModalStyles(theme: AppThemeTokens) {
  return StyleSheet.create({
    groupsContainer: {
      gap: 14,
      marginVertical: 6,
    },
    groupBlock: {
      marginBottom: 14,
    },
    groupHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginBottom: 6,
      paddingHorizontal: 2,
    },
    groupTitle: {
      fontSize: 11,
      fontWeight: '800',
      color: theme.textDim,
      letterSpacing: 0.8,
    },
    optionsRow: {
      flexDirection: 'row',
      gap: 10,
    },
    unitBtn: {
      flex: 1,
      height: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.surfaceInner,
      borderRadius: 12,
      borderWidth: 1.2,
      borderColor: theme.border,
      paddingHorizontal: 12,
      gap: 6,
    },
    unitBtnSelected: {
      backgroundColor: theme.primaryBg,
      borderColor: theme.primaryBorder,
    },
    unitBtnSymbol: {
      fontSize: 15,
      fontWeight: '800',
      color: theme.textDim,
    },
    unitBtnSymbolSelected: {
      color: theme.primaryLight,
    },
    unitBtnName: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    unitBtnNameSelected: {
      color: theme.text,
    },
    unitBtnCheck: {
      fontSize: 13,
      fontWeight: '800',
      color: theme.primaryLight,
      marginLeft: 2,
    },
    actionBox: {
      marginTop: 8,
      marginBottom: 4,
    },
    saveBtnGreen: {
      width: '100%',
      height: 48,
      borderRadius: 12,
      backgroundColor: theme.emeraldBg,
      borderWidth: 1.2,
      borderColor: theme.emeraldBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    saveBtnGreenText: {
      fontSize: 15,
      fontWeight: '700',
      color: theme.emeraldLight,
    },
  });
}
