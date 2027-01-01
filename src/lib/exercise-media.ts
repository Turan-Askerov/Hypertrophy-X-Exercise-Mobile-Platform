import type { ImageSource } from 'expo-image';

import { type ExerciseMediaId, hasExerciseMediaId } from './exercise-info';

export interface ExerciseMediaAsset {
  id: ExerciseMediaId;
  thumb: ImageSource;
  preview: ImageSource;
}

const LOCAL_EXERCISE_MEDIA: Record<ExerciseMediaId, ExerciseMediaAsset> = {
  'bench-press': {
    id: 'bench-press',
    thumb: require('../../assets/exercises/bench-press-thumb.webp'),
    preview: require('../../assets/exercises/bench-press-preview.webp'),
  },
  'dumbbell-bench-press': {
    id: 'dumbbell-bench-press',
    thumb: require('../../assets/exercises/dumbbell-bench-press-thumb.webp'),
    preview: require('../../assets/exercises/dumbbell-bench-press-preview.webp'),
  },
  'incline-bench-press': {
    id: 'incline-bench-press',
    thumb: require('../../assets/exercises/incline-bench-press-thumb.webp'),
    preview: require('../../assets/exercises/incline-bench-press-preview.webp'),
  },
  'incline-dumbbell-press': {
    id: 'incline-dumbbell-press',
    thumb: require('../../assets/exercises/incline-dumbbell-press-thumb.webp'),
    preview: require('../../assets/exercises/incline-dumbbell-press-preview.webp'),
  },
  'decline-bench-press': {
    id: 'decline-bench-press',
    thumb: require('../../assets/exercises/decline-bench-press-thumb.webp'),
    preview: require('../../assets/exercises/decline-bench-press-preview.webp'),
  },
  'chest-press-machine': {
    id: 'chest-press-machine',
    thumb: require('../../assets/exercises/chest-press-machine-thumb.webp'),
    preview: require('../../assets/exercises/chest-press-machine-preview.webp'),
  },
  'push-ups-bw': {
    id: 'push-ups-bw',
    thumb: require('../../assets/exercises/push-ups-bw-thumb.webp'),
    preview: require('../../assets/exercises/push-ups-bw-preview.webp'),
  },
  'push-ups-weighted': {
    id: 'push-ups-weighted',
    thumb: require('../../assets/exercises/push-ups-weighted-thumb.webp'),
    preview: require('../../assets/exercises/push-ups-weighted-preview.webp'),
  },
  'cable-cross-over': {
    id: 'cable-cross-over',
    thumb: require('../../assets/exercises/cable-cross-over-thumb.webp'),
    preview: require('../../assets/exercises/cable-cross-over-preview.webp'),
  },
  'dumbbell-flyes': {
    id: 'dumbbell-flyes',
    thumb: require('../../assets/exercises/dumbbell-flyes-thumb.webp'),
    preview: require('../../assets/exercises/dumbbell-flyes-preview.webp'),
  },
  'pec-deck-fly': {
    id: 'pec-deck-fly',
    thumb: require('../../assets/exercises/pec-deck-fly-thumb.webp'),
    preview: require('../../assets/exercises/pec-deck-fly-preview.webp'),
  },
  'arnold-press': {
    id: 'arnold-press',
    thumb: require('../../assets/exercises/arnold-press-thumb.webp'),
    preview: require('../../assets/exercises/arnold-press-preview.webp'),
  },
  'dumbbell-shoulder-press': {
    id: 'dumbbell-shoulder-press',
    thumb: require('../../assets/exercises/dumbbell-shoulder-press-thumb.webp'),
    preview: require('../../assets/exercises/dumbbell-shoulder-press-preview.webp'),
  },
  'overhead-press': {
    id: 'overhead-press',
    thumb: require('../../assets/exercises/overhead-press-thumb.webp'),
    preview: require('../../assets/exercises/overhead-press-preview.webp'),
  },
  'shoulder-press': {
    id: 'shoulder-press',
    thumb: require('../../assets/exercises/shoulder-press-thumb.webp'),
    preview: require('../../assets/exercises/shoulder-press-preview.webp'),
  },
  'shoulder-press-machine': {
    id: 'shoulder-press-machine',
    thumb: require('../../assets/exercises/shoulder-press-machine-thumb.webp'),
    preview: require('../../assets/exercises/shoulder-press-machine-preview.webp'),
  },
  'behind-the-neck-press': {
    id: 'behind-the-neck-press',
    thumb: require('../../assets/exercises/behind-the-neck-press-thumb.webp'),
    preview: require('../../assets/exercises/behind-the-neck-press-preview.webp'),
  },
  'face-pulls': {
    id: 'face-pulls',
    thumb: require('../../assets/exercises/face-pulls-thumb.webp'),
    preview: require('../../assets/exercises/face-pulls-preview.webp'),
  },
  'upright-row': {
    id: 'upright-row',
    thumb: require('../../assets/exercises/upright-row-thumb.webp'),
    preview: require('../../assets/exercises/upright-row-preview.webp'),
  },
  'dumbbell-front-raises': {
    id: 'dumbbell-front-raises',
    thumb: require('../../assets/exercises/dumbbell-front-raises-thumb.webp'),
    preview: require('../../assets/exercises/dumbbell-front-raises-preview.webp'),
  },
  'cable-lateral-raises': {
    id: 'cable-lateral-raises',
    thumb: require('../../assets/exercises/cable-lateral-raises-thumb.webp'),
    preview: require('../../assets/exercises/cable-lateral-raises-preview.webp'),
  },
  'lateral-raises': {
    id: 'lateral-raises',
    thumb: require('../../assets/exercises/lateral-raises-thumb.webp'),
    preview: require('../../assets/exercises/lateral-raises-preview.webp'),
  },
  'cable-rear-delt-fly': {
    id: 'cable-rear-delt-fly',
    thumb: require('../../assets/exercises/cable-rear-delt-fly-thumb.webp'),
    preview: require('../../assets/exercises/cable-rear-delt-fly-preview.webp'),
  },
  'rear-delt-fly': {
    id: 'rear-delt-fly',
    thumb: require('../../assets/exercises/rear-delt-fly-thumb.webp'),
    preview: require('../../assets/exercises/rear-delt-fly-preview.webp'),
  },
  'dumbbell-rear-delt-fly': {
    id: 'dumbbell-rear-delt-fly',
    thumb: require('../../assets/exercises/dumbbell-rear-delt-fly-thumb.webp'),
    preview: require('../../assets/exercises/dumbbell-rear-delt-fly-preview.webp'),
  },
  'bicep-curl': {
    id: 'bicep-curl',
    thumb: require('../../assets/exercises/bicep-curl-thumb.webp'),
    preview: require('../../assets/exercises/bicep-curl-preview.webp'),
  },
  'cable-bicep-curl': {
    id: 'cable-bicep-curl',
    thumb: require('../../assets/exercises/cable-bicep-curl-thumb.webp'),
    preview: require('../../assets/exercises/cable-bicep-curl-preview.webp'),
  },
  'concentration-curl': {
    id: 'concentration-curl',
    thumb: require('../../assets/exercises/concentration-curl-thumb.webp'),
    preview: require('../../assets/exercises/concentration-curl-preview.webp'),
  },
  'incline-dumbbell-curl': {
    id: 'incline-dumbbell-curl',
    thumb: require('../../assets/exercises/incline-dumbbell-curl-thumb.webp'),
    preview: require('../../assets/exercises/incline-dumbbell-curl-preview.webp'),
  },
  'seated-dumbbell-biceps-curl': {
    id: 'seated-dumbbell-biceps-curl',
    thumb: require('../../assets/exercises/seated-dumbbell-biceps-curl-thumb.webp'),
    preview: require('../../assets/exercises/seated-dumbbell-biceps-curl-preview.webp'),
  },
  'wide-grip-barbell-biceps-curl': {
    id: 'wide-grip-barbell-biceps-curl',
    thumb: require('../../assets/exercises/wide-grip-barbell-biceps-curl-thumb.webp'),
    preview: require('../../assets/exercises/wide-grip-barbell-biceps-curl-preview.webp'),
  },
  'hammer-curl': {
    id: 'hammer-curl',
    thumb: require('../../assets/exercises/hammer-curl-thumb.webp'),
    preview: require('../../assets/exercises/hammer-curl-preview.webp'),
  },
  'preacher-curl': {
    id: 'preacher-curl',
    thumb: require('../../assets/exercises/preacher-curl-thumb.webp'),
    preview: require('../../assets/exercises/preacher-curl-preview.webp'),
  },
  'preacher-curl-dumbbell': {
    id: 'preacher-curl-dumbbell',
    thumb: require('../../assets/exercises/preacher-curl-dumbbell-thumb.webp'),
    preview: require('../../assets/exercises/preacher-curl-dumbbell-preview.webp'),
  },
  'preacher-curl-z-bar': {
    id: 'preacher-curl-z-bar',
    thumb: require('../../assets/exercises/preacher-curl-z-bar-thumb.webp'),
    preview: require('../../assets/exercises/preacher-curl-z-bar-preview.webp'),
  },
  'preacher-curl-machine': {
    id: 'preacher-curl-machine',
    thumb: require('../../assets/exercises/preacher-curl-machine-thumb.webp'),
    preview: require('../../assets/exercises/preacher-curl-machine-preview.webp'),
  },
  'barbell-row': {
    id: 'barbell-row',
    thumb: require('../../assets/exercises/barbell-row-thumb.webp'),
    preview: require('../../assets/exercises/barbell-row-preview.webp'),
  },
  'pull-ups-bw': {
    id: 'pull-ups-bw',
    thumb: require('../../assets/exercises/pull-ups-bw-thumb.webp'),
    preview: require('../../assets/exercises/pull-ups-bw-preview.webp'),
  },
  'weighted-pull-up': {
    id: 'weighted-pull-up',
    thumb: require('../../assets/exercises/weighted-pull-up-thumb.webp'),
    preview: require('../../assets/exercises/weighted-pull-up-preview.webp'),
  },
  'chin-ups-bw': {
    id: 'chin-ups-bw',
    thumb: require('../../assets/exercises/chin-ups-bw-thumb.webp'),
    preview: require('../../assets/exercises/chin-ups-bw-preview.webp'),
  },
  'chin-ups-weighted': {
    id: 'chin-ups-weighted',
    thumb: require('../../assets/exercises/chin-ups-weighted-thumb.webp'),
    preview: require('../../assets/exercises/chin-ups-weighted-preview.webp'),
  },
  'scapular-pull-ups-bw': {
    id: 'scapular-pull-ups-bw',
    thumb: require('../../assets/exercises/scapular-pull-ups-bw-thumb.webp'),
    preview: require('../../assets/exercises/scapular-pull-ups-bw-preview.webp'),
  },
  'scapular-pull-ups-weighted': {
    id: 'scapular-pull-ups-weighted',
    thumb: require('../../assets/exercises/scapular-pull-ups-weighted-thumb.webp'),
    preview: require('../../assets/exercises/scapular-pull-ups-weighted-preview.webp'),
  },
  'dumbbell-row': {
    id: 'dumbbell-row',
    thumb: require('../../assets/exercises/dumbbell-row-thumb.webp'),
    preview: require('../../assets/exercises/dumbbell-row-preview.webp'),
  },
  'barbell-shrugs': {
    id: 'barbell-shrugs',
    thumb: require('../../assets/exercises/barbell-shrugs-thumb.webp'),
    preview: require('../../assets/exercises/barbell-shrugs-preview.webp'),
  },
  'dumbbell-shrugs': {
    id: 'dumbbell-shrugs',
    thumb: require('../../assets/exercises/dumbbell-shrugs-thumb.webp'),
    preview: require('../../assets/exercises/dumbbell-shrugs-preview.webp'),
  },
  'chest-supported-dumbbell-scapular-retraction': {
    id: 'chest-supported-dumbbell-scapular-retraction',
    thumb: require('../../assets/exercises/chest-supported-dumbbell-scapular-retraction-thumb.webp'),
    preview: require('../../assets/exercises/chest-supported-dumbbell-scapular-retraction-preview.webp'),
  },
  'inverted-row-bw': {
    id: 'inverted-row-bw',
    thumb: require('../../assets/exercises/inverted-row-bw-thumb.webp'),
    preview: require('../../assets/exercises/inverted-row-bw-preview.webp'),
  },
  'hyperextension-bw': {
    id: 'hyperextension-bw',
    thumb: require('../../assets/exercises/hyperextension-bw-thumb.webp'),
    preview: require('../../assets/exercises/hyperextension-bw-preview.webp'),
  },
  'hyperextension-weighted': {
    id: 'hyperextension-weighted',
    thumb: require('../../assets/exercises/hyperextension-weighted-thumb.webp'),
    preview: require('../../assets/exercises/hyperextension-weighted-preview.webp'),
  },
  'bent-over-row': {
    id: 'bent-over-row',
    thumb: require('../../assets/exercises/bent-over-row-thumb.webp'),
    preview: require('../../assets/exercises/bent-over-row-preview.webp'),
  },
  'scapular-push-ups-bw': {
    id: 'scapular-push-ups-bw',
    thumb: require('../../assets/exercises/scapular-push-ups-bw-thumb.webp'),
    preview: require('../../assets/exercises/scapular-push-ups-bw-preview.webp'),
  },
  'scapular-push-ups-weighted': {
    id: 'scapular-push-ups-weighted',
    thumb: require('../../assets/exercises/scapular-push-ups-weighted-thumb.webp'),
    preview: require('../../assets/exercises/scapular-push-ups-weighted-preview.webp'),
  },
  deadlift: {
    id: 'deadlift',
    thumb: require('../../assets/exercises/deadlift-thumb.webp'),
    preview: require('../../assets/exercises/deadlift-preview.webp'),
  },
  squat: {
    id: 'squat',
    thumb: require('../../assets/exercises/squat-thumb.webp'),
    preview: require('../../assets/exercises/squat-preview.webp'),
  },
  'bodyweight-squat': {
    id: 'bodyweight-squat',
    thumb: require('../../assets/exercises/bodyweight-squat-thumb.webp'),
    preview: require('../../assets/exercises/bodyweight-squat-preview.webp'),
  },
  'front-squat': {
    id: 'front-squat',
    thumb: require('../../assets/exercises/front-squat-thumb.webp'),
    preview: require('../../assets/exercises/front-squat-preview.webp'),
  },
  'dip-squat-weighted': {
    id: 'dip-squat-weighted',
    thumb: require('../../assets/exercises/dip-squat-weighted-thumb.webp'),
    preview: require('../../assets/exercises/dip-squat-weighted-preview.webp'),
  },
  'goblet-squat': {
    id: 'goblet-squat',
    thumb: require('../../assets/exercises/goblet-squat-thumb.webp'),
    preview: require('../../assets/exercises/goblet-squat-preview.webp'),
  },
  'bulgarian-split-squat-bw': {
    id: 'bulgarian-split-squat-bw',
    thumb: require('../../assets/exercises/bulgarian-split-squat-bw-thumb.webp'),
    preview: require('../../assets/exercises/bulgarian-split-squat-bw-preview.webp'),
  },
  'bulgarian-split-squad': {
    id: 'bulgarian-split-squad',
    thumb: require('../../assets/exercises/bulgarian-split-squad-thumb.webp'),
    preview: require('../../assets/exercises/bulgarian-split-squad-preview.webp'),
  },
  'romanian-deadlift': {
    id: 'romanian-deadlift',
    thumb: require('../../assets/exercises/romanian-deadlift-thumb.webp'),
    preview: require('../../assets/exercises/romanian-deadlift-preview.webp'),
  },
  'glute-bridge-bw': {
    id: 'glute-bridge-bw',
    thumb: require('../../assets/exercises/glute-bridge-bw-thumb.webp'),
    preview: require('../../assets/exercises/glute-bridge-bw-preview.webp'),
  },
  'glute-bridge': {
    id: 'glute-bridge',
    thumb: require('../../assets/exercises/glute-bridge-thumb.webp'),
    preview: require('../../assets/exercises/glute-bridge-preview.webp'),
  },
  'step-up': {
    id: 'step-up',
    thumb: require('../../assets/exercises/step-up-thumb.webp'),
    preview: require('../../assets/exercises/step-up-preview.webp'),
  },
  'calf-raises-bw': {
    id: 'calf-raises-bw',
    thumb: require('../../assets/exercises/calf-raises-bw-thumb.webp'),
    preview: require('../../assets/exercises/calf-raises-bw-preview.webp'),
  },
  'calf-raises': {
    id: 'calf-raises',
    thumb: require('../../assets/exercises/calf-raises-thumb.webp'),
    preview: require('../../assets/exercises/calf-raises-preview.webp'),
  },
  'standing-calf-raise-barbell': {
    id: 'standing-calf-raise-barbell',
    thumb: require('../../assets/exercises/standing-calf-raise-barbell-thumb.webp'),
    preview: require('../../assets/exercises/standing-calf-raise-barbell-preview.webp'),
  },
  'seated-calf-raise': {
    id: 'seated-calf-raise',
    thumb: require('../../assets/exercises/seated-calf-raise-thumb.webp'),
    preview: require('../../assets/exercises/seated-calf-raise-preview.webp'),
  },
  'smith-machine-calf-raise': {
    id: 'smith-machine-calf-raise',
    thumb: require('../../assets/exercises/smith-machine-calf-raise-thumb.webp'),
    preview: require('../../assets/exercises/smith-machine-calf-raise-preview.webp'),
  },
  'cable-hip-adduction': {
    id: 'cable-hip-adduction',
    thumb: require('../../assets/exercises/cable-hip-adduction-thumb.webp'),
    preview: require('../../assets/exercises/cable-hip-adduction-preview.webp'),
  },
  'machine-adductor': {
    id: 'machine-adductor',
    thumb: require('../../assets/exercises/machine-adductor-thumb.webp'),
    preview: require('../../assets/exercises/machine-adductor-preview.webp'),
  },
  'dips-bw': {
    id: 'dips-bw',
    thumb: require('../../assets/exercises/dips-bw-thumb.webp'),
    preview: require('../../assets/exercises/dips-bw-preview.webp'),
  },
  'dips-weighted': {
    id: 'dips-weighted',
    thumb: require('../../assets/exercises/dips-weighted-thumb.webp'),
    preview: require('../../assets/exercises/dips-weighted-preview.webp'),
  },
  'skull-crushers': {
    id: 'skull-crushers',
    thumb: require('../../assets/exercises/skull-crushers-thumb.webp'),
    preview: require('../../assets/exercises/skull-crushers-preview.webp'),
  },
  'cable-rope-overhead-tricep-extension': {
    id: 'cable-rope-overhead-tricep-extension',
    thumb: require('../../assets/exercises/cable-rope-overhead-tricep-extension-thumb.webp'),
    preview: require('../../assets/exercises/cable-rope-overhead-tricep-extension-preview.webp'),
  },
  'tricep-push-down': {
    id: 'tricep-push-down',
    thumb: require('../../assets/exercises/tricep-push-down-thumb.webp'),
    preview: require('../../assets/exercises/tricep-push-down-preview.webp'),
  },
  'close-grip-bench-press': {
    id: 'close-grip-bench-press',
    thumb: require('../../assets/exercises/close-grip-bench-press-thumb.webp'),
    preview: require('../../assets/exercises/close-grip-bench-press-preview.webp'),
  },
  'dumbbell-kickbacks': {
    id: 'dumbbell-kickbacks',
    thumb: require('../../assets/exercises/dumbbell-kickbacks-thumb.webp'),
    preview: require('../../assets/exercises/dumbbell-kickbacks-preview.webp'),
  },
  'overhead-tricep-extension': {
    id: 'overhead-tricep-extension',
    thumb: require('../../assets/exercises/overhead-tricep-extension-thumb.webp'),
    preview: require('../../assets/exercises/overhead-tricep-extension-preview.webp'),
  },
  'kettlebell-swings': {
    id: 'kettlebell-swings',
    thumb: require('../../assets/exercises/kettlebell-swings-thumb.webp'),
    preview: require('../../assets/exercises/kettlebell-swings-preview.webp'),
  },
  'cable-crunches': {
    id: 'cable-crunches',
    thumb: require('../../assets/exercises/cable-crunches-thumb.webp'),
    preview: require('../../assets/exercises/cable-crunches-preview.webp'),
  },
  'seated-crunch': {
    id: 'seated-crunch',
    thumb: require('../../assets/exercises/seated-crunch-thumb.webp'),
    preview: require('../../assets/exercises/seated-crunch-preview.webp'),
  },
  'russian-twist': {
    id: 'russian-twist',
    thumb: require('../../assets/exercises/russian-twist-thumb.webp'),
    preview: require('../../assets/exercises/russian-twist-preview.webp'),
  },
  'weighted-russian-twist': {
    id: 'weighted-russian-twist',
    thumb: require('../../assets/exercises/weighted-russian-twist-thumb.webp'),
    preview: require('../../assets/exercises/weighted-russian-twist-preview.webp'),
  },
};

export function getExerciseMedia(
  exerciseId?: string | null,
  exerciseName?: string | null
): ExerciseMediaAsset | null {
  const mediaId = hasExerciseMediaId(exerciseId, exerciseName);
  return mediaId ? LOCAL_EXERCISE_MEDIA[mediaId] : null;
}
