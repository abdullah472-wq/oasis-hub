import React, { useState, useEffect, useMemo } from "react";
import {
  Bus,
  Users,
  CreditCard,
  Shirt,
  Download,
  Printer,
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  Phone,
  MessageSquare,
  Search,
  RotateCw,
  ExternalLink,
  Copy,
  Check,
  AlertTriangle,
  Gift,
  Ticket,
  Settings,
  Calendar,
  Pencil,
} from "lucide-react";
import TourTicketCard from "@/components/tour/TourTicketCard";
import { downloadTicketAsPDF, printTourTicketsPortrait } from "@/lib/ticketPdfService";
import { AdminLayout } from "@/components/admin/layout/AdminLayout";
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
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  getTourBuses,
  getTourRegistrations,
  getTourSettings,
  saveTourSettings,
  calculateTourStats,
  addTourBus,
  updateTourBus,
  deleteTourBus,
  registerStudentForTour,
  updateRegistrationStatus,
  deleteTourRegistration,
  generateBusSeatMatrix,
  syncTourDataFromCloud,
} from "@/lib/tourService";
import type {
  TourBus,
  TourRegistration,
  TourBranch,
  TourBookingType,
  JerseySize,
  TourPaymentStatus,
  TourSettings,
} from "@/types/tour";

export default function AdminTour() {
  const [buses, setBuses] = useState<TourBus[]>([]);
  const [registrations, setRegistrations] = useState<TourRegistration[]>([]);
  const [tourSettings, setTourSettings] = useState<TourSettings>(() => getTourSettings());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [branchFilter, setBranchFilter] = useState<string>("all");
  const [busFilter, setBusFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Add / Edit Bus Modal
  const [isAddBusOpen, setIsAddBusOpen] = useState(false);
  const [editingBus, setEditingBus] = useState<TourBus | null>(null);
  const [newBusName, setNewBusName] = useState("");
  const [newBusBranch, setNewBusBranch] = useState<TourBranch>("boys");
  const [newBusSeats, setNewBusSeats] = useState(45);
  const [newBusDriver, setNewBusDriver] = useState("");
  const [newBusPhone, setNewBusPhone] = useState("");
  const [newBusPlate, setNewBusPlate] = useState("");

  // Add Offline Registration Modal
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [offlineBookingType, setOfflineBookingType] = useState<TourBookingType>("student");
  const offlineIsGuest = offlineBookingType === "guest";
  const offlineIsGuardian = offlineBookingType === "guardian";
  const offlineIsTeacher = offlineBookingType === "teacher";
  const [offlineStudentId, setOfflineStudentId] = useState("");
  const [offlineName, setOfflineName] = useState("");
  const [offlineBranch, setOfflineBranch] = useState<TourBranch>("boys");
  const [offlineClass, setOfflineClass] = useState("");
  const [offlinePhone, setOfflinePhone] = useState("");
  const [offlineBusId, setOfflineBusId] = useState("");
  const [offlineSeat, setOfflineSeat] = useState("");
  const [offlineJersey, setOfflineJersey] = useState<JerseySize>("22");
  const [offlinePayment, setOfflinePayment] = useState<"cash_office" | "bkash" | "free_offer">("cash_office");

  // Copy helper
  const [copiedJersey, setCopiedJersey] = useState(false);
  const [viewTicket, setViewTicket] = useState<TourRegistration | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const loadData = () => {
    setLoading(true);
    setBuses(getTourBuses());
    setRegistrations(getTourRegistrations());
    setLoading(false);
  };

  useEffect(() => {
    loadData();
    void syncTourDataFromCloud();
    const handleFocus = () => void syncTourDataFromCloud();
    const pollInterval = setInterval(() => void syncTourDataFromCloud(), 10000);

    window.addEventListener("tour_buses_updated", loadData);
    window.addEventListener("tour_registrations_updated", loadData);
    window.addEventListener("focus", handleFocus);
    return () => {
      clearInterval(pollInterval);
      window.removeEventListener("tour_buses_updated", loadData);
      window.removeEventListener("tour_registrations_updated", loadData);
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  const stats = useMemo(() => calculateTourStats(registrations), [registrations]);

  // Filtered registrations
  const filteredRegistrations = useMemo(() => {
    return registrations.filter((r) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchId = r.studentId.toLowerCase().includes(q);
        const matchName = r.studentNameBn.toLowerCase().includes(q);
        const matchPhone = r.guardianPhone.includes(q);
        const matchTicket = r.ticketNumber.toLowerCase().includes(q);
        const matchSeat = r.seatNumber.toLowerCase().includes(q);
        const matchClass = (r.classGrade || "").toLowerCase().includes(q);
        if (!matchId && !matchName && !matchPhone && !matchTicket && !matchSeat && !matchClass) return false;
      }

      // Branch
      if (branchFilter !== "all" && r.branch !== branchFilter) return false;

      // Bus
      if (busFilter !== "all" && r.busId !== busFilter) return false;

      // Status
      if (statusFilter !== "all" && r.paymentStatus !== statusFilter) return false;

      return true;
    });
  }, [registrations, searchQuery, branchFilter, busFilter, statusFilter]);

  const openAddBusModal = () => {
    setEditingBus(null);
    setNewBusName("");
    setNewBusBranch("boys");
    setNewBusSeats(45);
    setNewBusDriver("");
    setNewBusPhone("");
    setNewBusPlate("");
    setIsAddBusOpen(true);
  };

  const openEditBusModal = (bus: TourBus) => {
    setEditingBus(bus);
    setNewBusName(bus.name || "");
    setNewBusBranch(bus.branch);
    setNewBusSeats(bus.totalSeats || 45);
    setNewBusDriver(bus.driverName || "");
    setNewBusPhone(bus.driverPhone || "");
    setNewBusPlate(bus.busNumberPlate || "");
    setIsAddBusOpen(true);
  };

  // Handle Add / Edit Bus
  const handleAddBusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingBus) {
        const bookedOnBus = registrations.filter((r) => r.busId === editingBus.id).length;
        const requestedSeats = Number(newBusSeats) || 45;
        if (requestedSeats < bookedOnBus) {
          toast.error(`এই বাসে ইতিমধ্যে ${bookedOnBus}টি সিট বুক করা আছে। আসন সংখ্যা এর কম হতে পারবে না।`);
          return;
        }
        await updateTourBus(editingBus.id, {
          name: newBusName,
          branch: newBusBranch,
          totalSeats: requestedSeats,
          driverName: newBusDriver,
          driverPhone: newBusPhone,
          busNumberPlate: newBusPlate,
        });
        toast.success("বাসের তথ্য সফলভাবে আপডেট করা হয়েছে!");
      } else {
        await addTourBus({
          name: newBusName,
          branch: newBusBranch,
          totalSeats: Number(newBusSeats) || 45,
          driverName: newBusDriver,
          driverPhone: newBusPhone,
          busNumberPlate: newBusPlate,
        });
        toast.success("নতুন বাস সফলভাবে যুক্ত করা হয়েছে!");
      }

      setIsAddBusOpen(false);
      setEditingBus(null);
      setNewBusName("");
      setNewBusDriver("");
      setNewBusPhone("");
      setNewBusPlate("");
      loadData();
    } catch (err: any) {
      toast.error(err.message || "বাস সংরক্ষণ করতে ব্যর্থ হয়েছে।");
    }
  };

  // Handle Delete Bus
  const handleDeleteBus = async (bus: TourBus) => {
    const hasRegistrations = registrations.some((r) => r.busId === bus.id);
    if (hasRegistrations) {
      toast.error("এই বাসে ইতিমধ্যে শিক্ষার্থী বুকিং রয়েছে! আগে বুকিং বাতিল করুন বা অন্য বাসে সরান।");
      return;
    }

    if (confirm(`আপনি কি সত্যিই "${bus.name}" মুছে ফেলতে চান?`)) {
      await deleteTourBus(bus.id);
      toast.success("বাস মুছে ফেলা হয়েছে!");
      loadData();
    }
  };

  // Offline registration available seats for offline modal
  const offlineBusSeats = useMemo(() => {
    if (!offlineBusId) return [];
    return generateBusSeatMatrix(offlineBusId).filter((s) => !s.isBooked && !s.isReservedForStaff);
  }, [offlineBusId, registrations]);

  // Handle Offline Student / Guardian / Guest Registration
  const handleOfflineStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((offlineBookingType === "student" || offlineBookingType === "guardian") && !offlineStudentId.trim()) {
      toast.error("শিক্ষার্থী আইডি (Student ID) প্রদান বাধ্যতামূলক!");
      return;
    }
    if (!offlineSeat) {
      toast.error("অনুগ্রহ করে একটি খালি সিট নির্বাচন করুন!");
      return;
    }

    try {
      const res = await registerStudentForTour({
        bookingType: offlineBookingType,
        isGuest: offlineIsGuest,
        guestRelation: offlineIsGuest
          ? offlineClass.trim() || "অতিথি (Guest)"
          : offlineIsGuardian
          ? offlineClass.trim() || "অভিভাবক (Guardian)"
          : offlineIsTeacher
          ? offlineClass.trim() || "ওস্তাদ / শিক্ষক (Teacher)"
          : undefined,
        studentId: offlineStudentId.trim(),
        studentNameBn: offlineName.trim(),
        branch: offlineBranch,
        classGrade: offlineIsGuest
          ? offlineClass.trim() || "অতিথি (Guest)"
          : offlineIsGuardian
          ? offlineClass.trim() || "অভিভাবক (Guardian)"
          : offlineIsTeacher
          ? offlineClass.trim() || "ওস্তাদ / শিক্ষক (Teacher)"
          : offlineClass.trim(),
        guardianPhone: offlinePhone.trim(),
        busId: offlineBusId,
        seatNumber: offlineSeat,
        jerseySize: offlineJersey,
        paymentMethod:
          (offlineIsGuest || offlineIsGuardian || offlineIsTeacher) && offlinePayment === "free_offer"
            ? "cash_office"
            : offlinePayment,
      });

      if (!res.success) {
        toast.error(res.error || "বুকিং ব্যর্থ হয়েছে।");
        return;
      }

      toast.success(
        offlineIsGuest
          ? "অতিথির সিট বুকিং সফলভাবে যুক্ত হয়েছে!"
          : offlineIsGuardian
          ? "অভিভাবকের সিট বুকিং সফলভাবে যুক্ত হয়েছে!"
          : offlineIsTeacher
          ? "ওস্তাদের সিট বুকিং সফলভাবে যুক্ত হয়েছে!"
          : "অফলাইন শিক্ষার্থী সফলভাবে বুকিং তালিকায় যুক্ত হয়েছে!"
      );
      setIsAddStudentOpen(false);
      setOfflineBookingType("student");
      setOfflineStudentId("");
      setOfflineName("");
      setOfflineClass("");
      setOfflinePhone("");
      setOfflineSeat("");
      loadData();
    } catch (err: any) {
      toast.error(err.message || "ত্রুটি ঘটেছে।");
    }
  };

  // Copy Jersey text
  const handleCopyJerseySummary = () => {
    const totalBoysJerseys =
      stats.jerseyBreakdown["20"] +
      stats.jerseyBreakdown["22"] +
      stats.jerseyBreakdown["24"] +
      stats.jerseyBreakdown["26"];

    const text = `*আননূর তাহফিজুল কুরআন মাদ্রাসা - শিক্ষা সফর ২০২৬*\n` +
      `*টি-শার্ট / জার্সি ও মাথার ব্যাজের সারসংক্ষেপ:*\n` +
      `• সাইজ ২০ (20): ${stats.jerseyBreakdown["20"]} টি\n` +
      `• সাইজ ২২ (22): ${stats.jerseyBreakdown["22"]} টি\n` +
      `• সাইজ ২৪ (24): ${stats.jerseyBreakdown["24"]} টি\n` +
      `• সাইজ ২৬ (26): ${stats.jerseyBreakdown["26"]} টি\n` +
      `-------------------------\n` +
      `*সর্বমোট টি-শার্ট:* ${totalBoysJerseys} টি\n` +
      `🎀 *মোট মাথার ব্যাজ:* ${stats.headBadgeCount} টি`;

    navigator.clipboard.writeText(text);
    setCopiedJersey(true);
    toast.success("জার্সি অর্ডারের তালিকা কপি করা হয়েছে! দর্জি বা প্রেসে পেস্ট করে পাঠাতে পারেন।");
    setTimeout(() => setCopiedJersey(false), 2500);
  };

  const handlePrintRollCallSheet = () => {
    const listToPrint = filteredRegistrations;
    if (listToPrint.length === 0) {
      toast.error("প্রিন্ট করার মতো কোনো নিবন্ধন পাওয়া যায়নি।");
      return;
    }

    const existingIframe = document.getElementById("rollcall-print-iframe");
    if (existingIframe) {
      existingIframe.remove();
    }

    const iframe = document.createElement("iframe");
    iframe.id = "rollcall-print-iframe";
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "none";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (!doc) {
      window.print();
      return;
    }

    // Group registrations by bus
    const busGroups = buses
      .map((bus) => ({
        bus,
        passengers: listToPrint
          .filter((r) => r.busId === bus.id)
          .sort((a, b) => a.seatNumber.localeCompare(b.seatNumber, undefined, { numeric: true })),
      }))
      .filter((g) => g.passengers.length > 0);

    const sectionsHtml = busGroups
      .map(
        ({ bus, passengers }, groupIdx) => `
      <div class="bus-section ${groupIdx > 0 ? "page-break" : ""}">
        <div class="bus-header">
          <div>
            <h2>🚌 ${bus.name}</h2>
            <p class="bus-meta">
              মোট যাত্রী: <strong>${passengers.length} জন</strong>
              ${bus.busNumberPlate ? ` | গাড়ি নং: <strong>${bus.busNumberPlate}</strong>` : ""}
              ${bus.driverName ? ` | ড্রাইভার: <strong>${bus.driverName}</strong> (${bus.driverPhone || ""})` : ""}
            </p>
          </div>
          <div class="branch-badge ${bus.branch === "boys" ? "boys" : "girls"}">
            ${bus.branch === "boys" ? "ছাত্র শাখা (Boys)" : "ছাত্রী শাখা (Girls)"}
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width: 30px; text-align:center;">ক্রম</th>
              <th style="width: 40px; text-align:center;">সিট</th>
              <th style="width: 82px;">আইডি নং</th>
              <th>যাত্রীর নাম</th>
              <th style="width: 92px;">শ্রেণি / ধরন</th>
              ${bus.branch === "boys" ? '<th style="width: 48px; text-align:center;">টি-শার্ট</th>' : ""}
              <th style="width: 92px;">মোবাইল নম্বর</th>
              <th class="check-head" style="width: 56px; text-align:center;">টিকিট</th>
              <th class="check-head" style="width: 66px; text-align:center;">দুপুরের খাবার</th>
              <th class="check-head" style="width: 46px; text-align:center;">যাওয়া</th>
              <th class="check-head" style="width: 46px; text-align:center;">আসা</th>
            </tr>
          </thead>
          <tbody>
            ${passengers
              .map(
                (p, idx) => `
              <tr>
                <td style="text-align:center;">${idx + 1}</td>
                <td style="text-align:center; font-weight:700; color:#1d4ed8;">${p.seatNumber}</td>
                <td style="font-family:monospace; font-weight:700;">${p.studentId}</td>
                <td>
                  <strong>${p.studentNameBn}</strong>
                  ${p.isGuest ? '<span class="guest-tag">Guest</span>' : ""}
                </td>
                <td>${p.classGrade}</td>
                ${
                  bus.branch === "boys"
                    ? `<td style="text-align:center; font-weight:700;">${p.jerseySize && p.jerseySize !== "N/A" ? p.jerseySize : "—"}</td>`
                    : ""
                }
                <td style="font-family:monospace;">${p.guardianPhone}</td>
                <td class="check-cell"><span class="checkbox"></span></td>
                <td class="check-cell"><span class="checkbox"></span></td>
                <td class="check-cell"><span class="checkbox"></span></td>
                <td class="check-cell"><span class="checkbox"></span></td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>

        <div class="signature-row">
          <div>তারিখ: ${new Date().toLocaleDateString("bn-BD")}</div>
          <div class="sig-line">বাস ইনচার্জ / দায়িত্বশীল ওস্তাদের স্বাক্ষর</div>
        </div>
      </div>
    `
      )
      .join("");

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html lang="bn">
        <head>
          <meta charset="utf-8" />
          <title>হাজিরা শিট - ${tourSettings.tourTitle}</title>
          <link rel="preconnect" href="https://fonts.googleapis.com">
          <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
          <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap" rel="stylesheet">
          <style>
            @page {
              size: A4 portrait;
              margin: 12mm 10mm;
            }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            body {
              font-family: 'Hind Siliguri', sans-serif;
              margin: 0;
              padding: 0;
              color: #0f172a;
              font-size: 12px;
              background: #fff;
            }
            .doc-header {
              display: flex;
              align-items: center;
              justify-content: space-between;
              border-bottom: 2px solid #0f224a;
              padding-bottom: 10px;
              margin-bottom: 14px;
            }
            .brand {
              display: flex;
              align-items: center;
              gap: 10px;
            }
            .brand img {
              width: 44px;
              height: 44px;
              object-fit: contain;
            }
            .brand h1 {
              margin: 0;
              font-size: 18px;
              color: #0f224a;
              font-weight: 700;
            }
            .brand p {
              margin: 2px 0 0;
              font-size: 11px;
              color: #475569;
            }
            .tour-meta {
              text-align: right;
              font-size: 11px;
              line-height: 1.45;
            }
            .tour-meta strong {
              color: #ea580c;
              font-size: 13px;
            }
            .page-break {
              page-break-before: always;
              margin-top: 12px;
            }
            .bus-header {
              display: flex;
              align-items: center;
              justify-content: space-between;
              background: #f1f5f9;
              border: 1px solid #cbd5e1;
              border-left: 4px solid #0f224a;
              border-radius: 6px;
              padding: 8px 12px;
              margin-bottom: 10px;
            }
            .bus-header h2 {
              margin: 0;
              font-size: 14px;
              color: #0f224a;
            }
            .bus-meta {
              margin: 2px 0 0;
              font-size: 11px;
              color: #475569;
            }
            .branch-badge {
              font-size: 11px;
              font-weight: 700;
              padding: 3px 10px;
              border-radius: 999px;
            }
            .branch-badge.boys {
              background: #dbeafe;
              color: #1e40af;
              border: 1px solid #93c5fd;
            }
            .branch-badge.girls {
              background: #ffe4e6;
              color: #9f1239;
              border: 1px solid #fda4af;
            }
            table {
              width: 100%;
              table-layout: fixed;
              border-collapse: collapse;
              font-size: 11px;
            }
            th, td {
              border: 1px solid #cbd5e1;
              padding: 5px 6px;
              text-align: left;
              overflow-wrap: anywhere;
            }
            th {
              background: #0f224a;
              color: #ffffff;
              font-weight: 600;
              line-height: 1.3;
            }
            tr:nth-child(even) td {
              background: #f8fafc;
            }
            tr {
              page-break-inside: avoid;
            }
            .guest-tag {
              display: inline-block;
              font-size: 9px;
              background: #fef3c7;
              color: #92400e;
              border: 1px solid #fcd34d;
              padding: 0 4px;
              border-radius: 4px;
              margin-left: 4px;
            }
            .check-head {
              font-size: 10.5px;
              padding-left: 3px;
              padding-right: 3px;
            }
            .check-cell {
              text-align: center;
              white-space: nowrap;
            }
            .checkbox {
              display: inline-block;
              width: 14px;
              height: 14px;
              border: 1.5px solid #475569;
              border-radius: 3px;
              vertical-align: middle;
            }
            .signature-row {
              display: flex;
              justify-content: space-between;
              align-items: flex-end;
              margin-top: 28px;
              font-size: 11px;
              color: #475569;
            }
            .sig-line {
              border-top: 1px dashed #475569;
              padding-top: 4px;
              min-width: 210px;
              text-align: center;
              font-weight: 600;
              color: #0f172a;
            }
          </style>
        </head>
        <body>
          <div class="doc-header">
            <div class="brand">
              <img src="/site-logo.png" alt="Logo" />
              <div>
                <h1>আননূর তাহফিজুল কুরআন মাদরাসা</h1>
                <p>বাসভিত্তিক যাত্রী তালিকা ও উপস্থিতি শিট (Roll Call Sheet)</p>
              </div>
            </div>
            <div class="tour-meta">
              <strong>${tourSettings.tourTitle}</strong><br />
              গন্তব্য: ${tourSettings.destination}<br />
              তারিখ: ${tourSettings.tourDate} | ছাড়ার সময়: ${tourSettings.departureTime}
            </div>
          </div>

          ${sectionsHtml}
        </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    }, 450);
  };

  const handlePrintAdminTicket = () => {
    if (!viewTicket) {
      window.print();
      return;
    }
    printTourTicketsPortrait(
      [viewTicket],
      tourSettings,
      `শিক্ষা সফর ২০২৬ - বাস টিকেট (${viewTicket.studentNameBn})`
    );
  };

  const handleBatchPrintTickets = () => {
    if (filteredRegistrations.length === 0) {
      toast.error("প্রিন্ট করার মতো কোনো টিকিট পাওয়া যায়নি।");
      return;
    }
    printTourTicketsPortrait(
      filteredRegistrations,
      tourSettings,
      `শিক্ষা সফর ২০২৬ - সকল বাস টিকেট (${filteredRegistrations.length} টি)`
    );
  };

  // Export CSV
  const handleExportCSV = () => {
    if (registrations.length === 0) {
      toast.error("ডাউনলোড করার মতো কোনো তথ্য নেই।");
      return;
    }

    const headers = [
      "Ticket No",
      "Student ID",
      "Student Name",
      "Branch",
      "Class/Grade",
      "Bus Name",
      "Seat No",
      "Jersey Size",
      "Guardian Phone",
      "Payment Status",
      "Paid Amount",
      "Registered At",
    ];

    const rows = registrations.map((r) => [
      r.ticketNumber,
      `"${r.studentId}"`,
      `"${r.studentNameBn}"`,
      r.branch === "boys" ? "ছাত্র" : "ছাত্রী",
      `"${r.classGrade}"`,
      `"${r.busName}"`,
      r.seatNumber,
      r.jerseySize,
      `"${r.guardianPhone}"`,
      r.paymentStatus === "paid" ? "পরিশোধিত" : r.paymentStatus === "free_admission" ? "ফ্রি অফার" : "পেন্ডিং",
      r.paidAmount || 0,
      new Date(r.registeredAt).toLocaleDateString("bn-BD"),
    ]);

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `annoor_tour_2026_registrations_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <AdminLayout
      title="শিক্ষা সফর – ২০২৬"
      subtitle="বার্ষিক শিক্ষা সফর নন্দন পার্ক (বাস, আসন ও শিক্ষার্থী বুকিং ব্যবস্থাপনা)"
    >
      <div className="space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card p-4 rounded-2xl border border-border/80 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-emerald-600 text-white px-3 py-1 text-xs">
              সফর তারিখ: {tourSettings.tourDate}
            </Badge>
            <Badge variant="outline" className="text-slate-600 text-xs">
              সময়: {tourSettings.departureTime}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsSettingsOpen(true)}
              className="gap-1.5 text-xs rounded-xl h-7 px-2.5 border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>তারিখ ও সময় সেট করুন</span>
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/tour-2026"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>পাবলিক ল্যান্ডিং পেজ</span>
            </a>

            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              className="gap-1.5 text-xs rounded-xl"
            >
              <Download className="w-3.5 h-3.5" />
              <span>এক্সেল / CSV</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handlePrintRollCallSheet}
              className="gap-1.5 text-xs rounded-xl"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>প্রিন্ট শিট</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleBatchPrintTickets}
              className="gap-1.5 text-xs rounded-xl border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
            >
              <Ticket className="w-3.5 h-3.5" />
              <span>টিকিট প্রিন্ট (৪টি/পাতা)</span>
            </Button>

            <Button
              size="sm"
              onClick={openAddBusModal}
              className="gap-1.5 text-xs rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>নতুন বাস যুক্ত করুন</span>
            </Button>

            <Button
              size="sm"
              onClick={() => {
                if (buses.length > 0) {
                  setOfflineBusId(buses[0].id);
                }
                setIsAddStudentOpen(true);
              }}
              className="gap-1.5 text-xs rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ম্যানুয়াল বুকিং এন্ট্রি</span>
            </Button>
          </div>
        </div>

        {/* 1. TOP KPI STATS CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <Card className="rounded-2xl border-border/80 p-4 bg-card shadow-xs">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-semibold">মোট বুকিং</span>
              <Users className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold text-foreground">
              {stats.totalRegistrations} <span className="text-xs font-normal text-muted-foreground">জন</span>
            </div>
            <div className="text-[11px] text-muted-foreground mt-1 flex items-center gap-2">
              <span>👦 ছাত্র: {stats.boysCount}</span>
              <span>•</span>
              <span>👧 ছাত্রী: {stats.girlsCount}</span>
            </div>
          </Card>

          <Card className="rounded-2xl border-border/80 p-4 bg-card shadow-xs">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-semibold">সংগৃহীত সফর ফি</span>
              <CreditCard className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-bold text-blue-600">
              ৳ {stats.totalAmountCollected.toLocaleString("bn-BD")}
            </div>
            <div className="text-[11px] text-emerald-600 mt-1">
              পরিশোধিত: {stats.totalPaidCount} জন
            </div>
          </Card>

          <Card className="rounded-2xl border-border/80 p-4 bg-amber-50/50 border-amber-200 shadow-xs">
            <div className="flex items-center justify-between text-amber-800 mb-1">
              <span className="text-xs font-semibold">নতুন ভর্তি (ফ্রি অফার)</span>
              <Gift className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-2xl font-bold text-amber-700">
              {stats.totalFreeAdmissionCount} <span className="text-xs font-normal">জন</span>
            </div>
            <div className="text-[11px] text-amber-800 mt-1">
              সফর সম্পূর্ণ ফ্রি উপহার
            </div>
          </Card>

          <Card className="rounded-2xl border-border/80 p-4 bg-card shadow-xs">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-semibold">পেন্ডিং পেমেন্ট</span>
              <Clock className="w-4 h-4 text-rose-500" />
            </div>
            <div className="text-2xl font-bold text-rose-600">
              {stats.totalPendingCount} <span className="text-xs font-normal text-muted-foreground">জন</span>
            </div>
            <div className="text-[11px] text-muted-foreground mt-1">
              অফিসে টাকা জমা অপেক্ষমাণ
            </div>
          </Card>

          <Card className="rounded-2xl border-border/80 p-4 bg-card shadow-xs col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between text-muted-foreground mb-1">
              <span className="text-xs font-semibold">মোট অ্যাক্টিভ বাস</span>
              <Bus className="w-4 h-4 text-purple-600" />
            </div>
            <div className="text-2xl font-bold text-purple-700">
              {buses.length} <span className="text-xs font-normal text-muted-foreground">টি</span>
            </div>
            <div className="text-[11px] text-muted-foreground mt-1">
              মোট আসন: {buses.reduce((acc, b) => acc + (b.totalSeats || 45), 0)} টি
            </div>
          </Card>
        </div>

        {/* 2. SMART JERSEY BREAKDOWN & BUS OVERVIEW ROW */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Jersey Breakdown Card (5 cols) */}
          <Card className="lg:col-span-5 rounded-3xl border-border/80 bg-card shadow-xs">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Shirt className="w-4 h-4 text-blue-600" />
                  <span>জার্সি ও মাথার ব্যাজের হিসাব</span>
                </CardTitle>
                <CardDescription className="text-xs">
                  ছাত্রদের টি-শার্ট ও ছাত্রীদের মাথার ব্যাজের স্বয়ংক্রিয় গণনা
                </CardDescription>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyJerseySummary}
                className="h-8 text-xs gap-1 rounded-xl"
              >
                {copiedJersey ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>কপি হয়েছে</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>মেসেজ কপি</span>
                  </>
                )}
              </Button>
            </CardHeader>

            <CardContent className="space-y-3">
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 text-center">
                <div className="bg-muted/50 p-2.5 rounded-2xl border border-border/60">
                  <span className="text-[10px] text-muted-foreground block font-bold">সাইজ 20</span>
                  <span className="text-lg font-black text-foreground">{stats.jerseyBreakdown["20"]}</span>
                </div>
                <div className="bg-muted/50 p-2.5 rounded-2xl border border-border/60">
                  <span className="text-[10px] text-muted-foreground block font-bold">সাইজ 22</span>
                  <span className="text-lg font-black text-foreground">{stats.jerseyBreakdown["22"]}</span>
                </div>
                <div className="bg-muted/50 p-2.5 rounded-2xl border border-border/60">
                  <span className="text-[10px] text-muted-foreground block font-bold">সাইজ 24</span>
                  <span className="text-lg font-black text-foreground">{stats.jerseyBreakdown["24"]}</span>
                </div>
                <div className="bg-muted/50 p-2.5 rounded-2xl border border-border/60">
                  <span className="text-[10px] text-muted-foreground block font-bold">সাইজ 26</span>
                  <span className="text-lg font-black text-foreground">{stats.jerseyBreakdown["26"]}</span>
                </div>
                <div className="bg-rose-50/70 p-2.5 rounded-2xl border border-rose-200/80 col-span-2 sm:col-span-1">
                  <span className="text-[10px] text-rose-700 block font-bold">🎀 ব্যাজ</span>
                  <span className="text-lg font-black text-rose-700">{stats.headBadgeCount}</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-blue-50/60 border border-blue-200/60 text-xs text-blue-900 flex items-center justify-between">
                <span>মোট টি-শার্ট:</span>
                <strong className="text-sm font-bold text-blue-700">
                  {stats.jerseyBreakdown["20"] + stats.jerseyBreakdown["22"] + stats.jerseyBreakdown["24"] + stats.jerseyBreakdown["26"]} টি
                </strong>
              </div>

              <div className="p-3 rounded-2xl bg-rose-50/70 border border-rose-200/70 text-xs text-rose-900 flex items-center justify-between">
                <span>🎀 মোট মাথার ব্যাজ:</span>
                <strong className="text-sm font-bold text-rose-700">
                  {stats.headBadgeCount} টি
                </strong>
              </div>
            </CardContent>
          </Card>

          {/* Bus Fleet Overview (7 cols) */}
          <Card className="lg:col-span-7 rounded-3xl border-border/80 bg-card shadow-xs">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Bus className="w-4 h-4 text-purple-600" />
                  <span>বাসের তালিকা ও সিটের অবস্থা</span>
                </CardTitle>
                <CardDescription className="text-xs">
                  বাস ফুল হলে সহজেই নতুন বাস যুক্ত করতে পারবেন
                </CardDescription>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={openAddBusModal}
                className="h-8 text-xs gap-1 rounded-xl"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>নতুন বাস</span>
              </Button>
            </CardHeader>

            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {buses.map((bus) => {
                  const busRegs = registrations.filter((r) => r.busId === bus.id);
                  const bookedCount = busRegs.length;
                  const totalSeats = bus.totalSeats || 45;
                  const remainingSeats = Math.max(0, totalSeats - bookedCount);
                  const isFull = remainingSeats === 0;

                  return (
                    <div
                      key={bus.id}
                      className={`p-4 rounded-2xl border transition-all ${
                        isFull
                          ? "bg-rose-50/50 border-rose-200"
                          : "bg-muted/40 border-border/80"
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-bold text-sm text-foreground flex items-center gap-2">
                            <span>{bus.name}</span>
                            <Badge
                              variant="outline"
                              className={`text-[10px] ${
                                bus.branch === "boys"
                                  ? "bg-blue-100 text-blue-800 border-blue-300"
                                  : "bg-rose-100 text-rose-800 border-rose-300"
                              }`}
                            >
                              {bus.branch === "boys" ? "ছাত্র" : "ছাত্রী"}
                            </Badge>
                          </div>
                          {bus.busNumberPlate && (
                            <div className="text-[11px] text-muted-foreground mt-0.5 font-mono">
                              {bus.busNumberPlate}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditBusModal(bus)}
                            className="h-7 w-7 text-slate-600 hover:bg-slate-100 hover:text-blue-600"
                            title="বাস এডিট করুন"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          {buses.length > 2 && bookedCount === 0 && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteBus(bus)}
                              className="h-7 w-7 text-rose-600 hover:bg-rose-50"
                              title="বাস মুছে ফেলুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">বুকিং:</span>
                        <span className="font-bold">
                          {bookedCount} / {totalSeats} সিট
                        </span>
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden mt-1.5">
                        <div
                          className={`h-full rounded-full transition-all ${
                            isFull ? "bg-rose-600" : "bg-emerald-500"
                          }`}
                          style={{ width: `${Math.min(100, (bookedCount / totalSeats) * 100)}%` }}
                        />
                      </div>

                      <div className="mt-2 text-right">
                        {isFull ? (
                          <span className="text-[11px] font-bold text-rose-600">সব আসন পূর্ণ</span>
                        ) : (
                          <span className="text-[11px] text-emerald-700 font-semibold">
                            খালি আসন: {remainingSeats} টি
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 3. REGISTRATIONS DATA TABLE SECTION */}
        <Card className="rounded-3xl border-border/80 bg-card shadow-xs">
          <CardHeader className="p-5 border-b border-border/60">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <CardTitle className="text-lg font-bold">নিবন্ধনকারী শিক্ষার্থীদের তালিকা</CardTitle>
                <CardDescription className="text-xs">
                  মোট {filteredRegistrations.length} জন শিক্ষার্থীর তালিকা প্রদর্শিত হচ্ছে
                </CardDescription>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Search */}
                <div className="relative w-full sm:w-56">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="আইডি, নাম বা ফোন..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8 text-xs h-9 rounded-xl"
                  />
                </div>

                {/* Branch Filter */}
                <Select value={branchFilter} onValueChange={setBranchFilter}>
                  <SelectTrigger className="w-[120px] text-xs h-9 rounded-xl">
                    <SelectValue placeholder="শাখা" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">সব শাখা</SelectItem>
                    <SelectItem value="boys">ছাত্র শাখা</SelectItem>
                    <SelectItem value="girls">ছাত্রী শাখা</SelectItem>
                  </SelectContent>
                </Select>

                {/* Status Filter */}
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[130px] text-xs h-9 rounded-xl">
                    <SelectValue placeholder="পেমেন্ট" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">সব স্ট্যাটাস</SelectItem>
                    <SelectItem value="paid">পরিশোধিত</SelectItem>
                    <SelectItem value="free_admission">ফ্রি অফার</SelectItem>
                    <SelectItem value="pending">পেন্ডিং</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {filteredRegistrations.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground">
                <Users className="w-10 h-10 mx-auto text-muted-foreground/40 mb-2" />
                <p className="text-sm font-semibold">কোনো নিবন্ধন পাওয়া যায়নি।</p>
                <p className="text-xs mt-1">ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন।</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-muted/40 text-muted-foreground font-semibold border-b border-border/60">
                    <tr>
                      <th className="py-3 px-4">টিকেট নং</th>
                      <th className="py-3 px-4">Student ID</th>
                      <th className="py-3 px-4">শিক্ষার্থীর নাম</th>
                      <th className="py-3 px-4">শাখা</th>
                      <th className="py-3 px-4">শ্রেণি</th>
                      <th className="py-3 px-4">বাস ও সিট</th>
                      <th className="py-3 px-4">জার্সি / ব্যাজ</th>
                      <th className="py-3 px-4">অভিভাবক ও ফোন</th>
                      <th className="py-3 px-4">পেমেন্ট</th>
                      <th className="py-3 px-4 text-right">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {filteredRegistrations.map((item) => (
                      <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-slate-800">
                          {item.ticketNumber}
                        </td>

                        <td className="py-3 px-4 font-mono font-semibold text-emerald-700">
                          {item.studentId}
                        </td>

                        <td className="py-3 px-4 font-bold text-foreground">
                          <div className="flex items-center gap-1.5">
                            <span>{item.studentNameBn}</span>
                            {item.isGuest && (
                              <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-amber-50 text-amber-700 border-amber-300">
                                Guest
                              </Badge>
                            )}
                            {item.bookingType === "guardian" && (
                              <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-indigo-50 text-indigo-700 border-indigo-300">
                                অভিভাবক
                              </Badge>
                            )}
                            {item.bookingType === "teacher" && (
                              <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-teal-50 text-teal-700 border-teal-300">
                                ওস্তাদ
                              </Badge>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <Badge
                            variant="outline"
                            className={`text-[10px] ${
                              item.branch === "boys"
                                ? "bg-blue-50 text-blue-700 border-blue-200"
                                : "bg-rose-50 text-rose-700 border-rose-200"
                            }`}
                          >
                            {item.branch === "boys" ? "ছাত্র" : "ছাত্রী"}
                          </Badge>
                        </td>

                        <td className="py-3 px-4 text-muted-foreground">
                          {item.classGrade}
                        </td>

                        <td className="py-3 px-4">
                          <span className="font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200 mr-1.5">
                            {item.seatNumber}
                          </span>
                          <span className="text-[11px] text-muted-foreground">{item.busName}</span>
                        </td>

                        <td className="py-3 px-4 font-bold">
                          {item.jerseySize === "Head Badge" ||
                          (item.branch === "girls" && item.jerseySize === "N/A") ? (
                            <Badge variant="outline" className="text-[10px] bg-rose-50 text-rose-700 border-rose-200 font-semibold">
                              মাথার ব্যাজ
                            </Badge>
                          ) : item.jerseySize === "N/A" ? (
                            <span className="text-muted-foreground font-normal">—</span>
                          ) : (
                            item.jerseySize
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono">{item.guardianPhone}</span>
                            <a
                              href={`tel:${item.guardianPhone}`}
                              className="text-emerald-600 hover:text-emerald-700 p-1 rounded-md hover:bg-emerald-50"
                              title="কল করুন"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                            <a
                              href={`https://wa.me/88${item.guardianPhone.replace(/[^0-9]/g, "")}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-emerald-600 hover:text-emerald-700 p-1 rounded-md hover:bg-emerald-50"
                              title="হোয়াটসঅ্যাপ চ্যাট"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          {item.isGuest ? (
                            <Badge className="bg-purple-600 text-white text-[10px]">
                              অতিথি (ফ্রি)
                            </Badge>
                          ) : item.paymentStatus === "paid" ? (
                            <Badge className="bg-emerald-500 text-white text-[10px]">
                              পরিশোধিত (৳{item.paidAmount || (item.bookingType === "teacher" ? 700 : 1500)})
                            </Badge>
                          ) : item.paymentStatus === "free_admission" ? (
                            <Badge className="bg-amber-500 text-white text-[10px]">
                              নতুন ভর্তি (ফ্রি)
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-rose-600 border-rose-300 bg-rose-50 text-[10px]">
                              পেন্ডিং
                            </Badge>
                          )}
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setViewTicket(item)}
                              className="h-7 w-7 p-0 text-blue-600 hover:bg-blue-50"
                              title="বাস টিকিট দেখুন ও প্রিন্ট করুন"
                            >
                              <Ticket className="w-3.5 h-3.5" />
                            </Button>

                            {item.paymentStatus !== "paid" && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={async () => {
                                  await updateRegistrationStatus(
                                    item.id,
                                    "paid",
                                    item.bookingType === "teacher" ? 700 : 1500
                                  );
                                  toast.success("পেমেন্ট পরিশোধিত হিসেবে মার্ক করা হয়েছে!");
                                  loadData();
                                }}
                                className="h-7 px-2 text-xs text-emerald-700 hover:bg-emerald-50"
                                title="পেইড মার্ক করুন"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </Button>
                            )}

                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={async () => {
                                if (confirm(`আপনি কি "${item.studentNameBn}"-এর বুকিং বাতিল করতে চান?`)) {
                                  await deleteTourRegistration(item.id);
                                  toast.success("বুকিং বাতিল করা হয়েছে!");
                                  loadData();
                                }
                              }}
                              className="h-7 w-7 p-0 text-rose-600 hover:bg-rose-50"
                              title="বুকিং বাতিল"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* MODAL 1: ADD / EDIT BUS */}
        <Dialog
          open={isAddBusOpen}
          onOpenChange={(open) => {
            setIsAddBusOpen(open);
            if (!open) setEditingBus(null);
          }}
        >
          <DialogContent className="max-w-md rounded-3xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">
                {editingBus ? "বাসের তথ্য এডিট করুন" : "নতুন বাস যুক্ত করুন"}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {editingBus
                  ? "বাসের নাম, আসন সংখ্যা, গাড়ি নম্বর ও ড্রাইভারের তথ্য পরিবর্তন করুন"
                  : "শিক্ষার্থী সংখ্যা বাড়লে নতুন বাস যুক্ত করে আসন বৃদ্ধি করুন"}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleAddBusSubmit} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">শাখা নির্বাচন করুন *</Label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewBusBranch("boys")}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border ${
                      newBusBranch === "boys"
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-white text-slate-700 border-slate-200"
                    }`}
                  >
                    👦 ছাত্র শাখা (Boys)
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewBusBranch("girls")}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border ${
                      newBusBranch === "girls"
                        ? "bg-rose-600 text-white border-rose-600"
                        : "bg-white text-slate-700 border-slate-200"
                    }`}
                  >
                    👧 ছাত্রী শাখা (Girls)
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">বাসের নাম / টাইটেল</Label>
                <Input
                  placeholder="e.g. বাস নং ০৩ (ছাত্র শাখা)"
                  value={newBusName}
                  onChange={(e) => setNewBusName(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">মোট আসন সংখ্যা *</Label>
                  <Input
                    type="number"
                    min="20"
                    max="60"
                    value={newBusSeats}
                    onChange={(e) => setNewBusSeats(Number(e.target.value))}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">গাড়ি নম্বর (ঐচ্ছিক)</Label>
                  <Input
                    placeholder="ঢাকা মেট্রো-ব..."
                    value={newBusPlate}
                    onChange={(e) => setNewBusPlate(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">ড্রাইভারের নাম</Label>
                  <Input
                    placeholder="নাম..."
                    value={newBusDriver}
                    onChange={(e) => setNewBusDriver(e.target.value)}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">ড্রাইভারের মোবাইল</Label>
                  <Input
                    placeholder="01XXXXXXXXX"
                    value={newBusPhone}
                    onChange={(e) => setNewBusPhone(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </div>

              <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-5 rounded-xl">
                {editingBus ? "পরিবর্তন সংরক্ষণ করুন" : "বাস তৈরি করুন"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* MODAL 2: MANUAL OFFLINE ENTRY */}
        <Dialog open={isAddStudentOpen} onOpenChange={setIsAddStudentOpen}>
          <DialogContent className="max-w-lg rounded-3xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">ম্যানুয়াল বুকিং এন্ট্রি</DialogTitle>
              <DialogDescription className="text-xs">
                মাদরাসা অফিসে নগদ টাকা প্রদানকারী শিক্ষার্থীদের জন্য এন্ট্রি দিন
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleOfflineStudentSubmit} className="space-y-3.5 pt-2">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setOfflineBookingType("student")}
                  className={`py-2 px-2 rounded-xl text-xs font-bold border ${
                    offlineBookingType === "student"
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-white text-slate-700 border-slate-200"
                  }`}
                >
                  🎓 শিক্ষার্থী
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOfflineBookingType("guardian");
                    if (offlinePayment === "free_offer") setOfflinePayment("cash_office");
                  }}
                  className={`py-2 px-2 rounded-xl text-xs font-bold border ${
                    offlineBookingType === "guardian"
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-white text-slate-700 border-slate-200"
                  }`}
                >
                  👨‍👩‍👧 অভিভাবক
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOfflineBookingType("teacher");
                    if (offlinePayment === "free_offer") setOfflinePayment("cash_office");
                  }}
                  className={`py-2 px-2 rounded-xl text-xs font-bold border ${
                    offlineBookingType === "teacher"
                      ? "bg-teal-600 text-white border-teal-600"
                      : "bg-white text-slate-700 border-slate-200"
                  }`}
                >
                  👨‍🏫 ওস্তাদ (৭০০৳)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOfflineBookingType("guest");
                    if (offlinePayment === "free_offer") setOfflinePayment("cash_office");
                  }}
                  className={`py-2 px-2 rounded-xl text-xs font-bold border ${
                    offlineBookingType === "guest"
                      ? "bg-amber-600 text-white border-amber-600"
                      : "bg-white text-slate-700 border-slate-200"
                  }`}
                >
                  🤝 অতিথি (ফ্রি)
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">
                    {offlineIsGuest
                      ? "Guest ID (ঐচ্ছিক)"
                      : offlineIsTeacher
                      ? "Teacher ID (ঐচ্ছিক)"
                      : "Student ID *"}
                  </Label>
                  <Input
                    required={!offlineIsGuest && !offlineIsTeacher}
                    placeholder={
                      offlineIsGuest || offlineIsTeacher ? "ফাঁকা রাখলে অটো হবে" : "e.g. 2026-N042"
                    }
                    value={offlineStudentId}
                    onChange={(e) => setOfflineStudentId(e.target.value)}
                    className="text-xs font-mono font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">
                    {offlineIsGuest
                      ? "অতিথির নাম *"
                      : offlineIsGuardian
                      ? "অভিভাবকের নাম *"
                      : offlineIsTeacher
                      ? "ওস্তাদের নাম *"
                      : "শিক্ষার্থীর নাম *"}
                  </Label>
                  <Input
                    required
                    placeholder="নাম..."
                    value={offlineName}
                    onChange={(e) => setOfflineName(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">শাখা *</Label>
                  <Select value={offlineBranch} onValueChange={(val: TourBranch) => setOfflineBranch(val)}>
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="boys">ছাত্র</SelectItem>
                      <SelectItem value="girls">ছাত্রী</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">
                    {offlineIsGuest
                      ? "পরিচয় / সম্পর্ক"
                      : offlineIsGuardian
                      ? "সম্পর্ক *"
                      : offlineIsTeacher
                      ? "পদবি / বিভাগ"
                      : "শ্রেণি / জামাত *"}
                  </Label>
                  {offlineIsGuest || offlineIsTeacher ? (
                    <Input
                      placeholder={offlineIsTeacher ? "e.g. হিফজ বিভাগ" : "e.g. আমন্ত্রিত অতিথি"}
                      value={offlineClass}
                      onChange={(e) => setOfflineClass(e.target.value)}
                      className="text-xs h-9"
                    />
                  ) : offlineIsGuardian ? (
                    <select
                      required
                      value={offlineClass}
                      onChange={(e) => setOfflineClass(e.target.value)}
                      className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
                    >
                      <option value="">-- সম্পর্ক নির্বাচন --</option>
                      <option value="মা (Mother)">মা (Mother)</option>
                      <option value="বাবা (Father)">বাবা (Father)</option>
                      <option value="ভাই (Brother)">ভাই (Brother)</option>
                      <option value="বোন (Sister)">বোন (Sister)</option>
                      <option value="আত্মীয় (Relative)">আত্মীয় (Relative)</option>
                    </select>
                  ) : (
                    <select
                      required={offlineBookingType === "student"}
                      value={offlineClass}
                      onChange={(e) => setOfflineClass(e.target.value)}
                      className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs ring-offset-background file:border-0 file:bg-transparent file:text-xs file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                      <option value="">-- শ্রেণি নির্বাচন করুন --</option>
                      <optgroup label="সাধারণ শ্রেণি (Play থেকে ১০ম)">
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
                  )}
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">অভিভাবক ফোন *</Label>
                  <Input
                    required
                    placeholder="01XXXXXXXXX"
                    value={offlinePhone}
                    onChange={(e) => setOfflinePhone(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">বাস নির্বাচন *</Label>
                  <Select value={offlineBusId} onValueChange={setOfflineBusId}>
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue placeholder="বাস..." />
                    </SelectTrigger>
                    <SelectContent>
                      {buses
                        .filter((b) => b.branch === offlineBranch)
                        .map((b) => (
                          <SelectItem key={b.id} value={b.id}>
                            {b.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">খালি সিট নির্বাচন *</Label>
                  <Select value={offlineSeat} onValueChange={setOfflineSeat}>
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue placeholder="সিট..." />
                    </SelectTrigger>
                    <SelectContent>
                      {offlineBusSeats.map((s) => (
                        <SelectItem key={s.seatNumber} value={s.seatNumber}>
                          সিট {s.seatNumber}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-3 grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">টি-শার্ট / মাথার ব্যাজ</Label>
                  <Select value={offlineJersey} onValueChange={(val: JerseySize) => setOfflineJersey(val)}>
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="20">টি-শার্ট সাইজ 20</SelectItem>
                      <SelectItem value="22">টি-শার্ট সাইজ 22</SelectItem>
                      <SelectItem value="24">টি-শার্ট সাইজ 24</SelectItem>
                      <SelectItem value="26">টি-শার্ট সাইজ 26</SelectItem>
                      <SelectItem value="Head Badge">🎀 মাথার ব্যাজ</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {!offlineIsGuest ? (
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">পেমেন্ট ধরন</Label>
                    <Select
                      value={offlinePayment}
                      onValueChange={(val: "cash_office" | "bkash" | "free_offer") => setOfflinePayment(val)}
                    >
                      <SelectTrigger className="text-xs h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cash_office">
                          নগদ অফিসে জমা ({offlineIsTeacher ? "৭০০৳" : "১৫০০৳"})
                        </SelectItem>
                        {offlineBookingType === "student" && (
                          <SelectItem value="free_offer">নতুন ভর্তি (ফ্রি অফার)</SelectItem>
                        )}
                        <SelectItem value="bkash">
                          বিকাশ / নগদ ({offlineIsTeacher ? "৭০০৳" : "১৫০০৳"})
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">পেমেন্ট</Label>
                    <div className="h-9 px-3 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-bold flex items-center">
                      অতিথি (সম্পূর্ণ ফ্রি)
                    </div>
                  </div>
                )}
              </div>

              <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-5 rounded-xl mt-2">
                বুকিং সম্পন্ন করুন
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      {/* MODAL 3: TOUR START DATE & SETTINGS */}
      <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-600" />
              <span>সফর শুরুর তারিখ ও সময় সেট করুন</span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              এখান থেকে সফরের তারিখ ও কাউন্টডাউন টাইমার পরিবর্তন করলে তা ল্যান্ডিং পেজ ও টিকিটে সাথে সাথে আপডেট হবে।
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveTourSettings(tourSettings);
              toast.success("শিক্ষা সফরের তারিখ ও সেটিংস সংরক্ষিত হয়েছে!");
              setIsSettingsOpen(false);
            }}
            className="space-y-4 pt-2"
          >
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">কাউন্টডাউন শুরুর তারিখ ও সময় (Date & Time Picker) *</Label>
              <Input
                type="datetime-local"
                required
                value={(tourSettings.tourStartIso || "2026-12-28T08:00").slice(0, 16)}
                onChange={(e) => setTourSettings({ ...tourSettings, tourStartIso: e.target.value })}
                className="font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">প্রদর্শিত তারিখ (বাংলায়) *</Label>
              <Input
                required
                value={tourSettings.tourDate}
                onChange={(e) => setTourSettings({ ...tourSettings, tourDate: e.target.value })}
                placeholder="e.g. ২৮ ডিসেম্বর ২০২৬, সোমবার"
                className="text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">বাস ছাড়ার সময় (বাংলায়) *</Label>
              <Input
                required
                value={tourSettings.departureTime}
                onChange={(e) => setTourSettings({ ...tourSettings, departureTime: e.target.value })}
                placeholder="e.g. সকাল ০৮:০০ টা"
                className="text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">গন্তব্য (Destination)</Label>
              <Input
                value={tourSettings.destination}
                onChange={(e) => setTourSettings({ ...tourSettings, destination: e.target.value })}
                className="text-xs"
              />
            </div>

            <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-5 rounded-xl">
              তারিখ ও সেটিংস সংরক্ষণ করুন
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* View & Print Single Ticket Modal */}
      <Dialog open={!!viewTicket} onOpenChange={(open) => !open && setViewTicket(null)}>
        <DialogContent className="max-w-4xl p-4 sm:p-6 rounded-3xl bg-slate-900 border-border text-white overflow-hidden max-h-[95vh] flex flex-col justify-between">
          <DialogHeader className="pb-2">
            <DialogTitle className="text-base sm:text-lg font-bold flex items-center justify-between text-white">
              <span>অফিসিয়াল বাস টিকিট ({viewTicket?.studentNameBn} - সিট {viewTicket?.seatNumber})</span>
            </DialogTitle>
          </DialogHeader>

          <div className="overflow-x-auto py-2 my-auto px-1 flex justify-center w-full">
            {viewTicket && (
              <TourTicketCard
                registration={viewTicket}
                id="admin-printable-ticket"
              />
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 pt-3 border-t border-white/10 mt-2">
            <Button
              onClick={async () => {
                if (!viewTicket) return;
                try {
                  setDownloadingPdf(true);
                  toast.loading("পিডিএফ প্রস্তুত হচ্ছে...");
                  const fileName = `${viewTicket.ticketNumber}-${viewTicket.studentNameBn}-ticket.pdf`;
                  await downloadTicketAsPDF("admin-printable-ticket", fileName);
                  toast.dismiss();
                  toast.success("পিডিএফ টিকেট সফলভাবে ডাউনলোড হয়েছে!");
                } catch (err) {
                  toast.dismiss();
                  toast.error("পিডিএফ তৈরিতে সমস্যা হয়েছে। প্রিন্ট অপশনটি ব্যবহার করুন।");
                } finally {
                  setDownloadingPdf(false);
                }
              }}
              disabled={downloadingPdf}
              className="w-full sm:flex-1 py-5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-bold text-sm gap-2"
            >
              <Download className="w-4 h-4" />
              <span>{downloadingPdf ? "পিডিএফ প্রস্তুত হচ্ছে..." : "পিডিএফ ডাউনলোড করুন (Save PDF)"}</span>
            </Button>

            <Button
              onClick={handlePrintAdminTicket}
              variant="outline"
              className="w-full sm:w-auto py-5 px-5 rounded-xl border-white/20 text-white hover:bg-white/10 gap-2 font-bold text-sm"
            >
              <Printer className="w-4 h-4" />
              <span>প্রিন্ট (Print)</span>
            </Button>

            <Button
              onClick={() => setViewTicket(null)}
              variant="ghost"
              className="w-full sm:w-auto py-5 px-4 text-slate-400 hover:text-white text-xs"
            >
              বন্ধ করুন
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
