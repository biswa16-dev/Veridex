import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { AuthPage } from "./components/AuthPage";
import { DashboardShell, type DashboardTab } from "./components/DashboardShell";
import { LandingPage } from "./components/LandingPage";
import { getOrCreateGuestId, setAuthSession, veridexApi } from "./lib/api";
import { authInstance, onAuthStateChanged, type User } from "./lib/firebase";
import type {
  AnalysisReport,
  AnalysisSummaryItem,
  FormFieldItem,
  HealthResponse,
  OverviewStats,
} from "./types/veridex";

const OverviewView = lazy(() =>
  import("./components/OverviewView").then((m) => ({ default: m.OverviewView }))
);
const NewAnalysisView = lazy(() =>
  import("./components/NewAnalysisView").then((m) => ({ default: m.NewAnalysisView }))
);
const ResultsView = lazy(() =>
  import("./components/ResultsView").then((m) => ({ default: m.ResultsView }))
);
const HistoryView = lazy(() =>
  import("./components/HistoryView").then((m) => ({ default: m.HistoryView }))
);
const SettingsHelpView = lazy(() =>
  import("./components/SettingsHelpView").then((m) => ({ default: m.SettingsHelpView }))
);

export function App() {
  const [surface, setSurface] = useState<"landing" | "auth" | "dashboard">("landing");
  const [returnSurface, setReturnSurface] = useState<"landing" | "dashboard">("landing");
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [highContrast, setHighContrast] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [profileName, setProfileName] = useState<string | null>(() => {
    try {
      return localStorage.getItem("veridex_profile_name");
    } catch {
      return null;
    }
  });
  const [guestId] = useState<string>(() => getOrCreateGuestId());

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [overview, setOverview] = useState<OverviewStats | null>(null);
  const [historyItems, setHistoryItems] = useState<AnalysisSummaryItem[]>([]);
  const [activeReport, setActiveReport] = useState<AnalysisReport | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    if (window.location.hash.includes("oauth_token=")) {
      const params = new URLSearchParams(window.location.hash.slice(1));
      const token = params.get("oauth_token");
      const name = params.get("oauth_name") || "Google User";
      if (token) {
        setAuthSession(token, name);
        setProfileName(name);
        setSurface("dashboard");
        setActiveTab("overview");
      }
      window.history.replaceState(null, "", window.location.pathname);
    } else if (window.location.hash.includes("oauth_error=")) {
      setSurface("auth");
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  useEffect(() => {
    if (!authInstance) return;
    return onAuthStateChanged(authInstance, (u) => {
      setUser(u);
    });
  }, []);

  const refreshWorkspaceData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [h, ov, hist] = await Promise.all([
        veridexApi.getHealth().catch(() => null),
        veridexApi.getOverview().catch(() => null),
        veridexApi.listAnalyses().catch(() => []),
      ]);
      if (h) setHealth(h);
      if (ov) setOverview(ov);
      setHistoryItems(hist);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (surface === "dashboard") {
      void refreshWorkspaceData();
    }
  }, [surface, user, refreshWorkspaceData]);

  const openDashboardAt = (tab: DashboardTab) => {
    setSurface("dashboard");
    setActiveTab(tab);
  };

  const openAuthPage = (from: "landing" | "dashboard") => {
    setReturnSurface(from);
    setSurface("auth");
  };

  const handleAnalysisComplete = (report: AnalysisReport) => {
    setActiveReport(report);
    setActiveTab("results");
    void refreshWorkspaceData();
  };

  const handleOpenReport = async (analysisId: string) => {
    const rep = await veridexApi.getAnalysis(analysisId);
    setActiveReport(rep);
    setActiveTab("results");
  };

  const handleToggleSave = async (analysisId: string, nextSaved: boolean) => {
    const updated = await veridexApi.toggleSaveReport(analysisId, nextSaved);
    if (activeReport?.analysis_id === analysisId) {
      setActiveReport(updated);
    }
    await refreshWorkspaceData();
  };

  const handleDeleteReport = async (analysisId: string) => {
    await veridexApi.deleteAnalysis(analysisId);
    if (activeReport?.analysis_id === analysisId) {
      setActiveReport(null);
      setActiveTab("history");
    }
    await refreshWorkspaceData();
  };

  const handleToggleChecklist = async (
    analysisId: string,
    actionId: string,
    completed: boolean
  ) => {
    const updated = await veridexApi.toggleChecklistItem(analysisId, actionId, completed);
    setActiveReport(updated);
    void refreshWorkspaceData();
  };

  const handleSaveForm = async (analysisId: string, fields: FormFieldItem[]) => {
    const updated = await veridexApi.updateStructuredForm(analysisId, fields);
    setActiveReport(updated);
  };

  const userLabel = user?.email
    ? user.email.split("@")[0]
    : profileName || "Guest Session";

  if (surface === "auth") {
    return (
      <AuthPage
        onSuccess={(name) => {
          setProfileName(name);
          openDashboardAt("overview");
        }}
        onBack={() => setSurface(returnSurface)}
      />
    );
  }

  if (surface === "landing") {
    return (
      <LandingPage
        onStartProcessing={() => openDashboardAt("new")}
        onOpenAuth={() => openAuthPage("landing")}
        userLabel={user || profileName ? userLabel : "Sign Up"}
      />
    );
  }

  return (
    <DashboardShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onBackToSite={() => setSurface("landing")}
      onOpenAuth={() => openAuthPage("dashboard")}
      userLabel={userLabel}
      highContrast={highContrast}
      onToggleHighContrast={() => setHighContrast((c) => !c)}
      hasActiveReport={Boolean(activeReport)}
      geminiConfigured={Boolean(health?.gemini_configured)}
    >
      <Suspense
        fallback={
          <div className="flex items-center gap-2 py-12 text-sm text-[#475569]">
            <Loader2 className="h-4 w-4 animate-spin text-[#0084FF]" aria-hidden="true" />
            <span>Loading workspace view...</span>
          </div>
        }
      >
        {activeTab === "overview" && (
          <OverviewView
            overview={overview}
            health={health}
            loading={loadingData}
            onStartNew={() => setActiveTab("new")}
            onOpenReport={handleOpenReport}
          />
        )}

        {activeTab === "new" && (
          <NewAnalysisView onAnalysisComplete={handleAnalysisComplete} />
        )}

        {activeTab === "results" && activeReport && (
          <ResultsView
            report={activeReport}
            onToggleSave={handleToggleSave}
            onToggleChecklist={handleToggleChecklist}
            onSaveForm={handleSaveForm}
            onStartNew={() => setActiveTab("new")}
          />
        )}

        {(activeTab === "history" || activeTab === "saved") && (
          <HistoryView
            items={historyItems}
            savedOnlyMode={activeTab === "saved"}
            loading={loadingData}
            onOpenReport={handleOpenReport}
            onToggleSave={handleToggleSave}
            onDelete={handleDeleteReport}
          />
        )}

        {(activeTab === "settings" || activeTab === "help") && (
          <SettingsHelpView
            mode={activeTab}
            health={health}
            highContrast={highContrast}
            onToggleHighContrast={() => setHighContrast((c) => !c)}
            guestId={guestId}
          />
        )}
      </Suspense>
    </DashboardShell>
  );
}

export default App;
