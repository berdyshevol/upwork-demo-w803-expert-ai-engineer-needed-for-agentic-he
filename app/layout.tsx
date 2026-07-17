import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Agentic Care Scheduler",
  description:
    "Agentic healthcare booking demo: chat intake, AI specialty matching with keyword fallback, and a validated multi-step slot booking with a visible reasoning trail.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-teal-500" aria-hidden />
              Agentic Care Scheduler
            </Link>
            <nav className="flex items-center gap-3 text-sm">
              <Link href="/" className="text-slate-600 hover:text-slate-900">
                Chat
              </Link>
              <Link
                href="/settings"
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:border-teal-500 hover:text-teal-700"
              >
                Settings
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
        <footer className="mx-auto w-full max-w-6xl px-4 pb-8 pt-4 text-xs text-slate-500">
          Demo prototype — not medical advice and not a HIPAA system. Production hardening (PHI
          encryption, audit logging, zero-retention AI pipelines) is architecture noted in the
          README, deliberately not implemented in this slice.
        </footer>
      </body>
    </html>
  );
}
