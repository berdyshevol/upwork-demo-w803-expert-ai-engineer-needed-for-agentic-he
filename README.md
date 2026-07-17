# Agentic Care Scheduler — Booking Assistant Demo

## Live demo

https://upwork-demo-w803-expert-ai-engineer.vercel.app


An agentic healthcare chatbot demo: a patient describes a health need in free text, a server-side
agent classifies it into a specialty, matching doctors with open slots appear, and a validated
multi-step booking completes inside the chat — with a visible **intake → match → validate → book**
reasoning trail so the agentic flow is legible.

## What it demonstrates

- **Free-text intake** — the patient types e.g. "I've had a rash on my arm for a week" (FR1).
- **Server-side agent classification** — `/api/agent` maps the message to a specialty
  (Dermatology, Cardiology, Neurology, Orthopedics, General Practice) and returns the next
  conversational step (FR2).
- **Availability matching** — a seeded doctor + slot dataset is filtered to the inferred specialty
  and rendered as real-time-style open slots (FR3, FR4).
- **Validated booking** — name + reason are collected and checked before `/api/book` confirms;
  the summary card appears and the slot is marked taken in-session (FR5, FR6).
- **Visible reasoning trail** — a four-stage trail advances as the agent works (FR7).
- **Safe fallback** — with no AI key (or any AI failure), a deterministic keyword classifier takes
  over and the booking flow completes uninterrupted (FR8).

## BYOK (bring your own key)

AI classification is strictly **bring-your-own-key** via the Vercel AI SDK with three pluggable
providers (Anthropic, OpenAI, Google). Open **Settings**, pick a provider, paste your key, choose a
model — the blob is saved to `localStorage.byok` and attached only to your own requests. No server
key exists, nothing is logged or persisted server-side, and the demo bills no account but the
visitor's. Without a key, everything still works in keyword-fallback mode.

## Run locally

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

## Tests

Playwright behavioral tests cover every acceptance criterion; the LLM is stubbed with a
`{"provider":"mock"}` sentinel in `localStorage.byok`, so no real API key is ever needed:

```bash
pnpm exec playwright install chromium   # once
pnpm test
```

## Out of scope (by design)

Real HIPAA compliance (PHI encryption, audit logging, zero-retention AI pipelines), auth, a real
database, and live EHR/calendar integrations are architecture notes, not part of this scoped
slice. Booking state is ephemeral and in-session.
