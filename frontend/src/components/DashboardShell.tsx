import { useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Bell,
  Bookmark,
  HelpCircle,
  History,
  LayoutDashboard,
  Menu,
  PlusCircle,
  Search,
  Settings,
  ShieldCheck,
  UserCircle2,
  X,
} from "lucide-react";

export type DashboardTab =
  | "overview"
  | "new"
  | "results"
  | "history"
  | "saved"
  | "settings"
  | "help";

interface DashboardShellProps {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  onBackToSite: () => void;
  onOpenAuth: () => void;
  userLabel: string;
  highContrast: boolean;
  onToggleHighContrast: () => void;
  hasActiveReport: boolean;
  geminiConfigured: boolean;
  children: ReactNode;
}

export function DashboardShell({
  activeTab,
  onSelectTab,
  onBackToSite,
  onOpenAuth,
  userLabel,
  highContrast,
  onToggleHighContrast,
  hasActiveReport,
  geminiConfigured,
  children,
}: DashboardShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState("");

  const navItems: Array<{ id: DashboardTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "new", label: "New Analysis", icon: PlusCircle },
    ...(hasActiveReport
      ? [{ id: "results" as const, label: "Latest Report", icon: ShieldCheck }]
      : []),
    { id: "history", label: "History", icon: History },
    { id: "saved", label: "Saved Reports", icon: Bookmark },
    { id: "settings", label: "Settings", icon: Settings },
    { id: "help", label: "Help & Support", icon: HelpCircle },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickSearch.trim()) {
      onSelectTab("history");
    }
  };

  return (
    <div
      className={`relative min-h-screen overflow-x-clip bg-white text-[#0F172A] ${
        highContrast ? "high-contrast" : ""
      }`}
    >
      {/* Matching Subtle Top-Left Light-Blue Glow */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed -left-32 -top-32 z-0 h-[440px] w-[440px] rounded-full bg-[#60B1FF]/25 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed left-44 -top-24 z-0 h-[360px] w-[360px] rounded-full bg-[#319AFF]/15 blur-[130px]"
      />

      <a
        href="#dashboard-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[#0084FF] focus:px-4 focus:py-2 focus:font-semibold focus:text-white"
      >
        Skip to workspace content
      </a>

      {/* Liquid Glass Top Navigation */}
      <header className="no-print sticky top-3 z-40 mx-auto max-w-[1600px] px-4 sm:px-6">
        <div className="liquid-glass-nav flex items-center justify-between gap-4 rounded-[16px] px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label="Toggle dashboard sidebar"
              className="rounded-xl border border-black/10 bg-white/70 p-2 text-[#0F172A] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onBackToSite}
              className="flex items-center gap-2 font-display text-lg font-bold text-[#0F172A]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[rgba(0,132,255,0.85)] text-white shadow-[inset_0_2px_4px_rgba(255,255,255,0.4)]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>Veridex</span>
            </button>
          </div>

          <form onSubmit={handleSearchSubmit} className="hidden max-w-md flex-1 md:block">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Quick search history"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Jump to analysis history..."
                className="w-full rounded-xl border border-black/10 bg-white/70 py-1.5 pl-9 pr-3 text-sm text-[#0F172A] placeholder-[#64748B]"
              />
            </div>
          </form>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleHighContrast}
              aria-pressed={highContrast}
              className="hidden rounded-xl border border-black/10 bg-white/70 px-3 py-1.5 font-mono text-xs font-medium text-[#334155] hover:bg-white sm:inline-flex"
            >
              {highContrast ? "Contrast: High" : "Contrast: Std"}
            </button>

            <div className="relative">
              <button
                type="button"
                aria-label="System notifications"
                aria-expanded={notifOpen}
                onClick={() => setNotifOpen((o) => !o)}
                className="rounded-xl border border-black/10 bg-white/70 p-2 text-[#334155] hover:bg-white"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
              </button>
              {notifOpen && (
                <div className="liquid-glass-card absolute right-0 mt-2 w-72 rounded-[16px] bg-white/95 p-4">
                  <p className="font-mono text-xs font-semibold text-[#0084FF]">System Status</p>
                  <p className="mt-1.5 text-xs text-[#334155]">
                    {geminiConfigured
                      ? "Google Gemini backend is online and verification guardrails are active."
                      : "Backend online — configure GEMINI_API_KEY in environment to run live analyses."}
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-2 rounded-xl border border-black/10 bg-white/70 px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-white"
            >
              <UserCircle2 className="h-4 w-4 text-[#0084FF]" aria-hidden="true" />
              <span className="hidden sm:inline">{userLabel}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="relative z-10 mx-auto flex max-w-[1600px] gap-6 px-4 pt-6 sm:px-6">
        {/* Glass Sidebar */}
        <aside
          aria-label="Dashboard Navigation"
          className={`no-print fixed inset-y-0 left-0 z-30 w-64 bg-white/95 p-4 pt-20 backdrop-blur-xl transition-transform lg:static lg:block lg:h-fit lg:rounded-[20px] lg:border lg:border-black/10 lg:bg-white/65 lg:p-3 lg:pt-3 lg:shadow-[inset_0_4px_4px_rgba(255,255,255,0.6),0_10px_30px_rgba(15,23,42,0.05)] lg:translate-x-0 ${
            mobileMenuOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
          }`}
        >
          <div className="flex h-full flex-col justify-between">
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-[14px] px-3.5 py-2.5 text-sm font-medium transition ${
                      active
                        ? "liquid-cta text-white"
                        : "text-[#475569] hover:bg-[#0084FF]/8 hover:text-[#0F172A]"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${active ? "text-white" : "text-[#0084FF]"}`}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={onBackToSite}
              className="mt-6 flex items-center gap-2 rounded-[14px] border border-black/10 bg-white/80 px-3.5 py-2.5 text-xs font-semibold text-[#334155] hover:bg-white"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#0084FF]" aria-hidden="true" />
              <span>Back to Public Website</span>
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <main id="dashboard-main" className="min-w-0 flex-1 pb-12">
          {children}
        </main>
      </div>
    </div>
  );
}
