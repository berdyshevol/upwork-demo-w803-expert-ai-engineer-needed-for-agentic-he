"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const PROVIDERS = [
  {
    id: "anthropic",
    label: "Anthropic",
    models: ["claude-haiku-4-5", "claude-sonnet-4-6", "claude-opus-4-7"],
  },
  { id: "openai", label: "OpenAI", models: ["gpt-4o-mini", "gpt-4o", "o1-mini"] },
  { id: "google", label: "Google", models: ["gemini-2.0-flash", "gemini-2.5-pro"] },
] as const;

type ProviderId = (typeof PROVIDERS)[number]["id"];

export default function SettingsPage() {
  const [provider, setProvider] = useState<ProviderId>("anthropic");
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState<string>(PROVIDERS[0].models[0]);
  const [status, setStatus] = useState<string | null>(null);

  const current = PROVIDERS.find((p) => p.id === provider) ?? PROVIDERS[0];

  useEffect(() => {
    try {
      const raw = localStorage.getItem("byok");
      if (!raw) return;
      const parsed = JSON.parse(raw) as { provider?: string; apiKey?: string; model?: string };
      const known = PROVIDERS.find((p) => p.id === parsed.provider);
      if (!known) return; // e.g. the test-only "mock" sentinel — leave defaults
      setProvider(known.id);
      setApiKey(typeof parsed.apiKey === "string" ? parsed.apiKey : "");
      setModel(
        parsed.model && (known.models as readonly string[]).includes(parsed.model)
          ? parsed.model
          : known.models[0]
      );
    } catch {
      // Corrupt entry — keep defaults.
    }
  }, []);

  function changeProvider(id: ProviderId) {
    setProvider(id);
    const next = PROVIDERS.find((p) => p.id === id) ?? PROVIDERS[0];
    setModel(next.models[0]);
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    localStorage.setItem("byok", JSON.stringify({ provider, apiKey, model }));
    setStatus("Settings saved. Live AI is now enabled in the chat.");
  }

  function clear() {
    localStorage.removeItem("byok");
    setApiKey("");
    setStatus("Key cleared from this browser. The chat falls back to keyword matching.");
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-xl font-semibold">AI provider settings</h1>
      <p className="mt-1 text-sm text-slate-600">
        Bring your own key: it is stored only in this browser&apos;s localStorage (key{" "}
        <code className="rounded bg-slate-100 px-1">byok</code>), attached only to your own
        requests, and never logged or persisted server-side. This demo bills no one&apos;s account
        but yours.
      </p>

      <form onSubmit={save} className="mt-5 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <label htmlFor="provider" className="block text-xs font-medium text-slate-600">
            Provider
          </label>
          <select
            id="provider"
            data-testid="provider-select"
            value={provider}
            onChange={(e) => changeProvider(e.target.value as ProviderId)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
          >
            {PROVIDERS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="api-key"
            data-testid="api-key-label"
            className="block text-xs font-medium text-slate-600"
          >
            {current.label} API key
          </label>
          <input
            id="api-key"
            data-testid="api-key-input"
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder={
              provider === "anthropic" ? "sk-ant-…" : provider === "openai" ? "sk-…" : "AIza…"
            }
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
          />
        </div>

        <div>
          <label htmlFor="model" className="block text-xs font-medium text-slate-600">
            Model
          </label>
          <select
            id="model"
            data-testid="model-select"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
          >
            {current.models.map((m, i) => (
              <option key={m} value={m}>
                {i === 0 ? `${m} (default)` : m}
              </option>
            ))}
          </select>
        </div>

        {status && (
          <p
            data-testid="byok-status-msg"
            role="status"
            className="rounded-lg bg-teal-50 px-3 py-2 text-xs text-teal-800"
          >
            {status}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="submit"
            data-testid="save-byok"
            className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
          >
            Save
          </button>
          <button
            type="button"
            data-testid="clear-byok"
            onClick={clear}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm text-slate-600 hover:border-rose-400 hover:text-rose-600"
          >
            Clear
          </button>
        </div>
      </form>

      <p className="mt-4 text-sm">
        <Link href="/" className="font-medium text-teal-700 underline underline-offset-2">
          Back to the chat
        </Link>{" "}
        — without a key, the booking flow still works end-to-end via the keyword fallback.
      </p>
    </div>
  );
}
