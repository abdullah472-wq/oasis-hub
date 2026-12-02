import { supabase, logAdminActivity } from "@/lib/supabase/client";
import type {
  TourBus,
  TourSeat,
  TourRegistration,
  TourSettings,
  TourBranch,
  JerseySize,
  TourPaymentStatus,
} from "@/types/tour";

const STORAGE_KEY_BUSES = "annoor_tour_buses_v1";
const STORAGE_KEY_REGISTRATIONS = "annoor_tour_registrations_v1";
const STORAGE_KEY_SETTINGS = "annoor_tour_settings_v1";

export const DEFAULT_TOUR_SETTINGS: TourSettings = {
  isBookingOpen: true,
  tourTitle: "বার্ষিক শিক্ষা সফর – ২০২৬",
  destination: "নন্দন পার্ক, সাভার, ঢাকা",
  tourDate: "২৮ ডিসেম্বর ২০২৬, সোমবার",
  tourStartIso: "2026-12-28T08:00",
  departureTime: "সকাল ০৮:০০ টা",
  departureLocation: "আননূর তাহফিজুল কুরআন মাদ্রাসা প্রধান ক্যাম্পাস",
  regularFee: 1500,
  freeAdmissionDeadline: "২৮ ডিসেম্বর ২০২৬",
  emergencyHotlines: ["01820811511", "01581818368", "01312200043"],
};

export const INITIAL_BUSES: TourBus[] = [
  {
    id: "bus-boys-01",
    name: "বাস নং ০১ (ছাত্র শাখা - Boys Bus)",
    branch: "boys",
    totalSeats: 40,
    driverName: "মোঃ রফিকুল ইসলাম",
    driverPhone: "01820811511",
    busNumberPlate: "ঢাকা মেট্রো-ব ১১-২২৩৩",
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: "bus-girls-01",
    name: "বাস নং ০২ (ছাত্রী শাখা - Girls Bus)",
    branch: "girls",
    totalSeats: 40,
    driverName: "মোঃ আনিসুর রহমান",
    driverPhone: "01581818368",
    busNumberPlate: "ঢাকা মেট্রো-ব ৪৪-৫৫৬৬",
    isActive: true,
    createdAt: new Date().toISOString(),
  },
];

// Seed initial registrations if needed for realistic testing/preview
export const INITIAL_REGISTRATIONS: TourRegistration[] = [];

// =================== BUS MANAGEMENT ===================

export function getTourBuses(): TourBus[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_BUSES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_BUSES, JSON.stringify(INITIAL_BUSES));
      return INITIAL_BUSES;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_BUSES;
  } catch {
    return INITIAL_BUSES;
  }
}

export function saveTourBusesToCache(buses: TourBus[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_BUSES, JSON.stringify(buses));
    window.dispatchEvent(new CustomEvent("tour_buses_updated", { detail: buses }));
  } catch (err) {
    console.warn("Failed to write tour buses to cache:", err);
  }
}

export async function addTourBus(
  busData: Omit<TourBus, "id" | "createdAt" | "isActive"> & { totalSeats?: number }
): Promise<TourBus> {
  const current = getTourBuses();
  const branchCount = current.filter((b) => b.branch === busData.branch).length + 1;
  const branchLabel = busData.branch === "boys" ? "ছাত্র শাখা" : "ছাত্রী শাখা";
  const busNumberEn = branchCount < 10 ? `0${branchCount}` : `${branchCount}`;

  const newBus: TourBus = {
    id: `bus-${busData.branch}-${Date.now()}`,
    name: busData.name?.trim() || `বাস নং ${busNumberEn} (${branchLabel})`,
    branch: busData.branch,
    totalSeats: busData.totalSeats || 40,
    driverName: busData.driverName?.trim() || undefined,
    driverPhone: busData.driverPhone?.trim() || undefined,
    busNumberPlate: busData.busNumberPlate?.trim() || undefined,
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  const updated = [...current, newBus];
  saveTourBusesToCache(updated);

  // Try background Supabase sync if table exists
  try {
    await supabase.from("tour_buses").insert([newBus]);
  } catch (err) {
    console.warn("Supabase tour_buses sync error, preserved in local cache:", err);
  }

  void logAdminActivity("CREATE", "events", `New tour bus created: ${newBus.name}`);
  return newBus;
}

export async function deleteTourBus(busId: string): Promise<boolean> {
  const current = getTourBuses();
  const target = current.find((b) => b.id === busId);
  if (!target) return false;

  const updated = current.filter((b) => b.id !== busId);
  saveTourBusesToCache(updated);

  try {
    await supabase.from("tour_buses").delete().eq("id", busId);
  } catch (err) {
    console.warn("Supabase delete tour_buses error:", err);
  }

  void logAdminActivity("DELETE", "events", `Tour bus deleted: ${target.name}`);
  return true;
}

// =================== SEAT MATRIX GENERATOR ===================

/**
 * Generates an interactive 40-seat 2x2 bus layout with rows A through J.
 * Front rows A1 and A2 are optionally reserved for Ostaad / Staff.
 */
export function generateBusSeatMatrix(busId: string): TourSeat[] {
  const registrations = getTourRegistrations().filter((r) => r.busId === busId);
  const bookedSeatMap = new Map<string, TourRegistration>();
  for (const reg of registrations) {
    bookedSeatMap.set(reg.seatNumber.toUpperCase(), reg);
  }

  const rows = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
  const seats: TourSeat[] = [];

  for (const row of rows) {
    const isRowA = row === "A";

    // 1: Window Left
    const s1 = `${row}1`;
    const reg1 = bookedSeatMap.get(s1);
    seats.push({
      seatNumber: s1,
      row,
      position: "window_left",
      isBooked: Boolean(reg1),
      isReservedForStaff: isRowA,
      bookedByStudentId: reg1?.studentId,
      bookedByStudentName: reg1?.studentNameBn,
    });

    // 2: Aisle Left
    const s2 = `${row}2`;
    const reg2 = bookedSeatMap.get(s2);
    seats.push({
      seatNumber: s2,
      row,
      position: "aisle_left",
      isBooked: Boolean(reg2),
      isReservedForStaff: isRowA,
      bookedByStudentId: reg2?.studentId,
      bookedByStudentName: reg2?.studentNameBn,
    });

    // 3: Aisle Right
    const s3 = `${row}3`;
    const reg3 = bookedSeatMap.get(s3);
    seats.push({
      seatNumber: s3,
      row,
      position: "aisle_right",
      isBooked: Boolean(reg3),
      isReservedForStaff: false,
      bookedByStudentId: reg3?.studentId,
      bookedByStudentName: reg3?.studentNameBn,
    });

    // 4: Window Right
    const s4 = `${row}4`;
    const reg4 = bookedSeatMap.get(s4);
    seats.push({
      seatNumber: s4,
      row,
      position: "window_right",
      isBooked: Boolean(reg4),
      isReservedForStaff: false,
      bookedByStudentId: reg4?.studentId,
      bookedByStudentName: reg4?.studentNameBn,
    });
  }

  return seats;
}

// =================== REGISTRATIONS MANAGEMENT ===================

export function getTourRegistrations(): TourRegistration[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_REGISTRATIONS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_REGISTRATIONS, JSON.stringify(INITIAL_REGISTRATIONS));
      return INITIAL_REGISTRATIONS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_REGISTRATIONS;
  } catch {
    return INITIAL_REGISTRATIONS;
  }
}

export function saveTourRegistrationsToCache(items: TourRegistration[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_REGISTRATIONS, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent("tour_registrations_updated", { detail: items }));
  } catch (err) {
    console.warn("Failed to write tour registrations to cache:", err);
  }
}

export interface RegisterForTourInput {
  studentId?: string; // Mandatory for students; optional for guests
  isGuest?: boolean;
  guestRelation?: string;
  studentNameBn: string;
  studentNameEn?: string;
  branch: TourBranch; // "boys" | "girls"
  classGrade: string;
  guardianName?: string;
  guardianPhone: string;
  busId: string;
  seatNumber: string; // e.g., "B3"
  jerseySize?: JerseySize;
  paymentMethod?: "cash_office" | "bkash" | "free_offer";
  transactionId?: string;
  notes?: string;
}

/**
 * Registers a student or guest for the tour.
 * Validates mandatory student ID (for students), seat availability, and creates a boarding pass ticket.
 */
export async function registerStudentForTour(
  input: RegisterForTourInput
): Promise<{ success: boolean; registration?: TourRegistration; error?: string }> {
  const isGuest = Boolean(input.isGuest);
  const current = getTourRegistrations();

  let studentId = (input.studentId || "").trim();
  if (!isGuest && !studentId) {
    return {
      success: false,
      error: "শিক্ষার্থী আইডি (Student ID) প্রদান করা বাধ্যতামূলক। নতুন শিক্ষার্থী হলে প্রথমে ২০২৭ শিক্ষাবর্ষে ভর্তি সম্পন্ন করুন।",
    };
  }

  if (isGuest && !studentId) {
    const guestCount = current.filter((r) => r.isGuest).length + 1;
    studentId = `G-${guestCount < 10 ? `0${guestCount}` : guestCount}`;
  }

  // Check if this student ID has already registered (for non-guests)
  if (!isGuest) {
    const alreadyRegistered = current.find(
      (r) => !r.isGuest && r.studentId.toLowerCase() === studentId.toLowerCase()
    );
    if (alreadyRegistered) {
      return {
        success: false,
        error: `এই শিক্ষার্থী আইডি (${studentId})-এর অধীনে ইতিমধ্যে সিট ${alreadyRegistered.seatNumber} বুক করা রয়েছে।`,
      };
    }
  }

  // Validate bus and seat
  const seatUpper = input.seatNumber.trim().toUpperCase();
  const seatTaken = current.find(
    (r) => r.busId === input.busId && r.seatNumber.toUpperCase() === seatUpper
  );
  if (seatTaken) {
    return {
      success: false,
      error: `সিট ${seatUpper} ইতিমধ্যে অন্য যাত্রী বুক করে ফেলেছেন। অনুগ্রহ করে অন্য কোনো খালি সিট বেছে নিন।`,
    };
  }

  const buses = getTourBuses();
  const targetBus = buses.find((b) => b.id === input.busId);
  const busName = targetBus ? targetBus.name : "ট্যুর বাস";

  // Generate ticket number e.g. AN-TRIP26-101
  const ticketSequence = 100 + current.length + 1;
  const ticketNumber = `AN-TRIP26-${ticketSequence}`;

  // Determine payment status: guests cannot use free_offer
  const isFreeOffer = !isGuest && input.paymentMethod === "free_offer";
  const paymentStatus: TourPaymentStatus = isFreeOffer ? "free_admission" : "pending";
  const paidAmount = 0;

  // Girls branch has no jersey size
  const resolvedJerseySize: JerseySize =
    input.branch === "girls" ? "N/A" : input.jerseySize || "22";

  const newRegistration: TourRegistration = {
    id: `tour-reg-${Date.now()}`,
    ticketNumber,
    studentId,
    isGuest,
    guestRelation: input.guestRelation?.trim() || undefined,
    studentNameBn: input.studentNameBn.trim(),
    studentNameEn: input.studentNameEn?.trim() || undefined,
    branch: input.branch,
    classGrade: isGuest
      ? input.guestRelation?.trim() || "অতিথি (Guest)"
      : input.classGrade.trim(),
    guardianName: input.guardianName?.trim() || undefined,
    guardianPhone: input.guardianPhone.trim(),
    busId: input.busId,
    busName,
    seatNumber: seatUpper,
    jerseySize: resolvedJerseySize,
    paymentStatus,
    paymentMethod: isGuest && input.paymentMethod === "free_offer"
      ? "cash_office"
      : input.paymentMethod || "cash_office",
    paidAmount,
    transactionId: input.transactionId?.trim() || undefined,
    registeredAt: new Date().toISOString(),
    notes: input.notes?.trim() || undefined,
  };

  const updated = [newRegistration, ...current];
  saveTourRegistrationsToCache(updated);

  // Background Supabase Sync
  try {
    await supabase.from("tour_registrations").insert([
      {
        id: newRegistration.id,
        ticket_number: newRegistration.ticketNumber,
        student_id: newRegistration.studentId,
        student_name_bn: newRegistration.studentNameBn,
        student_name_en: newRegistration.studentNameEn,
        branch: newRegistration.branch,
        class_grade: newRegistration.classGrade,
        guardian_name: newRegistration.guardianName,
        guardian_phone: newRegistration.guardianPhone,
        bus_id: newRegistration.busId,
        bus_name: newRegistration.busName,
        seat_number: newRegistration.seatNumber,
        jersey_size: newRegistration.jerseySize,
        payment_status: newRegistration.paymentStatus,
        payment_method: newRegistration.paymentMethod,
        paid_amount: newRegistration.paidAmount,
        transaction_id: newRegistration.transactionId,
        registered_at: newRegistration.registeredAt,
        notes: newRegistration.notes,
      },
    ]);
  } catch (err) {
    console.warn("Supabase tour_registrations sync error, preserved in cache:", err);
  }

  void logAdminActivity(
    "CREATE",
    "events",
    `Tour booking: ${newRegistration.studentNameBn} (ID: ${studentId}) Seat: ${seatUpper} (${busName})`
  );

  return { success: true, registration: newRegistration };
}

export async function updateRegistrationStatus(
  id: string,
  paymentStatus: TourPaymentStatus,
  paidAmount?: number
): Promise<void> {
  const current = getTourRegistrations();
  const updated = current.map((r) => {
    if (r.id === id) {
      return {
        ...r,
        paymentStatus,
        paidAmount: paidAmount !== undefined ? paidAmount : paymentStatus === "paid" ? 1500 : r.paidAmount,
      };
    }
    return r;
  });

  saveTourRegistrationsToCache(updated);

  try {
    await supabase
      .from("tour_registrations")
      .update({ payment_status: paymentStatus, paid_amount: paidAmount })
      .eq("id", id);
  } catch (err) {
    console.warn("Supabase update tour registration status error:", err);
  }

  void logAdminActivity("UPDATE", "events", `Tour registration ${id} marked as ${paymentStatus}`);
}

export async function deleteTourRegistration(id: string): Promise<boolean> {
  const current = getTourRegistrations();
  const target = current.find((r) => r.id === id);
  if (!target) return false;

  const updated = current.filter((r) => r.id !== id);
  saveTourRegistrationsToCache(updated);

  try {
    await supabase.from("tour_registrations").delete().eq("id", id);
  } catch (err) {
    console.warn("Supabase delete tour registration error:", err);
  }

  void logAdminActivity(
    "DELETE",
    "events",
    `Cancelled tour seat ${target.seatNumber} for ${target.studentNameBn}`
  );
  return true;
}

// =================== KPI & JERSEY STATS ===================

export interface TourStats {
  totalRegistrations: number;
  totalPaidCount: number;
  totalPendingCount: number;
  totalFreeAdmissionCount: number;
  totalGuestCount: number;
  totalAmountCollected: number;
  boysCount: number;
  girlsCount: number;
  jerseyBreakdown: Record<"20" | "22" | "24" | "26", number>;
}

export function calculateTourStats(registrations?: TourRegistration[]): TourStats {
  const list = registrations || getTourRegistrations();

  const jerseyMap: Record<"20" | "22" | "24" | "26", number> = {
    "20": 0,
    "22": 0,
    "24": 0,
    "26": 0,
  };

  let totalPaid = 0;
  let totalPending = 0;
  let totalFree = 0;
  let totalGuests = 0;
  let totalAmount = 0;
  let boys = 0;
  let girls = 0;

  for (const item of list) {
    if (
      item.branch === "boys" &&
      item.jerseySize &&
      item.jerseySize in jerseyMap
    ) {
      jerseyMap[item.jerseySize as "20" | "22" | "24" | "26"]++;
    }

    if (item.isGuest) totalGuests++;
    if (item.branch === "boys") boys++;
    else if (item.branch === "girls") girls++;

    if (item.paymentStatus === "paid") {
      totalPaid++;
      totalAmount += item.paidAmount || 1500;
    } else if (item.paymentStatus === "free_admission") {
      totalFree++;
    } else {
      totalPending++;
    }
  }

  return {
    totalRegistrations: list.length,
    totalPaidCount: totalPaid,
    totalPendingCount: totalPending,
    totalFreeAdmissionCount: totalFree,
    totalGuestCount: totalGuests,
    totalAmountCollected: totalAmount,
    boysCount: boys,
    girlsCount: girls,
    jerseyBreakdown: jerseyMap,
  };
}

// =================== SETTINGS MANAGEMENT ===================

export function getTourSettings(): TourSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (!raw) return DEFAULT_TOUR_SETTINGS;
    return { ...DEFAULT_TOUR_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_TOUR_SETTINGS;
  }
}

export function saveTourSettings(settings: Partial<TourSettings>): TourSettings {
  const current = getTourSettings();
  const updated = { ...current, ...settings };
  try {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent("tour_settings_updated", { detail: updated }));
  } catch (err) {
    console.warn("Failed to save tour settings:", err);
  }
  return updated;
}
