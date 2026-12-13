import { useState, type ReactNode } from "react";
import {
  Bell,
  Bookmark,
  HelpCircle,
  History,
  LayoutDashboard,
  LogOut,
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
  onSignOut: () => void;
  isSignedIn: boolean;
  userLabel: string;
  highContrast: boolean;
  onToggleHighContrast: () => void;
  hasActiveReport: boolean;
  geminiConfigured: boolean;
  quickSearch: string;
  onQuickSearchChange: (q: string) => void;
  children: ReactNode;
}

export function DashboardShell({
  activeTab,
  onSelectTab,
  onBackToSite,
  onOpenAuth,
  onSignOut,
  isSignedIn,
  userLabel,
  highContrast,
  onToggleHighContrast,
  hasActiveReport,
  geminiConfigured,
  quickSearch,
  onQuickSearchChange,
  children,
}: DashboardShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const primaryNav: Array<{ id: DashboardTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "new", label: "New Analysis", icon: PlusCircle },
    ...(hasActiveReport
      ? [{ id: "results" as const, label: "Latest Report", icon: ShieldCheck }]
      : []),
    { id: "history", label: "History", icon: History },
    { id: "saved", label: "Saved Reports", icon: Bookmark },
  ];

  const systemNav: Array<{ id: DashboardTab; label: string; icon: typeof Settings }> = [
    { id: "settings", label: "Settings", icon: Settings },
    { id: "help", label: "Help & Support", icon: HelpCircle },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSelectTab("history");
  };

  return (
    <div
      className={`min-h-screen bg-[#F8FAFC] text-[#0F172A] ${
        highContrast ? "high-contrast" : ""
      }`}
    >
      <a
        href="#dashboard-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#0084FF] focus:px-4 focus:py-2 focus:font-semibold focus:text-white"
      >
        Skip to workspace content
      </a>

      {/* Clean Architectural Sticky Header */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label="Toggle dashboard sidebar"
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onBackToSite}
              className="flex items-center gap-2.5 font-display text-base font-bold tracking-tight text-[#0F172A]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0F172A] text-white">
                <ShieldCheck className="h-4 w-4 text-[#60B1FF]" aria-hidden="true" />
              </span>
              <span>Veridex</span>
              <span className="hidden rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-500 sm:inline-block">
                WORKSPACE
              </span>
            </button>
          </div>

          <form onSubmit={handleSearchSubmit} className="hidden max-w-sm flex-1 md:block">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Quick search history"
                value={quickSearch}
                onChange={(e) => {
                  onQuickSearchChange(e.target.value);
                  if (e.target.value.trim() && activeTab !== "history" && activeTab !== "saved") {
                    onSelectTab("history");
                  }
                }}
                placeholder="Search analyses..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/80 pl-8 pr-3 text-xs text-[#0F172A] placeholder:text-slate-400 focus:border-[#0084FF] focus:bg-white focus:outline-none"
              />
            </div>
          </form>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleHighContrast}
              aria-pressed={highContrast}
              className="hidden rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 sm:inline-flex"
            >
              {highContrast ? "Contrast: High" : "Contrast: Std"}
            </button>

            <div className="relative">
              <button
                type="button"
                aria-label="System notifications"
                aria-expanded={notifOpen}
                onClick={() => setNotifOpen((o) => !o)}
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0084FF]">
                    Engine Status
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {geminiConfigured
                      ? "Google Gemini backend is online and verification guardrails are active."
                      : "Backend online — configure GEMINI_API_KEY in .env to run live analyses."}
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 transition hover:bg-slate-50"
            >
              <UserCircle2 className="h-4 w-4 text-[#0084FF]" aria-hidden="true" />
              <span className="hidden sm:inline">{userLabel}</span>
            </button>

            {isSignedIn && (
              <button
                type="button"
                onClick={onSignOut}
                aria-label="Log out"
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-100"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Log Out</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1600px]">
        {/* Structured Left Rail */}
        <aside
          aria-label="Dashboard Navigation"
          className={`no-print fixed inset-y-0 left-0 z-30 w-60 border-r border-slate-200/80 bg-white px-3 pb-5 pt-18 transition-transform lg:sticky lg:top-14 lg:flex lg:h-[calc(100vh-3.5rem)] lg:flex-col lg:justify-between lg:pt-5 lg:translate-x-0 ${
            mobileMenuOpen ? "translate-x-0 shadow-xl" : "-translate-x-full"
          }`}
        >
          <div className="space-y-6">
            <div>
              <p className="px-2.5 pb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Intelligence
              </p>
              <nav className="space-y-0.5">
                {primaryNav.map((item) => {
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
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition ${
                        active
                          ? "bg-[#0F172A] text-white"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 ${active ? "text-[#60B1FF]" : "text-slate-400"}`}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div>
              <p className="px-2.5 pb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                System
              </p>
              <nav className="space-y-0.5">
                {systemNav.map((item) => {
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
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition ${
                        active
                          ? "bg-[#0F172A] text-white"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 ${active ? "text-[#60B1FF]" : "text-slate-400"}`}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>

          <div className="space-y-1.5 border-t border-slate-200/80 pt-3">
            {isSignedIn && (
              <button
                type="button"
                onClick={onSignOut}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Log Out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onBackToSite}
              className="flex w-full items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Back to Public Website
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <main id="dashboard-main" className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
