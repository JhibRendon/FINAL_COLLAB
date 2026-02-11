import PDFDocument from "pdfkit";
import crypto from "crypto";
import { createWriteStream, unlinkSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));

/**
 * Generate a digital signature for the PDF
 * @param {string} data - Data to sign
 * @param {string} privateKey - Private key for signing
 * @returns {string} - Base64 encoded signature
 */
export function generateSignature(data, privateKey = null) {
  // Use a default key pair if not provided (for demo purposes)
  // In production, use your organization's actual private key
  const key = privateKey || process.env.PDF_PRIVATE_KEY || "default-key-12345";

  const hash = crypto.createHash("sha256");
  hash.update(data);
  const digest = hash.digest();

  // Create signature using HMAC as a simple alternative
  const signature = crypto
    .createHmac("sha256", key)
    .update(data)
    .digest("base64");

  return signature;
}

/**
 * Generate a PDF report with security features
 * @param {Object} options - Configuration options
 * @returns {Promise<Buffer>} - PDF buffer
 */
export async function generatePDFReport(options = {}) {
  const {
    title = "Report",
    reportId = "",
    generatedBy = "System",
    generatedAt = new Date(),
    contentBuilder = null,
    includeSignature = true,
    organizationName = "Student Donation Drive System",
    organizationAddress = "",
  } = options;

  return new Promise((resolve, reject) => {
    try {
      const chunks = [];
      const doc = new PDFDocument({
        margin: 50,
        size: "A4",
        bufferPages: true,
      });

      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => {
        resolve(Buffer.concat(chunks));
      });
      doc.on("error", reject);

      // Define colors
      const primaryBlue = "#1E3A8A";
      const accentOrange = "#F97316";
      const lightGray = "#F5F5F5";
      const darkText = "#323232";

      // Add content pages
      if (contentBuilder && typeof contentBuilder === "function") {
        contentBuilder(doc, {
          primaryBlue,
          accentOrange,
          lightGray,
          darkText,
          pageHeight: doc.page.height,
          pageWidth: doc.page.width,
          margin: 50,
        });
      } else {
        // Default content
        addDefaultContent(doc, title, reportId, primaryBlue, darkText);
      }

      // Add headers and footers to all pages
      const pageCount = doc.bufferedPageRange().count;
      for (let i = 0; i < pageCount; i++) {
        doc.switchToPage(i);
        addPageHeader(doc, organizationName, title, {
          primaryBlue,
          accentOrange,
        });
        addPageFooter(doc, i + 1, pageCount, reportId, {
          darkText,
          accentOrange,
        });
      }

      // Add digital signature page if enabled
      if (includeSignature) {
        const signatureData = `${title}|${reportId}|${generatedAt.toISOString()}|${generatedBy}`;
        const signature = generateSignature(signatureData);

        doc.addPage();
        addSignaturePage(doc, {
          signature,
          reportId,
          generatedBy,
          generatedAt,
          organizationName,
          primaryBlue,
          darkText,
        });

        // Re-add footer to signature page
        const finalPageNum = doc.bufferedPageRange().count;
        doc.switchToPage(finalPageNum - 1);
        addPageFooter(doc, finalPageNum, finalPageNum, reportId, {
          darkText,
          accentOrange,
        });
      }

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Add header to a PDF page
 */
function addPageHeader(doc, organizationName, reportTitle, colors) {
  const { primaryBlue, accentOrange } = colors;
  const pageWidth = doc.page.width;
  const margin = 50;

  // Header background
  doc.rect(0, 0, pageWidth, 80).fill(primaryBlue);

  // Organization name
  doc.fillColor("white");
  doc.fontSize(14);
  doc.font("Helvetica-Bold");
  doc.text(organizationName, margin, 12, { width: pageWidth - 2 * margin });

  // Report title
  doc.fontSize(10);
  doc.font("Helvetica");
  doc.text(reportTitle, margin, 35, { width: pageWidth - 2 * margin });

  // Accent line
  doc.rect(0, 75, pageWidth, 3).fill(accentOrange);
}

/**
 * Add footer to a PDF page
 */
function addPageFooter(doc, pageNum, totalPages, reportId, colors) {
  const { darkText, accentOrange } = colors;
  const pageWidth = doc.page.width;
  const pageHeight = doc.page.height;
  const margin = 50;
  const footerY = pageHeight - 40;

  // Footer line
  doc.strokeColor(accentOrange);
  doc.lineWidth(1);
  doc.lineCap("round");
  doc.line(margin, footerY, pageWidth - margin, footerY);

  // Footer text
  doc.fillColor(darkText);
  doc.fontSize(8);
  doc.font("Helvetica");

  // Left side - Report ID
  doc.text(`Report ID: ${reportId}`, margin, footerY + 8, {
    width: (pageWidth - 2 * margin) / 2,
  });

  // Right side - Page numbers
  doc.text(`Page ${pageNum} of ${totalPages}`, margin, footerY + 20, {
    width: pageWidth - 2 * margin,
    align: "right",
  });

  // Copyright
  doc.fontSize(7);
  doc.fillColor("#666666");
  doc.text(
    "© 2024 Student Donation Drive Management System. All rights reserved.",
    margin,
    pageHeight - 15,
    { width: pageWidth - 2 * margin, align: "center" }
  );
}

/**
 * Add digital signature verification page
 */
function addSignaturePage(doc, options) {
  const {
    signature,
    reportId,
    generatedBy,
    generatedAt,
    organizationName,
    primaryBlue,
    darkText,
  } = options;

  const pageWidth = doc.page.width;
  const margin = 50;
  let y = 100;

  // Title
  doc.fillColor(primaryBlue);
  doc.fontSize(16);
  doc.font("Helvetica-Bold");
  doc.text("Digital Signature & Verification", margin, y);

  y += 30;

  // Section
  doc.fillColor(darkText);
  doc.fontSize(11);
  doc.font("Helvetica-Bold");
  doc.text("Report Information", margin, y);

  y += 15;

  // Information box
  doc.fontSize(9);
  doc.font("Helvetica");
  const infoLines = [
    [`Report ID:`, reportId],
    [`Generated By:`, generatedBy],
    [`Generated At:`, generatedAt.toLocaleString()],
    [`Organization:`, organizationName],
  ];

  infoLines.forEach(([label, value]) => {
    doc.fillColor(primaryBlue);
    doc.font("Helvetica-Bold");
    doc.text(label, margin + 10, y);
    doc.fillColor(darkText);
    doc.font("Helvetica");
    doc.text(value, margin + 80, y);
    y += 12;
  });

  y += 10;

  // Signature section
  doc.fillColor(primaryBlue);
  doc.fontSize(11);
  doc.font("Helvetica-Bold");
  doc.text("Digital Signature", margin, y);

  y += 15;

  // Signature box
  doc.rect(margin, y, pageWidth - 2 * margin, 60);
  doc.stroke();

  doc.fillColor("#CCCCCC");
  doc.fontSize(7);
  doc.font("Courier");
  const signatureLines = signature.match(/.{1,80}/g) || [];
  let sigY = y + 5;
  signatureLines.forEach((line) => {
    doc.text(line, margin + 5, sigY);
    sigY += 8;
  });

  y += 70;

  // Verification instructions
  doc.fillColor(darkText);
  doc.fontSize(9);
  doc.font("Helvetica");
  doc.text("Verification Instructions:", margin, y);

  y += 12;

  const instructions = [
    "1. This document is digitally signed for authenticity verification",
    "2. Do not modify this document after generation",
    "3. For signature verification, contact system administrator",
    "4. Keep this document in a secure location",
  ];

  doc.fontSize(8);
  instructions.forEach((instruction) => {
    doc.text(instruction, margin + 10, y);
    y += 10;
  });
}

/**
 * Add default content to PDF
 */
function addDefaultContent(doc, title, reportId, primaryBlue, darkText) {
  const margin = 50;
  let y = 100;

  doc.fillColor(primaryBlue);
  doc.fontSize(18);
  doc.font("Helvetica-Bold");
  doc.text(title, margin, y);

  y += 20;

  doc.fillColor(darkText);
  doc.fontSize(10);
  doc.font("Helvetica");
  doc.text(`Report ID: ${reportId}`, margin, y);
  y += 10;
  doc.text(`Generated: ${new Date().toLocaleString()}`, margin, y);
}

export default {
  generatePDFReport,
  generateSignature,
};
