// controllers/reportStorageController.js
// Handles PDF report storage and retrieval

/**
 * Save PDF Report
 * POST /api/admin/reports/save-pdf
 */
export const savePDFReport = async (req, res) => {
  try {
    const { pdfData, reportType, reportId, fileName, metadata, filters } = req.body;
    const adminData = req.admin;

    if (!pdfData || !reportType || !reportId) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: pdfData, reportType, reportId",
      });
    }

    // Import ReportStorage model
    const ReportStorage = (await import("../models/ReportStorage.js")).default;

    // Check if report already exists
    const existingReport = await ReportStorage.findOne({ reportId });
    if (existingReport) {
      existingReport.pdfData = pdfData;
      existingReport.metadata = metadata;
      existingReport.accessLog.push({
        accessedBy: adminData.id,
        accessedAt: new Date(),
      });
      await existingReport.save();

      return res.json({
        success: true,
        message: "Report updated successfully",
        reportId,
        downloadUrl: `/api/admin/reports/download-pdf/${reportId}`,
      });
    }

    // Create new report storage
    const newReport = new ReportStorage({
      reportId,
      reportType,
      adminId: adminData.id,
      adminName: adminData.name,
      pdfData,
      fileName,
      fileSize: Buffer.byteLength(pdfData, "base64"),
      metadata: {
        ...metadata,
        generatedDate: new Date(),
        filters,
      },
      accessLog: [
        {
          accessedBy: adminData.id,
          accessedAt: new Date(),
        },
      ],
    });

    await newReport.save();

    res.json({
      success: true,
      message: "Report saved successfully",
      reportId,
      downloadUrl: `/api/admin/reports/download-pdf/${reportId}`,
    });
  } catch (error) {
    console.error("Error saving PDF report:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Download PDF Report
 * GET /api/admin/reports/download-pdf/:reportId
 */
export const downloadPDFReport = async (req, res) => {
  try {
    const { reportId } = req.params;
    const adminData = req.admin;

    const ReportStorage = (await import("../models/ReportStorage.js")).default;

    const report = await ReportStorage.findOne({ reportId, status: "active" });

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found",
      });
    }

    // Log access
    report.accessLog.push({
      accessedBy: adminData.id,
      accessedAt: new Date(),
    });
    await report.save();

    // Convert base64 to buffer and send as PDF
    const pdfBuffer = Buffer.from(report.pdfData, "base64");

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${report.fileName}"`);
    res.setHeader("Content-Length", pdfBuffer.length);
    res.send(pdfBuffer);
  } catch (error) {
    console.error("Error downloading PDF report:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Get report history
 * GET /api/admin/reports/history
 */
export const getReportHistory = async (req, res) => {
  try {
    const { reportType } = req.query;

    const ReportStorage = (await import("../models/ReportStorage.js")).default;

    let query = { status: "active" };
    if (reportType) query.reportType = reportType;

    const reports = await ReportStorage.find(query)
      .select("reportId reportType fileName createdAt adminName accessLog")
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({
      success: true,
      reports,
    });
  } catch (error) {
    console.error("Error fetching report history:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Delete/Archive Report
 * DELETE /api/admin/reports/:reportId
 */
export const deleteReport = async (req, res) => {
  try {
    const { reportId } = req.params;

    const ReportStorage = (await import("../models/ReportStorage.js")).default;

    const report = await ReportStorage.findOne({ reportId });

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found",
      });
    }

    report.status = "archived";
    await report.save();

    res.json({
      success: true,
      message: "Report archived successfully",
    });
  } catch (error) {
    console.error("Error deleting report:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
