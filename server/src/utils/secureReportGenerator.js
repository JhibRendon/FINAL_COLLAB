import PDFDocument from "pdfkit";
import crypto from "crypto";

/**
 * Generate a PDF report with digital signature, page numbers, and headers/footers
 * @param {Object} reportData - The report data to include
 * @param {string} reportType - Type of report (donations or campaigns)
 * @param {Object} adminData - Admin information
 * @returns {Promise<Buffer>} - PDF buffer
 */
export async function generateSecurePDFReport(reportData, reportType, adminData) {
  return new Promise((resolve, reject) => {
    try {
      const chunks = [];
      const doc = new PDFDocument({
        margin: 50,
        size: "A4",
        bufferPages: true,
      });

      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("error", reject);

      // Colors
      const primaryBlue = "#1E3A8A";
      const accentOrange = "#F97316";
      const darkText = "#323232";
      const lightGray = "#F5F5F5";

      // Report metadata
      const reportId = `RPT-${reportType.toUpperCase()}-${Date.now()}`;
      const generatedDate = new Date();

      // ===== CONTENT PAGE =====
      if (reportType === "donations") {
        addDonationReportContent(
          doc,
          reportData,
          { primaryBlue, accentOrange, darkText, lightGray }
        );
      } else if (reportType === "campaigns") {
        addCampaignReportContent(
          doc,
          reportData,
          { primaryBlue, accentOrange, darkText, lightGray }
        );
      }

      // ===== SIGNATURE PAGE =====
      doc.addPage();
      const signatureData = `${reportType}|${reportId}|${generatedDate.toISOString()}|${
        adminData.name
      }|${adminData.id}`;
      const signature = crypto
        .createHmac("sha256", process.env.PDF_PRIVATE_KEY || "default-secret-key")
        .update(signatureData)
        .digest("base64");

      addSignaturePage(doc, {
        reportId,
        reportType,
        signature,
        adminData,
        generatedDate,
        colors: { primaryBlue, accentOrange, darkText },
      });

      // ===== ADD HEADERS AND FOOTERS TO ALL PAGES =====
      const pageCount = doc.bufferedPageRange().count;
      for (let i = 0; i < pageCount; i++) {
        doc.switchToPage(i);
        addPageHeader(doc, {
          pageNum: i + 1,
          totalPages: pageCount,
          reportId,
          reportType,
          colors: { primaryBlue, accentOrange },
        });
        addPageFooter(doc, {
          pageNum: i + 1,
          totalPages: pageCount,
          reportId,
          colors: { darkText },
        });
      }

      doc.end();

      doc.on("end", () => {
        resolve(Buffer.concat(chunks));
      });
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Add donation report content
 */
function addDonationReportContent(doc, reportData, colors) {
  const { primaryBlue, accentOrange, darkText, lightGray } = colors;
  const margin = 50;
  let y = 100;

  // SUMMARY SECTION
  doc.fillColor(primaryBlue);
  doc.fontSize(14);
  doc.font("Helvetica-Bold");
  doc.text("DONATION REPORT SUMMARY", margin, y);
  y += 15;

  // Summary box
  doc.rect(margin, y, doc.page.width - 2 * margin, 70).stroke();
  doc.fillColor(lightGray);
  doc.rect(margin, y, doc.page.width - 2 * margin, 70).fill();

  doc.fillColor(darkText);
  doc.fontSize(10);
  doc.font("Helvetica-Bold");

  const summaryItems = [
    {
      label: "Total Donations:",
      value: reportData.summary?.totalDonations || 0,
    },
    {
      label: "Total Cash Amount:",
      value: `₱${Number(reportData.summary?.totalCash || 0).toLocaleString()}`,
    },
    {
      label: "Cash Donations:",
      value: reportData.summary?.cashDonations || 0,
    },
    {
      label: "Goods Donations:",
      value: reportData.summary?.goodsDonations || 0,
    },
  ];

  let summaryY = y + 8;
  summaryItems.forEach((item) => {
    doc.text(item.label, margin + 10, summaryY);
    doc.text(item.value.toString(), doc.page.width - margin - 10, summaryY, {
      align: "right",
    });
    summaryY += 15;
  });

  y += 85;

  // DONATIONS TABLE SECTION
  if (reportData.donations && reportData.donations.length > 0) {
    doc.fillColor(primaryBlue);
    doc.fontSize(12);
    doc.font("Helvetica-Bold");
    doc.text("DONATION DETAILS", margin, y);
    y += 15;

    // Table headers
    const colWidths = [50, 80, 50, 70, 60];
    const headers = ["Donor", "Campaign", "Type", "Amount/Item", "Date"];
    const startX = margin;

    doc.fillColor(primaryBlue);
    doc.rect(startX, y - 8, doc.page.width - 2 * margin, 12).fill();

    doc.fillColor("white");
    doc.fontSize(9);
    doc.font("Helvetica-Bold");

    let currentX = startX;
    headers.forEach((header, index) => {
      doc.text(header, currentX, y - 5, { width: colWidths[index], align: "left" });
      currentX += colWidths[index];
    });

    y += 12;

    // Table rows
    doc.fontSize(8);
    doc.font("Helvetica");
    doc.fillColor(darkText);

    reportData.donations.forEach((donation, rowIndex) => {
      if (y > doc.page.height - 70) {
        doc.addPage();
        y = 60;
      }

      const rowColor = rowIndex % 2 === 0 ? lightGray : "white";
      doc.fillColor(rowColor);
      doc.rect(startX, y - 8, doc.page.width - 2 * margin, 10).fill();

      doc.fillColor(darkText);

      const rowData = [
        donation.donorId?.name || "N/A",
        donation.driveId?.title || "N/A",
        donation.type || "N/A",
        donation.type?.includes("cash")
          ? `₱${Number(donation.cashAmount || 0).toLocaleString()}`
          : donation.goodsDescription || "Goods",
        new Date(donation.createdAt).toLocaleDateString(),
      ];

      currentX = startX;
      rowData.forEach((cell, index) => {
        doc.text(cell, currentX, y - 5, { width: colWidths[index], align: "left" });
        currentX += colWidths[index];
      });

      y += 10;
    });
  }
}

/**
 * Add campaign report content
 */
function addCampaignReportContent(doc, reportData, colors) {
  const { primaryBlue, accentOrange, darkText, lightGray } = colors;
  const margin = 50;
  let y = 100;

  // SUMMARY SECTION
  doc.fillColor(primaryBlue);
  doc.fontSize(14);
  doc.font("Helvetica-Bold");
  doc.text("CAMPAIGN REPORT SUMMARY", margin, y);
  y += 15;

  // Summary box
  doc.rect(margin, y, doc.page.width - 2 * margin, 70).stroke();
  doc.fillColor(lightGray);
  doc.rect(margin, y, doc.page.width - 2 * margin, 70).fill();

  doc.fillColor(darkText);
  doc.fontSize(10);
  doc.font("Helvetica-Bold");

  const summaryItems = [
    {
      label: "Total Campaigns:",
      value: reportData.summary?.totalCampaigns || 0,
    },
    {
      label: "Total Goal Amount:",
      value: `₱${Number(reportData.summary?.totalGoal || 0).toLocaleString()}`,
    },
    {
      label: "Total Raised:",
      value: `₱${Number(reportData.summary?.totalRaised || 0).toLocaleString()}`,
    },
    {
      label: "Average Completion Rate:",
      value: `${reportData.summary?.completionRate || 0}%`,
    },
  ];

  let summaryY = y + 8;
  summaryItems.forEach((item) => {
    doc.text(item.label, margin + 10, summaryY);
    doc.text(item.value.toString(), doc.page.width - margin - 10, summaryY, {
      align: "right",
    });
    summaryY += 15;
  });

  y += 85;

  // CAMPAIGNS TABLE SECTION
  if (reportData.campaigns && reportData.campaigns.length > 0) {
    doc.fillColor(primaryBlue);
    doc.fontSize(12);
    doc.font("Helvetica-Bold");
    doc.text("CAMPAIGN DETAILS", margin, y);
    y += 15;

    // Table headers
    const colWidths = [60, 50, 40, 50, 50, 40];
    const headers = ["Title", "Category", "Status", "Goal", "Raised", "Progress"];
    const startX = margin;

    doc.fillColor(primaryBlue);
    doc.rect(startX, y - 8, doc.page.width - 2 * margin, 12).fill();

    doc.fillColor("white");
    doc.fontSize(8);
    doc.font("Helvetica-Bold");

    let currentX = startX;
    headers.forEach((header, index) => {
      doc.text(header, currentX, y - 5, { width: colWidths[index], align: "left" });
      currentX += colWidths[index];
    });

    y += 12;

    // Table rows
    doc.fontSize(7);
    doc.font("Helvetica");
    doc.fillColor(darkText);

    reportData.campaigns.forEach((campaign, rowIndex) => {
      if (y > doc.page.height - 70) {
        doc.addPage();
        y = 60;
      }

      const progress = campaign.goalAmount > 0
        ? ((campaign.currentAmount / campaign.goalAmount) * 100).toFixed(1)
        : 0;

      const rowColor = rowIndex % 2 === 0 ? lightGray : "white";
      doc.fillColor(rowColor);
      doc.rect(startX, y - 8, doc.page.width - 2 * margin, 10).fill();

      doc.fillColor(darkText);

      const rowData = [
        campaign.title || "N/A",
        campaign.category || "N/A",
        campaign.status || "N/A",
        `₱${Number(campaign.goalAmount || 0).toLocaleString()}`,
        `₱${Number(campaign.currentAmount || 0).toLocaleString()}`,
        `${progress}%`,
      ];

      currentX = startX;
      rowData.forEach((cell, index) => {
        doc.text(cell, currentX, y - 5, { width: colWidths[index], align: "left" });
        currentX += colWidths[index];
      });

      y += 10;
    });
  }
}

/**
 * Add page header
 */
function addPageHeader(doc, options) {
  const { pageNum, totalPages, reportId, reportType, colors } = options;
  const { primaryBlue, accentOrange } = colors;
  const pageWidth = doc.page.width;
  const margin = 50;

  // Header background
  doc.rect(0, 0, pageWidth, 35).fillAndStroke(primaryBlue);

  // Organization name
  doc.fillColor("white");
  doc.fontSize(11);
  doc.font("Helvetica-Bold");
  doc.text("Student Donation Drive Management System", margin, 8, {
    width: pageWidth - 2 * margin,
  });

  // Report type
  doc.fontSize(9);
  doc.font("Helvetica");
  doc.text(`${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report`, margin, 20);

  // Report ID
  doc.fontSize(8);
  doc.text(`Report ID: ${reportId}`, pageWidth - margin - 100, 8, { align: "right" });
  doc.text(`Page ${pageNum} of ${totalPages}`, pageWidth - margin - 100, 20, { align: "right" });

  // Accent line
  doc.rect(0, 35, pageWidth, 2).fillAndStroke(accentOrange);
}

/**
 * Add page footer
 */
function addPageFooter(doc, options) {
  const { pageNum, totalPages, reportId, colors } = options;
  const { darkText } = colors;
  const pageWidth = doc.page.width;
  const pageHeight = doc.page.height;
  const margin = 50;
  const footerY = pageHeight - 25;

  // Footer line
  doc.strokeColor("#CCCCCC");
  doc.lineWidth(0.5);
  doc.line(margin, footerY, pageWidth - margin, footerY);

  // Footer text
  doc.fillColor(darkText);
  doc.fontSize(7);
  doc.font("Helvetica");
  doc.text(
    `© 2024 Student Donation Drive Management System | Generated on ${new Date().toLocaleString()}`,
    margin,
    footerY + 8,
    { width: pageWidth - 2 * margin, align: "center" }
  );
}

/**
 * Add digital signature verification page
 */
function addSignaturePage(doc, options) {
  const { reportId, reportType, signature, adminData, generatedDate, colors } = options;
  const { primaryBlue, accentOrange, darkText } = colors;
  const pageWidth = doc.page.width;
  const margin = 50;
  let y = 100;

  // Title
  doc.fillColor(primaryBlue);
  doc.fontSize(16);
  doc.font("Helvetica-Bold");
  doc.text("Digital Signature & Document Verification", margin, y);
  y += 25;

  // Information Section
  doc.fontSize(11);
  doc.font("Helvetica-Bold");
  doc.fillColor(primaryBlue);
  doc.text("Report Information", margin, y);
  y += 12;

  // Info box
  doc.fontSize(9);
  doc.font("Helvetica");
  doc.fillColor(darkText);

  const infoLines = [
    ["Report Type:", reportType.charAt(0).toUpperCase() + reportType.slice(1)],
    ["Report ID:", reportId],
    ["Generated By:", adminData.name],
    ["Admin ID:", adminData.id],
    ["Generated At:", generatedDate.toLocaleString()],
    ["Document Status:", "✓ Verified & Signed"],
  ];

  infoLines.forEach(([label, value]) => {
    doc.font("Helvetica-Bold");
    doc.fillColor(primaryBlue);
    doc.text(label, margin + 10, y);

    doc.font("Helvetica");
    doc.fillColor(darkText);
    doc.text(value, margin + 100, y);
    y += 12;
  });

  y += 15;

  // Digital Signature Section
  doc.fontSize(11);
  doc.font("Helvetica-Bold");
  doc.fillColor(primaryBlue);
  doc.text("Digital Signature (SHA-256 HMAC)", margin, y);
  y += 12;

  // Signature box
  doc.rect(margin, y, pageWidth - 2 * margin, 80).stroke();
  doc.fillColor("#F5F5F5");
  doc.rect(margin, y, pageWidth - 2 * margin, 80).fill();

  doc.fillColor("#333333");
  doc.fontSize(7);
  doc.font("Courier");

  const signatureLines = signature.match(/.{1,85}/g) || [];
  let sigY = y + 5;
  signatureLines.forEach((line) => {
    doc.text(line, margin + 5, sigY);
    sigY += 10;
  });

  y += 95;

  // Verification Instructions
  doc.fillColor(primaryBlue);
  doc.fontSize(10);
  doc.font("Helvetica-Bold");
  doc.text("How to Verify This Document:", margin, y);
  y += 12;

  doc.fontSize(8);
  doc.font("Helvetica");
  doc.fillColor(darkText);

  const instructions = [
    "1. Contact the system administrator with the Report ID",
    "2. Provide the digital signature above for verification",
    "3. The system will validate the report authenticity",
    "4. Do not modify this document after generation",
    "5. Keep this document secure and confidential",
  ];

  instructions.forEach((instruction) => {
    doc.text(instruction, margin + 10, y);
    y += 10;
  });

  y += 15;

  // Security notice
  doc.rect(margin, y, pageWidth - 2 * margin, 30).stroke();
  doc.fillColor("#FFF3CD");
  doc.rect(margin, y, pageWidth - 2 * margin, 30).fill();

  doc.fillColor("#856404");
  doc.fontSize(8);
  doc.font("Helvetica-Bold");
  doc.text("SECURITY NOTICE", margin + 5, y + 3);

  doc.font("Helvetica");
  doc.text(
    "This is a legally certified document. Unauthorized modifications invalidate this certificate.",
    margin + 5,
    y + 12,
    { width: pageWidth - 2 * margin - 10 }
  );
}

export default {
  generateSecurePDFReport,
};
