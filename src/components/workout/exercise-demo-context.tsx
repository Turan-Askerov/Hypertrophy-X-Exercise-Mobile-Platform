import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { useExercises } from '@/hooks/use-exercises';
import { hasExerciseMediaId, normalizeExerciseKey } from '@/lib/exercise-info';
import { getExerciseMedia } from '@/lib/exercise-media';
import type { Exercise } from '@/types/exercise';

import { ExerciseDemoModal } from './exercise-demo-modal';

export interface OpenExerciseDemoRequest {
  exerciseId?: string | null;
  exerciseName?: string | null;
  exercise?: Exercise | null;
}

interface ExerciseDemoContextValue {
  openExerciseDemo: (req: OpenExerciseDemoRequest) => void;
  closeExerciseDemo: () => void;
}

const ExerciseDemoContext = createContext<ExerciseDemoContextValue | null>(null);

const FALLBACK_CATALOG: Record<string, Exercise> = {
  'bench-press': {
    id: 'bench-press',
    name: 'Bench Press',
    muscle_group: 'Chest',
    category: 'compound',
    muscle: 'Göğüs',
    display_muscle_groups: ['Göğüs'],
    is_bodyweight: false,
    bw: false,
    weighted: false,
    canonical_exercise_id: 'bench-press',
    analysis: {
      family: 'bench_press',
      variation: 'barbell_flat',
      primary_muscles: ['chest'],
      secondary_muscles: ['triceps', 'front_delts'],
      movement_pattern: 'horizontal_press',
      equipment: ['barbell', 'flat_bench'],
      load_mode: 'external_load',
      unilateral: false,
      minimum_level: 'beginner',
      fatigue_cost: 'medium',
      contraction_type: ['concentric', 'eccentric'],
    },
  },
};

export function ExerciseDemoProvider({ children }: { children: ReactNode }) {
  const [activeReq, setActiveReq] = useState<OpenExerciseDemoRequest | null>(null);
  const { exercises } = useExercises();

  const openExerciseDemo = useCallback((req: OpenExerciseDemoRequest) => {
    setActiveReq(req);
  }, []);

  const closeExerciseDemo = useCallback(() => {
    setActiveReq(null);
  }, []);

  const resolved = useMemo(() => {
    if (!activeReq) return null;

    const media = getExerciseMedia(activeReq.exerciseId, activeReq.exerciseName);
    const mediaId = hasExerciseMediaId(activeReq.exerciseId, activeReq.exerciseName);

    let exercise: Exercise | null = activeReq.exercise ?? null;
    if (!exercise || !exercise.analysis?.primary_muscles?.length) {
      const targetId = (activeReq.exerciseId ?? '').trim().toLowerCase();
      const targetName = normalizeExerciseKey(activeReq.exerciseName);
      const found = exercises.find((ex) => {
        if (targetId && (ex.id.toLowerCase() === targetId || ex.canonical_exercise_id.toLowerCase() === targetId)) {
          return true;
        }
        if (targetName && normalizeExerciseKey(ex.name) === targetName) {
          return true;
        }
        return false;
      });
      if (found) {
        exercise = found;
      } else if (mediaId && FALLBACK_CATALOG[mediaId]) {
        exercise = FALLBACK_CATALOG[mediaId];
      }
    }

    return {
      exercise,
      fallbackName: activeReq.exerciseName ?? exercise?.name ?? null,
      media,
    };
  }, [activeReq, exercises]);

  const value = useMemo(
    () => ({
      openExerciseDemo,
      closeExerciseDemo,
    }),
    [closeExerciseDemo, openExerciseDemo]
  );

  return (
    <ExerciseDemoContext.Provider value={value}>
      {children}
      {resolved ? (
        <ExerciseDemoModal
          exercise={resolved.exercise}
          fallbackName={resolved.fallbackName}
          media={resolved.media}
          onClose={closeExerciseDemo}
        />
      ) : null}
    </ExerciseDemoContext.Provider>
  );
}

export function useExerciseDemo() {
  const ctx = useContext(ExerciseDemoContext);
  if (!ctx) {
    throw new Error('useExerciseDemo must be used within ExerciseDemoProvider');
  }
  return ctx;
}
