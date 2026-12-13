import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import axe from "axe-core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { HistoryView } from "../components/HistoryView";
import { ResultsView } from "../components/ResultsView";
import type { AnalysisReport, AnalysisSummaryItem } from "../types/veridex";

const SAMPLE_REPORT: AnalysisReport = {
  analysis_id: "anl_demo99",
  user_id: "guest_test",
  title: "Sector 4 Flooding Assessment",
  status: "completed",
  input_type: "text",
  input_preview: "Heavy rainfall flooded Sector 4.",
  source_url: null,
  transcript: null,
  summary: "Localized flooding disrupted roads and supply routes in Sector 4.",
  category: "emergency",
  keywords: ["flooding", "sector 4"],
  entities: [{ name: "Sector 4", type: "location", source_text: "near Sector 4" }],
  events: [{ description: "Road flooding reported", date: "5:30 AM", location: "Sector 4" }],
  claims: [
    {
      id: "clm_1",
      claim: "North Bridge collapsed",
      status: "unverified",
      confidence: "insufficient",
      evidence: [],
      explanation: "No independent external evidence retrieved.",
      limitations: "Requires official municipal confirmation.",
    },
  ],
  risks: [
    {
      description: "Delayed medical supply delivery",
      severity: "high",
      reason: "Flooded arterial road",
      supporting_information: "",
      evidence_status: "user_reported",
      recommended_response: "Verify alternate routes.",
    },
  ],
  missing_information: ["Exact street address"],
  recommendations: [],
  action_checklist: [
    {
      id: "chk_1",
      task: "Confirm exact street location with caller",
      priority: "high",
      reason: "Missing street address",
      completed: false,
      human_review_required: true,
    },
  ],
  alerts: [
    {
      level: "caution",
      title: "Flooding Advisory",
      message: "Verify local advisories before dispatching.",
      emergency_escalation: false,
    },
  ],
  structured_form: {
    form_title: "Incident Intake Form",
    fields: [
      {
        id: "fld_1",
        label: "Location",
        value: "Sector 4",
        verified: false,
        requires_user_confirmation: true,
      },
    ],
  },
  limitations: ["AI analysis is not a substitute for emergency services."],
  pipeline_stages: [{ stage: "raw_input", label: "Raw Input", status: "completed", detail: "" }],
  grounding_used: true,
  is_saved: false,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

describe("Veridex Frontend & Accessibility", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("renders the Veridex landing page with main CTA and zero axe violations", async () => {
    const { container } = render(<App />);
    expect(screen.getByRole("heading", { name: /From chaos to action/i })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Get Started Now/i })[0]).toBeInTheDocument();

    const results = await axe.run(container, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(results.violations).toEqual([]);
  }, 15000);

  it("navigates to New Analysis and validates empty text submission", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          total_analyses: 0,
          completed_analyses: 0,
          saved_reports: 0,
          pending_actions: 0,
          recent_analyses: [],
          storage_mode: "sqlite",
        }),
      })
    );

    render(<App />);
    fireEvent.click(screen.getAllByRole("button", { name: /Get Started Now/i })[0]);

    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: /What would you like to understand/i })
      ).toBeInTheDocument()
    );

    fireEvent.click(screen.getByRole("button", { name: /Analyze & Verify/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/at least 10 characters/i);
  });

  it("renders ResultsView verification cards, checklist interaction, and editable form", async () => {
    const onToggleChecklist = vi.fn().mockResolvedValue(undefined);
    const onToggleSave = vi.fn().mockResolvedValue(undefined);
    const onSaveForm = vi.fn().mockResolvedValue(undefined);

    render(
      <ResultsView
        report={SAMPLE_REPORT}
        onToggleSave={onToggleSave}
        onToggleChecklist={onToggleChecklist}
        onSaveForm={onSaveForm}
        onStartNew={vi.fn()}
      />
    );

    expect(screen.getByText("Unverified")).toBeInTheDocument();
    expect(
      screen.getByText(/Independent evidence could not be retrieved/i)
    ).toBeInTheDocument();

    const checkbox = screen.getByRole("checkbox", {
      name: /Confirm exact street location with caller/i,
    });
    fireEvent.click(checkbox);
    expect(onToggleChecklist).toHaveBeenCalledWith("anl_demo99", "chk_1", true);

    fireEvent.click(screen.getByRole("button", { name: /Save Form Edits/i }));
    await waitFor(() => expect(onSaveForm).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(/Form Saved/i)).toBeInTheDocument();
  });

  it("filters history items by search query and saved state", () => {
    const items: AnalysisSummaryItem[] = [
      {
        analysis_id: "anl_1",
        title: "Flood Report Sector 4",
        input_type: "text",
        status: "completed",
        category: "emergency",
        summary: "Flooded arterial road.",
        is_saved: true,
        claims_count: 1,
        verified_claims_count: 0,
        highest_risk: "high",
        created_at: "2026-12-09T10:00:00Z",
      },
      {
        analysis_id: "anl_2",
        title: "Clinic Note Summary",
        input_type: "image",
        status: "completed",
        category: "medical",
        summary: "Prescription check.",
        is_saved: false,
        claims_count: 2,
        verified_claims_count: 1,
        highest_risk: "medium",
        created_at: "2026-12-09T11:00:00Z",
      },
    ];

    render(
      <HistoryView
        items={items}
        loading={false}
        onOpenReport={vi.fn()}
        onToggleSave={vi.fn().mockResolvedValue(undefined)}
        onDelete={vi.fn().mockResolvedValue(undefined)}
      />
    );

    expect(screen.getByText("Flood Report Sector 4")).toBeInTheDocument();
    expect(screen.getByText("Clinic Note Summary")).toBeInTheDocument();

    fireEvent.change(screen.getByRole("searchbox", { name: /Search analyses/i }), {
      target: { value: "Flood" },
    });
    expect(screen.getByText("Flood Report Sector 4")).toBeInTheDocument();
    expect(screen.queryByText("Clinic Note Summary")).not.toBeInTheDocument();
  });

  it("opens the two-column Sign Up page and validates password length", async () => {
    render(<App />);
    fireEvent.click(screen.getAllByRole("button", { name: /Sign Up/i })[0]);

    expect(screen.getByRole("heading", { name: /Join Veridex/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Create New Profile/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/First Name/i), { target: { value: "Aarav" } });
    fireEvent.change(screen.getByLabelText(/Last Name/i), { target: { value: "Sharma" } });
    fireEvent.change(screen.getByLabelText(/^Email$/i), { target: { value: "aarav@veridex.app" } });
    fireEvent.change(screen.getByLabelText(/^Password$/i), { target: { value: "short" } });
    fireEvent.click(screen.getByRole("button", { name: /Create Account/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/at least 8 symbols/i);
    expect(screen.getByRole("button", { name: /Continue with Google/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Forgot Password/i })).toBeInTheDocument();
  });

  it("shows Log Out after signup on both dashboard and landing navbar and clears session on click", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/api/auth/register")) {
          return {
            ok: true,
            json: async () => ({
              access_token: "tok_demo_123",
              token_type: "bearer",
              user: {
                user_id: "usr_1",
                email: "aarav@veridex.app",
                first_name: "Aarav",
                last_name: "Sharma",
                display_name: "Aarav Sharma",
              },
            }),
          };
        }
        return {
          ok: true,
          json: async () => ({
            total_analyses: 0,
            completed_analyses: 0,
            saved_reports: 0,
            pending_actions: 0,
            recent_analyses: [],
            storage_mode: "sqlite",
          }),
        };
      })
    );

    render(<App />);
    fireEvent.click(screen.getAllByRole("button", { name: /Sign Up/i })[0]);

    fireEvent.change(screen.getByLabelText(/First Name/i), { target: { value: "Aarav" } });
    fireEvent.change(screen.getByLabelText(/Last Name/i), { target: { value: "Sharma" } });
    fireEvent.change(screen.getByLabelText(/^Email$/i), { target: { value: "aarav@veridex.app" } });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: "StrongPass!2026" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Create Account/i }));

    await waitFor(() =>
      expect(screen.getAllByRole("button", { name: /Log out/i }).length).toBeGreaterThan(0)
    );
    expect(localStorage.getItem("veridex_auth_token")).toBe("tok_demo_123");

    // Navigate back to public landing page and verify Log Out is also visible in Navbar
    fireEvent.click(screen.getByRole("button", { name: /Back to Public Website/i }));
    const landingLogout = await screen.findByRole("button", { name: /Log Out/i });
    expect(landingLogout).toBeInTheDocument();

    fireEvent.click(landingLogout);
    await waitFor(() =>
      expect(screen.getAllByRole("button", { name: /Sign Up/i }).length).toBeGreaterThan(0)
    );
    expect(localStorage.getItem("veridex_auth_token")).toBeNull();
    expect(screen.queryByRole("button", { name: /Log Out/i })).not.toBeInTheDocument();
  });
});
