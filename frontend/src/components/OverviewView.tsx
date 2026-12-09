import {
  Activity,
  Bookmark,
  CheckCircle2,
  Clock,
  FileText,
  Globe,
  Image as ImageIcon,
  Mic,
  PlusCircle,
} from "lucide-react";
import type { HealthResponse, InputType, OverviewStats } from "../types/veridex";

interface OverviewViewProps {
  overview: OverviewStats | null;
  health: HealthResponse | null;
  loading: boolean;
  onStartNew: (initialMode?: InputType) => void;
  onOpenReport: (analysisId: string) => void;
}

export function OverviewView({
  overview,
  health,
  loading,
  onStartNew,
  onOpenReport,
}: OverviewViewProps) {
  const stats = [
    {
      label: "Total Analyses",
      value: overview ? String(overview.total_analyses) : "—",
      hint: "Recorded in workspace",
      icon: Activity,
      accent: "text-[#0084FF]",
    },
    {
      label: "Completed Runs",
      value: overview ? String(overview.completed_analyses) : "—",
      hint: "Schema-validated reports",
      icon: CheckCircle2,
      accent: "text-emerald-600",
    },
    {
      label: "Saved Reports",
      value: overview ? String(overview.saved_reports) : "—",
      hint: "Bookmarked briefs",
      icon: Bookmark,
      accent: "text-indigo-600",
    },
    {
      label: "Open Action Tasks",
      value: overview ? String(overview.pending_actions) : "—",
      hint: "Pending checklist items",
      icon: Clock,
      accent: "text-amber-600",
    },
  ];

  const inputModes: Array<{
    id: InputType;
    label: string;
    desc: string;
    icon: typeof FileText;
  }> = [
    {
      id: "text",
      label: "Unstructured Text",
      desc: "Reports, distress notes, clinical logs, or raw messages",
      icon: FileText,
    },
    {
      id: "voice",
      label: "Voice Recording",
      desc: "Record live mic audio with real-time frequency capture",
      icon: Mic,
    },
    {
      id: "image",
      label: "Image & Photo",
      desc: "Analyze scene photos, prescriptions, or scanned pages",
      icon: ImageIcon,
    },
    {
      id: "url",
      label: "Public Webpage URL",
      desc: "SSRF-guarded backend fetch & readable text extraction",
      icon: Globe,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-700">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  health?.gemini_configured ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              {health?.gemini_configured
                ? `${health.model} · connected`
                : "Configure GEMINI_API_KEY"}
            </span>
            {overview && (
              <span className="rounded-md border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-[11px] text-slate-500">
                store: {overview.storage_mode}
              </span>
            )}
          </div>
          <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Workspace Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Transform unstructured inputs into verified claims, risk assessments, and actionable
            checklists.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onStartNew("text")}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E293B]"
        >
          <PlusCircle className="h-4 w-4 text-[#60B1FF]" aria-hidden="true" />
          <span>New Analysis</span>
        </button>
      </div>

      {/* Crisp KPI Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{stat.label}</span>
                <Icon className={`h-4 w-4 ${stat.accent}`} aria-hidden="true" />
              </div>
              <p className="mt-2.5 font-display text-3xl font-bold tabular-nums text-[#0F172A]">
                {loading ? "—" : stat.value}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">{stat.hint}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Analyses */}
        <section
          aria-labelledby="recent-analyses-heading"
          className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-7"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <h2
              id="recent-analyses-heading"
              className="font-display text-base font-bold text-[#0F172A]"
            >
              Recent Processing Activity
            </h2>
            <button
              type="button"
              onClick={() => onStartNew("text")}
              className="text-xs font-semibold text-[#0084FF] hover:underline"
            >
              + Run Analysis
            </button>
          </div>

          {!overview || overview.recent_analyses.length === 0 ? (
            <div className="mt-5 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
              <p className="text-sm text-slate-600">
                No analyses recorded yet in this session. Submit text, voice, an image, or a URL to
                generate your first verified report.
              </p>
              <button
                type="button"
                onClick={() => onStartNew("text")}
                className="mt-4 inline-flex items-center rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1E293B]"
              >
                Start First Analysis
              </button>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {overview.recent_analyses.map((item) => (
                <li key={item.analysis_id} className="py-2 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onOpenReport(item.analysis_id)}
                    className="flex w-full items-start justify-between gap-4 rounded-lg p-2.5 text-left transition hover:bg-slate-50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-sky-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#0084FF]">
                          {item.input_type}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] uppercase text-slate-600">
                          {item.category}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {item.verified_claims_count}/{item.claims_count} supported
                        </span>
                      </div>
                      <p className="mt-1 truncate font-display text-sm font-semibold text-[#0F172A]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{item.summary}</p>
                    </div>
                    <span className="mt-1 shrink-0 font-mono text-[11px] font-medium text-[#0084FF]">
                      Open
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Interactive Quick-Launch Channels */}
        <section
          aria-labelledby="supported-inputs-heading"
          className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-5"
        >
          <div className="border-b border-slate-100 pb-3.5">
            <h2
              id="supported-inputs-heading"
              className="font-display text-base font-bold text-[#0F172A]"
            >
              Quick-Launch Channels
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Select a modality to jump directly into the verification pipeline.
            </p>
          </div>

          <div className="mt-3 space-y-2">
            {inputModes.map((mode) => {
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onStartNew(mode.id)}
                  className="flex w-full items-start gap-3 rounded-lg border border-slate-200/80 bg-slate-50/40 p-3 text-left transition hover:border-[#0084FF]/40 hover:bg-sky-50/30"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#0084FF]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#0F172A]">{mode.label}</span>
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Live
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{mode.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
