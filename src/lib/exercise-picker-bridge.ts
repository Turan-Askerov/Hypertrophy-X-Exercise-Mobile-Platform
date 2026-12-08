import type { ResolvedRecommendationExercise } from '@/lib/expert-recommendation';
import type { Exercise } from '@/types/exercise';
import type { ExpertDataState } from '@/types/expert';

export type ExpertExercisePickerContext = {
  title: string;
  dayType: string;
  dayFocus: string;
  existingExercises: ResolvedRecommendationExercise[];
  expertData?: ExpertDataState | null;
  onConfirm: (selectedExercises: Exercise[]) => void | Promise<void>;
};

let activeExpertPickerContext: ExpertExercisePickerContext | null = null;

export function setExpertExercisePickerContext(ctx: ExpertExercisePickerContext): void {
  activeExpertPickerContext = ctx;
}

export function getExpertExercisePickerContext(): ExpertExercisePickerContext | null {
  return activeExpertPickerContext;
}

export function clearExpertExercisePickerContext(): void {
  activeExpertPickerContext = null;
}
