export type MoodType = 'calm' | 'happy' | 'anxious' | 'tired' | 'sad' | 'irritable';

export type SelfCareCategory = 'meditation' | 'music' | 'exercise' | 'cbt';

export type SoundscapeId = 'rain' | 'waves' | 'forest' | 'bowl';

export interface SelfCareFeedback {
  planId: string;
  planTitle: string;
  category: SelfCareCategory;
  beforeValence: number;
  afterValence: number;
  completedAt: string;
}

export interface MoodEntry {
  id: string;
  createdAt: string; // ISO string
  mood: MoodType;
  valence: number; // 1 (very low) - 10 (very bright)
  stress: number; // 1 (relaxed) - 10 (tense)
  triggers: string[];
  note: string;
  selfCare?: SelfCareFeedback;
}

export interface BreathPattern {
  inhale: number;
  hold1: number;
  exhale: number;
  hold2: number;
  cycles: number;
}

export interface SelfCarePlan {
  id: string;
  category: SelfCareCategory;
  title: string;
  subtitle: string;
  durationLabel: string;
  durationSeconds: number;
  targetMoods: MoodType[];
  targetTriggers: string[];
  reason: string;
  steps: string[];
  soundId?: SoundscapeId;
  breathPattern?: BreathPattern;
  reframePrompt?: {
    innerCritic: string;
    gentleShift: string;
  };
}

export interface MoodMeta {
  type: MoodType;
  label: string;
  emoji: string;
  color: string;
  softBg: string;
  borderColor: string;
  description: string;
  gentleMessage: string;
}
