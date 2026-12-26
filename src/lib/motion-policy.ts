/**
 * Pure TypeScript reduced-motion helpers (no React Native / Reanimated imports)
 * so unit tests can execute directly under Node.js.
 */

export const MOTION_DURATION = {
  press: 120,
  micro: 180,
  modal: 220,
  panel: 260,
} as const;

export const MOTION_BEZIER = {
  easeOut: [0.23, 1, 0.32, 1],
  easeInOut: [0.77, 0, 0.175, 1],
  sheet: [0.32, 0.72, 0, 1],
} as const;

/**
 * Returns `undefined` when reduced motion (or Android Animator duration scale = 0x)
 * is active so Reanimated never mounts a view at `initialValues: { opacity: 0 }`.
 */
export function safeEntering<T>(
  reducedMotion: boolean,
  animation: T
): T | undefined {
  return reducedMotion ? undefined : animation;
}

/**
 * Returns `undefined` when reduced motion is active so exiting views unmount cleanly.
 */
export function safeExiting<T>(
  reducedMotion: boolean,
  animation: T
): T | undefined {
  return reducedMotion ? undefined : animation;
}

/**
 * Returns `undefined` when reduced motion is active to avoid stalled layout transitions.
 */
export function safeLayout<T>(
  reducedMotion: boolean,
  animation: T
): T | undefined {
  return reducedMotion ? undefined : animation;
}

/**
 * Resolves native Stack transitions: `'none'` when reduced motion is active to prevent
 * clashes with Android `Transition animation scale = 0x`.
 */
export function resolveStackAnimation<T extends string>(
  reducedMotion: boolean,
  normalAnimation: T
): T | 'none' {
  return reducedMotion ? 'none' : normalAnimation;
}
