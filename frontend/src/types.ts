export type SeverityBand = "low" | "moderate" | "high" | "severe";

export interface AnalyzeRequest {
  pasted_text: string;
  label?: string;
  locale?: string;
  region?: "ca" | "other";
  attestation: {
    is_self_or_supported: boolean;
  };
}

export interface CrisisResource {
  name: string;
  description: string;
  contact: string;
}

export interface SupportContent {
  title: string;
  body_paragraphs: string[];
  suggested_actions: string[];
  crisis_resources: CrisisResource[];
}

export interface AnalyzeResponse {
  analysis_id: string;
  hate_score: number;
  severity_band: SeverityBand;
  crisis_tier: boolean;
  mixed_signals: boolean;
  summary_text: string;
  top_categories: string[];
  scoring_version: string;
  locale: string;
  support_content: SupportContent;
  debug?: {
    moderation_model?: string;
    [key: string]: unknown;
  } | null;
}

export interface FeedbackRequest {
  analysis_id: string;
  helpful: boolean;
  comment?: string;
}

export interface HealthzResponse {
  status: "ok";
  uptime_seconds: number;
  version: string;
  moderation_up: boolean;
}

export interface MetricsDailyBucket {
  date: string;
  analyses: number;
  feedback: number;
}

export interface MetricsSummaryResponse {
  window_days: number;
  analysis_count: number;
  feedback_count: number;
  helpful_feedback_count: number;
  band_counts: Record<string, number>;
  category_counts: Record<string, number>;
  daily_buckets: MetricsDailyBucket[];
}

