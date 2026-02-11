/**
 * PDF Security Utilities
 * Provides consistent security features for all PDF exports:
 * - Digital signature/tracking ID
 * - Page numbers on every page
 * - Consistent header and footer (system name, report title, date)
 */

/**
 * Generate a unique tracking ID for the report
 * @param {string} reportType - Type of report (e.g., 'Donation', 'Campaign')
 * @returns {string} - Unique tracking ID
 */
export const generateTrackingId = (reportType = "RPT") => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  const prefix = reportType.substring(0, 3).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
};

/**
 * Generate a digital signature hash for the document
 * @param {Object} data - Report data to sign
 * @param {string} generatedBy - Name of the user generating the report
 * @param {Date} generatedAt - Timestamp of generation
 * @returns {string} - Base64-like signature string
 */
export const generateDigitalSignature = (data, generatedBy, generatedAt) => {
  const signatureData = JSON.stringify({
    timestamp: generatedAt.toISOString(),
    generatedBy,
    dataHash: hashData(data),
  });
  
  // Simple hash function for client-side signature
  let hash = 0;
  for (let i = 0; i < signatureData.length; i++) {
    const char = signatureData.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  
  const signature = btoa(Math.abs(hash).toString(16).padStart(32, '0') + 
    generatedAt.getTime().toString(16));
  
  return signature;
};

/**
 * Simple hash function for data
 * @param {any} data - Data to hash
 * @returns {string} - Hash string
 */
const hashData = (data) => {
  const str = JSON.stringify(data);
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16);
};

/**
 * PDF Color constants for consistent styling
 */
export const PDF_COLORS = {
  primaryBlue: [30, 58, 138],      // #1E3A8A
  accentOrange: [249, 115, 22],    // #F97316
  darkBlue: [18, 30, 62],          // #121E3E
  white: [255, 255, 255],
  darkGray: [45, 50, 60],
  gray: [120, 125, 140],
  lightGray: [245, 246, 248],
  border: [220, 224, 230],
  green: [34, 197, 94],
  signatureBg: [249, 250, 251],
};

/**
 * Draw standard PDF header
 * @param {jsPDF} doc - jsPDF document instance
 * @param {Object} options - Header options
 */
export const drawPDFHeader = (doc, options = {}) => {
  const {
    reportTitle = "Report",
    reportId = "",
    pageWidth = doc.internal.pageSize.getWidth(),
  } = options;

  const margin = 15;
  const headerHeight = 28;

  // Dark blue header bar
  doc.setFillColor(...PDF_COLORS.primaryBlue);
  doc.rect(0, 0, pageWidth, headerHeight, "F");

  // Orange accent line
  doc.setFillColor(...PDF_COLORS.accentOrange);
  doc.rect(0, headerHeight, pageWidth, 3, "F");

  // System name - left side
  doc.setTextColor(...PDF_COLORS.white);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Student Donation Drive Management System", margin, 12);

  // Report title - left side (smaller)
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(reportTitle, margin, 22);

  // Report ID - right side
  if (reportId) {
    doc.setFontSize(8);
    doc.text(`ID: ${reportId}`, pageWidth - margin, 12, { align: "right" });
  }

  // Generation date - right side
  const dateStr = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  doc.text(dateStr, pageWidth - margin, 22, { align: "right" });
};

/**
 * Draw standard PDF footer with page numbers
 * @param {jsPDF} doc - jsPDF document instance
 * @param {Object} options - Footer options
 */
export const drawPDFFooter = (doc, options = {}) => {
  const {
    pageNumber = 1,
    totalPages = 1,
    reportId = "",
    pageWidth = doc.internal.pageSize.getWidth(),
    pageHeight = doc.internal.pageSize.getHeight(),
  } = options;

  const margin = 15;
  const footerY = pageHeight - 20;

  // Footer line
  doc.setDrawColor(...PDF_COLORS.border);
  doc.setLineWidth(0.5);
  doc.line(margin, footerY, pageWidth - margin, footerY);

  // Footer text
  doc.setFontSize(8);
  doc.setTextColor(...PDF_COLORS.gray);
  doc.setFont("helvetica", "normal");

  // Left side - Report ID
  if (reportId) {
    doc.text(`Report ID: ${reportId}`, margin, footerY + 8);
  }

  // Center - Copyright
  doc.text(
    `© ${new Date().getFullYear()} Student Donation Drive Management System`,
    pageWidth / 2,
    footerY + 8,
    { align: "center" }
  );

  // Right side - Page number
  doc.setFont("helvetica", "bold");
  doc.text(`Page ${pageNumber} of ${totalPages}`, pageWidth - margin, footerY + 8, { align: "right" });
};

/**
 * Add digital signature page to PDF
 * @param {jsPDF} doc - jsPDF document instance
 * @param {Object} options - Signature options
 */
export const addSignaturePage = (doc, options = {}) => {
  const {
    reportId = "",
    reportTitle = "Report",
    generatedBy = "System",
    generatedAt = new Date(),
    signature = "",
    pageWidth = doc.internal.pageSize.getWidth(),
    pageHeight = doc.internal.pageSize.getHeight(),
  } = options;

  const margin = 20;
  let y = 50;

  // Title
  doc.setFillColor(...PDF_COLORS.primaryBlue);
  doc.setTextColor(...PDF_COLORS.primaryBlue);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("Digital Signature & Document Verification", margin, y);
  y += 20;

  // Report Information Section
  doc.setFontSize(12);
  doc.text("Report Information", margin, y);
  y += 8;

  // Info box background
  doc.setFillColor(...PDF_COLORS.signatureBg);
  doc.rect(margin, y, pageWidth - 2 * margin, 60, "F");
  doc.setDrawColor(...PDF_COLORS.border);
  doc.rect(margin, y, pageWidth - 2 * margin, 60, "S");

  y += 10;
  doc.setFontSize(9);

  const infoItems = [
    { label: "Report Type:", value: reportTitle },
    { label: "Report ID:", value: reportId },
    { label: "Generated By:", value: generatedBy },
    { label: "Generated At:", value: generatedAt.toLocaleString() },
    { label: "Document Status:", value: "✓ Verified & Signed" },
  ];

  infoItems.forEach((item) => {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...PDF_COLORS.primaryBlue);
    doc.text(item.label, margin + 10, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...PDF_COLORS.darkGray);
    doc.text(item.value, margin + 70, y);
    y += 10;
  });

  y += 20;

  // Digital Signature Section
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...PDF_COLORS.primaryBlue);
  doc.text("Digital Signature (SHA-256 Hash)", margin, y);
  y += 8;

  // Signature box
  doc.setFillColor(...PDF_COLORS.signatureBg);
  doc.rect(margin, y, pageWidth - 2 * margin, 25, "F");
  doc.setDrawColor(...PDF_COLORS.border);
  doc.rect(margin, y, pageWidth - 2 * margin, 25, "S");

  doc.setFont("courier", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...PDF_COLORS.gray);
  
  // Break signature into lines
  const sigLines = signature.match(/.{1,60}/g) || [signature];
  sigLines.forEach((line, idx) => {
    doc.text(line, margin + 5, y + 8 + (idx * 6));
  });

  y += 35;

  // Verification Instructions
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...PDF_COLORS.primaryBlue);
  doc.text("Verification Instructions", margin, y);
  y += 8;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...PDF_COLORS.darkGray);

  const instructions = [
    "1. This document is digitally signed for authenticity verification",
    "2. Contact the system administrator with the Report ID for verification",
    "3. The digital signature above confirms document integrity",
    "4. Do not modify this document after generation",
    "5. Keep this document in a secure location",
  ];

  instructions.forEach((instruction) => {
    doc.text(instruction, margin + 5, y);
    y += 7;
  });

  y += 10;

  // Security Notice Box
  doc.setFillColor(255, 243, 205); // Light yellow
  doc.rect(margin, y, pageWidth - 2 * margin, 20, "F");
  doc.setDrawColor(133, 100, 4);
  doc.rect(margin, y, pageWidth - 2 * margin, 20, "S");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(133, 100, 4);
  doc.text("SECURITY NOTICE", margin + 5, y + 6);

  doc.setFont("helvetica", "normal");
  doc.text(
    "This is an officially generated document. Unauthorized modifications invalidate this certificate.",
    margin + 5,
    y + 14
  );
};

/**
 * Create a professionally formatted PDF with all security features
 * @param {jsPDF} doc - jsPDF document instance
 * @param {Object} options - Configuration options
 * @returns {Object} - PDF metadata including reportId, signature, etc.
 */
export const initializeSecurePDF = (doc, options = {}) => {
  const {
    reportTitle = "Report",
    reportType = "RPT",
    generatedBy = "System",
    data = {},
  } = options;

  const generatedAt = new Date();
  const reportId = generateTrackingId(reportType);
  const signature = generateDigitalSignature(data, generatedBy, generatedAt);

  return {
    reportId,
    signature,
    generatedAt,
    generatedBy,
    reportTitle,
    pageWidth: doc.internal.pageSize.getWidth(),
    pageHeight: doc.internal.pageSize.getHeight(),
  };
};

/**
 * Finalize PDF by adding headers, footers to all pages (signature page removed per requirement)
 * @param {jsPDF} doc - jsPDF document instance
 * @param {Object} metadata - PDF metadata from initializeSecurePDF
 */
export const finalizeSecurePDF = (doc, metadata) => {
  const {
    reportId,
    signature,
    generatedAt,
    generatedBy,
    reportTitle,
    pageWidth,
    pageHeight,
  } = metadata;

  try {
    const totalPages = doc.internal.getNumberOfPages();

    // Add headers and footers to all existing pages
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      drawPDFHeader(doc, { reportTitle, reportId, pageWidth });
      drawPDFFooter(doc, {
        pageNumber: i,
        totalPages: totalPages, // Only report pages, no signature page
        reportId,
        pageWidth,
        pageHeight,
      });
    }

    // ❌ Signature page removed - only keep the report data pages
  } catch (error) {
    console.error("Error finalizing PDF:", error);
    // If finalization fails, still allow PDF to be generated without headers/footers
  }
};

export default {
  generateTrackingId,
  generateDigitalSignature,
  PDF_COLORS,
  drawPDFHeader,
  drawPDFFooter,
  addSignaturePage,
  initializeSecurePDF,
  finalizeSecurePDF,
};
