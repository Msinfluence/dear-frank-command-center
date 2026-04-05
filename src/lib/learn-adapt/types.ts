// Learn/Adapt types — Thompson sampling + experimentation framework

export interface ArmSelection {
  feature_name: string;
  feature_value: string;
  sampled_theta: number; // Sample from Beta(alpha, beta) — represents posterior mean estimate
}

export interface BanditRecommendation {
  hook_pattern: ArmSelection;
  caption_length_bucket: ArmSelection;
  posting_hour: ArmSelection;
  day_of_week: ArmSelection;
  confidences: Record<string, number>; // confidence per feature
}

export interface PerformanceInsight {
  feature: string;
  value: string;
  lift: number; // (arm_mean - feature_avg) / feature_avg, e.g. 0.34 for 34% above average
}

export interface PerformanceContext {
  top_performers: PerformanceInsight[];
  underperformers: PerformanceInsight[];
  prose_summary: string; // 2-3 sentences the AI can read directly
}

export interface ExperimentResult {
  winner: string;
  confidence: number; // 1 - p_value
  effect_size: number; // (best_mean - other_mean) / other_mean
  p_value: number;
  sample_size: number;
}
