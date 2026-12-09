import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  Database,
  Eye,
  FileSearch,
  Layers,
  Lock,
  Radio,
  SearchCheck,
  Shield,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { IntelligenceCore } from "./IntelligenceCore";
import { Navbar } from "./Navbar";

interface LandingPageProps {
  onStartProcessing: () => void;
  onOpenAuth: () => void;
  userLabel: string;
}

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "CAPTURE",
    desc: "Submit unstructured text, voice notes, images, or public URLs.",
    icon: Radio,
  },
  {
    step: "02",
    title: "UNDERSTAND",
    desc: "Google Gemini interprets context, entities, timelines, and gaps.",
    icon: Cpu,
  },
  {
    step: "03",
    title: "VERIFY",
    desc: "Claims are evaluated against real evidence—never invented.",
    icon: SearchCheck,
  },
  {
    step: "04",
    title: "ASSESS",
    desc: "Risks, contradictions, urgency, and uncertainty are surfaced.",
    icon: AlertTriangle,
  },
  {
    step: "05",
    title: "RESPOND",
    desc: "Receive verified summaries, alerts, checklists, and intake forms.",
    icon: ClipboardCheck,
  },
];

const CAPABILITIES = [
  {
    title: "Multimodal Input",
    desc: "Process unstructured text, voice recordings, photos, and public webpage URLs in one workflow.",
    icon: Layers,
  },
  {
    title: "Intelligent Extraction",
    desc: "Extract entities, locations, dates, events, and supporting text snippets into validated JSON.",
    icon: FileSearch,
  },
  {
    title: "Claim Verification",
    desc: "Separate user-reported claims from independently supported, contradicted, or unverified statements.",
    icon: SearchCheck,
  },
  {
    title: "Risk Intelligence",
    desc: "Detect severity levels, missing critical context, contradictions, and life-safety escalations.",
    icon: ShieldAlert,
  },
  {
    title: "Action Generation",
    desc: "Generate prioritized, interactive checklists with human-review flags before acting.",
    icon: ClipboardCheck,
  },
  {
    title: "Structured Reporting & Forms",
    desc: "Auto-populate editable incident forms and exportable reports ready for responders or teams.",
    icon: Activity,
  },
];

const USE_CASES = [
  {
    title: "Emergency Response",
    problem: "Disjointed distress reports with missing locations and rumors.",
    process: "Extracts locations, flags unverified bridge/road rumors, escalates life-safety hazards.",
    output: "Critical alerts, dispatch intake form, and immediate triage checklist.",
  },
  {
    title: "Public Information Analysis",
    problem: "Breaking news and social posts mixing facts with speculation.",
    process: "Separates claims, runs grounded evidence checks, and exposes gaps.",
    output: "Claim verification cards with transparent confidence & source links.",
  },
  {
    title: "Research & Investigation",
    problem: "Dense, scattered notes and conflicting multi-source claims.",
    process: "Structures entities, timelines, contradictions, and missing evidence.",
    output: "Auditable evidence matrix and structured research brief.",
  },
  {
    title: "Organizational Reporting",
    problem: "Unstructured field updates slowing operational decisions.",
    process: "Normalizes field text/images into standardized schemas.",
    output: "Saved reports, status tracking, and assigned action items.",
  },
  {
    title: "Incident Management",
    problem: "High-stress outages or safety events with unclear next steps.",
    process: "Assesses risk severity and flags unconfirmed operational assumptions.",
    output: "Prioritized response checklist with human confirmation gates.",
  },
  {
    title: "Decision Support",
    problem: "Overwhelming data before high-stakes approvals.",
    process: "Highlights uncertainties and separates facts from AI suggestions.",
    output: "Executive summary, risk rationale, and review-ready report.",
  },
];

const TECHNOLOGIES = [
  { name: "Google Gemini", role: "Multimodal understanding, structured JSON & search grounding", icon: Sparkles },
  { name: "React + TypeScript", role: "Strict-typed Liquid Glass web application & landing interface", icon: Layers },
  { name: "FastAPI Backend", role: "Async Python REST API, Pydantic validation & security middleware", icon: Cpu },
  { name: "Firestore / SQLite", role: "Persistent analyses, claims, checklists & saved reports", icon: Database },
  { name: "Google Cloud Run", role: "Containerized serverless deployment with Secret Manager", icon: Shield },
];

export function LandingPage({ onStartProcessing, onOpenAuth, userLabel }: LandingPageProps) {
  const [legalModal, setLegalModal] = useState<"privacy" | "terms" | "contact" | null>(null);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-white text-[#0F172A]">
      {/* Subtle Layered Light-Blue Top-Left Gradient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-36 -top-32 z-0 h-[520px] w-[520px] rounded-full bg-[#60B1FF]/30 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-48 -top-20 z-0 h-[420px] w-[420px] rounded-full bg-[#319AFF]/20 blur-[140px]"
      />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[#0084FF] focus:px-4 focus:py-2 focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <Navbar
        onStartProcessing={onStartProcessing}
        onOpenAuth={onOpenAuth}
        userLabel={userLabel}
      />

      <main id="main-content" className="relative z-10">
        {/* Section 2: Liquid Glass Hero (1600px max-width) */}
        <section id="home" className="mx-auto max-w-[1600px] px-4 pb-16 pt-14 sm:px-8 lg:px-14 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Hero Left */}
            <div className="lg:col-span-6">
              {/* Hero Headline (Fustat Bold, 75px, 1.05 line-height, -2px tracking) */}
              <h1 className="font-display text-[44px] font-bold leading-[1.05] tracking-[-2px] text-[#0F172A] sm:text-[60px] lg:text-[75px]">
                From chaos to action,{" "}
                <span className="bg-gradient-to-r from-[#0084FF] to-[#319AFF] bg-clip-text text-transparent">
                  achieve faster
                </span>
              </h1>

              {/* Subheadline (18px, Inter, -1px tracking) */}
              <p className="mt-5 max-w-xl font-sans text-[18px] leading-relaxed tracking-[-0.5px] text-[#475569]">
                Effortlessly transform fragmented messages, voice notes, photos, and live links
                into structured, evidence-verified intelligence and life-saving checklists with
                Google Gemini.
              </p>

              {/* Primary + Secondary CTAs */}
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onStartProcessing}
                  className="liquid-cta inline-flex items-center gap-3 rounded-[16px] px-6 py-3.5 text-sm font-semibold text-white transition-transform duration-200 hover:scale-[1.02]"
                >
                  <span>Get Started Now</span>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#0084FF]">
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>

                <a
                  href="#preview"
                  className="liquid-glass-card inline-flex items-center gap-2 rounded-[16px] px-6 py-3.5 text-sm font-semibold text-[#0F172A] transition hover:bg-white"
                >
                  <Eye className="h-4 w-4 text-[#0084FF]" aria-hidden="true" />
                  <span>Explore Platform</span>
                </a>
              </div>
            </div>

            {/* Hero Right: Glassy Orb */}
            <div className="lg:col-span-6">
              <IntelligenceCore />
            </div>
          </div>

          {/* Trusted Logos Strip (5 grayscale SVGs, gap-[100px] on lg) */}
          <div className="mt-16 border-t border-black/10 pt-10 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#64748B]">
              Trusted by Top-tier product &amp; response ecosystems
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-10 opacity-60 grayscale lg:gap-[100px]">
              {/* 5 Crisp Grayscale SVG Partner/Ecosystem Marks */}
              <svg className="h-7 w-auto text-[#334155]" viewBox="0 0 120 28" fill="currentColor" aria-label="CivicPulse">
                <circle cx="14" cy="14" r="9" fillOpacity="0.25" />
                <circle cx="14" cy="14" r="4" />
                <text x="30" y="19" fontSize="15" fontWeight="700" fontFamily="Inter, sans-serif">CivicPulse</text>
              </svg>
              <svg className="h-7 w-auto text-[#334155]" viewBox="0 0 120 28" fill="currentColor" aria-label="MedRelay">
                <rect x="4" y="6" width="16" height="16" rx="4" fillOpacity="0.25" />
                <path d="M10 10h4v8h-4zM8 12h8v4H8z" />
                <text x="28" y="19" fontSize="15" fontWeight="700" fontFamily="Inter, sans-serif">MedRelay</text>
              </svg>
              <svg className="h-7 w-auto text-[#334155]" viewBox="0 0 125 28" fill="currentColor" aria-label="GridWatch">
                <polygon points="14,4 24,22 4,22" fillOpacity="0.3" />
                <text x="30" y="19" fontSize="15" fontWeight="700" fontFamily="Inter, sans-serif">GridWatch</text>
              </svg>
              <svg className="h-7 w-auto text-[#334155]" viewBox="0 0 120 28" fill="currentColor" aria-label="FieldOps">
                <rect x="4" y="8" width="7" height="12" rx="2" />
                <rect x="14" y="4" width="7" height="16" rx="2" fillOpacity="0.4" />
                <text x="28" y="19" fontSize="15" fontWeight="700" fontFamily="Inter, sans-serif">FieldOps</text>
              </svg>
              <svg className="h-7 w-auto text-[#334155]" viewBox="0 0 125 28" fill="currentColor" aria-label="CloudSafe">
                <path d="M10 20a6 6 0 010-12 7 7 0 0113 2 4.5 4.5 0 01-1 9H10z" fillOpacity="0.3" />
                <text x="30" y="19" fontSize="15" fontWeight="700" fontFamily="Inter, sans-serif">CloudSafe</text>
              </svg>
            </div>
          </div>
        </section>

        {/* Section 3: Problem Statement */}
        <section className="border-t border-black/10 bg-[#F8FAFC]/80 py-16 sm:py-20">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#0084FF]">
                The Problem
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
                Information is everywhere. Clarity isn&apos;t.
              </h2>
              <p className="mt-3 text-[#475569]">
                Critical decisions slow down when teams must manually untangle fragmented,
                contradictory, and unverified streams under pressure.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  title: "Fragmented Inputs",
                  body: "Vital details are scattered across panicked messages, photos, voice memos, and links.",
                },
                {
                  title: "Lost Context",
                  body: "Missing dates, vague locations, and buried hazards delay coordinated action.",
                },
                {
                  title: "Unverified Claims",
                  body: "Rumors and assumptions mix with facts when there is no fast evidence gate.",
                },
                {
                  title: "Manual Overhead",
                  body: "People spend critical minutes formatting reports instead of responding safely.",
                },
              ].map((card) => (
                <div key={card.title} className="liquid-glass-card rounded-[20px] p-6">
                  <h3 className="font-display text-lg font-bold text-[#0F172A]">{card.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#475569]">{card.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 4: Solution */}
        <section className="border-t border-black/10 py-16 sm:py-20">
          <div className="mx-auto grid max-w-[1400px] items-center gap-10 px-4 sm:px-8 lg:grid-cols-2">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#0084FF]">
                The Solution
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
                One intelligence layer. Multiple possibilities.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#475569]">
                Veridex acts as a universal bridge between messy human needs and structured systems—never
                treating AI assumptions as verified truth.
              </p>
            </div>

            <div className="liquid-glass-card grid gap-3 rounded-[24px] p-6">
              {[
                "Understands unstructured text, voice, images, and web articles",
                "Extracts entities, timelines, events, and claims into strict JSON",
                "Evaluates claims against real evidence—clearly marking unverified items",
                "Detects risks, contradictions, and missing critical information",
                "Generates practical checklists, alerts, and editable intake forms",
              ].map((point) => (
                <div
                  key={point}
                  className="flex items-start gap-3 rounded-2xl border border-black/5 bg-white/80 p-3.5"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#0084FF]"
                    aria-hidden="true"
                  />
                  <span className="text-sm font-medium text-[#1E293B]">{point}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 5: How It Works */}
        <section id="how-it-works" className="border-t border-black/10 bg-[#F8FAFC]/80 py-16 sm:py-20">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-8">
            <div className="text-center">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#0084FF]">
                Workflow Architecture
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
                How Veridex Works
              </h2>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {HOW_IT_WORKS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.step} className="liquid-glass-card rounded-[20px] p-5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-[#0084FF]">
                        STEP {item.step}
                      </span>
                      <Icon className="h-5 w-5 text-[#319AFF]" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 font-display text-lg font-bold text-[#0F172A]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#475569]">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 6: Core Capabilities */}
        <section id="features" className="border-t border-black/10 py-16 sm:py-20">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#0084FF]">
                Capabilities
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
                Built for clarity, verification, and action
              </h2>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {CAPABILITIES.map((cap) => {
                const Icon = cap.icon;
                return (
                  <article
                    key={cap.title}
                    className="liquid-glass-card rounded-[20px] p-6 transition hover:-translate-y-0.5"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0084FF]/10 text-[#0084FF]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 font-display text-lg font-bold text-[#0F172A]">
                      {cap.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#475569]">{cap.desc}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 7: Use Cases */}
        <section id="use-cases" className="border-t border-black/10 bg-[#F8FAFC]/80 py-16 sm:py-20">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#0084FF]">
                Societal &amp; Operational Impact
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
                Real-World Use Cases
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {USE_CASES.map((uc) => (
                <div key={uc.title} className="liquid-glass-card rounded-[20px] p-6">
                  <h3 className="font-display text-lg font-bold text-[#0F172A]">{uc.title}</h3>
                  <dl className="mt-4 space-y-3 text-sm">
                    <div>
                      <dt className="font-mono text-[11px] font-semibold uppercase text-[#64748B]">
                        Problem
                      </dt>
                      <dd className="text-[#1E293B]">{uc.problem}</dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[11px] font-semibold uppercase text-[#0084FF]">
                        Veridex Process
                      </dt>
                      <dd className="text-[#475569]">{uc.process}</dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[11px] font-semibold uppercase text-emerald-700">
                        Output
                      </dt>
                      <dd className="text-[#1E293B]">{uc.output}</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 8: Live Product Preview */}
        <section id="preview" className="border-t border-black/10 py-16 sm:py-20">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center rounded-full border border-amber-500/35 bg-amber-50 px-3 py-1 font-mono text-xs font-semibold text-amber-800">
                  DEMONSTRATION DATA PREVIEW
                </span>
                <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#0F172A]">
                  Inspect the Intelligence &amp; Verification Workspace
                </h2>
              </div>
              <button
                type="button"
                onClick={onStartProcessing}
                className="liquid-cta inline-flex items-center gap-2 rounded-[14px] px-5 py-2.5 text-sm font-semibold text-white transition hover:scale-[1.02]"
              >
                <span>Open Live Dashboard</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="liquid-glass-card mt-8 grid gap-6 rounded-[24px] p-6 lg:grid-cols-3">
              <div className="rounded-2xl border border-black/10 bg-white/90 p-5">
                <p className="font-mono text-xs font-semibold text-[#0084FF]">
                  1. UNSTRUCTURED INPUT (SAMPLE)
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[#334155]">
                  &ldquo;Heavy rainfall flooded Sector 4 roads since 5:30 AM. Bus routes halted;
                  residents need medication. Unconfirmed post claims North Bridge collapsed.&rdquo;
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {["Extract Entities", "Claim Check", "Risk Gate"].map((stage) => (
                    <span
                      key={stage}
                      className="rounded-md border border-black/10 bg-[#F8FAFC] px-2.5 py-1 font-mono text-[11px] text-[#475569]"
                    >
                      ✓ {stage}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-black/10 bg-white/90 p-5">
                <p className="font-mono text-xs font-semibold text-[#0084FF]">
                  2. CLAIM VERIFICATION (SAMPLE)
                </p>
                <div className="mt-3 space-y-3">
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-900">UNVERIFIED CLAIM</span>
                      <span className="font-mono text-[11px] text-amber-800">Confidence: Low</span>
                    </div>
                    <p className="mt-1 text-xs text-amber-950">
                      &ldquo;North Bridge collapsed&rdquo; — No official bulletin retrieved.
                    </p>
                  </div>
                  <div className="rounded-xl border border-rose-300 bg-rose-50 p-3">
                    <span className="text-xs font-bold text-rose-900">
                      HIGH RISK: DELAYED MEDICAL ACCESS
                    </span>
                    <p className="mt-1 text-xs text-rose-950">
                      Missing exact street address &amp; patient contact.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-black/10 bg-white/90 p-5">
                <p className="font-mono text-xs font-semibold text-emerald-700">
                  3. ACTION CHECKLIST (SAMPLE)
                </p>
                <ul className="mt-3 space-y-2.5 text-xs text-[#1E293B]">
                  <li className="flex items-start gap-2 rounded-lg border border-black/10 bg-[#F8FAFC] p-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>[HIGH] Confirm exact Sector 4 block &amp; urgent medical needs.</span>
                  </li>
                  <li className="flex items-start gap-2 rounded-lg border border-black/10 bg-[#F8FAFC] p-2.5">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                      aria-hidden="true"
                    />
                    <span>[HIGH] Verify North Bridge status before routing emergency vehicles.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Section 9: Trust and Transparency */}
        <section id="trust" className="border-t border-black/10 bg-[#F8FAFC]/80 py-16 sm:py-20">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#0084FF]">
                Trust &amp; Safety Architecture
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
                Intelligence you can inspect.
              </h2>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Evidence-Based Verification",
                  desc: "Claims are evaluated against real retrieved sources; unverified items are never masked as facts.",
                  icon: SearchCheck,
                },
                {
                  title: "Zero Fabricated Citations",
                  desc: "If no external evidence is retrieved, Veridex deterministically labels the claim Unverified.",
                  icon: ShieldAlert,
                },
                {
                  title: "Facts vs. AI Suggestions",
                  desc: "User-reported statements, retrieved evidence, and AI recommendations are strictly separated.",
                  icon: Layers,
                },
                {
                  title: "Explicit Uncertainty",
                  desc: "Missing dates, locations, and conflicting assertions are surfaced in every report.",
                  icon: AlertTriangle,
                },
                {
                  title: "Server-Side Security",
                  desc: "API keys remain on the backend; untrusted text cannot override system safety rules.",
                  icon: Lock,
                },
                {
                  title: "Human Review First",
                  desc: "High-impact actions and emergency escalations always require human confirmation.",
                  icon: CheckCircle2,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="liquid-glass-card rounded-[20px] p-6">
                    <Icon className="h-5 w-5 text-[#0084FF]" aria-hidden="true" />
                    <h3 className="mt-3 font-display text-base font-bold text-[#0F172A]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-[#475569]">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 10: Technology Section */}
        <section id="technology" className="border-t border-black/10 py-16 sm:py-20">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-8">
            <div className="text-center">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#0084FF]">
                Implemented Stack
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F172A]">
                Powered by Modern Cloud &amp; AI Infrastructure
              </h2>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {TECHNOLOGIES.map((tech) => {
                const Icon = tech.icon;
                return (
                  <div key={tech.name} className="liquid-glass-card rounded-[20px] p-5 text-center">
                    <Icon className="mx-auto h-6 w-6 text-[#0084FF]" aria-hidden="true" />
                    <h3 className="mt-3 font-display text-sm font-bold text-[#0F172A]">
                      {tech.name}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#475569]">{tech.role}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 11: Final CTA */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <div className="liquid-glass-card relative overflow-hidden rounded-[28px] p-10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-[#60B1FF]/25 blur-[80px]"
              />
              <h2 className="relative z-10 font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
                Turn information into intelligence.
              </h2>
              <p className="relative z-10 mx-auto mt-3 max-w-xl text-base text-[#475569]">
                Start transforming fragmented real-world information into structured understanding,
                claim verification, and actionable checklists.
              </p>
              <button
                type="button"
                onClick={onStartProcessing}
                className="liquid-cta relative z-10 mt-7 inline-flex items-center gap-3 rounded-[16px] px-7 py-3.5 text-sm font-semibold text-white transition-transform hover:scale-[1.02]"
              >
                <span>Get Started Now</span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#0084FF]">
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Section 12: Footer */}
      <footer className="border-t border-black/10 bg-[#F8FAFC] py-10">
        <div className="mx-auto flex max-w-[1400px] flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-8">
          <div>
            <p className="font-display text-base font-bold text-[#0F172A]">
              Veridex <span className="font-normal text-[#475569]">— From Chaos to Action</span>
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Understand · Verify · Respond | Built for Google Cloud Run &amp; Gemini
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#475569]">
            <a href="#features" className="hover:text-[#0084FF]">Features</a>
            <a href="#trust" className="hover:text-[#0084FF]">About</a>
            <button type="button" onClick={() => setLegalModal("privacy")} className="hover:text-[#0084FF]">
              Privacy Policy
            </button>
            <button type="button" onClick={() => setLegalModal("terms")} className="hover:text-[#0084FF]">
              Terms of Service
            </button>
            <button type="button" onClick={() => setLegalModal("contact")} className="hover:text-[#0084FF]">
              Contact
            </button>
            <span>© {new Date().getFullYear()} Veridex</span>
          </div>
        </div>
      </footer>

      {legalModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
        >
          <div className="liquid-glass-card w-full max-w-lg rounded-[20px] bg-white/95 p-6">
            <div className="flex items-center justify-between">
              <h3 id="legal-modal-title" className="font-display text-lg font-bold capitalize text-[#0F172A]">
                {legalModal === "privacy"
                  ? "Privacy Policy"
                  : legalModal === "terms"
                  ? "Terms of Service"
                  : "Contact & Support"}
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setLegalModal(null)}
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-black/5 hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#475569]">
              {legalModal === "privacy" &&
                "Veridex processes submitted text, audio, images, and public URLs through server-side Google Gemini APIs. Reports are scoped strictly to your authenticated or browser guest session and can be deleted at any time."}
              {legalModal === "terms" &&
                "Veridex provides AI-assisted structuring and evidence evaluation. Outputs are not guarantees of factual accuracy and do not replace emergency responders, medical professionals, or official authorities."}
              {legalModal === "contact" &&
                "For technical inquiries, deployment support, or feedback on the Veridex platform, reach the engineering team via your workspace repository or dashboard Help & Support panel."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
