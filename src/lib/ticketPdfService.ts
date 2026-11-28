import html2canvas from "html2canvas";
import jsPDF from "jspdf";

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
