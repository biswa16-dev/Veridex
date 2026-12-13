import { useState } from "react";
import { motion } from "framer-motion";
import { Eye, EyeOff, LogOut, ShieldCheck } from "lucide-react";
import { setAuthSession, veridexApi } from "../lib/api";
import {
  authInstance,
  GoogleAuthProvider,
  isFirebaseConfigured,
  signInWithPopup,
} from "../lib/firebase";

interface AuthPageProps {
  onSuccess: (profileName: string) => void;
  onBack: () => void;
  isSignedIn?: boolean;
  userLabel?: string;
  onSignOut?: () => void;
}

type AuthMode = "signup" | "login" | "forgot_email" | "forgot_otp" | "forgot_reset";

const leftContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.15,
    },
  },
};

const leftItemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45 },
  },
};

function validateStrongPasswordClient(pw: string): string | null {
  if (pw.length < 8) return "Password requires at least 8 symbols.";
  if (!/[A-Z]/.test(pw)) return "Password must include an uppercase letter.";
  if (!/[a-z]/.test(pw)) return "Password must include a lowercase letter.";
  if (!/\d/.test(pw)) return "Password must include a number.";
  if (!/[^A-Za-z0-9]/.test(pw)) return "Password must include a special character.";
  return null;
}

export function AuthPage({
  onSuccess,
  onBack,
  isSignedIn = false,
  userLabel,
  onSignOut,
}: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>("signup");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Forgot Password OTP State
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (mode === "signup") {
      if (!firstName.trim() || !lastName.trim()) {
        setError("Please enter your first and last name.");
        return;
      }
      if (!email.trim() || !email.includes("@")) {
        setError("Please enter a valid email address.");
        return;
      }
      const pwErr = validateStrongPasswordClient(password);
      if (pwErr) {
        setError(pwErr);
        return;
      }
      setBusy(true);
      try {
        const res = await veridexApi.register({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: email.trim(),
          password,
        });
        setAuthSession(res.access_token, res.user.display_name);
        onSuccess(res.user.display_name);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Registration failed.");
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === "login") {
      if (!email.trim() || !email.includes("@")) {
        setError("Please enter a valid email address.");
        return;
      }
      if (!password) {
        setError("Please enter your password.");
        return;
      }
      setBusy(true);
      try {
        const res = await veridexApi.login({ email: email.trim(), password });
        setAuthSession(res.access_token, res.user.display_name);
        onSuccess(res.user.display_name);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Sign in failed.");
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === "forgot_email") {
      if (!email.trim() || !email.includes("@")) {
        setError("Please enter your registered email address.");
        return;
      }
      setBusy(true);
      try {
        const res = await veridexApi.forgotPassword(email.trim());
        setInfo(res.message);
        setDevOtpHint(res.dev_otp_preview || null);
        setMode("forgot_otp");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not send verification code.");
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === "forgot_otp") {
      if (!/^\d{6}$/.test(otp.trim())) {
        setError("Please enter the 6-digit verification code.");
        return;
      }
      setBusy(true);
      try {
        const res = await veridexApi.verifyOtp(email.trim(), otp.trim());
        setResetToken(res.reset_token);
        setDevOtpHint(null);
        setInfo("Code verified. Choose a strong new password.");
        setMode("forgot_reset");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Invalid verification code.");
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === "forgot_reset") {
      const pwErr = validateStrongPasswordClient(newPassword);
      if (pwErr) {
        setError(pwErr);
        return;
      }
      setBusy(true);
      try {
        const res = await veridexApi.resetPassword(email.trim(), resetToken, newPassword);
        setPassword("");
        setOtp("");
        setResetToken("");
        setNewPassword("");
        setInfo(res.message);
        setMode("login");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Password reset failed.");
      } finally {
        setBusy(false);
      }
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      // Prefer direct server-side Google OAuth 2.0 (GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET)
      try {
        const { auth_url } = await veridexApi.getGoogleAuthUrl();
        window.location.assign(auth_url);
        return;
      } catch (oauthErr) {
        if (!isFirebaseConfigured || !authInstance) {
          throw oauthErr;
        }
      }

      // Fallback to Firebase popup if Firebase Auth is configured instead
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(authInstance, provider);
      const displayName =
        result.user.displayName || result.user.email?.split("@")[0] || "Google User";
      onSuccess(displayName);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google Sign-In was cancelled or failed.");
    } finally {
      setBusy(false);
    }
  };

  const isForgotMode = mode.startsWith("forgot_");

  return (
    <main className="flex min-h-screen w-full bg-white font-sans text-[#0F172A] antialiased selection:bg-[#6D28D9]/20 p-2 lg:h-screen lg:overflow-hidden lg:p-4">
      {/* Left Column: Purple-to-Black Gradient Backdrop + Centered Floating Dark Card */}
      <section className="relative hidden h-full w-[50%] flex-col items-center justify-center overflow-hidden rounded-3xl bg-[#050508] p-10 shadow-2xl lg:flex">
        {/* Top Purple-Violet Radial Glow matching reference */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background:
              "radial-gradient(110% 70% at 50% -10%, #7C3AED 0%, #5B21B6 28%, #1E1038 58%, #040407 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 top-0 h-80 w-80 rounded-full bg-[#A855F7]/35 blur-[110px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 top-0 h-80 w-80 rounded-full bg-[#7C3AED]/30 blur-[110px]"
        />

        {/* Centered Dark Floating Onboarding Card */}
        <motion.div
          variants={leftContainerVariants}
          initial="hidden"
          animate="visible"
          className="relative z-10 w-full max-w-[360px] space-y-7 rounded-3xl border border-white/10 bg-[#0B0B10]/90 p-8 shadow-[0_24px_70px_rgba(0,0,0,0.65)] backdrop-blur-xl"
        >
          <motion.div
            variants={leftItemVariants}
            className="flex items-center justify-center gap-2"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-white text-[#0B0B10]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base font-bold tracking-tight text-white">Veridex</span>
          </motion.div>

          <motion.div variants={leftItemVariants} className="space-y-2 text-center">
            <h1 className="text-3xl font-bold tracking-tight text-white">Join Veridex</h1>
            <p className="text-xs leading-relaxed text-white/60">
              Follow these 3 quick phases to activate your space.
            </p>
          </motion.div>

          <motion.div variants={leftItemVariants} className="space-y-2.5">
            <StepItem number={1} text="Register your identity" active={!isForgotMode} />
            <StepItem number={2} text="Verify claims & evidence" active={mode === "forgot_otp"} />
            <StepItem number={3} text="Explore verified actions" active={mode === "forgot_reset"} />
          </motion.div>
        </motion.div>
      </section>

      {/* Right Column: Clean White Registration / Login / OTP Reset Panel */}
      <section className="relative flex flex-1 flex-col items-center justify-center overflow-y-auto bg-white px-4 py-12 sm:px-10 lg:overflow-hidden lg:px-16 xl:px-24">
        <button
          type="button"
          onClick={onBack}
          className="absolute right-6 top-6 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
        >
          Back to Veridex
        </button>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="w-full max-w-md space-y-6"
        >
          {/* Small Brand Header */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-[#0F172A] text-white">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="text-sm font-bold text-[#0F172A]">Veridex</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
              {isSignedIn && "Active Session"}
              {!isSignedIn && mode === "signup" && "Create New Profile"}
              {!isSignedIn && mode === "login" && "Welcome Back"}
              {!isSignedIn && mode === "forgot_email" && "Reset Your Password"}
              {!isSignedIn && mode === "forgot_otp" && "Enter Verification OTP"}
              {!isSignedIn && mode === "forgot_reset" && "Create New Password"}
            </h2>
            <p className="text-xs text-[#64748B] sm:text-sm">
              {isSignedIn && `You are currently signed in as ${userLabel || "User"}.`}
              {!isSignedIn && mode === "signup" && "Input your basic details to begin the journey."}
              {!isSignedIn && mode === "login" && "Sign in with your registered email and password."}
              {!isSignedIn &&
                mode === "forgot_email" &&
                "Enter your registered email to receive a 6-digit OTP verification code."}
              {!isSignedIn &&
                mode === "forgot_otp" &&
                "Enter the 6-digit code sent to your email address (expires in 10 minutes)."}
              {!isSignedIn &&
                mode === "forgot_reset" &&
                "Set a strong new password for your Veridex account."}
            </p>
          </div>

          {isSignedIn ? (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
              <p className="text-xs leading-relaxed text-slate-600">
                Your reports and action checklists are synced to your account. You can return to
                Veridex or log out to switch accounts.
              </p>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={onBack}
                  className="flex-1 rounded-xl bg-[#0F172A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  Continue to Veridex
                </button>
                {onSignOut && (
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Log Out</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>

          {info && (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800"
            >
              <p>{info}</p>
              {devOtpHint && (
                <p className="mt-1 font-mono font-bold text-emerald-900">
                  Dev OTP Code (SMTP not configured): {devOtpHint}
                </p>
              )}
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
            >
              {error}
            </p>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {mode === "signup" && (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <InputGroup
                  id="signup-first-name"
                  label="First Name"
                  placeholder="Enter your first name"
                  type="text"
                  value={firstName}
                  onChange={setFirstName}
                />
                <InputGroup
                  id="signup-last-name"
                  label="Last Name"
                  placeholder="Enter your last name"
                  type="text"
                  value={lastName}
                  onChange={setLastName}
                />
              </div>
            )}

            {(mode === "signup" || mode === "login" || mode === "forgot_email") && (
              <InputGroup
                id="auth-email"
                label="Email"
                placeholder="Enter your email"
                type="email"
                value={email}
                onChange={setEmail}
              />
            )}

            {(mode === "signup" || mode === "login") && (
              <div className="space-y-1.5">
                <label htmlFor="auth-password" className="block text-xs font-semibold text-[#0F172A]">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 pr-10 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0084FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0084FF]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span
                    className={
                      password && validateStrongPasswordClient(password) === null
                        ? "font-medium text-emerald-600"
                        : "text-[#64748B]"
                    }
                  >
                    Requires at least 8 symbols.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot_email");
                      setError(null);
                      setInfo(null);
                    }}
                    className="font-medium text-[#0F172A] hover:text-[#0084FF] hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
              </div>
            )}

            {mode === "forgot_otp" && (
              <InputGroup
                id="otp-code"
                label="6-Digit Email OTP"
                placeholder="Enter 6-digit code"
                type="text"
                value={otp}
                onChange={setOtp}
              />
            )}

            {mode === "forgot_reset" && (
              <div className="space-y-1.5">
                <label htmlFor="new-password" className="block text-xs font-semibold text-[#0F172A]">
                  New Password
                </label>
                <div className="relative">
                  <input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter strong new password"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 pr-10 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0084FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0084FF]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <p
                  className={`text-[11px] ${
                    newPassword && validateStrongPasswordClient(newPassword) === null
                      ? "font-medium text-emerald-600"
                      : "text-[#64748B]"
                  }`}
                >
                  Requires at least 8 symbols.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="h-12 w-full rounded-xl bg-[#1E293B] text-sm font-semibold text-white transition hover:bg-[#0F172A] active:scale-[0.99] disabled:opacity-60"
            >
              {busy
                ? "Please wait..."
                : mode === "signup"
                ? "Create Account"
                : mode === "login"
                ? "Log In"
                : mode === "forgot_email"
                ? "Send OTP to Email"
                : mode === "forgot_otp"
                ? "Verify OTP Code"
                : "Update Password"}
            </button>
          </form>

          {!isForgotMode && (
            <>
              <div className="flex items-center gap-4">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                  OR
                </span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              {/* Only Google Auth Button */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={busy}
                className="flex h-12 w-full items-center justify-center gap-3.5 rounded-xl border border-[#E2E8F0] bg-white font-['Roboto',system-ui,sans-serif] text-[16px] font-medium tracking-[0.15px] text-[#1F1F1F] shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition hover:border-[#D2E3FC] hover:bg-[#F8FAFF] disabled:opacity-60"
              >
                <svg className="h-5 w-5" viewBox="0 0 48 48" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>
            </>
          )}

          <p className="text-center text-xs text-[#64748B]">
            {mode === "signup" && (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError(null);
                    setInfo(null);
                  }}
                  className="font-semibold text-[#0F172A] hover:underline"
                >
                  Log in
                </button>
              </>
            )}
            {mode === "login" && (
              <>
                New to Veridex?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setError(null);
                    setInfo(null);
                  }}
                  className="font-semibold text-[#0F172A] hover:underline"
                >
                  Create account
                </button>
              </>
            )}
            {isForgotMode && (
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                  setInfo(null);
                  setDevOtpHint(null);
                }}
                className="font-semibold text-[#0F172A] hover:underline"
              >
                Back to Log in
              </button>
            )}
          </p>
            </>
          )}
        </motion.div>
      </section>
    </main>
  );
}

function StepItem({
  number,
  text,
  active = false,
}: {
  number: number;
  text: string;
  active?: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-3 rounded-xl px-4 py-3 text-xs font-medium transition sm:text-sm ${
        active
          ? "bg-white text-[#0F172A] shadow-md"
          : "border border-white/5 bg-[#16171F] text-white/60"
      }`}
    >
      <span
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
          active ? "bg-[#0F172A] text-white" : "bg-white/10 text-white/50"
        }`}
      >
        {number}
      </span>
      <span>{text}</span>
    </div>
  );
}

function InputGroup({
  id,
  label,
  placeholder,
  type,
  value,
  onChange,
}: {
  id: string;
  label: string;
  placeholder: string;
  type: string;
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold text-[#0F172A]">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-11 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0084FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0084FF]/15"
      />
    </div>
  );
}
