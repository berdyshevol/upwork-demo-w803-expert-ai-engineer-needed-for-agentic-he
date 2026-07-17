import type { Doctor, DoctorWithSlots, Slot, Specialty } from "./types";

export const DOCTORS: Doctor[] = [
  { id: "lee", name: "Dr. Marcus Lee", specialty: "Dermatology", initials: "ML", color: "bg-teal-600" },
  { id: "nair", name: "Dr. Priya Nair", specialty: "Dermatology", initials: "PN", color: "bg-violet-600" },
  { id: "okafor", name: "Dr. Amara Okafor", specialty: "Cardiology", initials: "AO", color: "bg-rose-600" },
  { id: "silva", name: "Dr. Rafael Silva", specialty: "Cardiology", initials: "RS", color: "bg-indigo-600" },
  { id: "chen", name: "Dr. Wei Chen", specialty: "Neurology", initials: "WC", color: "bg-emerald-600" },
  { id: "petrov", name: "Dr. Ivan Petrov", specialty: "Orthopedics", initials: "IP", color: "bg-sky-600" },
  { id: "brooks", name: "Dr. Hannah Brooks", specialty: "General Practice", initials: "HB", color: "bg-amber-600" },
];

export const SLOTS: Slot[] = [
  { id: "lee-thu-1400", doctorId: "lee", day: "Thu", time: "2:00 PM" },
  { id: "lee-fri-1030", doctorId: "lee", day: "Fri", time: "10:30 AM" },
  { id: "nair-wed-0900", doctorId: "nair", day: "Wed", time: "9:00 AM" },
  { id: "nair-thu-1615", doctorId: "nair", day: "Thu", time: "4:15 PM" },
  { id: "okafor-mon-1100", doctorId: "okafor", day: "Mon", time: "11:00 AM" },
  { id: "okafor-tue-1530", doctorId: "okafor", day: "Tue", time: "3:30 PM" },
  { id: "silva-wed-1345", doctorId: "silva", day: "Wed", time: "1:45 PM" },
  { id: "chen-mon-0930", doctorId: "chen", day: "Mon", time: "9:30 AM" },
  { id: "chen-fri-1500", doctorId: "chen", day: "Fri", time: "3:00 PM" },
  { id: "petrov-tue-1000", doctorId: "petrov", day: "Tue", time: "10:00 AM" },
  { id: "petrov-thu-0845", doctorId: "petrov", day: "Thu", time: "8:45 AM" },
  { id: "brooks-mon-0800", doctorId: "brooks", day: "Mon", time: "8:00 AM" },
  { id: "brooks-thu-1130", doctorId: "brooks", day: "Thu", time: "11:30 AM" },
];

export function getDoctorsWithSlots(specialty: Specialty): DoctorWithSlots[] {
  return DOCTORS.filter((d) => d.specialty === specialty).map((d) => ({
    ...d,
    slots: SLOTS.filter((s) => s.doctorId === d.id),
  }));
}

export function findSlot(slotId: string): { slot: Slot; doctor: Doctor } | null {
  const slot = SLOTS.find((s) => s.id === slotId);
  if (!slot) return null;
  const doctor = DOCTORS.find((d) => d.id === slot.doctorId);
  if (!doctor) return null;
  return { slot, doctor };
}
