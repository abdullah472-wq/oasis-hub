import React, { useState, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  Clock,
  MapPin,
  Bus,
  Utensils,
  Shirt,
  Ticket,
  Sparkles,
  Phone,
  CheckCircle2,
  AlertCircle,
  Download,
  Share2,
  Users,
  Compass,
  ArrowRight,
  ShieldCheck,
  Award,
  ChevronRight,
  Printer,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import TourTicketCard from "@/components/tour/TourTicketCard";
import { downloadTicketAsPDF, printTourTicketsPortrait } from "@/lib/ticketPdfService";
import {
  getTourBuses,
  getTourSettings,
  getTourRegistrations,
  generateBusSeatMatrix,
  registerStudentForTour,
  syncTourDataFromCloud,
  TourStats,
  calculateTourStats,
} from "@/lib/tourService";
import type {
  TourBus,
  TourSeat,
  TourRegistration,
  TourBranch,
  TourBookingType,
  JerseySize,
} from "@/types/tour";

export default function TourLanding() {
  const [settings, setSettings] = useState(() => getTourSettings());
  const [buses, setBuses] = useState<TourBus[]>([]);
  const [registrations, setRegistrations] = useState<TourRegistration[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<TourBranch>("boys");
  const [selectedBusId, setSelectedBusId] = useState<string>("");
  const [selectedSeat, setSelectedSeat] = useState<string>("");

  // Form inputs
  const [bookingType, setBookingType] = useState<TourBookingType>("student");
  const isGuest = bookingType === "guest";
  const isGuardian = bookingType === "guardian";
  const isTeacher = bookingType === "teacher";
  const [guestRelation, setGuestRelation] = useState("");
  const [studentId, setStudentId] = useState("");
  const [studentNameBn, setStudentNameBn] = useState("");
  const [classGrade, setClassGrade] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [jerseySize, setJerseySize] = useState<JerseySize>("22");
  const [paymentMethod, setPaymentMethod] = useState<"cash_office" | "bkash" | "free_offer">("cash_office");
  const [transactionId, setTransactionId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Success Ticket Modal
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [generatedTicket, setGeneratedTicket] = useState<TourRegistration | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const ticketRef = useRef<HTMLDivElement>(null);

  // Countdown timer state
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  const loadData = () => {
    const loadedBuses = getTourBuses();
    const loadedRegs = getTourRegistrations();
    setBuses(loadedBuses);
    setRegistrations(loadedRegs);
  };

  useEffect(() => {
    loadData();
    void syncTourDataFromCloud();

    const handleSettingsUpdate = () => setSettings(getTourSettings());
    const handleFocus = () => void syncTourDataFromCloud();
    const pollInterval = setInterval(() => void syncTourDataFromCloud(), 10000);

    window.addEventListener("tour_buses_updated", loadData);
    window.addEventListener("tour_registrations_updated", loadData);
    window.addEventListener("tour_settings_updated", handleSettingsUpdate);
    window.addEventListener("focus", handleFocus);
    return () => {
      clearInterval(pollInterval);
      window.removeEventListener("tour_buses_updated", loadData);
      window.removeEventListener("tour_registrations_updated", loadData);
      window.removeEventListener("tour_settings_updated", handleSettingsUpdate);
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  // Filter buses matching current branch
  const branchBuses = useMemo(() => {
    return buses.filter((b) => b.branch === selectedBranch && b.isActive);
  }, [buses, selectedBranch]);

  // Set default bus when branch changes
  useEffect(() => {
    if (branchBuses.length > 0) {
      if (!branchBuses.some((b) => b.id === selectedBusId)) {
        setSelectedBusId(branchBuses[0].id);
        setSelectedSeat("");
      }
    } else {
      setSelectedBusId("");
      setSelectedSeat("");
    }
  }, [branchBuses, selectedBusId]);

  // Seat matrix for selected bus
  const seats = useMemo(() => {
    if (!selectedBusId) return [];
    return generateBusSeatMatrix(selectedBusId);
  }, [selectedBusId, registrations]);

  // Available seats count in selected bus
  const availableSeatCount = useMemo(() => {
    return seats.filter((s) => !s.isBooked && !s.isReservedForStaff).length;
  }, [seats]);

  // Selected bus object
  const currentBus = useMemo(() => {
    return buses.find((b) => b.id === selectedBusId);
  }, [buses, selectedBusId]);

  // Countdown Calculation (Dynamic from Admin Tour Settings)
  useEffect(() => {
    const isoRaw = settings.tourStartIso || "2026-12-28T08:00";
    const isoWithTz = isoRaw.includes("+") || isoRaw.includes("Z") ? isoRaw : `${isoRaw.length === 16 ? `${isoRaw}:00` : isoRaw}+06:00`;
    const targetDate = new Date(isoWithTz).getTime();

    const updateCountdown = () => {
      const now = new Date().getTime();
      const difference = targetDate - now;

      if (difference <= 0 || Number.isNaN(targetDate)) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);

      setTimeLeft({ days, hours, minutes, seconds });
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [settings.tourStartIso]);

  // Handle Form Submit
  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if ((bookingType === "student" || bookingType === "guardian") && !studentId.trim()) {
      toast.error("শিক্ষার্থী আইডি (Student ID) দেওয়া বাধ্যতামূলক!");
      return;
    }

    if (bookingType === "guardian" && !guestRelation.trim()) {
      toast.error("শিক্ষার্থীর সাথে সম্পর্ক (মা/বাবা/ভাই/বোন/আত্মীয়) নির্বাচন করুন!");
      return;
    }

    if (!studentNameBn.trim()) {
      toast.error(
        isGuest
          ? "অতিথির নাম বাংলায় প্রদান করুন!"
          : isGuardian
          ? "অভিভাবকের নাম বাংলায় প্রদান করুন!"
          : isTeacher
          ? "ওস্তাদ / শিক্ষকের নাম বাংলায় প্রদান করুন!"
          : "শিক্ষার্থীর নাম বাংলায় প্রদান করুন!"
      );
      return;
    }

    if (bookingType === "student" && !classGrade.trim()) {
      toast.error("শ্রেণি / জামাত উল্লেখ করুন!");
      return;
    }

    if (!guardianPhone.trim()) {
      toast.error(
        isGuest
          ? "অতিথির মোবাইল নম্বর প্রদান করুন!"
          : isTeacher
          ? "ওস্তাদ / শিক্ষকের মোবাইল নম্বর প্রদান করুন!"
          : "অভিভাবকের মোবাইল নম্বর প্রদান করুন!"
      );
      return;
    }

    if (!selectedBusId) {
      toast.error("অনুগ্রহ করে একটি বাস নির্বাচন করুন!");
      return;
    }

    if (!selectedSeat) {
      toast.error("অনুগ্রহ করে বাসের সিট ম্যাপ থেকে আপনার পছন্দের আসন (সিট) বেছে নিন!");
      return;
    }

    setSubmitting(true);
    try {
      const result = await registerStudentForTour({
        bookingType,
        isGuest,
        guestRelation: isGuest
          ? guestRelation.trim() || "অতিথি (Guest)"
          : isGuardian
          ? guestRelation.trim() || "অভিভাবক (Guardian)"
          : isTeacher
          ? guestRelation.trim() || "ওস্তাদ / শিক্ষক (Teacher)"
          : undefined,
        studentId: studentId.trim(),
        studentNameBn: studentNameBn.trim(),
        branch: selectedBranch,
        classGrade: isGuest
          ? guestRelation.trim() || "অতিথি (Guest)"
          : isGuardian
          ? guestRelation.trim() || "অভিভাবক (Guardian)"
          : isTeacher
          ? guestRelation.trim() || "ওস্তাদ / শিক্ষক (Teacher)"
          : classGrade.trim(),
        guardianName: guardianName.trim(),
        guardianPhone: guardianPhone.trim(),
        busId: selectedBusId,
        seatNumber: selectedSeat,
        jerseySize,
        paymentMethod: (isGuest || isGuardian || isTeacher) && paymentMethod === "free_offer" ? "cash_office" : paymentMethod,
        transactionId: transactionId.trim(),
      });

      if (!result.success || !result.registration) {
        toast.error(result.error || "বুকিং সম্পন্ন করতে ব্যর্থ হয়েছে।");
        return;
      }

      toast.success("মাশাআল্লাহ! শিক্ষা সফরের সিট বুকিং সফল হয়েছে।");
      setGeneratedTicket(result.registration);
      setTicketModalOpen(true);

      // Reset form
      setStudentId("");
      setGuestRelation("");
      setStudentNameBn("");
      setClassGrade("");
      setGuardianPhone("");
      setGuardianName("");
      setSelectedSeat("");
      setTransactionId("");
      loadData();
    } catch (err: any) {
      toast.error(err.message || "একটি অপ্রত্যাশিত ত্রুটি ঘটেছে।");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!generatedTicket) return;
    try {
      setDownloadingPdf(true);
      toast.loading("পিডিএফ প্রস্তুত হচ্ছে...");
      const fileName = `${generatedTicket.ticketNumber}-${generatedTicket.studentNameBn}-ticket.pdf`;
      await downloadTicketAsPDF("printable-ticket-content", fileName);
      toast.dismiss();
      toast.success("পিডিএফ টিকেট সফলভাবে ডাউনলোড হয়েছে!");
    } catch (err: any) {
      toast.dismiss();
      toast.error("পিডিএফ ডাউনলোডে সমস্যা হয়েছে। সরাসরি প্রিন্ট বাটন ব্যবহার করুন।");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePrintTicket = () => {
    if (!generatedTicket) {
      window.print();
      return;
    }
    printTourTicketsPortrait(
      [generatedTicket],
      settings,
      `শিক্ষা সফর ২০২৬ - বাস টিকেট (${generatedTicket.studentNameBn})`
    );
  };

  const handleShareTicket = () => {
    if (!generatedTicket) return;
    const shareText = `*আননূর তাহফিজুল কুরআন মাদ্রাসা - শিক্ষা সফর ২০২৬* 🚌\n` +
      `শিক্ষার্থী: ${generatedTicket.studentNameBn} (আইডি: ${generatedTicket.studentId})\n` +
      `টিকেট নং: ${generatedTicket.ticketNumber}\n` +
      `বাস: ${generatedTicket.busName}\n` +
      `সিট নং: ${generatedTicket.seatNumber}\n` +
      `${
        generatedTicket.jerseySize === "Head Badge" ||
        (generatedTicket.branch === "girls" && generatedTicket.jerseySize === "N/A")
          ? "মাথার ব্যাজ: ১টি"
          : `জার্সি: ${generatedTicket.jerseySize}`
      }\n` +
      `গন্তব্য: নন্দন পার্ক, সাভার | তারিখ: ২৮ ডিসেম্বর ২০২৬ (সকাল ৮:০০ টা)`;

    if (navigator.share) {
      navigator.share({
        title: "শিক্ষা সফর ২০২৬ - ডিজিটাল টিকিট",
        text: shareText,
      }).catch(() => {
        // Fallback
        navigator.clipboard.writeText(shareText);
        toast.success("টিকিটের তথ্য ক্লিপবোর্ডে কপি করা হয়েছে!");
      });
    } else {
      navigator.clipboard.writeText(shareText);
      toast.success("টিকিটের বিবরণ ক্লিপবোর্ডে কপি করা হয়েছে!");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-bengali text-slate-900">
      {/* ================= 1. HERO SECTION ================= */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-teal-900 to-slate-950 text-white pt-16 pb-24 lg:pt-20 lg:pb-32">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-500/15 via-transparent to-transparent pointer-events-none" />

        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs sm:text-sm font-semibold backdrop-blur-md">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>আননূর তাহফিজুল কুরআন মাদ্রাসা • বাৎসরিক মেগা ইভেন্ট</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
              বার্ষিক শিক্ষা সফর – ২০২৬
              <span className="block text-2xl sm:text-4xl text-amber-300 font-bold mt-2">
                রোমাঞ্চকর নন্দন পার্ক, সাভার
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-200 max-w-2xl mx-auto leading-relaxed">
              সহপাঠী ও শ্রদ্ধাভাজন ওস্তাদগণের সাথে নির্মল আনন্দ, বিনোদন ও শিক্ষণীয় অভিজ্ঞতায় ভরপুর একটি স্মরণীয় দিন! এখনই আপনার পছন্দের বাসের আসন নিশ্চিত করুন।
            </p>

            {/* Core Info Highlights */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 max-w-3xl mx-auto pt-4 text-left">
              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3.5">
                <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold mb-1">
                  <MapPin className="w-4 h-4" />
                  <span>গন্তব্য</span>
                </div>
                <div className="font-bold text-sm sm:text-base text-white">নন্দন পার্ক, সাভার</div>
              </div>

              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3.5">
                <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold mb-1">
                  <Calendar className="w-4 h-4" />
                  <span>ভ্রমণের তারিখ</span>
                </div>
                <div className="font-bold text-sm sm:text-base text-white">{settings.tourDate}</div>
              </div>

              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3.5">
                <div className="flex items-center gap-2 text-cyan-300 text-xs font-semibold mb-1">
                  <Clock className="w-4 h-4" />
                  <span>বাস ছাড়ার সময়</span>
                </div>
                <div className="font-bold text-sm sm:text-base text-white">{settings.departureTime}</div>
              </div>

              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3.5">
                <div className="flex items-center gap-2 text-rose-300 text-xs font-semibold mb-1">
                  <Ticket className="w-4 h-4" />
                  <span>সফর ফি</span>
                </div>
                <div className="font-bold text-sm sm:text-base text-amber-300">১,৫০০ ৳ <span className="text-xs text-white/80 font-normal">/ জন</span></div>
              </div>
            </div>

            {/* Countdown Clock */}
            <div className="pt-6">
              <div className="inline-block bg-slate-900/80 border border-emerald-500/30 rounded-3xl p-5 shadow-2xl backdrop-blur-xl">
                <div className="text-xs uppercase tracking-wider text-emerald-300 font-semibold mb-3 flex items-center justify-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>সফর শুরু হতে বাকি আর মাত্র</span>
                </div>
                <div className="grid grid-cols-4 gap-2 sm:gap-4 text-center">
                  <div className="bg-white/10 rounded-2xl px-3 py-2 sm:px-5 sm:py-3 min-w-[60px] sm:min-w-[80px]">
                    <div className="text-2xl sm:text-4xl font-extrabold text-amber-300 font-mono">
                      {timeLeft.days.toString().padStart(2, "0")}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-300 mt-0.5">দিন</div>
                  </div>
                  <div className="bg-white/10 rounded-2xl px-3 py-2 sm:px-5 sm:py-3 min-w-[60px] sm:min-w-[80px]">
                    <div className="text-2xl sm:text-4xl font-extrabold text-white font-mono">
                      {timeLeft.hours.toString().padStart(2, "0")}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-300 mt-0.5">ঘণ্টা</div>
                  </div>
                  <div className="bg-white/10 rounded-2xl px-3 py-2 sm:px-5 sm:py-3 min-w-[60px] sm:min-w-[80px]">
                    <div className="text-2xl sm:text-4xl font-extrabold text-white font-mono">
                      {timeLeft.minutes.toString().padStart(2, "0")}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-300 mt-0.5">মিনিট</div>
                  </div>
                  <div className="bg-white/10 rounded-2xl px-3 py-2 sm:px-5 sm:py-3 min-w-[60px] sm:min-w-[80px]">
                    <div className="text-2xl sm:text-4xl font-extrabold text-emerald-400 font-mono">
                      {timeLeft.seconds.toString().padStart(2, "0")}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-300 mt-0.5">সেকেন্ড</div>
                  </div>
                </div>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
              <a
                href="#booking-section"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-bold text-base shadow-lg shadow-emerald-500/25 transition-all transform hover:-translate-y-0.5"
              >
                <Bus className="w-5 h-5" />
                <span>পছন্দের বাসের সিট বুক করুন</span>
              </a>

              <Link
                to="/admission-form"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/40 font-semibold text-base transition-colors"
              >
                <span>নতুন ভর্তি ও ফ্রি অফার</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 2. MEGA ADMISSION OFFER BANNER ================= */}
      <section className="container mx-auto px-4 -mt-10 relative z-20">
        <div className="max-w-4xl mx-auto rounded-3xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 p-1 shadow-2xl">
          <div className="bg-slate-950 rounded-[22px] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold uppercase tracking-wider">
                <Award className="w-3.5 h-3.5" />
                <span>নতুন শিক্ষার্থীদের জন্য সুবর্ণ সুযোগ</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-white">
                ভর্তি হলেই ১,৫০০৳ মূল্যের শিক্ষা সফর সম্পূর্ণ ফ্রি!
              </h3>
              <p className="text-slate-300 text-sm max-w-xl">
                আগামী <strong className="text-amber-300">২৮ ডিসেম্বর ২০২৬</strong>-এর মধ্যে ২০২৭ শিক্ষাবর্ষে নূরানী, নাজেরা ও হিফজ শাখায় নতুন ভর্তি সম্পন্ন করে Student ID সংগ্রহ করলেই নন্দন পার্কের শিক্ষা সফর উপভোগ করতে পারবেন কোনো প্রকার ফি ছাড়াই!
              </p>
            </div>

            <Link
              to="/admission-form"
              className="shrink-0 px-6 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm shadow-md transition-all flex items-center gap-2"
            >
              <span>অনলাইনে ভর্তি ফরম পূরণ করুন</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ================= 3. PACKAGE & FOOD DETAILS ================= */}
      <section className="py-20 container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <Badge variant="outline" className="text-emerald-700 border-emerald-300 bg-emerald-50 px-3 py-1 font-semibold">
            এক নজরে ট্যুর প্যাকেজ
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
            শিক্ষা সফরে যা যা অন্তর্ভুক্ত রয়েছে
          </h2>
          <p className="text-slate-600 text-sm sm:text-base">
            শিক্ষার্থীদের নিরাপদ যাতায়াত, নির্মল আনন্দ ও স্বাস্থ্যকর খাবারের সম্পূর্ণ প্যাকেজ
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
          {/* Card 1: Transportation */}
          <Card className="rounded-3xl border-slate-200/80 shadow-sm hover:shadow-md transition-all">
            <CardHeader className="pb-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-3">
                <Bus className="w-6 h-6" />
              </div>
              <CardTitle className="text-lg font-bold">নিরাপদ যাতায়াত</CardTitle>
              <CardDescription>আরামদায়ক রিজার্ভ বাস সার্ভিস</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-slate-600 space-y-2">
              <p>• ছেলে ও মেয়েদের জন্য সম্পূর্ণ আলাদা রিজার্ভ বাস।</p>
              <p>• মাদরাসা প্রধান ক্যাম্পাস থেকে ঠিক সকাল ০৮:০০ টায় যাত্রা শুরু।</p>
              <p>• প্রতিটি বাসে দায়িত্বশীল ওস্তাদগণের সার্বক্ষণিক উপস্থিতি।</p>
            </CardContent>
          </Card>

          {/* Card 2: Park & Rides */}
          <Card className="rounded-3xl border-slate-200/80 shadow-sm hover:shadow-md transition-all">
            <CardHeader className="pb-3">
              <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center mb-3">
                <Compass className="w-6 h-6" />
              </div>
              <CardTitle className="text-lg font-bold">১২টি আকর্ষণীয় রাইড</CardTitle>
              <CardDescription>নন্দন পার্ক প্রবেশ ও আনলিমিটেড আনন্দ</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-slate-600 space-y-2">
              <p>• নন্দন পার্কের মূল প্রবেশ টিকিট অন্তর্ভুক্ত।</p>
              <p>• ড্রাই পার্কের রোমাঞ্চকর ১২টি রাইড ফ্রি।</p>
              <p>• মনোরম প্রাকৃতিক পরিবেশে সহপাঠীদের সাথে মুক্ত আনন্দ।</p>
            </CardContent>
          </Card>

          {/* Card 3: Royal Lunch Menu */}
          <Card className="rounded-3xl border-slate-200/80 shadow-sm hover:shadow-md transition-all border-amber-200 bg-amber-50/30">
            <CardHeader className="pb-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mb-3">
                <Utensils className="w-6 h-6" />
              </div>
              <CardTitle className="text-lg font-bold text-slate-900">দুপুরের বিশেষ মেনু</CardTitle>
              <CardDescription>স্বাস্থ্যসম্মত ও পুষ্টিকর খাবার</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-slate-700 space-y-1.5">
              <p className="font-semibold text-amber-900">• সুগন্ধি প্লেইন পোলাও (১:৬)</p>
              <p className="font-semibold text-amber-900">• স্পেশাল চিকেন রেজালা (১:৪)</p>
              <p>• ১টি সিদ্ধ ডিম ও তাজা সালাদ</p>
              <p>• বিশুদ্ধ মিনারেল ওয়াটার (৫০০ মিলি)</p>
              <p>• রিফ্রেশিং কোমল পানীয় (২৫০ মিলি)</p>
            </CardContent>
          </Card>

          {/* Card 4: Tour Jersey */}
          <Card className="rounded-3xl border-slate-200/80 shadow-sm hover:shadow-md transition-all">
            <CardHeader className="pb-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center mb-3">
                <Shirt className="w-6 h-6" />
              </div>
              <CardTitle className="text-lg font-bold">স্মারক ট্রাভেল জার্সি</CardTitle>
              <CardDescription>প্রত্যেকের মাপ অনুযায়ী ১টি জার্সি</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-slate-600 space-y-2">
              <p>• উন্নত মানের প্রিমিয়াম ফেব্রিক জার্সি।</p>
              <p>• মাদরাসা লোগো ও শিক্ষা সফরের নান্দনিক ডিজাইন।</p>
              <p>• ছাত্র শাখার সাইজ: 20, 22, 24, 26।</p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* ================= 4. INTERACTIVE BUS SEAT BOOKING SECTION ================= */}
      <section id="booking-section" className="py-20 bg-slate-100/80 border-t border-slate-200/80">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <Badge variant="outline" className="text-emerald-700 border-emerald-300 bg-emerald-50 px-3 py-1 font-semibold">
              অনলাইন আসন নির্বাচন ও বুকিং
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
              আপনার পছন্দের বাসের সিট বেছে নিন
            </h2>
            <p className="text-slate-600 text-sm sm:text-base">
              প্রথমে শাখা ও বাস নির্বাচন করুন, সিট ম্যাপ থেকে সিটে ট্যাপ করুন, এবং Student ID দিয়ে সাবমিট করলেই হাতে পাবেন ডিজিটাল ট্রাভেল টিকিট!
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Interactive Seat Map (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              <Card className="rounded-3xl border-slate-200 shadow-sm overflow-hidden bg-white">
                <CardHeader className="bg-slate-50 border-b border-slate-100 p-5">
                  {/* Step 1: Branch Toggle (Boys / Girls) */}
                  <div className="space-y-3">
                    <Label className="text-xs uppercase tracking-wider font-bold text-slate-500">
                      ধাপ ১: শাখা নির্বাচন করুন (ছেলেদের ও মেয়েদের জন্য সম্পূর্ণ আলাদা বাস)
                    </Label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedBranch("boys")}
                        className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-2xl font-bold text-sm transition-all border ${
                          selectedBranch === "boys"
                            ? "bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <span className="text-lg">👦</span>
                        <span>ছাত্র শাখা (Boys Bus)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSelectedBranch("girls")}
                        className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-2xl font-bold text-sm transition-all border ${
                          selectedBranch === "girls"
                            ? "bg-rose-600 text-white border-rose-600 shadow-md shadow-rose-500/20"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <span className="text-lg">👧</span>
                        <span>ছাত্রী শাখা (Girls Bus)</span>
                      </button>
                    </div>
                  </div>

                  {/* Step 2: Bus Selector if multiple buses exist */}
                  {branchBuses.length > 1 && (
                    <div className="pt-3 space-y-2 border-t border-slate-200/60 mt-3">
                      <Label className="text-xs uppercase tracking-wider font-bold text-slate-500">
                        বাস নির্বাচন করুন:
                      </Label>
                      <div className="flex flex-wrap gap-2">
                        {branchBuses.map((bus) => (
                          <button
                            key={bus.id}
                            type="button"
                            onClick={() => {
                              setSelectedBusId(bus.id);
                              setSelectedSeat("");
                            }}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all border ${
                              selectedBusId === bus.id
                                ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                            }`}
                          >
                            🚌 {bus.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Seat Map Legend */}
                  <div className="pt-4 flex flex-wrap items-center justify-between gap-3 text-xs border-t border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <div className="w-4 h-4 rounded-md bg-emerald-100 border border-emerald-400" />
                      <span className="text-slate-600">খালি (Available)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-4 h-4 rounded-md bg-blue-600 border border-blue-600" />
                      <span className="text-slate-900 font-semibold">আপনার নির্বাচন</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-4 h-4 rounded-md bg-slate-300 border border-slate-400" />
                      <span className="text-slate-400">বুকড (Booked)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-4 h-4 rounded-md bg-amber-100 border border-amber-400" />
                      <span className="text-amber-800">ওস্তাদদের সিট</span>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-6">
                  {/* Bus Seat Visualization */}
                  <div className="max-w-md mx-auto bg-slate-50 border-2 border-slate-200 rounded-3xl p-5 shadow-inner">
                    {/* Bus Front / Driver Cabin */}
                    <div className="flex items-center justify-between border-b-2 border-dashed border-slate-300 pb-4 mb-5 text-xs font-bold text-slate-500">
                      <div className="flex items-center gap-2 bg-slate-200/80 px-3 py-1.5 rounded-xl">
                        <span className="text-base">🚪</span>
                        <span>প্রবেশদ্বার</span>
                      </div>
                      <div className="text-slate-400 uppercase tracking-widest text-[10px]">
                        {currentBus?.name || "ট্যুর বাস"}
                      </div>
                      <div className="flex items-center gap-2 bg-slate-200/80 px-3 py-1.5 rounded-xl">
                        <span className="text-base">💺</span>
                        <span>ড্রাইভার</span>
                      </div>
                    </div>

                    {/* 2x2 Seat Layout Grid */}
                    <div className="space-y-2.5">
                      {["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K"].map((row) => {
                        const rowSeats = seats.filter((s) => s.row === row);
                        const s1 = rowSeats.find((s) => s.seatNumber === `${row}1`);
                        const s2 = rowSeats.find((s) => s.seatNumber === `${row}2`);
                        const s3 = rowSeats.find((s) => s.seatNumber === `${row}3`);
                        const s4 = rowSeats.find((s) => s.seatNumber === `${row}4`);
                        const s5 = rowSeats.find((s) => s.seatNumber === `${row}5`);

                        const renderSeatBtn = (seat?: TourSeat) => {
                          if (!seat) return <div className="min-w-[44px] sm:min-w-[54px] h-11 sm:h-12" />;

                          const isSelected = selectedSeat === seat.seatNumber;
                          const isBooked = seat.isBooked;
                          const isReserved = seat.isReservedForStaff;

                          let btnClasses = "min-w-[44px] sm:min-w-[54px] max-w-[66px] h-11 sm:h-12 px-1 rounded-xl font-bold text-xs flex flex-col items-center justify-center transition-all ";

                          if (isSelected) {
                            btnClasses += "bg-blue-600 text-white shadow-md shadow-blue-500/30 scale-105 border-2 border-blue-700";
                          } else if (isBooked) {
                            btnClasses += "bg-slate-200 text-slate-600 border border-slate-300 cursor-not-allowed";
                          } else if (isReserved) {
                            btnClasses += "bg-amber-100 text-amber-800 border border-amber-300 cursor-not-allowed";
                          } else {
                            btnClasses += "bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100 hover:scale-105 active:scale-95 cursor-pointer shadow-xs";
                          }

                          return (
                            <button
                              type="button"
                              key={seat.seatNumber}
                              disabled={isBooked || isReserved}
                              onClick={() => setSelectedSeat(seat.seatNumber)}
                              className={btnClasses}
                              title={
                                isBooked
                                  ? `সিট ${seat.seatNumber} বুকড • আইডি: ${seat.bookedByStudentId || "N/A"} (${seat.bookedByStudentName || "যাত্রী"})`
                                  : isReserved
                                  ? `সিট ${seat.seatNumber} ওস্তাদ / শিক্ষকমণ্ডলীর জন্য সংরক্ষিত`
                                  : `সিট ${seat.seatNumber} বেছে নিন`
                              }
                            >
                              <span className="leading-none">{seat.seatNumber}</span>
                              <span className="text-[9px] font-mono font-bold opacity-90 truncate max-w-full mt-0.5 leading-none">
                                {isBooked ? (seat.bookedByStudentId || "বুকড") : isReserved ? "ওস্তাদ" : "খালি"}
                              </span>
                            </button>
                          );
                        };

                        if (row === "K") {
                          return (
                            <div key={row} className="flex items-center justify-center gap-1.5 sm:gap-2 pt-1">
                              {[s1, s2, s3, s4, s5].map((seat) =>
                                renderSeatBtn(seat)
                              )}
                            </div>
                          );
                        }

                        return (
                          <div key={row} className="flex items-center justify-between">
                            {/* Left Side: Window & Aisle */}
                            <div className="flex items-center gap-2">
                              {renderSeatBtn(s1)}
                              {renderSeatBtn(s2)}
                            </div>

                            {/* Middle Aisle */}
                            <div className="text-[10px] font-mono text-slate-300 px-1 select-none">
                              {row}
                            </div>

                            {/* Right Side: Aisle & Window */}
                            <div className="flex items-center gap-2">
                              {renderSeatBtn(s3)}
                              {renderSeatBtn(s4)}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Back of the Bus */}
                    <div className="mt-5 pt-3 border-t-2 border-slate-200 text-center text-xs text-slate-400 font-medium">
                      বাসের পেছনের অংশ
                    </div>
                  </div>

                  {/* Seat Selected Summary Banner */}
                  <div className="mt-4 p-4 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold">
                        {selectedSeat || "?"}
                      </div>
                      <div>
                        <div className="text-xs text-blue-700 font-semibold">নির্বাচিত সিট নম্বর</div>
                        <div className="text-sm font-bold text-slate-900">
                          {selectedSeat ? `সিট ${selectedSeat} (${currentBus?.name})` : "বাসের সিট বেছে নিন"}
                        </div>
                      </div>
                    </div>
                    <div className="text-xs text-slate-500 text-right">
                      অবশিষ্ট খালি সিট: <strong className="text-emerald-600 font-bold">{availableSeatCount} টি</strong>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column: Registration Form (5 cols) */}
            <div className="lg:col-span-5">
              <Card className="rounded-3xl border-slate-200 shadow-md bg-white overflow-hidden sticky top-24">
                <CardHeader className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white p-6">
                  <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/20 text-xs font-semibold backdrop-blur-md mb-2">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>ধাপ ২: শিক্ষার্থীর তথ্য ও সিট বুকিং</span>
                  </div>
                  <CardTitle className="text-xl font-bold">বুকিং ফরম</CardTitle>
                  <CardDescription className="text-emerald-100 text-xs">
                    সঠিক তথ্য পূরণ করে সিট নিশ্চিত করুন ও টিকিট ডাউনলোড করুন
                  </CardDescription>
                </CardHeader>

                <CardContent className="p-6">
                  <form onSubmit={handleBookingSubmit} className="space-y-4">
                    {/* BOOKING TYPE: STUDENT, GUARDIAN, TEACHER, OR GUEST */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">
                        বুকিংয়ের ধরন নির্বাচন করুন *
                      </Label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <button
                          type="button"
                          onClick={() => setBookingType("student")}
                          className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-xs font-bold transition-all ${
                            bookingType === "student"
                              ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                              : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          <span>🎓</span>
                          <span>শিক্ষার্থী</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setBookingType("guardian");
                            if (paymentMethod === "free_offer") {
                              setPaymentMethod("cash_office");
                            }
                          }}
                          className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-xs font-bold transition-all ${
                            bookingType === "guardian"
                              ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                              : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          <span>👨‍👩‍👧</span>
                          <span>অভিভাবক</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setBookingType("teacher");
                            if (paymentMethod === "free_offer") {
                              setPaymentMethod("cash_office");
                            }
                          }}
                          className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-xs font-bold transition-all ${
                            bookingType === "teacher"
                              ? "bg-teal-600 text-white border-teal-600 shadow-sm"
                              : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          <span>👨‍🏫</span>
                          <span>ওস্তাদ (৭০০৳)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setBookingType("guest");
                            if (paymentMethod === "free_offer") {
                              setPaymentMethod("cash_office");
                            }
                          }}
                          className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-xs font-bold transition-all ${
                            bookingType === "guest"
                              ? "bg-amber-600 text-white border-amber-600 shadow-sm"
                              : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          <span>🤝</span>
                          <span>অতিথি (ফ্রি)</span>
                        </button>
                      </div>
                    </div>

                    {/* MANDATORY STUDENT ID (Only for Students) */}
                    {bookingType === "student" ? (
                      <div className="space-y-1.5 p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="studentId" className="text-xs font-bold text-slate-800 flex items-center gap-1">
                            <span>শিক্ষার্থী আইডি (Student ID) *</span>
                            <span className="text-rose-500 font-black">*</span>
                          </Label>
                          <Badge variant="outline" className="text-[10px] bg-amber-200/60 text-amber-900 border-amber-300">
                            বাধ্যতামূলক
                          </Badge>
                        </div>
                        <Input
                          id="studentId"
                          required
                          placeholder="e.g. 2026-N042 বা অফিস আইডি"
                          value={studentId}
                          onChange={(e) => setStudentId(e.target.value)}
                          className="bg-white border-amber-300 font-mono font-semibold"
                        />
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          ⚠️ শিক্ষা সফরে অংশগ্রহণের জন্য মাদরাসার <strong>Student ID</strong> বাধ্যতামূলক। নতুন শিক্ষার্থী হলে প্রথমে ২০২৭ শিক্ষাবর্ষে ভর্তি হয়ে আইডি সংগ্রহ করতে হবে।
                        </p>
                        <div className="pt-1">
                          <Link
                            to="/admission-form"
                            className="text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline inline-flex items-center gap-1"
                          >
                            <span>ভর্তি হননি? এখানে ক্লিক করে অনলাইনে ভর্তি হোন</span>
                            <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    ) : bookingType === "guardian" ? (
                      <div className="space-y-2.5 p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200">
                        <div className="space-y-1.5">
                          <Label htmlFor="guestRelation" className="text-xs font-bold text-slate-800">
                            শিক্ষার্থীর সাথে সম্পর্ক *
                          </Label>
                          <select
                            id="guestRelation"
                            required
                            value={guestRelation}
                            onChange={(e) => setGuestRelation(e.target.value)}
                            className="flex h-10 w-full rounded-md border border-indigo-200 bg-white px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer text-slate-800"
                          >
                            <option value="">-- সম্পর্ক নির্বাচন করুন --</option>
                            <option value="মা (Mother)">মা (Mother)</option>
                            <option value="বাবা (Father)">বাবা (Father)</option>
                            <option value="ভাই (Brother)">ভাই (Brother)</option>
                            <option value="বোন (Sister)">বোন (Sister)</option>
                            <option value="আত্মীয় (Relative)">আত্মীয় (Relative)</option>
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <Label htmlFor="studentId" className="text-xs font-bold text-slate-800">
                              শিক্ষার্থী আইডি (Student ID) *
                            </Label>
                            <Badge variant="outline" className="text-[10px] bg-indigo-200/60 text-indigo-900 border-indigo-300">
                              বাধ্যতামূলক
                            </Badge>
                          </div>
                          <Input
                            id="studentId"
                            required
                            placeholder="e.g. 2026-N042 (সংশ্লিষ্ট শিক্ষার্থীর ID)"
                            value={studentId}
                            onChange={(e) => setStudentId(e.target.value)}
                            className="bg-white border-indigo-200 font-mono font-semibold"
                          />
                        </div>
                        <p className="text-[11px] text-indigo-800">
                          ✓ অভিভাবক হিসেবে সিট বুকিং ফি জনপ্রতি ১,৫০০৳। পুরুষ অভিভাবক ছাত্র বাসে এবং মহিলা অভিভাবক ছাত্রী বাসে সিট নিতে পারবেন।
                        </p>
                      </div>
                    ) : bookingType === "teacher" ? (
                      <div className="space-y-1.5 p-3.5 rounded-2xl bg-teal-50/70 border border-teal-200">
                        <Label htmlFor="guestRelation" className="text-xs font-bold text-slate-800">
                          পদবি / বিভাগ (ঐচ্ছিক)
                        </Label>
                        <Input
                          id="guestRelation"
                          placeholder="e.g. হিফজ বিভাগ / সহকারী শিক্ষক"
                          value={guestRelation}
                          onChange={(e) => setGuestRelation(e.target.value)}
                          className="bg-white border-teal-200"
                        />
                        <p className="text-[11px] text-teal-800">
                          ✓ ওস্তাদ / শিক্ষকদের জন্য সফর ফি হাফ (জনপ্রতি <strong>৭০০৳</strong>)। পুরুষ ওস্তাদ ছাত্র বাসে এবং মহিলা শিক্ষিকা ছাত্রী বাসে সিট নিতে পারবেন।
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1.5 p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200">
                        <Label htmlFor="guestRelation" className="text-xs font-bold text-slate-800">
                          অতিথির পরিচয় / সম্পর্ক (ঐচ্ছিক)
                        </Label>
                        <Input
                          id="guestRelation"
                          placeholder="e.g. আমন্ত্রিত অতিথি / মেহমান"
                          value={guestRelation}
                          onChange={(e) => setGuestRelation(e.target.value)}
                          className="bg-white border-blue-200"
                        />
                        <p className="text-[11px] text-slate-600">
                          ✓ অতিথি হিসেবে বুকিং করলে স্বয়ংক্রিয়ভাবে একটি Guest ID প্রদান করা হবে এবং সফর সম্পূর্ণ ফ্রি।
                        </p>
                      </div>
                    )}

                    {/* Student / Guardian / Teacher / Guest Name */}
                    <div className="space-y-1.5">
                      <Label htmlFor="studentName" className="text-xs font-semibold text-slate-700">
                        {isGuest
                          ? "অতিথির নাম (বাংলায়) *"
                          : isGuardian
                          ? "অভিভাবকের নাম (বাংলায়) *"
                          : isTeacher
                          ? "ওস্তাদ / শিক্ষকের নাম (বাংলায়) *"
                          : "শিক্ষার্থীর নাম (বাংলায়) *"}
                      </Label>
                      <Input
                        id="studentName"
                        required
                        placeholder={
                          isGuest || isGuardian || isTeacher ? "e.g. মাওলানা মোঃ করিম সাহেব" : "e.g. মোঃ আব্দুল্লাহ"
                        }
                        value={studentNameBn}
                        onChange={(e) => setStudentNameBn(e.target.value)}
                      />
                    </div>

                    {/* Gender / লিঙ্গ (ছেলে / মেয়ে) */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">
                        {isGuardian || isTeacher || isGuest
                          ? "লিঙ্গ ও বাস শাখা নির্বাচন করুন (পুরুষ / মহিলা) *"
                          : "শিক্ষার্থীর লিঙ্গ (ছেলে / মেয়ে) *"}
                      </Label>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBranch("boys");
                            setSelectedSeat("");
                          }}
                          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                            selectedBranch === "boys"
                              ? "bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20"
                              : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          <span className="text-base">👦</span>
                          <span>{isGuardian || isTeacher || isGuest ? "পুরুষ (ছাত্র বাস)" : "ছাত্র (ছেলে)"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBranch("girls");
                            setSelectedSeat("");
                          }}
                          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                            selectedBranch === "girls"
                              ? "bg-rose-600 text-white border-rose-600 shadow-md shadow-rose-500/20"
                              : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          <span className="text-base">👧</span>
                          <span>{isGuardian || isTeacher || isGuest ? "মহিলা (ছাত্রী বাস)" : "ছাত্রী (মেয়ে)"}</span>
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {selectedBranch === "boys"
                          ? "✓ ছাত্র শাখা: ছাত্রদের বাসের আসন তালিকা প্রদর্শিত হচ্ছে।"
                          : "✓ ছাত্রী শাখা: ছাত্রীদের বাসের আসন তালিকা প্রদর্শিত হচ্ছে।"}
                      </p>
                    </div>

                    {/* Class / Grade (Only for Students) */}
                    {bookingType === "student" && (
                      <div className="space-y-1.5">
                        <Label htmlFor="classGrade" className="text-xs font-semibold text-slate-700">
                          শ্রেণি / জামাত *
                        </Label>
                        <select
                          id="classGrade"
                          required={!isGuest}
                          value={classGrade}
                          onChange={(e) => setClassGrade(e.target.value)}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer text-slate-800"
                        >
                          <option value="">-- শ্রেণি / জামাত নির্বাচন করুন --</option>
                          <optgroup label="সাধারণ শ্রেণি (Play থেকে ১০ম শ্রেণি)">
                            <option value="প্লে (Play)">প্লে (Play)</option>
                            <option value="নার্সারি (Nursery)">নার্সারি (Nursery)</option>
                            <option value="১ম শ্রেণি (Class 1)">১ম শ্রেণি (Class 1)</option>
                            <option value="২য় শ্রেণি (Class 2)">২য় শ্রেণি (Class 2)</option>
                            <option value="৩য় শ্রেণি (Class 3)">৩য় শ্রেণি (Class 3)</option>
                            <option value="৪র্থ শ্রেণি (Class 4)">৪র্থ শ্রেণি (Class 4)</option>
                            <option value="৫ম শ্রেণি (Class 5)">৫ম শ্রেণি (Class 5)</option>
                            <option value="৬ষ্ঠ শ্রেণি (Class 6)">৬ষ্ঠ শ্রেণি (Class 6)</option>
                            <option value="৭ম শ্রেণি (Class 7)">৭ম শ্রেণি (Class 7)</option>
                            <option value="৮ম শ্রেণি (Class 8)">৮ম শ্রেণি (Class 8)</option>
                            <option value="৯ম শ্রেণি (Class 9)">৯ম শ্রেণি (Class 9)</option>
                            <option value="১০ম শ্রেণি (Class 10)">১০ম শ্রেণি (Class 10)</option>
                          </optgroup>
                          <optgroup label="কুরআন ও হিফজ বিভাগ">
                            <option value="নূরানী বিভাগ (Noorani)">নূরানী বিভাগ (Noorani)</option>
                            <option value="নাজেরা বিভাগ (Nazera)">নাজেরা বিভাগ (Nazera)</option>
                            <option value="হিফজুল কুরআন বিভাগ (Hifz)">হিফজুল কুরআন বিভাগ (Hifz)</option>
                          </optgroup>
                        </select>
                      </div>
                    )}

                    {/* Guardian / Teacher / Guest Mobile Number */}
                    <div className="space-y-1.5">
                      <Label htmlFor="guardianPhone" className="text-xs font-semibold text-slate-700">
                        {isGuest
                          ? "অতিথির মোবাইল নম্বর *"
                          : isTeacher
                          ? "ওস্তাদ / শিক্ষকের মোবাইল নম্বর *"
                          : "অভিভাবকের মোবাইল নম্বর *"}
                      </Label>
                      <Input
                        id="guardianPhone"
                        required
                        type="tel"
                        placeholder="01XXXXXXXXX"
                        value={guardianPhone}
                        onChange={(e) => setGuardianPhone(e.target.value)}
                      />
                    </div>

                    {/* Jersey Size & Head Badge Selector (Independent of Gender) */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">
                        টি-শার্ট সাইজ অথবা মাথার ব্যাজ নির্বাচন করুন *
                      </Label>
                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 text-center">
                        {(["20", "22", "24", "26"] as JerseySize[]).map((size) => (
                          <button
                            type="button"
                            key={size}
                            onClick={() => setJerseySize(size)}
                            className={`py-2.5 rounded-xl text-xs font-bold border transition-all ${
                              jerseySize === size
                                ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                            }`}
                          >
                            <div className="text-sm font-extrabold">{size}</div>
                            <div className="text-[9px] font-normal opacity-80">টি-শার্ট {size}</div>
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setJerseySize("Head Badge")}
                          className={`py-2.5 px-1 rounded-xl text-xs font-bold border transition-all col-span-2 sm:col-span-1 ${
                            jerseySize === "Head Badge"
                              ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                              : "bg-white text-slate-700 border-slate-200 hover:bg-rose-50"
                          }`}
                        >
                          <div className="text-sm font-extrabold">🎀 ব্যাজ</div>
                          <div className="text-[9px] font-normal opacity-80">মাথার ব্যাজ</div>
                        </button>
                      </div>
                    </div>

                    {/* Payment Mode Selection (Hidden for Guests — Guests are Free) */}
                    {isGuest ? (
                      <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          <strong>অতিথি (Guest):</strong> আমন্ত্রিত অতিথি ও অভিভাবকদের জন্য সফর <strong>সম্পূর্ণ ফ্রি</strong> (কোনো টাকা লাগবে না)।
                        </span>
                      </div>
                    ) : (
                    <div className="space-y-1.5 pt-1">
                      <Label className="text-xs font-semibold text-slate-700">
                        পেমেন্ট পদ্ধতি নির্বাচন করুন
                      </Label>
                      <div className="space-y-2">
                        <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs">
                          <input
                            type="radio"
                            name="paymentMethod"
                            checked={paymentMethod === "cash_office"}
                            onChange={() => setPaymentMethod("cash_office")}
                            className="text-emerald-600"
                          />
                          <div>
                            <span className="font-bold text-slate-800">মাদরাসা অফিসে নগদ প্রদান করব</span>
                            <span className="block text-[11px] text-slate-500">
                              বুকিং নিশ্চিত করতে অফিসে {isTeacher ? "৭০০৳ (ওস্তাদ হাফ ফি)" : "১,৫০০৳"} জমা দিন
                            </span>
                          </div>
                        </label>

                        {bookingType === "student" && (
                          <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs">
                            <input
                              type="radio"
                              name="paymentMethod"
                              checked={paymentMethod === "free_offer"}
                              onChange={() => setPaymentMethod("free_offer")}
                              className="text-emerald-600"
                            />
                            <div>
                              <span className="font-bold text-amber-700">২০২৭ সেশনে নতুন ভর্তি (সফর সম্পূর্ণ ফ্রি)</span>
                              <span className="block text-[11px] text-slate-500">ভর্তি ফি পরিশোধিত থাকলে সফর ফি প্রযোজ্য নয়</span>
                            </div>
                          </label>
                        )}

                        <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs">
                          <input
                            type="radio"
                            name="paymentMethod"
                            checked={paymentMethod === "bkash"}
                            onChange={() => setPaymentMethod("bkash")}
                            className="text-emerald-600"
                          />
                          <div>
                            <span className="font-bold text-slate-800">বিকাশ / নগদ নম্বরে ফি পাঠিয়েছি</span>
                            <span className="block text-[11px] text-slate-500">
                              অফিশিয়াল বিকাশ: 01820811511 ({isTeacher ? "৭০০৳" : "১,৫০০৳"})
                            </span>
                          </div>
                        </label>
                      </div>

                      {paymentMethod === "bkash" && (
                        <div className="pt-2">
                          <Input
                            placeholder="বিকাশ / নগদ Transaction ID (TrxID)"
                            value={transactionId}
                            onChange={(e) => setTransactionId(e.target.value)}
                            className="text-xs"
                          />
                        </div>
                      )}
                    </div>
                    )}

                    {/* Selected Seat Notification in Form */}
                    {!selectedSeat && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                        <span>বাম পাশের বাস ম্যাপ থেকে একটি খালি সিট সিলেক্ট করুন।</span>
                      </div>
                    )}

                    {/* Submit Button */}
                    <Button
                      type="submit"
                      disabled={submitting || !selectedSeat || ((bookingType === "student" || bookingType === "guardian") && !studentId.trim())}
                      className="w-full py-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-base shadow-lg shadow-emerald-600/25 transition-all mt-4"
                    >
                      {submitting ? (
                        <span>বুকিং প্রসেস হচ্ছে...</span>
                      ) : (
                        <div className="flex items-center justify-center gap-2">
                          <Ticket className="w-5 h-5" />
                          <span>সিট নিশ্চিত করুন ও টিকিট নিন</span>
                        </div>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 5. SAFETY & CONTACT GUIDELINE ================= */}
      <section className="py-16 bg-white border-t border-slate-200/80">
        <div className="container mx-auto px-4 max-w-4xl text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" />
            <span>অভিভাবকদের জন্য নিরাপত্তা ও জরুরি তথ্য</span>
          </div>

          <h3 className="text-2xl sm:text-3xl font-bold text-slate-900">
            শিক্ষা সফরের সার্বক্ষণিক দায়িত্ব ও হেল্পলাইন
          </h3>

          <p className="text-slate-600 text-sm max-w-2xl mx-auto leading-relaxed">
            মাদরাসার অভিজ্ঞ ওস্তাদ ও শিক্ষিকাগণ বাসে এবং পার্কে প্রতিটি শিক্ষার্থীর সার্বক্ষণিক নিরাপত্তা ও দেখাশোনা নিশ্চিত করবেন। যেকোনো প্রয়োজনে নিচের নম্বরগুলোতে সরাসরি যোগাযোগ করতে পারেন:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
            <a
              href="tel:01820811511"
              className="p-4 rounded-2xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 transition-all flex items-center justify-center gap-3 font-bold text-slate-800"
            >
              <Phone className="w-4 h-4 text-emerald-600" />
              <span>01820-811511</span>
            </a>

            <a
              href="tel:01581818368"
              className="p-4 rounded-2xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 transition-all flex items-center justify-center gap-3 font-bold text-slate-800"
            >
              <Phone className="w-4 h-4 text-emerald-600" />
              <span>01581-818368</span>
            </a>

            <a
              href="tel:01312200043"
              className="p-4 rounded-2xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 transition-all flex items-center justify-center gap-3 font-bold text-slate-800"
            >
              <Phone className="w-4 h-4 text-emerald-600" />
              <span>01312-200043</span>
            </a>
          </div>
        </div>
      </section>

      {/* ================= DIGITAL TICKET / BOARDING PASS MODAL ================= */}
      <Dialog open={ticketModalOpen} onOpenChange={setTicketModalOpen}>
        <DialogContent className="max-w-4xl p-4 sm:p-6 rounded-3xl bg-slate-900 border-emerald-500/30 text-white overflow-hidden max-h-[95vh] flex flex-col justify-between">
          <DialogHeader className="pb-2">
            <DialogTitle className="text-base sm:text-lg font-bold flex items-center justify-between text-white">
              <span>মাশাআল্লাহ! আপনার বাস টিকিট ইস্যু সম্পন্ন হয়েছে 🎉</span>
            </DialogTitle>
          </DialogHeader>

          {/* Ticket Display Container with horizontal scroll for mobile safety */}
          <div className="overflow-x-auto py-2 my-auto px-1 flex justify-center w-full">
            {generatedTicket && (
              <TourTicketCard
                registration={generatedTicket}
                id="printable-ticket-content"
              />
            )}
          </div>

          {/* Dialog Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center gap-3 pt-3 border-t border-white/10 mt-2">
            <Button
              onClick={handleDownloadPDF}
              disabled={downloadingPdf}
              className="w-full sm:flex-1 py-5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-bold text-sm gap-2 shadow-lg shadow-emerald-500/20"
            >
              <Download className="w-4 h-4" />
              <span>{downloadingPdf ? "পিডিএফ প্রস্তুত হচ্ছে..." : "পিডিএফ ডাউনলোড করুন (Save as PDF)"}</span>
            </Button>

            <Button
              onClick={handlePrintTicket}
              variant="outline"
              className="w-full sm:w-auto py-5 px-5 rounded-xl border-white/20 bg-white/10 hover:bg-white/20 text-white font-bold text-sm gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>প্রিন্ট (Print)</span>
            </Button>

            <Button
              onClick={handleShareTicket}
              variant="outline"
              className="w-full sm:w-auto py-5 px-5 rounded-xl border-white/20 bg-white/10 hover:bg-white/20 text-white font-bold text-sm gap-2"
            >
              <Share2 className="w-4 h-4" />
              <span>শেয়ার (Share)</span>
            </Button>

            <Button
              onClick={() => setTicketModalOpen(false)}
              variant="ghost"
              className="text-slate-400 hover:text-white text-xs px-3"
            >
              বন্ধ করুন
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
