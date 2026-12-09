import type {
  AnalysisReport,
  AnalysisSummaryItem,
  FormFieldItem,
  HealthResponse,
  OverviewStats,
} from "../types/veridex";
import { authInstance } from "./firebase";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const GUEST_STORAGE_KEY = "veridex_guest_id";
const AUTH_TOKEN_KEY = "veridex_auth_token";
const PROFILE_NAME_KEY = "veridex_profile_name";

export interface AuthSessionUser {
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  display_name: string;
}

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
  user: AuthSessionUser;
}

export function getOrCreateGuestId(): string {
  try {
    const existing = localStorage.getItem(GUEST_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{6,64}$/.test(existing)) {
      return existing;
    }
    const generated = `vx_${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36)}`;
    localStorage.setItem(GUEST_STORAGE_KEY, generated);
    return generated;
  } catch {
    return "vx_session_guest";
  }
}

export function setAuthSession(token: string, displayName: string): void {
  try {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    localStorage.setItem(PROFILE_NAME_KEY, displayName);
  } catch {
    // ignore storage errors
  }
}

export function clearAuthSession(): void {
  try {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(PROFILE_NAME_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getStoredAuthToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

async function buildHeaders(extra?: Record<string, string>): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "X-Guest-Id": getOrCreateGuestId(),
    ...extra,
  };
  const veridexToken = getStoredAuthToken();
  if (veridexToken) {
    headers.Authorization = `Bearer ${veridexToken}`;
    return headers;
  }
  const currentUser = authInstance?.currentUser;
  if (currentUser) {
    const token = await currentUser.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isFormData = init.body instanceof FormData;
  const headers = await buildHeaders(
    isFormData ? {} : { "Content-Type": "application/json" }
  );
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...headers,
      ...(init.headers as Record<string, string> | undefined),
    },
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = (await res.json()) as { detail?: string | Array<{ msg?: string }> };
      if (typeof errBody?.detail === "string") {
        message = errBody.detail;
      } else if (Array.isArray(errBody?.detail) && errBody.detail[0]?.msg) {
        message = errBody.detail[0].msg;
      }
    } catch {
      // keep default status message
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export const veridexApi = {
  getHealth: () => requestJson<HealthResponse>("/api/health"),

  register: (payload: {
    first_name: string;
    last_name: string;
    email: string;
    password: string;
  }) =>
    requestJson<AuthTokenResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    requestJson<AuthTokenResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  forgotPassword: (email: string) =>
    requestJson<{
      status: string;
      message: string;
      email_sent: boolean;
      dev_otp_preview?: string;
    }>("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  verifyOtp: (email: string, otp: string) =>
    requestJson<{ status: string; reset_token: string }>("/api/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ email, otp }),
    }),

  resetPassword: (email: string, reset_token: string, new_password: string) =>
    requestJson<{ status: string; message: string }>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ email, reset_token, new_password }),
    }),

  getGoogleAuthUrl: () => requestJson<{ auth_url: string }>("/api/auth/google/url"),

  getOverview: () => requestJson<OverviewStats>("/api/overview"),

  analyzeTextOrUrl: (payload: {
    input_type: "text" | "url";
    content: string;
    use_grounding: boolean;
    context_hint?: string;
  }) =>
    requestJson<AnalysisReport>("/api/analyze", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  analyzeMultimodal: (formData: FormData) =>
    requestJson<AnalysisReport>("/api/analyze/multimodal", {
      method: "POST",
      body: formData,
    }),

  listAnalyses: (params?: {
    search?: string;
    category?: string;
    savedOnly?: boolean;
    sort?: "asc" | "desc";
  }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    if (params?.category) query.set("category", params.category);
    if (params?.savedOnly) query.set("saved_only", "true");
    if (params?.sort) query.set("sort", params.sort);
    const qs = query.toString();
    return requestJson<AnalysisSummaryItem[]>(`/api/analyses${qs ? `?${qs}` : ""}`);
  },

  getAnalysis: (analysisId: string) =>
    requestJson<AnalysisReport>(`/api/analyses/${encodeURIComponent(analysisId)}`),

  deleteAnalysis: (analysisId: string) =>
    requestJson<{ status: string; analysis_id: string }>(
      `/api/analyses/${encodeURIComponent(analysisId)}`,
      { method: "DELETE" }
    ),

  toggleSaveReport: (analysisId: string, saved: boolean) =>
    requestJson<AnalysisReport>(
      `/api/analyses/${encodeURIComponent(analysisId)}/save?saved=${saved}`,
      { method: "POST" }
    ),

  toggleChecklistItem: (analysisId: string, actionId: string, completed: boolean) =>
    requestJson<AnalysisReport>(`/api/actions/${encodeURIComponent(actionId)}`, {
      method: "PATCH",
      body: JSON.stringify({ analysis_id: analysisId, completed }),
    }),

  updateStructuredForm: (analysisId: string, fields: FormFieldItem[]) =>
    requestJson<AnalysisReport>(
      `/api/analyses/${encodeURIComponent(analysisId)}/form`,
      {
        method: "PATCH",
        body: JSON.stringify({ fields }),
      }
    ),
};
