"""Strict Pydantic v2 schemas for Veridex API requests, Gemini outputs, and persistence."""

from datetime import UTC, datetime
from typing import Literal

from pydantic import BaseModel, Field

InputType = Literal["text", "voice", "image", "url"]
VerificationStatus = Literal[
    "supported",
    "partially_supported",
    "contradicted",
    "unverified",
    "insufficient_evidence",
]
ConfidenceLevel = Literal["high", "medium", "low", "insufficient"]
RiskSeverity = Literal["critical", "high", "medium", "low", "unknown"]
ActionPriority = Literal["critical", "high", "medium", "low"]
AlertLevel = Literal["normal", "caution", "critical"]


class PipelineStage(BaseModel):
    """Independent execution status for each stage of the 11-step pipeline."""

    stage: str
    label: str
    status: Literal["completed", "skipped", "warning", "failed"]
    detail: str = ""


class EntityItem(BaseModel):
    """Extracted named entity anchored to original source text."""

    name: str
    type: str = Field(description="person, organization, location, date, hazard, medical, other")
    source_text: str = ""


class EventItem(BaseModel):
    """Structured event timeline entry."""

    description: str
    date: str | None = None
    location: str | None = None


class EvidenceItem(BaseModel):
    """External or retrieved evidence item backing a claim evaluation."""

    source_name: str
    source_url: str | None = None
    publication_date: str | None = None
    retrieval_timestamp: str = Field(default_factory=lambda: datetime.now(UTC).isoformat())
    relevant_excerpt: str
    evidence_relationship: Literal["supports", "partially_supports", "contradicts", "context"]
    source_reliability_notes: str = ""


class ClaimItem(BaseModel):
    """Extracted claim paired with independent verification status and confidence."""

    id: str = ""
    claim: str
    status: VerificationStatus = "unverified"
    confidence: ConfidenceLevel = "insufficient"
    evidence: list[EvidenceItem] = Field(default_factory=list)
    explanation: str = "No independent external evidence was retrieved."
    limitations: str = "Verification requires corroboration from an authoritative primary source."


class RiskItem(BaseModel):
    """Identified risk or contradiction with severity and recommended response."""

    description: str
    severity: RiskSeverity = "unknown"
    reason: str
    supporting_information: str = ""
    evidence_status: Literal["evidenced", "user_reported", "ai_assessed"] = "ai_assessed"
    recommended_response: str = ""


class RecommendationItem(BaseModel):
    """Structured recommendation linking back to claims/risks."""

    title: str
    description: str
    priority: ActionPriority = "medium"
    reason: str
    related_claim_or_risk: str = ""
    required_resources: str = ""
    human_review_required: bool = True


class ChecklistItem(BaseModel):
    """Interactive checklist task persisted per analysis."""

    id: str
    task: str
    priority: ActionPriority = "medium"
    reason: str
    completed: bool = False
    human_review_required: bool = True


class AlertItem(BaseModel):
    """Actionable safety/risk alert."""

    level: AlertLevel = "normal"
    title: str
    message: str
    emergency_escalation: bool = False


class FormFieldItem(BaseModel):
    """Auto-filled structured form field derived from unstructured input."""

    id: str
    label: str
    value: str
    verified: bool = False
    requires_user_confirmation: bool = True


class StructuredForm(BaseModel):
    """Editable action/intake form generated from messy real-world input."""

    form_title: str = "Verified Incident & Action Form"
    fields: list[FormFieldItem] = Field(default_factory=list)


class GeminiExtractionPayload(BaseModel):
    """Raw structured payload requested from Google Gemini Pass 1."""

    title: str
    transcript: str | None = None
    summary: str
    category: str
    keywords: list[str] = Field(default_factory=list)
    entities: list[EntityItem] = Field(default_factory=list)
    events: list[EventItem] = Field(default_factory=list)
    claims: list[str] = Field(default_factory=list)
    risks: list[RiskItem] = Field(default_factory=list)
    missing_information: list[str] = Field(default_factory=list)
    recommendations: list[RecommendationItem] = Field(default_factory=list)
    action_checklist: list[ChecklistItem] = Field(default_factory=list)
    alerts: list[AlertItem] = Field(default_factory=list)
    structured_form: StructuredForm = Field(default_factory=StructuredForm)
    limitations: list[str] = Field(default_factory=list)


class AnalysisReport(BaseModel):
    """Complete validated intelligence & verification report returned to clients."""

    analysis_id: str
    user_id: str
    title: str
    status: Literal["completed", "partial", "failed"] = "completed"
    input_type: InputType = "text"
    input_preview: str = ""
    source_url: str | None = None
    transcript: str | None = None
    summary: str
    category: str
    keywords: list[str] = Field(default_factory=list)
    entities: list[EntityItem] = Field(default_factory=list)
    events: list[EventItem] = Field(default_factory=list)
    claims: list[ClaimItem] = Field(default_factory=list)
    risks: list[RiskItem] = Field(default_factory=list)
    missing_information: list[str] = Field(default_factory=list)
    recommendations: list[RecommendationItem] = Field(default_factory=list)
    action_checklist: list[ChecklistItem] = Field(default_factory=list)
    alerts: list[AlertItem] = Field(default_factory=list)
    structured_form: StructuredForm = Field(default_factory=StructuredForm)
    limitations: list[str] = Field(default_factory=list)
    pipeline_stages: list[PipelineStage] = Field(default_factory=list)
    grounding_used: bool = False
    is_saved: bool = False
    created_at: str
    updated_at: str


class AnalysisSummaryItem(BaseModel):
    """Lightweight item for history & overview lists."""

    analysis_id: str
    title: str
    input_type: InputType
    status: str
    category: str
    summary: str
    is_saved: bool
    claims_count: int
    verified_claims_count: int
    highest_risk: RiskSeverity
    created_at: str


class OverviewStats(BaseModel):
    """Real database-backed overview metrics."""

    total_analyses: int
    completed_analyses: int
    saved_reports: int
    pending_actions: int
    recent_analyses: list[AnalysisSummaryItem] = Field(default_factory=list)
    storage_mode: str


class AnalyzeTextRequest(BaseModel):
    """Request body for text or URL analysis."""

    input_type: Literal["text", "url"] = "text"
    content: str = Field(..., min_length=10, max_length=25000)
    use_grounding: bool = True
    context_hint: str | None = Field(default=None, max_length=500)


class UpdateChecklistRequest(BaseModel):
    """Toggle completion state of a checklist item."""

    analysis_id: str
    completed: bool


class UpdateFormRequest(BaseModel):
    """Persist user edits/confirmations on the generated structured form."""

    fields: list[FormFieldItem]
