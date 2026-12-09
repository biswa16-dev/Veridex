export type InputType = "text" | "voice" | "image" | "url";

export type VerificationStatus =
  | "supported"
  | "partially_supported"
  | "contradicted"
  | "unverified"
  | "insufficient_evidence";

export type ConfidenceLevel = "high" | "medium" | "low" | "insufficient";
export type RiskSeverity = "critical" | "high" | "medium" | "low" | "unknown";
export type ActionPriority = "critical" | "high" | "medium" | "low";
export type AlertLevel = "normal" | "caution" | "critical";

export interface PipelineStage {
  stage: string;
  label: string;
  status: "completed" | "skipped" | "warning" | "failed";
  detail: string;
}

export interface EntityItem {
  name: string;
  type: string;
  source_text: string;
}

export interface EventItem {
  description: string;
  date: string | null;
  location: string | null;
}

export interface EvidenceItem {
  source_name: string;
  source_url: string | null;
  publication_date: string | null;
  retrieval_timestamp: string;
  relevant_excerpt: string;
  evidence_relationship: "supports" | "partially_supports" | "contradicts" | "context";
  source_reliability_notes: string;
}

export interface ClaimItem {
  id: string;
  claim: string;
  status: VerificationStatus;
  confidence: ConfidenceLevel;
  evidence: EvidenceItem[];
  explanation: string;
  limitations: string;
}

export interface RiskItem {
  description: string;
  severity: RiskSeverity;
  reason: string;
  supporting_information: string;
  evidence_status: "evidenced" | "user_reported" | "ai_assessed";
  recommended_response: string;
}

export interface RecommendationItem {
  title: string;
  description: string;
  priority: ActionPriority;
  reason: string;
  related_claim_or_risk: string;
  required_resources: string;
  human_review_required: boolean;
}

export interface ChecklistItem {
  id: string;
  task: string;
  priority: ActionPriority;
  reason: string;
  completed: boolean;
  human_review_required: boolean;
}

export interface AlertItem {
  level: AlertLevel;
  title: string;
  message: string;
  emergency_escalation: boolean;
}

export interface FormFieldItem {
  id: string;
  label: string;
  value: string;
  verified: boolean;
  requires_user_confirmation: boolean;
}

export interface StructuredForm {
  form_title: string;
  fields: FormFieldItem[];
}

export interface AnalysisReport {
  analysis_id: string;
  user_id: string;
  title: string;
  status: "completed" | "partial" | "failed";
  input_type: InputType;
  input_preview: string;
  source_url: string | null;
  transcript: string | null;
  summary: string;
  category: string;
  keywords: string[];
  entities: EntityItem[];
  events: EventItem[];
  claims: ClaimItem[];
  risks: RiskItem[];
  missing_information: string[];
  recommendations: RecommendationItem[];
  action_checklist: ChecklistItem[];
  alerts: AlertItem[];
  structured_form: StructuredForm;
  limitations: string[];
  pipeline_stages: PipelineStage[];
  grounding_used: boolean;
  is_saved: boolean;
  created_at: string;
  updated_at: string;
}

export interface AnalysisSummaryItem {
  analysis_id: string;
  title: string;
  input_type: InputType;
  status: string;
  category: string;
  summary: string;
  is_saved: boolean;
  claims_count: number;
  verified_claims_count: number;
  highest_risk: RiskSeverity;
  created_at: string;
}

export interface OverviewStats {
  total_analyses: number;
  completed_analyses: number;
  saved_reports: number;
  pending_actions: number;
  recent_analyses: AnalysisSummaryItem[];
  storage_mode: string;
}

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  gemini_configured: boolean;
  model: string;
  search_grounding_enabled: boolean;
  storage_backend: string;
}
