export type TourBranch = "boys" | "girls";

export type JerseySize = "S" | "M" | "L" | "XL" | "XXL";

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
  studentId: string; // MANDATORY: Required to have registered / admitted student ID
  studentNameBn: string;
  studentNameEn?: string;
  branch: TourBranch; // "boys" | "girls"
  classGrade: string; // e.g., "হিফজুল কুরআন", "৩য় শ্রেণি"
  guardianName?: string;
  guardianPhone: string;
  busId: string;
  busName: string;
  seatNumber: string; // e.g., "B3"
  jerseySize: JerseySize; // S, M, L, XL, XXL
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
  tourDate: string; // "২০২৬-১২-২৮" (28 December 2026)
  departureTime: string; // "সকাল ০৮:০০ টা"
  departureLocation: string; // "মাদরাসা প্রধান ক্যাম্পাস ভবন"
  regularFee: number; // 1500
  freeAdmissionDeadline: string; // "২৮ ডিসেম্বর ২০২৬"
  emergencyHotlines: string[];
}
