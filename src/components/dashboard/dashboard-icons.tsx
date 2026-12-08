import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { SilhouetteTarget } from '@/lib/dashboard-schedule';

export const BellIcon = React.memo(function BellIcon({
  size = 18,
  color = '#A98BFF',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
});

export const ExpertPulseIcon = React.memo(function ExpertPulseIcon({
  size = 15,
  color = '#C084FC',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 12h4l3-7 4 14 3-7h4"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
});

export const ArrowRightIcon = React.memo(function ArrowRightIcon({
  size = 15,
  color = '#38BDF8',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 12h14M13 6l6 6-6 6"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
});

export const ClipboardPlanIcon = React.memo(function ClipboardPlanIcon({
  size = 24,
  color = '#C084FC',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Rect
        x="8"
        y="2"
        width="8"
        height="4"
        rx="1.2"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M9 12h6M9 16h4"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
});

export const SparkBurstIcon = React.memo(function SparkBurstIcon({
  size = 24,
  color = '#38BDF8',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3v3M12 18v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M3 12h3M18 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="12" cy="12" r="3.2" stroke={color} strokeWidth={2} />
    </Svg>
  );
});

export const BoltMiniIcon = React.memo(function BoltMiniIcon({
  size = 14,
  color = '#C084FC',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
});

export const FlameMiniIcon = React.memo(function FlameMiniIcon({
  size = 14,
  color = '#FBBF24',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 22c4.4 0 7-3 7-7 0-2.8-1.6-5.2-3.5-7-.5 1.8-1.7 2.8-2.5 3.1C13.4 7.7 12.1 5 9.8 2.5 9.5 6 7 8 5.8 10.7 5.3 11.9 5 13.4 5 15c0 4 2.6 7 7 7z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
});

export const TargetMiniIcon = React.memo(function TargetMiniIcon({
  size = 14,
  color = '#38BDF8',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={2} />
      <Circle cx="12" cy="12" r="4.5" stroke={color} strokeWidth={2} />
      <Circle cx="12" cy="12" r="1.4" fill={color} />
    </Svg>
  );
});

export const FlaskMiniIcon = React.memo(function FlaskMiniIcon({
  size = 14,
  color = '#38BDF8',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 3h6M10 3v5.5L5.2 17.4A2 2 0 007 20h10a2 2 0 001.8-2.6L14 8.5V3"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
});

export const ShieldMiniIcon = React.memo(function ShieldMiniIcon({
  size = 14,
  color = '#34D399',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3l7 3v5c0 5-3.1 8.8-7 10-3.9-1.2-7-5-7-10V6l7-3z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
});

export const TrendMiniIcon = React.memo(function TrendMiniIcon({
  size = 14,
  color = '#C084FC',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 17l6-6 4 4 8-8M16 7h5v5"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
});

const SILHOUETTE_LABELS: Record<SilhouetteTarget, string> = {
  rest: 'DİNLENME',
  push: 'İTİŞ',
  pull: 'ÇEKİŞ',
  upper: 'ÜST VÜCUT',
  lower: 'ALT VÜCUT',
  full_body: 'TÜM VÜCUT',
  shoulders: 'OMUZ',
  arms: 'KOL',
  core: 'MERKEZ',
  cardio: 'KARDİYO',
  other: 'ANTRENMAN',
  legs: 'BACAK',
};

export const AnatomyMiniSilhouette = React.memo(function AnatomyMiniSilhouette({
  target = 'legs',
}: {
  target?: SilhouetteTarget;
}) {
  const isRest = target === 'rest';
  const isAll = target === 'full_body' || target === 'other';
  const isLegs = !isRest && (target === 'legs' || target === 'lower' || target === 'cardio' || isAll);
  const isChest = !isRest && (target === 'push' || target === 'upper' || isAll);
  const isBack = !isRest && (target === 'pull' || target === 'upper' || isAll);
  const isShoulders = !isRest && (target === 'shoulders' || target === 'push' || target === 'pull' || target === 'upper' || isAll);
  const isArms = !isRest && (target === 'arms' || target === 'push' || target === 'pull' || target === 'upper' || isAll);
  const isCore = !isRest && (target === 'core' || target === 'cardio' || isAll);

  const labelText = SILHOUETTE_LABELS[target] ?? 'ANTRENMAN';
  const labelColor = isRest
    ? '#F4C35C'
    : (target === 'pull' || target === 'core')
      ? '#35D69F'
      : '#55D6FF';

  return (
    <View style={styles.anatomyBox}>
      <Svg width={58} height={80} viewBox="0 0 100 140" fill="none">
        {/* Baş & Boyun */}
        <Circle cx="50" cy="13" r="8" stroke={isRest ? '#475569' : '#334155'} strokeWidth="1.5" fill="#141c2e" />
        <Path d="M46 21 L46 25 L54 25 L54 21" stroke="#334155" strokeWidth="1.2" fill="#141c2e" />

        {/* Omuzlar */}
        <Path
          d="M33 26 C26 30 24 38 25 45 C28 42 32 40 35 36 Z"
          fill={isShoulders ? (target === 'pull' ? '#35D69F' : '#55D6FF') : '#141c2e'}
          stroke={isShoulders ? (target === 'pull' ? '#35D69F' : '#A98BFF') : '#334155'}
          strokeWidth={1.2}
        />
        <Path
          d="M67 26 C74 30 76 38 75 45 C72 42 68 40 65 36 Z"
          fill={isShoulders ? (target === 'pull' ? '#35D69F' : '#55D6FF') : '#141c2e'}
          stroke={isShoulders ? (target === 'pull' ? '#35D69F' : '#A98BFF') : '#334155'}
          strokeWidth={1.2}
        />

        {/* Göğüs / Sırt Üst Gövde */}
        <Path
          d="M36 29 C42 28 48 30 49 40 C42 41 36 41 34 38 Z"
          fill={isChest ? '#55D6FF' : isBack ? '#35D69F' : '#141c2e'}
          stroke={isChest ? '#55D6FF' : isBack ? '#35D69F' : '#334155'}
          strokeWidth={1.2}
        />
        <Path
          d="M64 29 C58 28 52 30 51 40 C58 41 64 41 66 38 Z"
          fill={isChest ? '#55D6FF' : isBack ? '#35D69F' : '#141c2e'}
          stroke={isChest ? '#55D6FF' : isBack ? '#35D69F' : '#334155'}
          strokeWidth={1.2}
        />

        {/* Merkez / Sırt Bölgesi */}
        <Rect
          x="42"
          y="42"
          width="16"
          height="23"
          rx="3"
          fill={isCore ? '#35D69F' : isBack ? 'rgba(53, 214, 159, 0.35)' : '#141c2e'}
          stroke={isCore || isBack ? '#35D69F' : '#334155'}
          strokeWidth="1.2"
        />

        {/* Kollar */}
        <Path
          d="M24 47 L20 72 L26 72 L29 47 Z"
          fill={isArms ? '#55D6FF' : '#141c2e'}
          stroke={isArms ? '#A98BFF' : '#334155'}
          strokeWidth={1.2}
        />
        <Path
          d="M76 47 L80 72 L74 72 L71 47 Z"
          fill={isArms ? '#55D6FF' : '#141c2e'}
          stroke={isArms ? '#A98BFF' : '#334155'}
          strokeWidth={1.2}
        />

        {/* Üst Bacak (Quadriceps & Gluteus) */}
        <Path
          d="M33 67 C30 84 31 100 35 106 C42 106 46 100 48 67 Z"
          fill={isLegs ? '#55D6FF' : '#141c2e'}
          stroke={isLegs ? '#A98BFF' : '#334155'}
          strokeWidth={isLegs ? 1.6 : 1.2}
        />
        <Path
          d="M67 67 C70 84 69 100 65 106 C58 106 54 100 52 67 Z"
          fill={isLegs ? '#55D6FF' : '#141c2e'}
          stroke={isLegs ? '#A98BFF' : '#334155'}
          strokeWidth={isLegs ? 1.6 : 1.2}
        />

        {/* Alt Bacak (Calf / Kalf) */}
        <Path
          d="M34 109 C32 120 33 133 39 135 C42 135 44 125 45 109 Z"
          fill={isLegs ? '#35D69F' : '#141c2e'}
          stroke={isLegs ? '#35D69F' : '#334155'}
          strokeWidth={1.2}
        />
        <Path
          d="M66 109 C68 120 67 133 61 135 C58 135 56 125 55 109 Z"
          fill={isLegs ? '#35D69F' : '#141c2e'}
          stroke={isLegs ? '#35D69F' : '#334155'}
          strokeWidth={1.2}
        />
      </Svg>
      <Text style={[styles.anatomyLabel, { color: labelColor }]} numberOfLines={1} adjustsFontSizeToFit>
        {labelText}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  anatomyBox: {
    width: 76,
    height: 98,
    backgroundColor: '#090C18',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(169, 139, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    paddingHorizontal: 3,
  },
  anatomyLabel: {
    position: 'absolute',
    bottom: 4,
    left: 3,
    right: 3,
    textAlign: 'center',
    fontSize: 7.5,
    fontWeight: '800',
    color: '#55D6FF',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});
