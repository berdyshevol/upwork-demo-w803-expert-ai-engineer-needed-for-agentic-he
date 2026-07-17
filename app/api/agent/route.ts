import { NextResponse } from "next/server";
import { agentReply, keywordClassify } from "@/lib/classify";
import { getDoctorsWithSlots } from "@/lib/data";
import { classifyWithAgent, type AgentResult } from "@/lib/llm";

export async function POST(req: Request) {
  let body: { message?: unknown; byok?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) {
    return NextResponse.json({ error: "Describe your health need first." }, { status: 400 });
  }

  // FR2 with FR8: try the visitor's own AI key; any failure or missing key
  // drops to the deterministic keyword classifier so the flow never breaks.
  let result: AgentResult | null = null;
  try {
    result = await classifyWithAgent(body.byok, message);
  } catch {
    result = null;
  }
  if (!result) {
    const specialty = keywordClassify(message);
    result = { specialty, reply: agentReply(specialty), source: "fallback" };
  }

  return NextResponse.json({ ...result, doctors: getDoctorsWithSlots(result.specialty) });
}
