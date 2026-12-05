import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export function BackArrowIcon({ color = '#C084FC', size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M15 19l-7-7 7-7"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ArrowRightIcon({ color = '#FFFFFF', size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 12h14M13 5l7 7-7 7"
        stroke={color}
        strokeWidth={2.3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function UserFieldIcon({ active = false }: { active?: boolean }) {
  const stroke = active ? '#C084FC' : '#64748B';
  return (
    <Svg width={19} height={19} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="8" r="4" stroke={stroke} strokeWidth={1.8} />
      <Path
        d="M5 20a7 7 0 0114 0"
        stroke={stroke}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function MailFieldIcon({ active = false }: { active?: boolean }) {
  const stroke = active ? '#C084FC' : '#64748B';
  return (
    <Svg width={19} height={19} viewBox="0 0 24 24" fill="none">
      <Rect x="3" y="5" width="18" height="14" rx="3" stroke={stroke} strokeWidth={1.8} />
      <Path
        d="M4 7l8 6 8-6"
        stroke={stroke}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function LockFieldIcon({ active = false }: { active?: boolean }) {
  const stroke = active ? '#C084FC' : '#64748B';
  return (
    <Svg width={19} height={19} viewBox="0 0 24 24" fill="none">
      <Rect x="5" y="10" width="14" height="10" rx="2.5" stroke={stroke} strokeWidth={1.8} />
      <Path
        d="M8 10V7a4 4 0 018 0v3"
        stroke={stroke}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function EyeIcon({ active = false }: { active?: boolean }) {
  const stroke = active ? '#C084FC' : '#64748B';
  return (
    <Svg width={19} height={19} viewBox="0 0 24 24" fill="none">
      <Path
        d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"
        stroke={stroke}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="12" cy="12" r="2.8" stroke={stroke} strokeWidth={1.8} />
    </Svg>
  );
}

export function EyeOffIcon({ active = false }: { active?: boolean }) {
  const stroke = active ? '#C084FC' : '#64748B';
  return (
    <Svg width={19} height={19} viewBox="0 0 24 24" fill="none">
      <Path
        d="M17.94 17.94A10.6 10.6 0 0112 18c-6.5 0-10-6-10-6a18.2 18.2 0 014.34-4.9M9.9 6.24A9.8 9.8 0 0112 6c6.5 0 10 6 10 6a18.2 18.2 0 01-2.55 3.38"
        stroke={stroke}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M14.12 14.12a3 3 0 01-4.24-4.24M3 3l18 18"
        stroke={stroke}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function ShieldLockIcon({ color = '#C084FC', size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M9.5 11.5a2.5 2.5 0 015 0V14h-5v-2.5z"
        stroke={color}
        strokeWidth={1.7}
      />
    </Svg>
  );
}

export function GoogleIcon({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <Path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <Path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
        fill="#FBBC05"
      />
      <Path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
        fill="#EA4335"
      />
    </Svg>
  );
}

export function AppleIcon({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="#FFFFFF">
      <Path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.62-.75 1.04-1.8 0.92-2.85-.9.04-2 .6-2.65 1.35-.58.66-1.09 1.73-.95 2.76.99.08 2.03-.53 2.68-1.26z" />
    </Svg>
  );
}

function ShieldEmblem() {
  return (
    <Svg width={62} height={62} viewBox="0 0 72 72" fill="none">
      <Defs>
        <LinearGradient id="hxShieldGrad" x1="12" y1="6" x2="60" y2="66" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#C084FC" stopOpacity="0.34" />
          <Stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.08" />
        </LinearGradient>
        <LinearGradient id="hxShieldStroke" x1="14" y1="6" x2="58" y2="64" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#E9D5FF" />
          <Stop offset="50%" stopColor="#C084FC" />
          <Stop offset="100%" stopColor="#8B5CF6" />
        </LinearGradient>
      </Defs>
      <Path
        d="M36 6L13 16.5V35c0 16.5 9.8 25.2 23 29.5 13.2-4.3 23-13 23-29.5V16.5L36 6z"
        fill="url(#hxShieldGrad)"
        stroke="url(#hxShieldStroke)"
        strokeWidth={2.6}
        strokeLinejoin="round"
      />
      <Path
        d="M23 36h26M19.5 31v10M52.5 31v10M27 29v14M45 29v14M36 22v10"
        stroke="#F3E8FF"
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    </Svg>
  );
}

type AuthBrandHeaderProps = {
  onBack?: () => void;
  titleStart: string;
  titleAccent: string;
  accentFirst?: boolean;
  subtitle?: ReactNode;
  compact?: boolean;
};

export function AuthBrandHeader({
  onBack,
  titleStart,
  titleAccent,
  accentFirst = false,
  subtitle,
  compact = false,
}: AuthBrandHeaderProps) {
  return (
    <View style={[styles.headerContainer, compact && styles.headerContainerCompact]}>
      {onBack ? (
        <TouchableOpacity
          onPress={onBack}
          style={styles.backButton}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Geri dön"
        >
          <BackArrowIcon color="#C084FC" size={19} />
        </TouchableOpacity>
      ) : null}

      <View style={styles.emblemWrap}>
        <ShieldEmblem />
      </View>

      <Text style={styles.brandName}>Hypertrophy-X</Text>

      <View style={styles.taglineRow}>
        <View style={styles.taglineRule} />
        <Text style={styles.taglineText}>STRONGER EVERY DAY</Text>
        <View style={styles.taglineRule} />
      </View>

      <Text style={styles.headingText}>
        {accentFirst ? (
          <>
            <Text style={styles.headingAccent}>{titleAccent}</Text>
            <Text style={styles.headingWhite}>{titleStart}</Text>
          </>
        ) : (
          <>
            <Text style={styles.headingWhite}>{titleStart}</Text>
            <Text style={styles.headingAccent}>{titleAccent}</Text>
          </>
        )}
      </Text>

      {subtitle ? <Text style={styles.subtitleText}>{subtitle}</Text> : null}
    </View>
  );
}

type AuthActionButtonProps = {
  title: string;
  onPress: () => void;
  ready?: boolean;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function AuthActionButton({
  title,
  onPress,
  ready = true,
  disabled = false,
  loading = false,
  style,
}: AuthActionButtonProps) {
  const isBlocked = disabled || loading;
  const isLit = ready && !disabled;

  return (
    <Pressable
      onPress={onPress}
      disabled={isBlocked}
      accessibilityRole="button"
      accessibilityState={{ disabled: isBlocked, busy: loading }}
      style={({ pressed }) => [
        styles.actionBtn,
        isLit ? styles.actionBtnReady : styles.actionBtnMuted,
        pressed && !isBlocked && styles.actionBtnPressed,
        style,
      ]}
    >
      <View style={styles.actionSideSpacer} />
      {loading ? (
        <ActivityIndicator color={isLit ? '#FFFFFF' : '#94A3B8'} />
      ) : (
        <Text style={[styles.actionBtnText, !isLit && styles.actionBtnTextMuted]}>
          {title}
        </Text>
      )}
      <View style={styles.actionArrowSlot}>
        {!loading ? (
          <ArrowRightIcon color={isLit ? '#FFFFFF' : '#64748B'} size={18} />
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    alignItems: 'center',
    width: '100%',
    marginBottom: 22,
    position: 'relative',
  },
  headerContainerCompact: {
    marginBottom: 16,
  },
  backButton: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#111626',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  emblemWrap: {
    marginTop: 4,
    marginBottom: 6,
  },
  brandName: {
    fontSize: 21,
    fontWeight: '900',
    color: '#F8FAFC',
    letterSpacing: 0.4,
  },
  taglineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 3,
    marginBottom: 18,
  },
  taglineRule: {
    width: 22,
    height: 1,
    backgroundColor: 'rgba(192, 132, 252, 0.42)',
  },
  taglineText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#C084FC',
    letterSpacing: 1.8,
  },
  headingText: {
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.4,
    marginBottom: 6,
  },
  headingWhite: {
    color: '#F8FAFC',
  },
  headingAccent: {
    color: '#C084FC',
  },
  subtitleText: {
    fontSize: 13.5,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 14,
  },
  actionBtn: {
    height: 54,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    borderWidth: 1.2,
  },
  actionBtnReady: {
    backgroundColor: '#8B5CF6',
    borderColor: 'rgba(192, 132, 252, 0.55)',
  },
  actionBtnMuted: {
    backgroundColor: '#171D2E',
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  actionBtnPressed: {
    opacity: 0.88,
  },
  actionSideSpacer: {
    width: 24,
  },
  actionBtnText: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  actionBtnTextMuted: {
    color: '#64748B',
  },
  actionArrowSlot: {
    width: 24,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});
