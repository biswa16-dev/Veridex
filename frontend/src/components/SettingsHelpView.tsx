import { Cpu, HelpCircle, LogOut, ShieldCheck } from "lucide-react";
import type { HealthResponse } from "../types/veridex";

interface SettingsHelpViewProps {
  mode: "settings" | "help";
  health: HealthResponse | null;
  highContrast: boolean;
  onToggleHighContrast: () => void;
  guestId: string;
  isSignedIn?: boolean;
  userLabel?: string;
  onSignOut?: () => void;
}

export function SettingsHelpView({
  mode,
  health,
  highContrast,
  onToggleHighContrast,
  guestId,
  isSignedIn = false,
  userLabel,
  onSignOut,
}: SettingsHelpViewProps) {
  if (mode === "help") {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center gap-2.5">
          <HelpCircle className="h-6 w-6 text-[#0084FF]" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">Help &amp; Support</h1>
        </div>
        <div className="space-y-4 rounded-xl border border-slate-200/90 bg-white p-6 text-sm text-[#475569] shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              How Veridex Verifies Claims
            </h2>
            <p className="mt-1 leading-relaxed">
              Every input goes through Gemini structured extraction first, followed by an
              independent claim evaluation stage. If Google Search Grounding retrieves real web
              sources, links are attached. If no external evidence is retrieved, claims are
              strictly labeled <strong className="text-amber-800">Unverified</strong>—Veridex never
              invents sources.
            </p>
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Emergency Disclaimer
            </h2>
            <p className="mt-1 leading-relaxed">
              For immediate life-threatening emergencies, always call your local emergency number
              (such as 112 or 911) directly. Veridex assists with organization and verification but
              is not a substitute for emergency services or medical professionals.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#0F172A]">Workspace Settings</h1>

      <div className="space-y-4 rounded-xl border border-slate-200/90 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-[#0F172A]">High-Contrast Accessibility Mode</h2>
            <p className="text-xs text-[#475569]">
              Enhances UI contrast across cards, borders, and verification badges.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={highContrast}
            onClick={onToggleHighContrast}
            className={`rounded-lg px-4 py-2 text-xs font-semibold ${
              highContrast
                ? "bg-[#0F172A] text-white"
                : "border border-slate-200 bg-white text-[#0F172A]"
            }`}
          >
            {highContrast ? "Enabled" : "Disabled"}
          </button>
        </div>

        <div className="border-t border-black/10 pt-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
            <Cpu className="h-4 w-4 text-[#0084FF]" aria-hidden="true" />
            <span>Backend Runtime Status</span>
          </div>
          <dl className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
            <div className="rounded-xl border border-black/10 bg-white/90 p-3">
              <dt className="text-[#64748B]">Gemini Model</dt>
              <dd className="mt-0.5 font-mono font-semibold text-[#0F172A]">
                {health?.model || "gemini-3.5-flash"}
              </dd>
            </div>
            <div className="rounded-xl border border-black/10 bg-white/90 p-3">
              <dt className="text-[#64748B]">API Key Status</dt>
              <dd className="mt-0.5 font-mono font-semibold text-[#0F172A]">
                {health?.gemini_configured ? "Configured (Server-side)" : "Not Configured"}
              </dd>
            </div>
            <div className="rounded-xl border border-black/10 bg-white/90 p-3">
              <dt className="text-[#64748B]">Storage Backend</dt>
              <dd className="mt-0.5 font-mono font-semibold text-[#0F172A]">
                {health?.storage_backend || "sqlite"}
              </dd>
            </div>
            <div className="rounded-xl border border-black/10 bg-white/90 p-3">
              <dt className="text-[#64748B]">Active Session Scope</dt>
              <dd className="mt-0.5 flex items-center justify-between gap-2 font-mono font-semibold text-[#0084FF]">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isSignedIn ? `Authenticated (${userLabel || "User"})` : guestId}</span>
                </span>
                {isSignedIn && onSignOut && (
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 font-sans text-[11px] font-semibold text-rose-600 transition hover:bg-rose-100"
                  >
                    <LogOut className="h-3 w-3" aria-hidden="true" />
                    <span>Log Out</span>
                  </button>
                )}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
