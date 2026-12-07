import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import type { TourRegistration, TourSettings } from "@/types/tour";

/**
 * Downloads a DOM element as a crisp, high-resolution landscape A4 PDF.
 */
export async function downloadTicketAsPDF(
  elementId: string,
  ticketFileName: string
): Promise<boolean> {
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error("Ticket element not found");
  }

  // Generate high-resolution canvas
  const canvas = await html2canvas(element, {
    scale: 2.5,
    useCORS: true,
    allowTaint: true,
    logging: false,
    backgroundColor: "#ffffff",
  });

  const imgData = canvas.toDataURL("image/png");

  // Create A4 Landscape PDF
  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = pdf.internal.pageSize.getWidth(); // 297mm
  const pageHeight = pdf.internal.pageSize.getHeight(); // 210mm

  // Standard landscape ticket sizing
  const imgWidth = 250; // mm
  const imgHeight = (canvas.height * imgWidth) / canvas.width;

  const x = (pageWidth - imgWidth) / 2;
  const y = (pageHeight - imgHeight) / 2;

  pdf.addImage(imgData, "PNG", x, y, imgWidth, imgHeight, undefined, "FAST");

  const finalName = ticketFileName.endsWith(".pdf")
    ? ticketFileName
    : `${ticketFileName}.pdf`;

  pdf.save(finalName);
  return true;
}

/**
 * Generates clean HTML for a single ticket sized so 3-4 tickets fit vertically on one A4 Portrait page.
 */
function renderCompactTicketHtml(reg: TourRegistration, settings: TourSettings): string {
  const isFree = reg.paidAmount === 0 || reg.paymentStatus === "free_admission";
  const genderText = reg.branch === "boys" ? "ছেলে" : "মেয়ে";
  const isHeadBadge =
    reg.jerseySize === "Head Badge" ||
    (reg.branch === "girls" && reg.jerseySize === "N/A");
  const showJersey = !isHeadBadge && reg.jerseySize && reg.jerseySize !== "N/A";

  return `
    <div class="ticket-slot">
      <div class="ticket-card">
        <div class="ticket-left">
          <div class="left-header">
            <img src="/site-logo.png" alt="Logo" class="hdr-logo" />
            <span class="hdr-title">আননূর তাহফিজুল কুরআন মাদরাসা</span>
          </div>
          <div class="left-body">
            <div class="tour-title">${settings.tourTitle || "বার্ষিক শিক্ষা সফর – ২০২৬"}</div>
            <div class="tour-info">
              <div>গন্তব্য: ${settings.destination || "নন্দন পার্ক, সাভার, ঢাকা"}</div>
              <div>তারিখ: ${settings.tourDate || "২৮ ডিসেম্বর ২০২৬ (সোমবার)"} | ছাড়ার সময়: ${settings.departureTime || "সকাল ৮:০০টা"} (মাদরাসার গেইট থেকে)</div>
            </div>
            <div class="fields">
              <div class="field-row">
                <span class="lbl">যাত্রীর নাম:</span>
                <span class="val">${reg.studentNameBn}${
                  reg.isGuest
                    ? ' <small class="guest-pill">Guest</small>'
                    : reg.bookingType === "guardian"
                    ? ' <small class="guest-pill">Guardian</small>'
                    : reg.bookingType === "teacher"
                    ? ' <small class="guest-pill">Teacher</small>'
                    : ""
                }</span>
              </div>
              <div class="field-grid-2">
                <div class="field-row">
                  <span class="lbl">আইডি নং:</span>
                  <span class="val mono">${reg.studentId}</span>
                </div>
                <div class="field-row">
                  <span class="lbl">ছেলে / মেয়ে:</span>
                  <span class="val">${genderText}</span>
                </div>
              </div>
              <div class="field-grid-2">
                <div class="field-row">
                  <span class="lbl">বাস নং:</span>
                  <span class="val truncate">${reg.busName}</span>
                </div>
                <div class="field-row">
                  <span class="lbl">সিট নং:</span>
                  <span class="val mono seat">${reg.seatNumber}</span>
                </div>
              </div>
              <div class="meta-line">
                <span>${
                  reg.isGuest || reg.bookingType === "guardian" || reg.bookingType === "teacher"
                    ? "ধরন"
                    : "শ্রেণি"
                }: <strong>${reg.classGrade}</strong></span>
                ${
                  showJersey
                    ? `<span>টি-শার্ট: <strong>${reg.jerseySize}</strong></span>`
                    : isHeadBadge
                    ? `<span>মাথার ব্যাজ: <strong>১টি</strong></span>`
                    : ""
                }
                <span>টিকেট: <strong class="mono">${reg.ticketNumber}</strong></span>
              </div>
            </div>
          </div>
          <div class="left-footer">
            <span>মেইন রোড, কলেজ রোড মোড়, কাপাসিয়া বাজার, গাজীপুর</span>
            <span class="mono">01820811511, 01581818368</span>
          </div>
        </div>

        <div class="ticket-right">
          <div class="notch notch-top"></div>
          <div class="notch notch-bottom"></div>
          <div class="pill">বাস টিকেট</div>
          <div class="stub-mid">
            <img src="/site-logo.png" alt="Logo" class="stub-logo" />
            <div class="stub-title">শিক্ষা সফর ২০২৬</div>
            <div class="stub-dest">নন্দন পার্ক, সাভার</div>
            <div class="stub-date">${settings.tourDate} | ${settings.departureTime}</div>
            <div class="stub-info">
              <div class="truncate">নাম: <strong class="amber">${reg.studentNameBn}</strong></div>
              <div>আইডি: <strong class="mono">${reg.studentId}</strong></div>
              <div class="stub-seat-row">
                <span class="truncate">${reg.busName}</span>
                <span class="stub-seat">সিট: <strong>${reg.seatNumber}</strong></span>
              </div>
            </div>
          </div>
          <div class="pill fee-pill">${
            reg.isGuest
              ? "ফি: ফ্রি (অতিথি)"
              : isFree
              ? "ফি: ফ্রি (ভর্তি অফার)"
              : reg.bookingType === "teacher"
              ? "ফি: ৭০০৳ (ওস্তাদ)"
              : "ফি: ১৫০০৳"
          }</div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Prints 1 or multiple tickets stacked vertically (3-4 tickets per A4 Portrait page).
 */
export function printTourTicketsPortrait(
  registrations: TourRegistration[],
  settings: TourSettings,
  title = "শিক্ষা সফর ২০২৬ - বাস টিকেট"
): void {
  if (!registrations.length) return;

  const existingIframe = document.getElementById("ticket-portrait-print-iframe");
  if (existingIframe) existingIframe.remove();

  const iframe = document.createElement("iframe");
  iframe.id = "ticket-portrait-print-iframe";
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

  const ticketsHtml = registrations
    .map((reg) => renderCompactTicketHtml(reg, settings))
    .join("");

  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html lang="bn">
      <head>
        <meta charset="utf-8" />
        <title>${title}</title>
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap" rel="stylesheet">
        <style>
          @page {
            size: A4 portrait;
            margin: 7mm 8mm;
          }
          * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
          body {
            font-family: 'Hind Siliguri', sans-serif;
            margin: 0;
            padding: 0;
            background: #ffffff;
            color: #0f172a;
          }
          .tickets-sheet {
            width: 100%;
            display: flex;
            flex-direction: column;
            gap: 4mm;
          }
          .ticket-slot {
            width: 100%;
            height: 64mm;
            break-inside: avoid;
            page-break-inside: avoid;
            padding-bottom: 3mm;
            border-bottom: 1px dashed #cbd5e1;
          }
          .ticket-slot:last-child {
            border-bottom: none;
          }
          .ticket-card {
            width: 100%;
            height: 100%;
            display: flex;
            flex-direction: row;
            border-radius: 10px;
            overflow: hidden;
            border: 1px solid #cbd5e1;
            background: #ffffff;
          }
          .ticket-left {
            flex: 1;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            background: #f8fbff;
            border-right: 1.5px dashed #94a3b8;
            min-width: 0;
          }
          .left-header {
            background: #0f224a;
            color: #ffffff;
            padding: 5px 12px;
            display: flex;
            align-items: center;
            gap: 8px;
          }
          .hdr-logo {
            width: 24px;
            height: 24px;
            border-radius: 999px;
            background: #ffffff;
            padding: 1px;
            object-fit: contain;
          }
          .hdr-title {
            font-size: 13px;
            font-weight: 700;
            letter-spacing: 0.2px;
          }
          .left-body {
            padding: 6px 12px;
            flex: 1;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
          }
          .tour-title {
            font-size: 15px;
            font-weight: 800;
            color: #ea580c;
            line-height: 1.15;
          }
          .tour-info {
            font-size: 9.5px;
            font-weight: 700;
            color: #0f224a;
            line-height: 1.3;
          }
          .fields {
            display: flex;
            flex-direction: column;
            gap: 3px;
            font-size: 10.5px;
          }
          .field-grid-2 {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px;
          }
          .field-row {
            display: flex;
            align-items: baseline;
            gap: 5px;
            min-width: 0;
          }
          .lbl {
            font-weight: 700;
            color: #0f224a;
            white-space: nowrap;
          }
          .val {
            flex: 1;
            font-weight: 700;
            color: #0f172a;
            border-bottom: 1px dotted #475569;
            padding: 0 4px 1px;
            min-width: 0;
          }
          .val.seat {
            color: #1d4ed8;
            font-size: 12px;
            font-weight: 800;
          }
          .mono { font-family: monospace; }
          .truncate {
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .guest-pill {
            font-size: 8px;
            background: #fef3c7;
            color: #92400e;
            padding: 0 4px;
            border-radius: 3px;
            border: 1px solid #fcd34d;
          }
          .meta-line {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            font-size: 9px;
            color: #475569;
            padding-top: 1px;
          }
          .left-footer {
            background: #0f224a;
            color: #ffffff;
            padding: 4px 12px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 8.5px;
          }
          .ticket-right {
            width: 52mm;
            background: #0f224a;
            color: #ffffff;
            padding: 6px 8px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: space-between;
            text-align: center;
            position: relative;
            flex-shrink: 0;
          }
          .notch {
            position: absolute;
            left: -6px;
            width: 12px;
            height: 12px;
            border-radius: 999px;
            background: #ffffff;
          }
          .notch-top { top: 10px; }
          .notch-bottom { bottom: 10px; }
          .pill {
            background: #ea580c;
            color: #ffffff;
            padding: 2px 14px;
            border-radius: 999px;
            font-size: 10px;
            font-weight: 700;
            white-space: nowrap;
          }
          .fee-pill {
            width: 100%;
            font-size: 9.5px;
            padding: 3px 6px;
          }
          .stub-mid {
            width: 100%;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 2px;
          }
          .stub-logo {
            width: 28px;
            height: 28px;
            border-radius: 999px;
            background: #ffffff;
            padding: 1px;
            object-fit: contain;
          }
          .stub-title {
            font-size: 10.5px;
            font-weight: 800;
            color: #ea580c;
            line-height: 1.1;
          }
          .stub-dest {
            font-size: 9.5px;
            font-weight: 700;
            color: #ffffff;
          }
          .stub-date {
            font-size: 8px;
            color: #cbd5e1;
          }
          .stub-info {
            width: 100%;
            border-top: 1px solid rgba(255,255,255,0.2);
            margin-top: 3px;
            padding-top: 3px;
            text-align: left;
            font-size: 9px;
            line-height: 1.35;
          }
          .amber { color: #fcd34d; }
          .stub-seat-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 4px;
          }
          .stub-seat {
            white-space: nowrap;
            background: rgba(255,255,255,0.18);
            padding: 0 4px;
            border-radius: 3px;
            color: #fcd34d;
          }
        </style>
      </head>
      <body>
        <div class="tickets-sheet">
          ${ticketsHtml}
        </div>
      </body>
    </html>
  `);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  }, 450);
}
