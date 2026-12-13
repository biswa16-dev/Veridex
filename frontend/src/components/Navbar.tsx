import { useState } from "react";
import { LogOut, Menu, ShieldCheck, UserCircle2, X } from "lucide-react";

interface NavbarProps {
  onStartProcessing: () => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
  isSignedIn: boolean;
  userLabel: string;
}

const NAV_LINKS = [
  { label: "Home", href: "#home" },
  { label: "Features", href: "#features" },
  { label: "Use Cases", href: "#use-cases" },
  { label: "Preview", href: "#preview" },
];

export function Navbar({
  onStartProcessing,
  onOpenAuth,
  onSignOut,
  isSignedIn,
  userLabel,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-[24px] z-50 mx-auto w-full px-4">
      <nav
        aria-label="Primary Navigation"
        className="liquid-glass-nav pointer-events-auto mx-auto flex w-fit max-w-full items-center gap-4 rounded-full px-4 py-2 sm:gap-7 sm:px-6"
      >
        <a
          href="#home"
          className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-[#0F172A]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[rgba(0,132,255,0.85)] text-white shadow-[inset_0_2px_4px_rgba(255,255,255,0.4)]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>Veridex</span>
        </a>

        <div className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-[#334155] transition-colors hover:text-[#0084FF]"
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-2.5 lg:flex">
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white/25 px-4 py-2 text-sm font-medium text-[#0F172A] shadow-[inset_0_1px_2px_rgba(255,255,255,0.6)] backdrop-blur-md transition hover:bg-white/50"
          >
            {isSignedIn && <UserCircle2 className="h-4 w-4 text-[#0084FF]" aria-hidden="true" />}
            <span>{userLabel}</span>
          </button>
          {isSignedIn && (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-200/80 bg-white/60 px-3.5 py-2 text-sm font-medium text-rose-600 shadow-[inset_0_1px_2px_rgba(255,255,255,0.6)] backdrop-blur-md transition hover:bg-rose-50"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Log Out</span>
            </button>
          )}
          <button
            type="button"
            onClick={onStartProcessing}
            className="liquid-cta inline-flex items-center justify-center rounded-full px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-[1.02]"
          >
            <span>Open App</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex items-center justify-center rounded-full border border-black/10 bg-white/50 p-2 text-[#0F172A] lg:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </nav>

      {mobileOpen && (
        <div className="liquid-glass-card pointer-events-auto mx-auto mt-3 max-w-sm rounded-[20px] p-4 lg:hidden">
          <div className="flex flex-col gap-2">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-medium text-[#334155] hover:bg-[#0084FF]/10 hover:text-[#0084FF]"
              >
                {link.label}
              </a>
            ))}
            <div className="mt-2 flex flex-col gap-2 border-t border-black/10 pt-3">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth();
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-black/10 bg-white/75 px-4 py-2 text-sm font-medium text-[#0F172A]"
              >
                {isSignedIn && <UserCircle2 className="h-4 w-4 text-[#0084FF]" aria-hidden="true" />}
                <span>{userLabel}</span>
              </button>
              {isSignedIn && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onSignOut();
                  }}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-2 text-sm font-medium text-rose-600"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Log Out</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onStartProcessing();
                }}
                className="liquid-cta w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
              >
                {isSignedIn ? "Open App" : "Get Started Now"}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
