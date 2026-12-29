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
};

export function getExerciseMedia(
  exerciseId?: string | null,
  exerciseName?: string | null
): ExerciseMediaAsset | null {
  const mediaId = hasExerciseMediaId(exerciseId, exerciseName);
  return mediaId ? LOCAL_EXERCISE_MEDIA[mediaId] : null;
}
