import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { jsPDF } from "jspdf";
import type { LuggageItem } from "./data";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function downloadQrCode(svg: SVGSVGElement, fileName: string) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const svgData = new XMLSerializer().serializeToString(svg);
  const img = new Image();

  img.onload = () => {
    canvas.width = img.width;
    canvas.height = img.height;
    ctx.drawImage(img, 0, 0);
    const pngFile = canvas.toDataURL("image/png");

    const downloadLink = document.createElement("a");
    downloadLink.download = fileName;
    downloadLink.href = pngFile;
    downloadLink.click();
  };

  img.src = `data:image/svg+xml;base64,${btoa(svgData)}`;
}

export async function downloadQrCodeAsPdf(svgElement: SVGSVGElement, item: Partial<LuggageItem>) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'px',
    format: [240, 400] // A small, tag-like size
  });

  // Convert SVG to PNG data URL
  const svgData = new XMLSerializer().serializeToString(svgElement);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const img = new Image();

  const convertSvgToPng = new Promise<string>((resolve) => {
    img.onload = () => {
        canvas.width = img.width * 2; // Increase resolution
        canvas.height = img.height * 2;
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/png"));
    };
    img.src = `data:image/svg+xml;base64,${btoa(svgData)}`;
  });
  
  const qrCodePngData = await convertSvgToPng;

  // Header with Logo
  try {
    const logoImg = new Image();
    logoImg.src = '/images/logo.jpg';
    await new Promise(resolve => { logoImg.onload = resolve; });
    doc.addImage(logoImg, 'JPEG', 20, 20, 30, 30);
  } catch (e) {
    console.error("Could not add logo to PDF", e);
  }
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Umma LuggageTrack', 60, 38);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Luggage Identification Tag', 60, 50);

  doc.setDrawColor(230, 230, 230);
  doc.line(20, 65, 220, 65);

  // QR Code
  doc.addImage(qrCodePngData, 'PNG', 60, 80, 120, 120);

  // Luggage ID
  doc.setFont('courier', 'bold');
  doc.setFontSize(18);
  doc.text(item.id || 'N/A', 120, 225, { align: 'center' });
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Your Unique Luggage ID', 120, 238, { align: 'center' });

  doc.line(20, 255, 220, 255);

  // Item Details
  doc.setFontSize(9);
  doc.text('Details:', 20, 275);
  doc.setFontSize(8);
  const description = `Desc: ${item.description ? (item.description.length > 35 ? item.description.substring(0, 32) + '...' : item.description) : 'N/A'}`;
  doc.text(description, 20, 290);
  
  const registeredDate = item.registrationDate ? new Date(item.registrationDate).toLocaleDateString() : 'N/A';
  doc.text(`Registered: ${registeredDate}`, 20, 305);
  
  doc.line(20, 320, 220, 320);

  // Footer Instructions
  doc.setFontSize(8);
  doc.setTextColor(150);
  const instructions = "Present this tag for collection. A fine may be applicable for items stored over 6 months. This is an official document of Umma University.";
  doc.text(instructions, 120, 335, { maxWidth: 200, align: 'center' });

  doc.save(`luggage-tag-${item.id}.pdf`);
}
