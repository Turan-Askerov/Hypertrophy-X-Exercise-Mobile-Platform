import { Easing } from 'react-native-reanimated';

import { MOTION_BEZIER } from './motion-policy';

export {
  MOTION_BEZIER,
  MOTION_DURATION,
  resolveStackAnimation,
  safeEntering,
  safeExiting,
  safeLayout,
} from './motion-policy';

export const MOTION_EASING = {
  easeOut: Easing.bezier(...MOTION_BEZIER.easeOut),
  easeInOut: Easing.bezier(...MOTION_BEZIER.easeInOut),
  sheet: Easing.bezier(...MOTION_BEZIER.sheet),
} as const;
