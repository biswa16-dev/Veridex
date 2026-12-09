import {
  Activity,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  FileText,
  Globe,
  Image as ImageIcon,
  Mic,
  PlusCircle,
  ShieldCheck,
} from "lucide-react";
import type { HealthResponse, OverviewStats } from "../types/veridex";

interface OverviewViewProps {
  overview: OverviewStats | null;
  health: HealthResponse | null;
  loading: boolean;
  onStartNew: () => void;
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
      icon: Activity,
      accent: "text-[#0084FF]",
    },
    {
      label: "Completed Runs",
      value: overview ? String(overview.completed_analyses) : "—",
      icon: CheckCircle2,
      accent: "text-emerald-600",
    },
    {
      label: "Saved Reports",
      value: overview ? String(overview.saved_reports) : "—",
      icon: Bookmark,
      accent: "text-[#319AFF]",
    },
    {
      label: "Pending Checklist Tasks",
      value: overview ? String(overview.pending_actions) : "—",
      icon: Clock,
      accent: "text-amber-600",
    },
  ];

  const inputModes = [
    {
      label: "Unstructured Text",
      desc: "Reports, distress messages, clinical notes, or raw logs",
      icon: FileText,
      status: "Ready",
    },
    {
      label: "Voice Recording",
      desc: "Record live mic audio or upload audio files for Gemini analysis",
      icon: Mic,
      status: "Ready",
    },
    {
      label: "Image & Photo",
      desc: "Upload scene photos, documents, or handwritten prescriptions",
      icon: ImageIcon,
      status: "Ready",
    },
    {
      label: "Public Webpage URL",
      desc: "SSRF-safe backend fetch & readable text extraction",
      icon: Globe,
      status: "Ready",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome & Quick CTA */}
      <div className="liquid-glass-card flex flex-col justify-between gap-4 rounded-[24px] p-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0084FF]/25 bg-[#0084FF]/10 px-3 py-0.5 font-mono text-[11px] font-semibold text-[#0084FF]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {health?.gemini_configured
                ? `Gemini Connected (${health.model})`
                : "Configure GEMINI_API_KEY in .env"}
            </span>
            {overview && (
              <span className="rounded-full border border-black/10 bg-white/80 px-2.5 py-0.5 font-mono text-[11px] text-[#475569]">
                Storage: {overview.storage_mode}
              </span>
            )}
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Welcome to Veridex Intelligence Workspace
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Convert messy real-world information into structured understanding, verified claims,
            and safe action plans.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartNew}
          className="liquid-cta inline-flex shrink-0 items-center gap-2 rounded-[16px] px-5 py-3 text-sm font-semibold text-white transition-transform hover:scale-[1.02]"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          <span>New Analysis</span>
        </button>
      </div>

      {/* Real Database Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="liquid-glass-card rounded-[20px] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#475569]">{stat.label}</span>
                <Icon className={`h-4 w-4 ${stat.accent}`} aria-hidden="true" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-[#0F172A]">
                {loading ? "…" : stat.value}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Analyses */}
        <section
          aria-labelledby="recent-analyses-heading"
          className="liquid-glass-card rounded-[24px] p-6 lg:col-span-7"
        >
          <div className="flex items-center justify-between">
            <h2 id="recent-analyses-heading" className="font-display text-lg font-bold text-[#0F172A]">
              Recent Processing Activity
            </h2>
            <button
              type="button"
              onClick={onStartNew}
              className="text-xs font-semibold text-[#0084FF] hover:underline"
            >
              + Run Analysis
            </button>
          </div>

          {!overview || overview.recent_analyses.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-black/15 bg-[#F8FAFC] p-8 text-center">
              <p className="text-sm text-[#475569]">
                No analyses recorded yet in this session. Submit unstructured text, audio, an image,
                or a URL to generate your first verified report.
              </p>
              <button
                type="button"
                onClick={onStartNew}
                className="liquid-cta mt-4 inline-flex items-center gap-1.5 rounded-[14px] px-4 py-2 text-xs font-semibold text-white"
              >
                <span>Start First Analysis</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {overview.recent_analyses.map((item) => (
                <li key={item.analysis_id}>
                  <button
                    type="button"
                    onClick={() => onOpenReport(item.analysis_id)}
                    className="flex w-full items-start justify-between gap-4 rounded-2xl border border-black/10 bg-white/85 p-4 text-left transition hover:border-[#0084FF]/50 hover:bg-white"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[#0084FF]/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#0084FF]">
                          {item.input_type}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] uppercase text-[#475569]">
                          {item.category}
                        </span>
                        <span className="font-mono text-[10px] text-[#64748B]">
                          {item.verified_claims_count}/{item.claims_count} claims supported
                        </span>
                      </div>
                      <p className="mt-1.5 truncate font-display text-sm font-bold text-[#0F172A]">
                        {item.title}
                      </p>
                      <p className="mt-1 line-clamp-1 text-xs text-[#475569]">{item.summary}</p>
                    </div>
                    <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[#0084FF]" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Supported Input Methods */}
        <section
          aria-labelledby="supported-inputs-heading"
          className="liquid-glass-card rounded-[24px] p-6 lg:col-span-5"
        >
          <h2 id="supported-inputs-heading" className="font-display text-lg font-bold text-[#0F172A]">
            Supported Input Channels
          </h2>
          <p className="mt-1 text-xs text-[#475569]">
            Every enabled input connects directly to the Veridex backend pipeline.
          </p>
          <div className="mt-4 space-y-3">
            {inputModes.map((mode) => {
              const Icon = mode.icon;
              return (
                <div
                  key={mode.label}
                  className="flex items-start gap-3 rounded-2xl border border-black/10 bg-white/85 p-3.5"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0084FF]/10 text-[#0084FF]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#0F172A]">{mode.label}</span>
                      <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700">
                        {mode.status}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#475569]">{mode.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
