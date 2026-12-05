import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

export function VerificationSuccessHero() {
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(reducedMotion ? 1 : 0.78);
  const opacity = useSharedValue(reducedMotion ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      scale.set(1);
      opacity.set(1);
      return;
    }
    opacity.set(withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) }));
    scale.set(withSpring(1, { damping: 14, stiffness: 180 }));
  }, [opacity, reducedMotion, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ scale: scale.get() }],
  }));

  return (
    <Animated.View style={[styles.heroWrap, animatedStyle]}>
      <Svg width={210} height={210} viewBox="0 0 210 210" fill="none">
        <Defs>
          <LinearGradient id="heroShieldFill" x1="40" y1="22" x2="170" y2="184" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#C084FC" stopOpacity="0.28" />
            <Stop offset="55%" stopColor="#8B5CF6" stopOpacity="0.12" />
            <Stop offset="100%" stopColor="#10B981" stopOpacity="0.10" />
          </LinearGradient>
          <LinearGradient id="heroShieldStroke" x1="40" y1="22" x2="170" y2="184" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#E9D5FF" />
            <Stop offset="55%" stopColor="#C084FC" />
            <Stop offset="100%" stopColor="#8B5CF6" />
          </LinearGradient>
          <LinearGradient id="heroCheckGrad" x1="112" y1="114" x2="172" y2="174" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#34D399" />
            <Stop offset="100%" stopColor="#10B981" />
          </LinearGradient>
        </Defs>

        {/* Dış Halo Halkası */}
        <Circle
          cx="105"
          cy="104"
          r="84"
          stroke="rgba(192, 132, 252, 0.20)"
          strokeWidth="1.5"
          strokeDasharray="6 6"
        />
        <Circle cx="105" cy="104" r="68" fill="rgba(139, 92, 246, 0.08)" />

        {/* Kutlama Konfeti Noktaları */}
        <Rect x="34" y="42" width="7" height="7" rx="2" fill="#C084FC" transform="rotate(-18 34 42)" />
        <Rect x="168" y="38" width="8" height="8" rx="2" fill="#34D399" transform="rotate(22 168 38)" />
        <Circle cx="26" cy="122" r="4" fill="#38BDF8" />
        <Circle cx="182" cy="102" r="3.5" fill="#C084FC" />
        <Rect x="44" y="168" width="6" height="6" rx="2" fill="#FBBF24" transform="rotate(14 44 168)" />

        {/* Merkez Kalkan */}
        <Path
          d="M105 26L46 52v46c0 40 24.5 62.5 59 73 34.5-10.5 59-33 59-73V52L105 26z"
          fill="url(#heroShieldFill)"
          stroke="url(#heroShieldStroke)"
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* Atletik Silüet / Dumbbell Vurgusu */}
        <Circle cx="105" cy="76" r="14" stroke="#F8FAFC" strokeWidth="2.8" fill="rgba(248,250,252,0.08)" />
        <Path
          d="M78 124c0-15 12-26 27-26s27 11 27 26"
          stroke="#F8FAFC"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <Path
          d="M66 105h14M130 105h14M63 97v16M147 97v16"
          stroke="#C084FC"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Sağ Alt Onay Rozeti */}
        <Circle cx="144" cy="144" r="28" fill="#080B14" />
        <Circle cx="144" cy="144" r="24" fill="url(#heroCheckGrad)" />
        <Path
          d="M134 144.5l7 7 14-14.5"
          stroke="#062219"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Animated.View>
  );
}

type GenderIllustrationProps = {
  gender: 'male' | 'female';
  selected: boolean;
};

export function GenderCardIllustration({ gender, selected }: GenderIllustrationProps) {
  const isMale = gender === 'male';
  const gradId = isMale ? 'maleCardGrad' : 'femaleCardGrad';
  const accentColor = isMale ? '#C084FC' : '#F472B6';

  return (
    <View style={[styles.genderVisualBox, selected && styles.genderVisualBoxSelected]}>
      <Svg width="100%" height={148} viewBox="0 0 140 148" fill="none">
        <Defs>
          <LinearGradient id={gradId} x1="10" y1="0" x2="130" y2="148" gradientUnits="userSpaceOnUse">
            <Stop
              offset="0%"
              stopColor={isMale ? '#8B5CF6' : '#EC4899'}
              stopOpacity={selected ? '0.45' : '0.18'}
            />
            <Stop
              offset="100%"
              stopColor="#0E1322"
              stopOpacity="0.95"
            />
          </LinearGradient>
        </Defs>

        <Rect x="0" y="0" width="140" height="148" rx="16" fill={`url(#${gradId})`} />

        {/* Dekoratif İnce Grid Çizgileri */}
        <Circle
          cx="70"
          cy="66"
          r="46"
          stroke={selected ? accentColor : 'rgba(255,255,255,0.08)'}
          strokeWidth="1.2"
          strokeDasharray="4 4"
        />

        {isMale ? (
          <>
            {/* Erkek Atletik V-Taper Silüeti + Halter */}
            <Circle
              cx="70"
              cy="40"
              r="11"
              fill={selected ? '#F3E8FF' : '#94A3B8'}
            />
            <Path
              d="M44 64c4-7 13-10 26-10s22 3 26 10l-8 32c-1 4-4 6-8 6H60c-4 0-7-2-8-6l-8-32z"
              fill={selected ? '#E9D5FF' : '#CBD5E1'}
              fillOpacity={selected ? 0.92 : 0.72}
            />
            <Path
              d="M54 102l-4 32M86 102l4 32"
              stroke={selected ? '#C084FC' : '#94A3B8'}
              strokeWidth="7"
              strokeLinecap="round"
            />
            {/* Alt Plaka / Ağırlık Vurgusu */}
            <Circle
              cx="99"
              cy="104"
              r="14"
              fill="#0E1322"
              stroke={selected ? '#C084FC' : '#64748B'}
              strokeWidth="3"
            />
            <Circle cx="99" cy="104" r="4" fill={selected ? '#C084FC' : '#64748B'} />
          </>
        ) : (
          <>
            {/* Kadın Atletik Silüet */}
            <Circle
              cx="70"
              cy="40"
              r="11"
              fill={selected ? '#FCE7F3' : '#94A3B8'}
            />
            <Path
              d="M78 33c7 0 11 6 10 13"
              stroke={selected ? '#F472B6' : '#94A3B8'}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <Path
              d="M50 63c4-7 11-10 20-10s16 3 20 10l-7 22 6 16c1 3-1 5-5 5H56c-4 0-6-2-5-5l6-16-7-22z"
              fill={selected ? '#FBCFE8' : '#CBD5E1'}
              fillOpacity={selected ? 0.92 : 0.72}
            />
            <Path
              d="M57 106l-3 28M83 106l3 28"
              stroke={selected ? '#F472B6' : '#94A3B8'}
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            {/* Dumbbell Vurgusu */}
            <Path
              d="M36 74h14M34 69v10M52 69v10"
              stroke={selected ? '#F472B6' : '#64748B'}
              strokeWidth="3"
              strokeLinecap="round"
            />
          </>
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  heroWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  genderVisualBox: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#0E1322',
  },
  genderVisualBoxSelected: {
    backgroundColor: '#16142C',
  },
});
