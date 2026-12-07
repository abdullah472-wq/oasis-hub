export type TourBranch = "boys" | "girls";
export type TourBookingType = "student" | "guardian" | "teacher" | "guest";

export const BOYS_JERSEY_SIZES = ["20", "22", "24", "26"] as const;
export type BoysJerseySize = (typeof BOYS_JERSEY_SIZES)[number];
export type JerseySize = BoysJerseySize | "Head Badge" | "N/A" | "S" | "M" | "L" | "XL" | "XXL";

export type TourPaymentStatus = "paid" | "pending" | "free_admission";

export interface TourBus {
  id: string;
  name: string; // e.g., "বাস নং ০১ (ছাত্র শাখা)"
  branch: TourBranch;
  totalSeats: number; // default 40
  driverName?: string;
  driverPhone?: string;
  busNumberPlate?: string;
  isActive: boolean;
  createdAt: string;
}

export interface TourSeat {
  seatNumber: string; // e.g., "A1", "A2", "B1", "B2"
  row: string; // "A", "B", "C", ...
  position: "window_left" | "aisle_left" | "aisle_right" | "window_right" | "back_row";
  isBooked: boolean;
  isReservedForStaff?: boolean;
  bookedByStudentId?: string;
  bookedByStudentName?: string;
}

export interface TourRegistration {
  id: string;
  ticketNumber: string; // e.g. "AN-TOUR26-001"
  studentId: string; // Mandatory for students; auto-assigned e.g. "G-01" for guests, "GD-01" for guardians
  bookingType?: TourBookingType; // "student" | "guardian" | "guest"
  isGuest?: boolean;
  guestRelation?: string;
  studentNameBn: string;
  studentNameEn?: string;
  branch: TourBranch; // "boys" | "girls"
  classGrade: string; // e.g., "হিফজুল কুরআন", "৩য় শ্রেণি", or "অতিথি (Guest)"
  guardianName?: string;
  guardianPhone: string;
  busId: string;
  busName: string;
  seatNumber: string; // e.g., "B3"
  jerseySize: JerseySize; // 20, 22, 24, 26 for boys; "N/A" for girls
  paymentStatus: TourPaymentStatus; // "paid" | "pending" | "free_admission"
  paymentMethod?: string; // "cash_office" | "bkash" | "free_offer"
  paidAmount: number; // e.g. 1500 or 0
  transactionId?: string;
  registeredAt: string;
  notes?: string;
}

export interface TourSettings {
  isBookingOpen: boolean;
  tourTitle: string;
  destination: string;
  tourDate: string; // "২৮ ডিসেম্বর ২০২৬, সোমবার"
  tourStartIso?: string; // ISO local datetime for countdown e.g. "2026-12-28T08:00"
  departureTime: string; // "সকাল ০৮:০০ টা"
  departureLocation: string; // "মাদরাসা প্রধান ক্যাম্পাস ভবন"
  regularFee: number; // 1500
  freeAdmissionDeadline: string; // "২৮ ডিসেম্বর ২০২৬"
  emergencyHotlines: string[];
}

export const TOUR_CLASS_OPTIONS = [
  "প্লে (Play)",
  "নার্সারি (Nursery)",
  "১ম শ্রেণি (Class 1)",
  "২য় শ্রেণি (Class 2)",
  "৩য় শ্রেণি (Class 3)",
  "৪র্থ শ্রেণি (Class 4)",
  "৫ম শ্রেণি (Class 5)",
  "৬ষ্ঠ শ্রেণি (Class 6)",
  "৭ম শ্রেণি (Class 7)",
  "৮ম শ্রেণি (Class 8)",
  "৯ম শ্রেণি (Class 9)",
  "১০ম শ্রেণি (Class 10)",
  "নূরানী বিভাগ (Noorani)",
  "নাজেরা বিভাগ (Nazera)",
  "হিফজুল কুরআন বিভাগ (Hifz)",
] as const;

export type TourClassGrade = typeof TOUR_CLASS_OPTIONS[number];
