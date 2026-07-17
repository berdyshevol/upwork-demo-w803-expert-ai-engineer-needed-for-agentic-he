export type Specialty =
  | "Dermatology"
  | "Cardiology"
  | "Neurology"
  | "Orthopedics"
  | "General Practice";

export interface Doctor {
  id: string;
  name: string;
  specialty: Specialty;
  initials: string;
  color: string;
}

export interface Slot {
  id: string;
  doctorId: string;
  day: string;
  time: string;
}

export interface DoctorWithSlots extends Doctor {
  slots: Slot[];
}

export interface ByokConfig {
  provider: string;
  apiKey: string;
  model: string;
}

export interface Booking {
  id: string;
  doctorName: string;
  specialty: Specialty;
  day: string;
  time: string;
  patientName: string;
  reason: string;
}

export interface AgentResponse {
  specialty: Specialty;
  reply: string;
  source: "ai" | "fallback";
  doctors: DoctorWithSlots[];
}
