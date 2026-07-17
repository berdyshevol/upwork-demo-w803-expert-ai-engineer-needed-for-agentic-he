import { NextResponse } from "next/server";
import { findSlot } from "@/lib/data";

export async function POST(req: Request) {
  let body: { slotId?: unknown; patientName?: unknown; reason?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const slotId = typeof body.slotId === "string" ? body.slotId : "";
  const patientName = typeof body.patientName === "string" ? body.patientName.trim() : "";
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";

  if (!patientName || !reason) {
    return NextResponse.json(
      { error: "Please enter your name and a short reason for the visit." },
      { status: 400 }
    );
  }

  const found = findSlot(slotId);
  if (!found) {
    return NextResponse.json(
      { error: "That slot is no longer available — pick another one." },
      { status: 404 }
    );
  }

  // Booking state is ephemeral by design (see PRD): the session marks the slot
  // taken client-side; a production system would write to an EHR/calendar here.
  const booking = {
    id: `APT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    doctorName: found.doctor.name,
    specialty: found.doctor.specialty,
    day: found.slot.day,
    time: found.slot.time,
    patientName,
    reason,
  };

  return NextResponse.json({ booking });
}
