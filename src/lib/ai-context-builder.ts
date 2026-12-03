import type { ExpertDataState } from '@/types/expert';
import type { Workout } from '@/types/workout';

export interface MuscleVolumeSummary {
  muscle_group: string;
  sets_last_7_days: number;
  sets_last_28_days: number;
  avg_weekly_sets: number;
}

export interface ExerciseProgressSummary {
  exercise_name: string;
  muscle_group: string;
  sessions_count: number;
  latest_weight_kg: number;
  latest_reps: number;
  best_e1rm_kg: number;
  avg_rir: number | null;
}

export interface AIUserTrainingContext {
  generated_at: string;
  profile: {
    primary_goal: string;
    priority_muscles: string[];
    default_gym_name: string | null;
    equipment_count: number;
    available_equipment: string[];
  };
  health: {
    active_injuries: {
      area: string;
      injury_type: string;
      severity: number;
      notes?: string;
    }[];
    recent_doms: {
      date: string;
      muscle_group: string;
      severity: number;
    }[];
  };
  training_summary: {
    total_workouts_recorded: number;
    workouts_last_28_days: number;
    total_volume_last_28_days_kg: number;
    muscle_volume: MuscleVolumeSummary[];
    top_exercises: ExerciseProgressSummary[];
  };
}

function estimateE1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

export interface BuildTrainingContextOptions {
  days?: number;
  includeHealth?: boolean;
}

/**
 * Kullanıcının antrenman geçmişi, tercihleri ve sağlık kayıtlarını
 * AI modelinin kolayca yorumlayacağı kompakt bir JSON bağlamına dönüştürür.
 */
export function buildUserTrainingContext(
  expertData: ExpertDataState | undefined,
  workouts: Workout[],
  options: BuildTrainingContextOptions = {}
): AIUserTrainingContext {
  const days = options.days ?? 28;
  const includeHealth = options.includeHealth ?? true;
  const cutoff28 = daysAgoIso(days);
  const cutoff7 = daysAgoIso(7);

  const recentWorkouts = workouts.filter((w) => (w.date || '') >= cutoff28);
  const last7Workouts = recentWorkouts.filter((w) => (w.date || '') >= cutoff7);

  const muscle28 = new Map<string, number>();
  const muscle7 = new Map<string, number>();

  const exerciseMap = new Map<
    string,
    {
      exercise_name: string;
      muscle_group: string;
      sessions_count: number;
      latest_date: string;
      latest_weight_kg: number;
      latest_reps: number;
      best_e1rm_kg: number;
      rirSum: number;
      rirCount: number;
    }
  >();

  let totalVolume28 = 0;

  for (const w of recentWorkouts) {
    totalVolume28 += Number(w.total_volume || 0);
    for (const ex of w.exercises || []) {
      const sets = Array.isArray(ex.sets_data) ? ex.sets_data : [];
      const setCount = sets.length;
      if (setCount === 0) continue;

      const mg = ex.muscle_group || 'Diğer';
      muscle28.set(mg, (muscle28.get(mg) || 0) + setCount);

      const key = ex.exercise_name || ex.exercise_id;
      const existing = exerciseMap.get(key) ?? {
        exercise_name: ex.exercise_name || ex.exercise_id,
        muscle_group: mg,
        sessions_count: 0,
        latest_date: '',
        latest_weight_kg: 0,
        latest_reps: 0,
        best_e1rm_kg: 0,
        rirSum: 0,
        rirCount: 0,
      };

      existing.sessions_count += 1;

      for (const s of sets) {
        const wKg = Number(s.weight_kg || 0);
        const reps = Number(s.reps || 0);
        const e1rm = estimateE1RM(wKg, reps);
        if (e1rm > existing.best_e1rm_kg) {
          existing.best_e1rm_kg = e1rm;
        }
        if (typeof s.rir === 'number' && Number.isFinite(s.rir)) {
          existing.rirSum += s.rir;
          existing.rirCount += 1;
        }
        if ((w.date || '') >= existing.latest_date && wKg >= existing.latest_weight_kg) {
          existing.latest_date = w.date || '';
          existing.latest_weight_kg = wKg;
          existing.latest_reps = reps;
        }
      }

      exerciseMap.set(key, existing);
    }
  }

  for (const w of last7Workouts) {
    for (const ex of w.exercises || []) {
      const setCount = Array.isArray(ex.sets_data) ? ex.sets_data.length : 0;
      if (setCount === 0) continue;
      const mg = ex.muscle_group || 'Diğer';
      muscle7.set(mg, (muscle7.get(mg) || 0) + setCount);
    }
  }

  const muscleVolume: MuscleVolumeSummary[] = Array.from(muscle28.entries())
    .map(([muscle_group, sets28]) => ({
      muscle_group,
      sets_last_7_days: muscle7.get(muscle_group) || 0,
      sets_last_28_days: sets28,
      avg_weekly_sets: Math.round((sets28 / Math.max(1, days / 7)) * 10) / 10,
    }))
    .sort((a, b) => b.sets_last_28_days - a.sets_last_28_days);

  const topExercises: ExerciseProgressSummary[] = Array.from(exerciseMap.values())
    .sort((a, b) => b.sessions_count - a.sessions_count || b.best_e1rm_kg - a.best_e1rm_kg)
    .slice(0, 20)
    .map((item) => ({
      exercise_name: item.exercise_name,
      muscle_group: item.muscle_group,
      sessions_count: item.sessions_count,
      latest_weight_kg: item.latest_weight_kg,
      latest_reps: item.latest_reps,
      best_e1rm_kg: item.best_e1rm_kg,
      avg_rir:
        item.rirCount > 0 ? Math.round((item.rirSum / item.rirCount) * 10) / 10 : null,
    }));

  const primaryGoalKey = expertData?.target_muscles?.primary_goal;
  const primaryGoalLabel =
    (primaryGoalKey && expertData?.catalog?.primary_goals?.[primaryGoalKey]) ||
    primaryGoalKey ||
    'Hipertrofi';

  const equipmentLabelMap = new Map<string, string>();
  for (const eq of expertData?.catalog?.gym_equipment || []) {
    equipmentLabelMap.set(eq.id, eq.label);
  }

  const preferredEq = expertData?.preferred_equipment || [];
  const defaultGym = expertData?.gyms?.find((g) => g.is_default) || expertData?.gyms?.[0];
  const rawEquipmentIds =
    preferredEq.length > 0 ? preferredEq : defaultGym?.equipment || [];
  const availableEquipment = rawEquipmentIds.map((id) => equipmentLabelMap.get(id) || id);

  const activeInjuries = includeHealth
    ? (expertData?.injuries || [])
        .filter((inj) => inj.is_active !== false)
        .map((inj) => ({
          area: inj.area,
          injury_type: String(inj.injury_type),
          severity: inj.severity,
          notes: inj.notes || undefined,
        }))
    : [];

  const recentDoms: { date: string; muscle_group: string; severity: number }[] = [];
  if (includeHealth) {
    const domsDaily = expertData?.doms_daily || {};
    for (const dateKey of Object.keys(domsDaily).sort().reverse()) {
      const entries = domsDaily[dateKey] || [];
      for (const d of entries) {
        recentDoms.push({
          date: dateKey,
          muscle_group: d.muscle_group,
          severity: d.severity,
        });
        if (recentDoms.length >= 12) break;
      }
      if (recentDoms.length >= 12) break;
    }
  }

  return {
    generated_at: new Date().toISOString(),
    profile: {
      primary_goal: primaryGoalLabel,
      priority_muscles: expertData?.target_muscles?.priority_muscles || [],
      default_gym_name: expertData?.default_gym_name || defaultGym?.name || null,
      equipment_count: availableEquipment.length,
      available_equipment: availableEquipment,
    },
    health: {
      active_injuries: activeInjuries,
      recent_doms: recentDoms,
    },
    training_summary: {
      total_workouts_recorded: workouts.length,
      workouts_last_28_days: recentWorkouts.length,
      total_volume_last_28_days_kg: Math.round(totalVolume28),
      muscle_volume: muscleVolume,
      top_exercises: topExercises,
    },
  };
}

export function formatTrainingContextJson(context: AIUserTrainingContext): string {
  return JSON.stringify(context, null, 2);
}
