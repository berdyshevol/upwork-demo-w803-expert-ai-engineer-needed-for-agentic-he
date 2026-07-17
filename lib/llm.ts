import { generateText } from "ai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { CLARIFYING, SPECIALTIES, agentReply, keywordClassify } from "./classify";
import type { ByokConfig, Specialty } from "./types";

export interface AgentResult {
  specialty: Specialty;
  reply: string;
  source: "ai" | "fallback";
}

export function isValidByok(value: unknown): value is ByokConfig {
  if (!value || typeof value !== "object") return false;
  const c = value as Record<string, unknown>;
  return (
    typeof c.provider === "string" &&
    c.provider.length > 0 &&
    typeof c.apiKey === "string" &&
    c.apiKey.length > 0 &&
    typeof c.model === "string"
  );
}

// The key always belongs to the visitor (BYOK): it arrives with the request and
// is never read from the environment, logged, or persisted.
export function getModel(cfg: ByokConfig) {
  switch (cfg.provider) {
    case "anthropic":
      // This header enables direct browser->Anthropic calls; harmless when proxied.
      return createAnthropic({
        apiKey: cfg.apiKey,
        headers: { "anthropic-dangerous-direct-browser-access": "true" },
      })(cfg.model);
    case "openai":
      return createOpenAI({ apiKey: cfg.apiKey })(cfg.model);
    case "google":
      return createGoogleGenerativeAI({ apiKey: cfg.apiKey })(cfg.model);
    default:
      return null;
  }
}

const SYSTEM_PROMPT = `You are the intake agent of a clinic booking assistant.
Classify the patient's message into exactly one specialty from this list:
${SPECIALTIES.join(", ")}.
Respond with ONLY minified JSON, no prose and no code fences:
{"specialty":"<one of the list>","reply":"<one warm sentence acknowledging the concern followed by one short clarifying question>"}`;

/**
 * Returns an AI classification, the canned mock path for tests, or null when
 * the caller should use the keyword fallback (no key, unknown provider, or any
 * provider error — FR8).
 */
export async function classifyWithAgent(byok: unknown, message: string): Promise<AgentResult | null> {
  if (!isValidByok(byok)) return null;

  if (byok.provider === "mock") {
    // Deterministic canned response for behavioral tests; never touches the network.
    const specialty = keywordClassify(message);
    return { specialty, reply: agentReply(specialty), source: "ai" };
  }

  const model = getModel(byok);
  if (!model) return null;

  try {
    const { text } = await generateText({
      model,
      system: SYSTEM_PROMPT,
      prompt: message,
      abortSignal: AbortSignal.timeout(12_000),
    });
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    const parsed = JSON.parse(text.slice(start, end + 1)) as { specialty?: string; reply?: string };
    const specialty = SPECIALTIES.find((s) => s === parsed.specialty);
    if (!specialty) return null;
    const reply =
      typeof parsed.reply === "string" && parsed.reply.trim().length > 0
        ? parsed.reply.trim()
        : `That sounds like a ${specialty} concern. ${CLARIFYING[specialty]}`;
    return { specialty, reply, source: "ai" };
  } catch {
    return null;
  }
}
