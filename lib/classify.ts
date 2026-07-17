import type { Specialty } from "./types";

export const SPECIALTIES: Specialty[] = [
  "Dermatology",
  "Cardiology",
  "Neurology",
  "Orthopedics",
  "General Practice",
];

// Order matters: earlier entries win when a message matches several lists.
const KEYWORDS: [Specialty, string[]][] = [
  ["Dermatology", ["rash", "skin", "itch", "acne", "mole", "eczema", "hives", "psoriasis", "dermat"]],
  ["Cardiology", ["chest", "heart", "palpitation", "breathless", "shortness of breath", "blood pressure", "cardio"]],
  ["Neurology", ["headache", "migraine", "numb", "tingling", "seizure", "dizzy", "memory", "neuro"]],
  ["Orthopedics", ["knee", "joint", "back pain", "shoulder", "sprain", "fracture", "ankle", "hip", "ortho"]],
];

export function keywordClassify(message: string): Specialty {
  const text = message.toLowerCase();
  for (const [specialty, words] of KEYWORDS) {
    if (words.some((w) => text.includes(w))) return specialty;
  }
  return "General Practice";
}

export const CLARIFYING: Record<Specialty, string> = {
  Dermatology: "How long have you had it, and is the area spreading or itchy?",
  Cardiology: "Does it come on with exertion and ease when you rest?",
  Neurology: "How often does it happen, and does anything seem to trigger it?",
  Orthopedics: "Did it start after an injury, and does movement make it worse?",
  "General Practice": "When did it start, and have you had a fever or other symptoms alongside it?",
};

export function agentReply(specialty: Specialty): string {
  return `That sounds like a ${specialty} concern. ${CLARIFYING[specialty]} Meanwhile, here are ${specialty} openings — pick any slot to start booking.`;
}
