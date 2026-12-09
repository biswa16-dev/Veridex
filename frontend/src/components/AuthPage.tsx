import { useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Chrome, Circle, Eye, EyeOff, Github } from "lucide-react";
import {
  authInstance,
  createUserWithEmailAndPassword,
  isFirebaseConfigured,
  signInWithEmailAndPassword,
} from "../lib/firebase";

interface AuthPageProps {
  onSuccess: (profileName: string) => void;
  onBack: () => void;
}

const leftContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
      delayChildren: 0.2,
    },
  },
};

const leftItemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5 },
  },
};

export function AuthPage({ onSuccess, onBack }: AuthPageProps) {
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === "signup" && (!firstName.trim() || !lastName.trim())) {
      setError("Please enter your first and last name.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password requires at least 8 symbols.");
      return;
    }

    setBusy(true);
    try {
      if (isFirebaseConfigured && authInstance) {
        if (mode === "signup") {
          await createUserWithEmailAndPassword(authInstance, email.trim(), password);
        } else {
          await signInWithEmailAndPassword(authInstance, email.trim(), password);
        }
      }
      const displayName =
        mode === "signup"
          ? `${firstName.trim()} ${lastName.trim()}`.trim()
          : email.trim().split("@")[0];
      try {
        localStorage.setItem("veridex_profile_name", displayName);
      } catch {
        // ignore storage errors
      }
      onSuccess(displayName);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication could not be completed.");
    } finally {
      setBusy(false);
    }
  };

  const handleSocialAuth = (provider: string) => {
    const label = `${provider} User`;
    try {
      localStorage.setItem("veridex_profile_name", label);
    } catch {
      // ignore storage errors
    }
    onSuccess(label);
  };

  return (
    <main className="flex min-h-screen w-full bg-black font-sans text-white antialiased selection:bg-white/30 p-2 transition-all duration-500 lg:h-screen lg:overflow-hidden lg:p-4">
      {/* Left Column: Hero & Pure Background Video (No dark overlay/tint) */}
      <section className="relative hidden h-full w-[52%] flex-col items-center justify-end overflow-hidden rounded-3xl px-12 pb-32 shadow-2xl lg:flex">
        <video
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
        >
          <source
            src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260506_081238_406ed0e3-5d83-436e-a512-0bbff7ec5b95.mp4"
            type="video/mp4"
          />
        </video>

        <motion.div
          variants={leftContainerVariants}
          initial="hidden"
          animate="visible"
          className="relative z-10 w-full max-w-xs space-y-8"
        >
          <motion.div variants={leftItemVariants} className="flex items-center gap-2.5">
            <Circle className="h-5 w-5 fill-white text-white" aria-hidden="true" />
            <span className="text-xl font-semibold tracking-tight text-white">Veridex</span>
          </motion.div>

          <motion.div variants={leftItemVariants} className="space-y-3 text-center">
            <h1 className="whitespace-nowrap text-4xl font-medium tracking-tight text-white">
              Join Veridex
            </h1>
            <p className="px-4 text-sm leading-relaxed text-white/60">
              Follow these 3 quick phases to activate your space.
            </p>
          </motion.div>

          <motion.div variants={leftItemVariants} className="space-y-3">
            <StepItem number={1} text="Register your identity" active />
            <StepItem number={2} text="Configure your studio" />
            <StepItem number={3} text="Finalize your profile" />
          </motion.div>
        </motion.div>
      </section>

      {/* Right Column: Registration / Login Form */}
      <section className="relative flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-12 sm:px-12 lg:overflow-hidden lg:px-16 lg:py-6 xl:px-24">
        <button
          type="button"
          onClick={onBack}
          className="absolute right-6 top-6 inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-black px-3 py-1.5 text-xs font-medium text-white/70 transition hover:bg-white/5 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Veridex</span>
        </button>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="w-full max-w-xl space-y-8 sm:space-y-10 lg:space-y-6"
        >
          <div className="space-y-2 text-center lg:text-left">
            <h2 className="text-3xl font-medium tracking-tight text-white">
              {mode === "signup" ? "Create New Profile" : "Welcome Back"}
            </h2>
            <p className="text-sm text-white/40">
              {mode === "signup"
                ? "Input your basic details to begin the journey."
                : "Sign in to access your verified analyses and saved reports."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <SocialButton
              icon={<Chrome className="h-4 w-4" aria-hidden="true" />}
              label="Google"
              onClick={() => handleSocialAuth("Google")}
            />
            <SocialButton
              icon={<Github className="h-4 w-4" aria-hidden="true" />}
              label="Github"
              onClick={() => handleSocialAuth("GitHub")}
            />
          </div>

          <div className="relative flex items-center justify-center">
            <div className="w-full border-t border-white/10" />
            <span className="bg-black px-4 text-xs font-medium uppercase tracking-widest text-white/40">
              Or
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <InputGroup
                  id="signup-first-name"
                  label="First Name"
                  placeholder="eg. Aarav"
                  type="text"
                  value={firstName}
                  onChange={setFirstName}
                />
                <InputGroup
                  id="signup-last-name"
                  label="Last Name"
                  placeholder="eg. Sharma"
                  type="text"
                  value={lastName}
                  onChange={setLastName}
                />
              </div>
            )}

            <InputGroup
              id="signup-email"
              label="Email"
              placeholder="eg. aarav@veridex.app"
              type="email"
              value={email}
              onChange={setEmail}
            />

            <div className="space-y-1.5">
              <label htmlFor="signup-password" className="block text-sm font-medium text-white">
                Password
              </label>
              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="h-11 w-full rounded-xl border-none bg-brand-gray px-4 pr-11 text-sm text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-white/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 transition hover:text-white"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              <p className="text-xs text-white/40">Requires at least 8 symbols.</p>
            </div>

            {error && (
              <p role="alert" className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="mt-4 h-14 w-full rounded-xl bg-white font-semibold text-black transition hover:bg-white/90 active:scale-[0.98] disabled:opacity-60"
            >
              {busy
                ? "Please wait..."
                : mode === "signup"
                ? "Create Account"
                : "Log In"}
            </button>
          </form>

          <p className="text-center text-sm text-white/50">
            {mode === "signup" ? "Member of the team? " : "New to Veridex? "}
            <button
              type="button"
              onClick={() => {
                setMode((m) => (m === "signup" ? "login" : "signup"));
                setError(null);
              }}
              className="font-medium text-white underline-offset-4 hover:underline"
            >
              {mode === "signup" ? "Log in" : "Create account"}
            </button>
          </p>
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
      className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition ${
        active
          ? "border border-white bg-white text-black"
          : "border-none bg-brand-gray text-white"
      }`}
    >
      <span
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
          active ? "bg-black text-white" : "bg-white/10 text-white/40"
        }`}
      >
        {number}
      </span>
      <span>{text}</span>
    </div>
  );
}

function SocialButton({
  icon,
  label,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-black text-sm font-medium text-white transition hover:bg-white/5"
    >
      {icon}
      <span>{label}</span>
    </button>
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
      <label htmlFor={id} className="block text-sm font-medium text-white">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-11 w-full rounded-xl border-none bg-brand-gray px-4 text-sm text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-white/20"
      />
    </div>
  );
}
