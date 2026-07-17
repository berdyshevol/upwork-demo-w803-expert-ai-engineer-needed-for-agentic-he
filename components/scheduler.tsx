"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { agentReply, keywordClassify } from "@/lib/classify";
import { getDoctorsWithSlots } from "@/lib/data";
import type { AgentResponse, Booking, ByokConfig, DoctorWithSlots, Slot } from "@/lib/types";

type Stage = "intake" | "match" | "validate" | "book";

interface Msg {
  role: "patient" | "agent";
  text: string;
  source?: "ai" | "fallback";
}

const STAGES: { key: Stage; title: string; desc: string }[] = [
  { key: "intake", title: "Intake", desc: "Understand the health need in plain language" },
  { key: "match", title: "Match", desc: "Map the need to a specialty and pull open slots" },
  { key: "validate", title: "Validate", desc: "Collect name and reason, confirm the slot" },
  { key: "book", title: "Book", desc: "Lock the appointment and hand back a summary" },
];

const SUGGESTIONS = [
  "I've had a rash on my arm for a week",
  "Chest pain when I climb stairs",
  "Migraines most mornings",
];

const GREETING: Msg = {
  role: "agent",
  text: "Hi, I'm the booking agent. Tell me what's going on — for example, “I've had a rash on my arm for a week” — and I'll match you with the right specialist and an open slot.",
};

export default function Scheduler() {
  const [stage, setStage] = useState<Stage>("intake");
  const [messages, setMessages] = useState<Msg[]>([GREETING]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);

  const [byok, setByok] = useState<ByokConfig | null>(null);
  const [byokLoaded, setByokLoaded] = useState(false);

  const [specialty, setSpecialty] = useState<string | null>(null);
  const [doctors, setDoctors] = useState<DoctorWithSlots[]>([]);
  const [selected, setSelected] = useState<{ doctor: DoctorWithSlots; slot: Slot } | null>(null);
  const [bookedIds, setBookedIds] = useState<string[]>([]);
  const [booking, setBooking] = useState<Booking | null>(null);

  const [patientName, setPatientName] = useState("");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const chatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("byok");
      if (raw) {
        const parsed = JSON.parse(raw) as ByokConfig;
        if (parsed && typeof parsed.provider === "string" && typeof parsed.apiKey === "string") {
          setByok(parsed);
        }
      }
    } catch {
      // Corrupt localStorage entry — behave as if no key is configured.
    }
    setByokLoaded(true);
  }, []);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight });
  }, [messages, thinking]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || thinking) return;
    setMessages((m) => [...m, { role: "patient", text }]);
    setInput("");
    setStage("intake");
    setSelected(null);
    setBooking(null);
    setFormError(null);
    setThinking(true);

    let res: AgentResponse;
    try {
      const r = await fetch("/api/agent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: text, byok }),
      });
      if (!r.ok) throw new Error(`agent responded ${r.status}`);
      res = (await r.json()) as AgentResponse;
    } catch {
      // FR8: even if the endpoint is unreachable, classify locally and continue.
      const s = keywordClassify(text);
      res = { specialty: s, reply: agentReply(s), source: "fallback", doctors: getDoctorsWithSlots(s) };
    }

    setThinking(false);
    setMessages((m) => [...m, { role: "agent", text: res.reply, source: res.source }]);
    setSpecialty(res.specialty);
    setDoctors(res.doctors);
    setStage("match");
  }

  function selectSlot(doctor: DoctorWithSlots, slot: Slot) {
    if (bookedIds.includes(slot.id)) return;
    setSelected({ doctor, slot });
    setStage("validate");
    setFormError(null);
    setMessages((m) => [
      ...m,
      {
        role: "agent",
        text: `Great choice — ${doctor.name}, ${slot.day} at ${slot.time}. To lock it in, I need your full name and a short reason for the visit.`,
      },
    ]);
  }

  async function confirmBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || thinking) return;
    const sel = selected;
    const name = patientName.trim();
    const visitReason = reason.trim();
    if (!name || !visitReason) {
      setFormError("Please enter your name and a short reason for the visit.");
      return;
    }
    setFormError(null);
    setThinking(true);
    try {
      const r = await fetch("/api/book", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slotId: sel.slot.id, patientName: name, reason: visitReason }),
      });
      const data = (await r.json()) as { booking?: Booking; error?: string };
      if (!r.ok || !data.booking) {
        setFormError(data.error ?? "Booking failed — try another slot.");
        return;
      }
      const b = data.booking;
      setBooking(b);
      setBookedIds((ids) => [...ids, sel.slot.id]);
      setMessages((m) => [
        ...m,
        {
          role: "agent",
          text: `Booked: ${b.doctorName}, ${b.day} at ${b.time}, for ${b.patientName}. Reference ${b.id}. That slot is now marked taken for this session.`,
        },
      ]);
      setStage("book");
      setPatientName("");
      setReason("");
    } catch {
      setFormError("Booking failed — check your connection and try again.");
    } finally {
      setThinking(false);
    }
  }

  const stageIdx = STAGES.findIndex((s) => s.key === stage);
  const openCount = doctors.reduce(
    (n, d) => n + d.slots.filter((s) => !bookedIds.includes(s.id)).length,
    0
  );

  return (
    <div className="space-y-4">
      {byokLoaded && !byok && (
        <div
          data-testid="byok-hint"
          className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <span>
            Choose a provider and paste your API key in Settings to enable live AI. Until then the
            agent classifies with the built-in keyword fallback — the full booking flow still works.
          </span>
          <Link href="/settings" className="font-semibold underline underline-offset-2">
            Open Settings
          </Link>
        </div>
      )}
      {byokLoaded && byok && (
        <div
          data-testid="byok-status"
          className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm text-teal-900"
        >
          Live AI enabled: {byok.provider} · {byok.model}. Your key stays in this browser and is
          attached only to your own requests.
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[230px_minmax(0,1fr)_360px]">
        {/* Reasoning trail (FR7) */}
        <aside aria-label="Agent reasoning trail">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Reasoning trail
          </h2>
          <ol className="flex gap-2 lg:flex-col">
            {STAGES.map((s, i) => {
              const active = s.key === stage;
              const done = i < stageIdx;
              return (
                <li
                  key={s.key}
                  data-testid={`trail-${s.key}`}
                  data-active={active ? "true" : "false"}
                  data-done={done ? "true" : "false"}
                  className={`flex-1 rounded-xl border p-3 transition-colors ${
                    active
                      ? "border-teal-500 bg-teal-50"
                      : done
                        ? "border-emerald-200 bg-emerald-50/60"
                        : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        done
                          ? "bg-emerald-500 text-white"
                          : active
                            ? "bg-teal-600 text-white"
                            : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {done ? "✓" : i + 1}
                    </span>
                    <span className="text-sm font-semibold">{s.title}</span>
                  </div>
                  <p className="mt-1 hidden text-xs text-slate-500 lg:block">{s.desc}</p>
                </li>
              );
            })}
          </ol>
        </aside>

        {/* Chat (FR1) */}
        <section className="flex min-h-[520px] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div ref={chatRef} data-testid="chat-log" className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((m, i) => (
              <div key={i} className={m.role === "patient" ? "flex justify-end" : "flex justify-start"}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${
                    m.role === "patient"
                      ? "bg-teal-600 text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-800"
                  }`}
                >
                  {m.source && (
                    <span
                      data-testid="agent-source"
                      className={`mb-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                        m.source === "ai"
                          ? "bg-violet-100 text-violet-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {m.source === "ai" ? "AI classified" : "Keyword fallback"}
                    </span>
                  )}
                  <p className="whitespace-pre-wrap">{m.text}</p>
                </div>
              </div>
            ))}
            {thinking && <p className="text-xs text-slate-400">Agent is thinking…</p>}
          </div>
          <form onSubmit={send} className="flex gap-2 border-t border-slate-200 p-3">
            <input
              data-testid="chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Describe what's going on — e.g. a rash, chest pain, migraines…"
              className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
            />
            <button
              data-testid="chat-send"
              type="submit"
              disabled={thinking || input.trim().length === 0}
              className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-40"
            >
              Send
            </button>
          </form>
        </section>

        {/* Availability & booking panel (FR3–FR6) */}
        <aside className="space-y-4">
          {stage === "intake" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-sm font-semibold">How this demo works</h2>
              <ol className="ml-4 mt-2 list-decimal space-y-1 text-sm text-slate-600">
                <li>Describe your symptom in the chat.</li>
                <li>
                  The agent classifies it into a specialty — live AI with your key, keyword fallback
                  without — and pulls matching doctors with open slots.
                </li>
                <li>Pick a slot, confirm your name and reason, get a booking summary.</li>
              </ol>
              <p className="mt-3 text-xs font-medium text-slate-500">Try one:</p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setInput(s)}
                    className="rounded-full border border-slate-300 px-3 py-1 text-xs text-slate-600 hover:border-teal-500 hover:text-teal-700"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {stage === "validate" && selected && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-sm font-semibold">Confirm your booking</h2>
              <p className="mt-1 text-sm text-slate-600">
                {selected.doctor.name} · {selected.slot.day} at {selected.slot.time}
              </p>
              <form onSubmit={confirmBooking} className="mt-3 space-y-3">
                <div>
                  <label htmlFor="patient-name" className="text-xs font-medium text-slate-600">
                    Your full name
                  </label>
                  <input
                    id="patient-name"
                    data-testid="patient-name"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g. Alex Rivera"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label htmlFor="booking-reason" className="text-xs font-medium text-slate-600">
                    Reason for the visit
                  </label>
                  <input
                    id="booking-reason"
                    data-testid="booking-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g. Persistent rash on my left arm"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
                  />
                </div>
                {formError && (
                  <p
                    data-testid="validation-error"
                    role="alert"
                    className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700"
                  >
                    {formError}
                  </p>
                )}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    data-testid="confirm-booking"
                    disabled={thinking}
                    className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-40"
                  >
                    Confirm booking
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStage("match");
                      setSelected(null);
                      setFormError(null);
                    }}
                    className="rounded-xl border border-slate-300 px-4 py-2 text-sm text-slate-600 hover:border-slate-400"
                  >
                    Back to slots
                  </button>
                </div>
              </form>
            </div>
          )}

          {(stage === "match" || stage === "book") && specialty && (
            <>
              {stage === "book" && booking && (
                <div
                  data-testid="booking-summary"
                  className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-4"
                >
                  <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                    Booking confirmed
                  </p>
                  <p className="mt-1 text-lg font-semibold">{booking.doctorName}</p>
                  <p className="text-sm text-slate-700">
                    {booking.specialty} · {booking.day} at {booking.time}
                  </p>
                  <dl className="mt-2 space-y-0.5 text-sm text-slate-700">
                    <div className="flex gap-1">
                      <dt className="font-medium">Patient:</dt>
                      <dd>{booking.patientName}</dd>
                    </div>
                    <div className="flex gap-1">
                      <dt className="font-medium">Reason:</dt>
                      <dd>{booking.reason}</dd>
                    </div>
                    <div className="flex gap-1">
                      <dt className="font-medium">Reference:</dt>
                      <dd>{booking.id}</dd>
                    </div>
                  </dl>
                  <p className="mt-2 text-xs text-slate-500">
                    The slot below is now marked taken for this session. Pick another open slot to
                    book again, or describe a new need in the chat.
                  </p>
                </div>
              )}

              <div>
                <h2 data-testid="matched-specialty" className="text-sm font-semibold text-slate-700">
                  {specialty} — {openCount} open slot{openCount === 1 ? "" : "s"}
                </h2>
                <div data-testid="doctor-list" className="mt-2 space-y-3">
                  {doctors.map((d) => (
                    <div
                      key={d.id}
                      data-testid={`doctor-${d.id}`}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white ${d.color}`}
                        >
                          {d.initials}
                        </span>
                        <div>
                          <p className="font-medium">{d.name}</p>
                          <p className="text-xs text-slate-500">{d.specialty}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {d.slots.map((s) => {
                          const isBooked = bookedIds.includes(s.id);
                          return (
                            <button
                              key={s.id}
                              type="button"
                              data-testid={`slot-${s.id}`}
                              disabled={isBooked}
                              onClick={() => selectSlot(d, s)}
                              className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                                isBooked
                                  ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through"
                                  : "border-teal-300 bg-teal-50 text-teal-800 hover:border-teal-500 hover:bg-teal-100"
                              }`}
                            >
                              {s.day} · {s.time}
                              {isBooked ? " · Booked" : ""}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
