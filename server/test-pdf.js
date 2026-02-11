import { generateSuperAdminPDFReport } from "./src/utils/superAdminReportGenerator.js";
import fs from "fs";

// Test data
const testReportData = {
  total: 10,
  donations: [
    {
      donor: { name: "John Doe" },
      driveId: { title: "Emergency Relief Fund" },
      amount: 500,
      type: "Bank Transfer",
      createdAt: new Date(),
    },
    {
      donor: { name: "Jane Smith" },
      driveId: { title: "Education Drive" },
      amount: 1000,
      type: "Cash",
      createdAt: new Date(),
    },
  ],
  donors: [{ name: "John Doe" }, { name: "Jane Smith" }],
  totalAmount: 1500,
  averageDonation: 750,
  startDate: "2024-01-01",
  endDate: "2024-01-31",
};

async function testPDFGeneration() {
  try {
    console.log("Starting PDF generation test...");
    const pdfBuffer = await generateSuperAdminPDFReport(testReportData, "donations");
    console.log(`PDF generated successfully! Size: ${pdfBuffer.length} bytes`);
    
    // Save to file for verification
    fs.writeFileSync("test_report.pdf", pdfBuffer);
    console.log("Test PDF saved to test_report.pdf");
  } catch (error) {
    console.error("PDF generation failed:", error);
  }
}

testPDFGeneration();
