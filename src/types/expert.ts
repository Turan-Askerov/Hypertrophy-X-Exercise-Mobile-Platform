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

export interface RecommendationExercise {
  id?: string;
  exercise_id?: string;
  name?: string;
  exercise_name?: string;
  title?: string;
  sets?: number;
  reps?: string | number;
  sets_data?: { weight_kg?: number; reps?: number | string; rir?: number | null }[];
}

export interface RecommendationDay {
  day_id?: string;
  slot_id?: string;
  content_id?: string;
  day?: string;
  type?: string;
  session_type?: string;
  focus?: string;
  content_reason?: string;
  isRest?: boolean;
  exercises?: RecommendationExercise[];
}

export interface RecommendationWeek {
  label?: string;
  days: RecommendationDay[];
}

export interface ExpertRecommendation {
  name?: string;
  summary?: string | null;
  source?: string | null;
  generated_at?: string;
  generated_on_display?: string;
  days_per_week?: number;
  duration_weeks?: number;
  priority_muscle_labels?: string[];
  weeks: RecommendationWeek[];
}

export interface ExerciseAlternativeItem {
  id: string;
  name: string;
  muscle?: string;
  group?: string;
  equipment?: string;
  reason?: string;
  score?: number;
  primary_muscle_labels?: string[];
  secondary_muscle_labels?: string[];
}

export interface GenerateRecommendationRequest {
  duration_weeks?: number;
}

export interface ImportRecommendationExerciseInput {
  id?: string;
  name: string;
  sets?: number | string;
  reps?: string;
}

export interface ImportRecommendationDayInput {
  day?: string;
  type?: string;
  focus?: string;
  isRest?: boolean;
  exercises?: ImportRecommendationExerciseInput[];
}

export interface ImportRecommendationWeekInput {
  label?: string;
  days: ImportRecommendationDayInput[];
}

export interface ImportRecommendationRequest {
  name: string;
  duration_weeks: number;
  summary?: string;
  source?: string;
  weeks: ImportRecommendationWeekInput[];
}

export interface ReorderRecommendationRequest {
  weeks: RecommendationWeek[];
}

export interface ReplaceRecommendationExerciseRequest {
  week_index: number;
  slot_id: string;
  source_exercise_id: string;
  alternative_exercise_id: string;
}

export interface RecommendationMutationResponse {
  success: boolean;
  recommendation: ExpertRecommendation;
  dashboard_preferences?: Record<string, unknown>;
  replaced_exercise?: RecommendationExercise;
}

export interface ExerciseAlternativesResponse {
  success: boolean;
  exercise_id: string;
  alternatives: ExerciseAlternativeItem[];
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
  recommendation?: ExpertRecommendation | null;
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

export interface AIChatSessionSummary {
  id: string;
  title: string;
  provider: string;
  model: string;
  is_pinned?: boolean;
  message_count: number;
  created_at: string;
  updated_at: string;
}

export interface AIChatMessageRecord {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  structured_payload?: Record<string, unknown> | null;
  created_at: string;
}

export interface AIChatSessionDetail extends AIChatSessionSummary {
  messages: AIChatMessageRecord[];
}

export interface AIChatListResponse {
  success: boolean;
  sessions: AIChatSessionSummary[];
}

export interface AIChatDetailResponse {
  success: boolean;
  session: AIChatSessionDetail;
}

export interface AIChatAppendMessagesRequest {
  title?: string;
  provider?: string;
  model?: string;
  messages: {
    role: 'user' | 'assistant';
    content: string;
    structured_payload?: Record<string, unknown> | null;
  }[];
}

export interface AIChatAppendMessagesResponse {
  success: boolean;
  session: AIChatSessionSummary;
  inserted_messages: AIChatMessageRecord[];
}

export interface AIChatDeleteResponse {
  success: boolean;
  deleted_id: string;
}

export interface AIChatUpdateSessionRequest {
  title?: string;
  is_pinned?: boolean;
}

export interface AIChatUpdateSessionResponse {
  success: boolean;
  session: AIChatSessionSummary;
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

export type AIMemoryCategory =
  | 'form_reset'
  | 'technique_note'
  | 'preference'
  | 'recovery_pattern'
  | 'injury_context'
  | 'equipment_note';

export type AIExplanationLevel = 'simple' | 'balanced' | 'technical';

export type AICoachToneSetting = 'supportive' | 'concise' | 'disciplined';

export interface AIAthleteProfile {
  training_time: string;
  session_duration: string;
  sleep_tempo: string;
  training_styles: string[];
}

export interface AIMemorySettings {
  memory_enabled: boolean;
  personal_profile_notes: string;
  coach_instructions: string;
  explanation_level: AIExplanationLevel;
  coach_tone: AICoachToneSetting;
  athlete_profile: AIAthleteProfile;
  analysis_range?: '3months' | 'yearly' | 'all';
  include_health?: boolean;
  include_nutrition?: boolean;
  updated_at?: string;
}

export interface AIMemoryItem {
  id: string;
  category: AIMemoryCategory;
  exercise_name: string;
  muscle_group: string;
  summary: string;
  effective_from: string;
  source: 'auto' | 'manual';
  source_session_id?: string | null;
  status: 'active' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface AIMemoryStateResponse {
  success: boolean;
  settings: AIMemorySettings;
  memories: AIMemoryItem[];
}

export interface AIMemorySettingsUpdateRequest {
  memory_enabled?: boolean;
  personal_profile_notes?: string;
  coach_instructions?: string;
  explanation_level?: AIExplanationLevel;
  coach_tone?: AICoachToneSetting;
  athlete_profile?: AIAthleteProfile;
  analysis_range?: '3months' | 'yearly' | 'all';
  include_health?: boolean;
  include_nutrition?: boolean;
}

export interface AIMemorySettingsResponse {
  success: boolean;
  settings: AIMemorySettings;
}

export interface AIMemoryItemCreateRequest {
  category: AIMemoryCategory;
  summary: string;
  exercise_name?: string;
  muscle_group?: string;
  effective_from?: string;
  source?: 'auto' | 'manual';
  source_session_id?: string;
}

export interface AIMemoryItemUpdateRequest {
  category?: AIMemoryCategory;
  summary?: string;
  exercise_name?: string;
  muscle_group?: string;
  effective_from?: string;
  status?: 'active' | 'archived';
}

export interface AIMemoryItemResponse {
  success: boolean;
  memory: AIMemoryItem;
}

export interface AIMemoryDeleteResponse {
  success: boolean;
  deleted_id: string;
}

export interface AIMemoryClearResponse {
  success: boolean;
  deleted_count: number;
}

export interface AIMemorySyncOperation {
  action: 'upsert' | 'archive';
  category: AIMemoryCategory;
  summary?: string;
  exercise_name?: string;
  muscle_group?: string;
  effective_from?: string;
  target_id?: string;
}

export interface AIMemorySyncRequest {
  session_id?: string;
  operations: AIMemorySyncOperation[];
}

export interface AIMemoryAppliedChange {
  action: 'created' | 'updated' | 'archived';
  memory: AIMemoryItem;
}

export interface AIMemorySyncResponse {
  success: boolean;
  applied: AIMemoryAppliedChange[];
  memories: AIMemoryItem[];
}
