import { useEffect, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Bookmark,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  HelpCircle,
  Info,
  PlusCircle,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import type {
  AnalysisReport,
  ClaimItem,
  FormFieldItem,
  RiskSeverity,
  VerificationStatus,
} from "../types/veridex";

interface ResultsViewProps {
  report: AnalysisReport;
  onToggleSave: (analysisId: string, nextSaved: boolean) => Promise<void>;
  onToggleChecklist: (analysisId: string, actionId: string, completed: boolean) => Promise<void>;
  onSaveForm: (analysisId: string, fields: FormFieldItem[]) => Promise<void>;
  onStartNew: () => void;
}

const VERIFICATION_META: Record<
  VerificationStatus,
  { label: string; badgeClass: string; Icon: typeof CheckCircle2 }
> = {
  supported: {
    label: "Verified / Supported",
    badgeClass: "border-emerald-300 bg-emerald-50 text-emerald-800",
    Icon: CheckCircle2,
  },
  partially_supported: {
    label: "Partially Supported",
    badgeClass: "border-sky-300 bg-sky-50 text-sky-800",
    Icon: Info,
  },
  contradicted: {
    label: "Contradicted",
    badgeClass: "border-rose-300 bg-rose-50 text-rose-800",
    Icon: XCircle,
  },
  unverified: {
    label: "Unverified",
    badgeClass: "border-amber-300 bg-amber-50 text-amber-900",
    Icon: AlertTriangle,
  },
  insufficient_evidence: {
    label: "Insufficient Evidence",
    badgeClass: "border-slate-300 bg-slate-100 text-slate-700",
    Icon: HelpCircle,
  },
};

const RISK_STYLE: Record<RiskSeverity, string> = {
  critical: "border-rose-300 bg-rose-50 text-rose-800",
  high: "border-orange-300 bg-orange-50 text-orange-800",
  medium: "border-amber-300 bg-amber-50 text-amber-900",
  low: "border-emerald-300 bg-emerald-50 text-emerald-800",
  unknown: "border-slate-300 bg-slate-100 text-slate-700",
};

export function ResultsView({
  report,
  onToggleSave,
  onToggleChecklist,
  onSaveForm,
  onStartNew,
}: ResultsViewProps) {
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [showStages, setShowStages] = useState(false);
  const [formFields, setFormFields] = useState<FormFieldItem[]>(report.structured_form.fields);
  const [formSaving, setFormSaving] = useState(false);
  const [formSavedBanner, setFormSavedBanner] = useState(false);

  useEffect(() => {
    setFormFields(report.structured_form.fields);
  }, [report]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleCopySummary = async () => {
    const text = `${report.title}\n\nSummary: ${report.summary}\n\nAction Checklist:\n${report.action_checklist
      .map((c) => `- [${c.completed ? "x" : " "}] (${c.priority.toUpperCase()}) ${c.task}`)
      .join("\n")}`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${report.analysis_id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReadAloud = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const speechText = [
      `Analysis: ${report.title}.`,
      `Summary: ${report.summary}.`,
      report.alerts.length > 0 ? `Alert: ${report.alerts[0].title}. ${report.alerts[0].message}.` : "",
      `Top actions: ${report.action_checklist.map((a) => a.task).join(". ")}`,
    ].join(" ");
    const utterance = new SpeechSynthesisUtterance(speechText);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleFieldChange = (idx: number, patch: Partial<FormFieldItem>) => {
    setFormFields((prev) => prev.map((f, i) => (i === idx ? { ...f, ...patch } : f)));
    setFormSavedBanner(false);
  };

  const handlePersistForm = async () => {
    setFormSaving(true);
    try {
      await onSaveForm(report.analysis_id, formFields);
      setFormSavedBanner(true);
    } finally {
      setFormSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 11.1 Results Header */}
      <header className="print-card rounded-xl border border-slate-200/90 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <span className="rounded-md bg-[#0084FF]/10 px-2 py-0.5 font-semibold uppercase text-[#0084FF]">
                {report.input_type}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold uppercase text-[#475569]">
                {report.category}
              </span>
              <span className="text-[#64748B]">ID: {report.analysis_id}</span>
              <span className="text-[#64748B]">
                · {new Date(report.created_at).toLocaleString()}
              </span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
              {report.title}
            </h1>
            {report.source_url && (
              <a
                href={report.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#0084FF] hover:underline"
              >
                <span>Source: {report.source_url}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleReadAloud}
              className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-white/85 px-3 py-2 text-xs font-semibold text-[#0F172A] hover:border-[#0084FF]/40"
            >
              {speaking ? (
                <VolumeX className="h-4 w-4 text-rose-600" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#0084FF]" aria-hidden="true" />
              )}
              <span>{speaking ? "Stop Audio" : "Read Aloud"}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(report.analysis_id, !report.is_saved)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                report.is_saved
                  ? "border-[#0084FF] bg-[#0084FF]/10 text-[#0084FF]"
                  : "border-black/10 bg-white/85 text-[#0F172A]"
              }`}
            >
              <Bookmark className="h-4 w-4" aria-hidden="true" />
              <span>{report.is_saved ? "Saved" : "Save Report"}</span>
            </button>

            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-white/85 px-3 py-2 text-xs font-semibold text-[#0F172A]"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
              )}
              <span>{copied ? "Copied" : "Copy Summary"}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-white/85 px-3 py-2 text-xs font-semibold text-[#0F172A]"
            >
              <Printer className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
              <span>Export PDF</span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-white/85 px-3 py-2 text-xs font-semibold text-[#0F172A]"
            >
              <Download className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
              <span>JSON</span>
            </button>

            <button
              type="button"
              onClick={onStartNew}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>New Analysis</span>
            </button>
          </div>
        </div>

        {/* Pipeline Stage Audit Bar */}
        {report.pipeline_stages.length > 0 && (
          <div className="no-print mt-4 border-t border-black/10 pt-3">
            <button
              type="button"
              onClick={() => setShowStages((s) => !s)}
              aria-expanded={showStages}
              className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#0084FF] hover:underline"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>
                {showStages
                  ? "Hide 11-Stage Pipeline Verification Log"
                  : `Inspect ${report.pipeline_stages.length}-Stage Pipeline Verification Log`}
              </span>
            </button>
            {showStages && (
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {report.pipeline_stages.map((st) => (
                  <div
                    key={st.stage}
                    className="rounded-xl border border-black/10 bg-white/90 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] uppercase">
                      <span className="font-semibold text-[#0F172A]">{st.label}</span>
                      <span
                        className={
                          st.status === "completed" ? "text-emerald-700" : "text-amber-700"
                        }
                      >
                        {st.status}
                      </span>
                    </div>
                    {st.detail && <p className="mt-1 text-[11px] text-[#475569]">{st.detail}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </header>

      {/* Alerts Banner */}
      {report.alerts.length > 0 && (
        <section aria-label="Safety and Risk Alerts" className="space-y-3">
          {report.alerts.map((alert, i) => {
            const isCritical = alert.level === "critical" || alert.emergency_escalation;
            return (
              <div
                key={`${alert.title}-${i}`}
                role={isCritical ? "alert" : "status"}
                className={`print-card flex items-start gap-3 rounded-[20px] border p-4 ${
                  isCritical
                    ? "border-rose-300 bg-rose-50 text-rose-950"
                    : alert.level === "caution"
                    ? "border-amber-300 bg-amber-50 text-amber-950"
                    : "border-[#0084FF]/30 bg-[#F0F7FF] text-[#0F172A]"
                }`}
              >
                <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold uppercase">
                      [{alert.level}]
                    </span>
                    <h2 className="font-display text-sm font-bold">{alert.title}</h2>
                  </div>
                  <p className="mt-1 text-sm">{alert.message}</p>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* 11.2 Summary & 11.3 Extracted Information */}
      {report.transcript && (
        <section className="print-card rounded-xl border border-slate-200/90 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="font-mono text-xs font-semibold uppercase text-[#0084FF]">
            Voice Transcript (Extracted by Gemini)
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#1E293B]">{report.transcript}</p>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="print-card rounded-xl border border-slate-200/90 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-7">
          <h2 className="font-display text-lg font-bold text-[#0F172A]">Executive Summary</h2>
          <p className="mt-3 text-sm leading-relaxed text-[#334155]">{report.summary}</p>
          {report.keywords.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {report.keywords.map((kw) => (
                <span
                  key={kw}
                  className="rounded-lg border border-black/10 bg-[#F8FAFC] px-2.5 py-1 font-mono text-[11px] text-[#475569]"
                >
                  #{kw}
                </span>
              ))}
            </div>
          )}
        </section>

        <section className="print-card rounded-xl border border-slate-200/90 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-5">
          <h2 className="font-display text-lg font-bold text-[#0F172A]">Extracted Details</h2>
          {report.entities.length === 0 && report.events.length === 0 ? (
            <p className="mt-3 text-sm text-[#475569]">No structured entities or dated events extracted.</p>
          ) : (
            <div className="mt-3 space-y-3">
              {report.entities.length > 0 && (
                <div>
                  <h3 className="font-mono text-[11px] font-semibold uppercase text-[#0084FF]">
                    Entities
                  </h3>
                  <ul className="mt-1.5 flex flex-wrap gap-2">
                    {report.entities.map((ent, idx) => (
                      <li
                        key={`${ent.name}-${idx}`}
                        title={ent.source_text}
                        className="rounded-lg border border-black/10 bg-white/90 px-2.5 py-1 text-xs text-[#0F172A]"
                      >
                        <span className="font-semibold">{ent.name}</span>{" "}
                        <span className="font-mono text-[10px] text-[#64748B]">({ent.type})</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {report.events.length > 0 && (
                <div>
                  <h3 className="font-mono text-[11px] font-semibold uppercase text-[#319AFF]">
                    Events
                  </h3>
                  <ul className="mt-1.5 space-y-1.5 text-xs text-[#1E293B]">
                    {report.events.map((ev, idx) => (
                      <li key={idx} className="rounded-lg border border-black/5 bg-white/90 p-2">
                        <p>{ev.description}</p>
                        {(ev.date || ev.location) && (
                          <p className="mt-0.5 font-mono text-[10px] text-[#64748B]">
                            {[ev.date, ev.location].filter(Boolean).join(" · ")}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* 11.4 Claim Verification */}
      <section aria-labelledby="claims-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="claims-heading" className="font-display text-xl font-bold text-[#0F172A]">
            Claim Verification &amp; Evidence
          </h2>
          <span className="font-mono text-xs text-[#64748B]">
            Distinguishes user-reported claims from retrieved external evidence
          </span>
        </div>

        {report.claims.length === 0 ? (
          <div className="rounded-xl border border-slate-200/90 bg-white p-5 text-sm text-[#475569] shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            No distinct factual claims were extracted from this input.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {report.claims.map((claim: ClaimItem, idx: number) => {
              const meta = VERIFICATION_META[claim.status] || VERIFICATION_META.unverified;
              const StatusIcon = meta.Icon;
              return (
                <article
                  key={claim.id || idx}
                  className="print-card flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
                      >
                        <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{meta.label}</span>
                      </span>
                      <span className="rounded-md border border-black/10 bg-[#F8FAFC] px-2 py-0.5 font-mono text-[11px] uppercase text-[#475569]">
                        Confidence: {claim.confidence}
                      </span>
                    </div>

                    <p className="mt-3 text-sm font-bold text-[#0F172A]">{claim.claim}</p>
                    <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                      {claim.explanation}
                    </p>

                    {claim.evidence.length > 0 ? (
                      <div className="mt-3 space-y-2 rounded-xl border border-black/10 bg-[#F8FAFC] p-3">
                        <p className="font-mono text-[10px] font-semibold uppercase text-[#0084FF]">
                          Retrieved Evidence ({claim.evidence.length})
                        </p>
                        {claim.evidence.map((ev, eIdx) => (
                          <div key={eIdx} className="text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#0F172A]">{ev.source_name}</span>
                              {ev.source_url && (
                                <a
                                  href={ev.source_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-medium text-[#0084FF] hover:underline"
                                >
                                  <span>Source</span>
                                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                </a>
                              )}
                            </div>
                            <p className="mt-0.5 text-[#475569]">{ev.relevant_excerpt}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 font-mono text-[11px] text-amber-900">
                        Independent evidence could not be retrieved. This claim remains unverified.
                      </p>
                    )}
                  </div>

                  <p className="mt-3 border-t border-black/10 pt-2 text-[11px] text-[#64748B]">
                    Limitation: {claim.limitations}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 11.5 Risks & 11.6 Interactive Action Checklist */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section
          aria-labelledby="risks-heading"
          className="print-card rounded-xl border border-slate-200/90 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-5"
        >
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#0084FF]" aria-hidden="true" />
            <h2 id="risks-heading" className="font-display text-lg font-bold text-[#0F172A]">
              Risk &amp; Priority Assessment
            </h2>
          </div>

          {report.risks.length === 0 ? (
            <p className="mt-3 text-sm text-[#475569]">No elevated risks flagged.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {report.risks.map((risk, idx) => (
                <li
                  key={idx}
                  className="rounded-2xl border border-black/10 bg-white/90 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase ${
                        RISK_STYLE[risk.severity] || RISK_STYLE.unknown
                      }`}
                    >
                      Severity: {risk.severity}
                    </span>
                    <span className="font-mono text-[10px] uppercase text-[#64748B]">
                      {risk.evidence_status.replace("_", " ")}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-bold text-[#0F172A]">{risk.description}</p>
                  <p className="mt-1 text-xs text-[#475569]">{risk.reason}</p>
                  {risk.recommended_response && (
                    <p className="mt-2 text-xs font-medium text-[#0084FF]">
                      Suggested response: {risk.recommended_response}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="checklist-heading"
          className="print-card rounded-xl border border-slate-200/90 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-7"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-[#0084FF]" aria-hidden="true" />
              <h2 id="checklist-heading" className="font-display text-lg font-bold text-[#0F172A]">
                Interactive Action Checklist
              </h2>
            </div>
            <span className="font-mono text-xs text-[#64748B]">
              {report.action_checklist.filter((c) => c.completed).length}/
              {report.action_checklist.length} completed
            </span>
          </div>

          <ul className="mt-4 space-y-2.5">
            {report.action_checklist.map((item) => (
              <li
                key={item.id}
                className="flex items-start gap-3 rounded-2xl border border-black/10 bg-white/90 p-3.5"
              >
                <input
                  id={`chk-${item.id}`}
                  type="checkbox"
                  checked={item.completed}
                  onChange={(e) =>
                    onToggleChecklist(report.analysis_id, item.id, e.target.checked)
                  }
                  className="mt-1 h-4 w-4 shrink-0 accent-[#0084FF]"
                />
                <label htmlFor={`chk-${item.id}`} className="flex-1 cursor-pointer">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-sm font-semibold ${
                        item.completed ? "text-[#94A3B8] line-through" : "text-[#0F172A]"
                      }`}
                    >
                      {item.task}
                    </span>
                    <span className="rounded bg-[#0084FF]/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#0084FF]">
                      {item.priority}
                    </span>
                    {item.human_review_required && (
                      <span className="rounded bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-900">
                        Human Review
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#475569]">{item.reason}</p>
                </label>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Auto-Filled Editable Structured Form */}
      {formFields.length > 0 && (
        <section
          aria-labelledby="structured-form-heading"
          className="print-card rounded-xl border border-slate-200/90 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-[#0084FF]" aria-hidden="true" />
              <div>
                <h2
                  id="structured-form-heading"
                  className="font-display text-lg font-bold text-[#0F172A]"
                >
                  {report.structured_form.form_title}
                </h2>
                <p className="text-xs text-[#475569]">
                  Review, edit, and confirm auto-extracted fields before sharing or exporting.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handlePersistForm}
              disabled={formSaving}
              className="no-print rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
            >
              {formSaving ? "Saving..." : formSavedBanner ? "Form Saved ✓" : "Save Form Edits"}
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {formFields.map((field, idx) => (
              <div
                key={field.id || idx}
                className="rounded-2xl border border-black/10 bg-white/90 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`form-field-${idx}`}
                    className="font-mono text-xs font-semibold text-[#475569]"
                  >
                    {field.label}
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-[#0084FF]">
                    <input
                      type="checkbox"
                      checked={!field.requires_user_confirmation}
                      onChange={(e) =>
                        handleFieldChange(idx, {
                          verified: e.target.checked,
                          requires_user_confirmation: !e.target.checked,
                        })
                      }
                      className="accent-emerald-600"
                    />
                    <span>{field.requires_user_confirmation ? "Confirm" : "Confirmed"}</span>
                  </label>
                </div>
                <input
                  id={`form-field-${idx}`}
                  type="text"
                  value={field.value}
                  onChange={(e) => handleFieldChange(idx, { value: e.target.value })}
                  className="mt-2 w-full rounded-xl border border-black/10 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A]"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 11.7 Missing Information & Limitations */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="print-card rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Missing Information
          </h2>
          {report.missing_information.length === 0 ? (
            <p className="mt-2 text-xs text-[#475569]">No major context gaps flagged.</p>
          ) : (
            <ul className="mt-2.5 list-disc space-y-1 pl-5 text-xs text-[#334155]">
              {report.missing_information.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          )}
        </section>

        <section className="print-card rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Analysis Limitations
          </h2>
          <ul className="mt-2.5 list-disc space-y-1 pl-5 text-xs text-[#475569]">
            {report.limitations.map((lim, i) => (
              <li key={i}>{lim}</li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
