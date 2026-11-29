export interface Gym {
  id: string;
  name: string;
  equipment: string[];
  is_default: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface GymEquipmentCatalogItem {
  id: string;
  label: string;
  group: string;
  default_available?: boolean;
}

export interface ExercisePreferenceCatalogItem {
  id: string;
  name: string;
  group: string;
  display_groups: string[];
  primary_muscles: string[];
  category: string;
  bw?: boolean;
  weighted?: boolean;
}

export interface DetailedMuscleCatalogItem {
  id: string;
  label: string;
  ui_group?: string;
}

export interface TargetMuscles {
  primary_goal?: string;
  priority_muscles?: string[];
  priority_note?: string;
  updated_at?: string;
}

export interface DomsDailyEntry {
  muscle_group: string;
  severity: number;
  notes?: string;
  updated_at?: string;
}

export interface DomsHistoryEntry extends DomsDailyEntry {
  report_date: string;
}

export type InjuryType = 'tendon' | 'joint' | 'muscle_tissue' | 'bone' | 'nerve' | 'other';

export interface InjuryRecord {
  id: string;
  area: string;
  injury_type: InjuryType | string;
  severity: number;
  is_active: boolean;
  started_on?: string | null;
  notes?: string;
  updated_at?: string;
  created_at?: string;
}

export interface ExpertCatalog {
  primary_goals: Record<string, string>;
  detailed_muscles: DetailedMuscleCatalogItem[];
  gym_equipment: GymEquipmentCatalogItem[];
  exercise_preferences: ExercisePreferenceCatalogItem[];
  max_priority_muscles: number;
  injury_areas?: string[];
  injury_types?: Record<string, string>;
  pain_scale?: {
    min: number;
    max: number;
    labels: string[];
  };
}

export interface ExpertDataState {
  success: boolean;
  user: {
    id: number;
    username?: string;
    created_at?: string;
  };
  gyms: Gym[];
  preferred_equipment: string[];
  preferred_exercise_ids: string[];
  avoid_exercise_ids: string[];
  default_gym_id: string | null;
  default_gym_name: string | null;
  equipment_source: string;
  equipment_source_label: string;
  target_muscles: TargetMuscles;
  catalog: ExpertCatalog;
  doms_daily?: Record<string, DomsDailyEntry[]>;
  injuries?: InjuryRecord[];
  rpe_checkins?: unknown[];
  recommendation?: unknown;
  metrics?: unknown;
}

export interface SaveGymRequest {
  name: string;
  equipment: string[];
  is_default: boolean;
}

export interface SaveEquipmentPreferencesRequest {
  preferred_equipment: string[];
}

export interface SaveMovementPreferencesRequest {
  preferred_exercise_ids: string[];
  avoid_exercise_ids: string[];
}

export interface SaveGoalsRequest {
  primary_goal: string;
  priority_muscles: string[];
  priority_note: string;
}

export interface SaveDomsRequest {
  muscle_group: string;
  severity: number;
  notes?: string;
}

export interface UpdateDomsEntryRequest {
  severity: number;
  notes?: string;
}

export interface SaveInjuryRequest {
  area: string;
  injury_type: string;
  severity: number;
  is_active: boolean;
  notes?: string;
}
