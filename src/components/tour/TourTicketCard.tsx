import React from "react";
import type { TourRegistration } from "@/types/tour";
import { getTourSettings } from "@/lib/tourService";

interface TourTicketCardProps {
  registration: TourRegistration;
  id?: string;
  className?: string;
}

export default function TourTicketCard({
  registration,
  id = "printable-ticket-content",
  className = "",
}: TourTicketCardProps) {
  const settings = getTourSettings();
  const isFree =
    registration.paidAmount === 0 ||
    registration.paymentStatus === "free_admission";
  const genderText = registration.branch === "boys" ? "ছেলে" : "মেয়ে";
  const isHeadBadge =
    registration.jerseySize === "Head Badge" ||
    (registration.branch === "girls" && registration.jerseySize === "N/A");
  const showJersey = !isHeadBadge && registration.jerseySize && registration.jerseySize !== "N/A";

  return (
    <div
      id={id}
      className={`relative w-full max-w-[850px] mx-auto bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-300 font-sans print:border-none print:shadow-none select-none text-slate-900 ${className}`}
      style={{ WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" }}
    >
      <div className="flex flex-col sm:flex-row w-full">
        {/* ================= LEFT MAIN TICKET (~72% width) ================= */}
        <div className="flex-1 flex flex-col justify-between bg-[#f8fbff] relative border-b sm:border-b-0 sm:border-r border-dashed border-slate-300">
          {/* Top Navy Blue Header */}
          <div className="bg-[#0f224a] text-white px-5 sm:px-6 py-3 flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-white p-0.5 shrink-0 flex items-center justify-center shadow-md">
              <img
                src="/site-logo.png"
                alt="Logo"
                className="w-full h-full object-contain rounded-full"
                crossOrigin="anonymous"
              />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl md:text-2xl font-black tracking-wide text-white font-display">
                আননূর তাহফিজুল কুরআন মাদরাসা
              </h2>
            </div>
          </div>

          {/* Ticket Body with faint watermarks */}
          <div className="p-5 sm:p-6 relative overflow-hidden flex-1 flex flex-col justify-between min-h-[220px]">
            {/* Background Watermark SVG (Bus on left, Ferris Wheel on right) */}
            <div className="absolute inset-0 pointer-events-none opacity-[0.06] flex items-center justify-between px-4 overflow-hidden">
              {/* Bus Silhouette */}
              <svg
                className="w-48 h-36 -ml-4"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M4 16c0 .88.39 1.67 1 2.22V20c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h8v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1.78c.61-.55 1-1.34 1-2.22V6c0-3.5-3.58-4-8-4s-8 .5-8 4v10zm3.5 1c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm9 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm1.5-6H6V6h12v5z" />
              </svg>
              {/* Ferris Wheel Outline */}
              <svg
                className="w-52 h-52 -mr-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
              >
                <circle cx="12" cy="12" r="9" />
                <circle cx="12" cy="12" r="2" />
                <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M5.6 18.4L18.4 5.6M8 21l4-9 4 9" />
              </svg>
            </div>

            {/* Title & Key Tour Info */}
            <div className="relative z-10 text-center sm:text-left space-y-1">
              <h1 className="text-2xl sm:text-3xl font-black text-[#ea580c] tracking-tight">
                {settings.tourTitle || "বার্ষিক শিক্ষা সফর – ২০২৬"}
              </h1>
              <div className="pt-1 space-y-0.5 text-xs sm:text-sm font-bold text-[#0f224a]">
                <p>গন্তব্য: {settings.destination || "নন্দন পার্ক, সাভার, ঢাকা"}</p>
                <p>তারিখ: {settings.tourDate || "২৮ ডিসেম্বর ২০২৬ (সোমবার)"}</p>
                <p>ছাড়ার সময়: {settings.departureTime || "সকাল ৮:০০টা"} (মাদরাসার গেইট থেকে)</p>
              </div>
            </div>

            {/* Filled Passenger Underlined Form Fields */}
            <div className="relative z-10 pt-4 space-y-2 text-xs sm:text-sm">
              {/* Line 1: Passenger Name */}
              <div className="flex items-baseline gap-2">
                <span className="font-bold text-[#0f224a] whitespace-nowrap">
                  যাত্রীর নাম:
                </span>
                <span className="flex-1 font-bold text-slate-900 border-b border-dotted border-slate-700 pb-0.5 px-2 text-sm sm:text-base">
                  {registration.studentNameBn}
                </span>
              </div>

              {/* Line 2: ID & Gender */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-4">
                <div className="flex items-baseline gap-2">
                  <span className="font-bold text-[#0f224a] whitespace-nowrap">
                    আইডি নং:
                  </span>
                  <span className="flex-1 font-bold font-mono text-slate-900 border-b border-dotted border-slate-700 pb-0.5 px-2">
                    {registration.studentId}
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-bold text-[#0f224a] whitespace-nowrap">
                    ছেলে / মেয়ে:
                  </span>
                  <span className="flex-1 font-bold text-slate-900 border-b border-dotted border-slate-700 pb-0.5 px-2">
                    {genderText}
                  </span>
                </div>
              </div>

              {/* Line 3: Bus & Seat */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-4">
                <div className="flex items-baseline gap-2">
                  <span className="font-bold text-[#0f224a] whitespace-nowrap">
                    বাস নং:
                  </span>
                  <span className="flex-1 font-bold text-slate-900 border-b border-dotted border-slate-700 pb-0.5 px-2 truncate">
                    {registration.busName}
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-bold text-[#0f224a] whitespace-nowrap">
                    সিট নং:
                  </span>
                  <span className="flex-1 font-black font-mono text-blue-700 border-b border-dotted border-slate-700 pb-0.5 px-2 text-base">
                    {registration.seatNumber}
                  </span>
                </div>
              </div>

              {/* Line 4: Grade, Jersey, Ticket No (Compact helpful info) */}
              <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
                <span>
                  {registration.isGuest ||
                  registration.bookingType === "guardian" ||
                  registration.bookingType === "teacher"
                    ? "ধরন"
                    : "শ্রেণি"}:{" "}
                  <strong className="text-slate-800">{registration.classGrade}</strong>
                </span>
                {showJersey ? (
                  <span>
                    টি-শার্ট সাইজ: <strong className="text-amber-800">{registration.jerseySize}</strong>
                  </span>
                ) : isHeadBadge ? (
                  <span>
                    মাথার ব্যাজ: <strong className="text-rose-700">১টি</strong>
                  </span>
                ) : null}
                <span>
                  টিকেট কোড: <strong className="font-mono text-slate-700">{registration.ticketNumber}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Navy Blue Footer */}
          <div className="bg-[#0f224a] text-white px-5 sm:px-6 py-2.5 flex flex-col sm:flex-row items-center justify-between text-[10px] sm:text-[11px] font-medium gap-1">
            <span>মেইন রোড, কলেজ রোড মোড়, কাপাসিয়া বাজার, গাজীপুর</span>
            <span className="font-mono tracking-wider">01820811511, 01581818368</span>
          </div>
        </div>

        {/* ================= RIGHT COUNTERFOIL STUB (~28% width) ================= */}
        <div className="w-full sm:w-[260px] bg-[#0f224a] text-white p-5 flex flex-col items-center justify-between text-center relative shrink-0">
          {/* Perforated Cutout Notches (Desktop only) */}
          <div className="hidden sm:block absolute -left-3 top-6 w-6 h-6 rounded-full bg-slate-900 print:bg-white border border-slate-700 print:border-slate-300" />
          <div className="hidden sm:block absolute -left-3 bottom-6 w-6 h-6 rounded-full bg-slate-900 print:bg-white border border-slate-700 print:border-slate-300" />

          {/* Top Orange Pill: বাস টিকেট */}
          <div className="bg-[#ea580c] text-white px-6 py-1 rounded-full font-black text-sm tracking-wide shadow-md">
            বাস টিকেট
          </div>

          {/* Middle: Madrasa circular logo + Tour Details */}
          <div className="my-3 space-y-1.5 flex flex-col items-center w-full">
            <div className="w-14 h-14 rounded-full bg-white p-1 flex items-center justify-center shadow-lg border-2 border-white">
              <img
                src="/site-logo.png"
                alt="Logo"
                className="w-full h-full object-contain rounded-full"
                crossOrigin="anonymous"
              />
            </div>
            <h3 className="text-sm font-black text-[#ea580c] pt-1">
              শিক্ষা সফর ২০২৬
            </h3>
            <h4 className="text-xs font-bold text-white">
              নন্দন পার্ক, সাভার
            </h4>
            <p className="text-[10px] text-slate-300">
              {settings.tourDate} | {settings.departureTime}
            </p>

            <div className="w-full border-t border-white/20 my-2 pt-2 text-left space-y-1 text-xs">
              <p className="truncate">
                <span className="text-slate-300">নাম:</span>{" "}
                <strong className="text-amber-300">{registration.studentNameBn}</strong>
              </p>
              <p>
                <span className="text-slate-300">আইডি:</span>{" "}
                <strong className="font-mono text-white">{registration.studentId}</strong>
              </p>
              <div className="flex items-center justify-between text-[11px] pt-0.5">
                <span className="text-slate-300 truncate max-w-[120px]">
                  {registration.busName}
                </span>
                <span>
                  সিট: <strong className="font-mono text-amber-300 bg-white/20 px-1.5 py-0.5 rounded text-xs">{registration.seatNumber}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Orange Pill: Fee */}
          <div className="bg-[#ea580c] text-white px-3 py-1.5 rounded-full font-black text-[11px] whitespace-nowrap tracking-wide shadow-md w-full">
            {registration.isGuest
              ? "ফি: ফ্রি (অতিথি)"
              : isFree
              ? "ফি: ফ্রি (ভর্তি অফার)"
              : registration.bookingType === "teacher"
              ? "ফি: ৭০০৳ (ওস্তাদ)"
              : "ফি: ১৫০০৳"}
          </div>
        </div>
      </div>
    </div>
  );
}
