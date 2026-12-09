import { useState } from "react";
import { Lock, LogOut, ShieldCheck, X } from "lucide-react";
import {
  authInstance,
  createUserWithEmailAndPassword,
  isFirebaseConfigured,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "../lib/firebase";

interface AuthModalProps {
  open: boolean;
  user: User | null;
  guestId: string;
  onClose: () => void;
}

export function AuthModal({ open, user, guestId, onClose }: AuthModalProps) {
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const handleFirebaseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authInstance) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      if (mode === "signin") {
        await signInWithEmailAndPassword(authInstance, email, password);
        onClose();
      } else if (mode === "signup") {
        await createUserWithEmailAndPassword(authInstance, email, password);
        onClose();
      } else {
        await sendPasswordResetEmail(authInstance, email);
        setStatusMsg("Password reset link sent to your email.");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
    >
      <div className="liquid-glass-card w-full max-w-md rounded-[22px] bg-white/95 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-[#0084FF]" aria-hidden="true" />
            <h2 id="auth-modal-title" className="font-display text-lg font-bold text-[#0F172A]">
              Veridex Account &amp; Session
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close authentication modal"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-black/5 hover:text-[#0F172A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {user ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">
              Signed in as <span className="font-semibold">{user.email}</span>
            </div>
            <button
              type="button"
              onClick={async () => {
                if (authInstance) await signOut(authInstance);
                onClose();
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-black/10 bg-white py-2.5 text-sm font-semibold text-[#0F172A]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : !isFirebaseConfigured ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-[#0084FF]/25 bg-[#F0F7FF] p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0084FF]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Guest Workspace Mode Active</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                You are using an isolated Guest Session (`{guestId}`). Your analyses, checklists,
                and saved reports persist safely in this browser&apos;s session scope. Configure{" "}
                <code className="font-mono text-[#0F172A]">VITE_FIREBASE_*</code> variables to
                enable Firebase Email/Password authentication.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="liquid-cta w-full rounded-[14px] py-2.5 text-sm font-semibold text-white"
            >
              Continue in Guest Mode
            </button>
          </div>
        ) : (
          <form onSubmit={handleFirebaseSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="auth-email" className="text-xs font-medium text-[#475569]">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm text-[#0F172A]"
              />
            </div>
            {mode !== "reset" && (
              <div>
                <label htmlFor="auth-password" className="text-xs font-medium text-[#475569]">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm text-[#0F172A]"
                />
              </div>
            )}

            {errorMsg && <p className="text-xs text-rose-600">{errorMsg}</p>}
            {statusMsg && <p className="text-xs text-emerald-700">{statusMsg}</p>}

            <button
              type="submit"
              disabled={busy}
              className="liquid-cta w-full rounded-[14px] py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {busy
                ? "Please wait..."
                : mode === "signin"
                ? "Sign In"
                : mode === "signup"
                ? "Create Account"
                : "Send Reset Link"}
            </button>

            <div className="flex items-center justify-between text-xs text-[#475569]">
              <button
                type="button"
                onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
                className="hover:text-[#0084FF]"
              >
                {mode === "signin" ? "Need an account? Sign Up" : "Have an account? Sign In"}
              </button>
              <button type="button" onClick={() => setMode("reset")} className="hover:text-[#0084FF]">
                Forgot password?
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
