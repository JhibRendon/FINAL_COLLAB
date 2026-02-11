import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { 
  TrendingUp, Download, Calendar, Filter
} from "lucide-react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line
} from "recharts";
import axios from "axios";
import { jsPDF } from "jspdf";
import { getAdminData, getSuperAdminData, getCurrentToken } from "../utils/storageHelper.js";
import AdminSidebar from "../components/AdminSidebar.jsx";
import API_CONFIG from "../config/apiConfig.js";
import {
  initializeSecurePDF,
  finalizeSecurePDF,
  PDF_COLORS,
} from "../utils/pdfSecurityUtils.js";

const Report = () => {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState(null);
  const [activeTab, setActiveTab] = useState("donations");
  const [donationReport, setDonationReport] = useState(null);
  const [campaignReport, setCampaignReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    campaignId: "",
    category: "",
    status: "",
  });
  const [categories, setCategories] = useState([]);
  const [campaigns, setCampaigns] = useState([]);

  useEffect(() => {
    const adminData = getAdminData();
    if (adminData) {
      const firstName = adminData.name ? adminData.name.split(" ")[0] : "Admin";
      setAdmin({ ...adminData, firstName });
    }
    fetchReports();
    fetchCategories();
    fetchCampaigns();
  }, [activeTab, filters]);

  const fetchCampaigns = async () => {
    try {
      const token = getCurrentToken();
      const response = await axios.get(`${API_CONFIG.ADMIN}/campaigns`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        // Only get approved campaigns for filtering
        const approved = response.data.campaigns.filter(c => c.status === "Approved");
        setCampaigns(approved);
      }
    } catch (error) {
      console.error("Error fetching campaigns:", error);
    }
  };

  const fetchCategories = async () => {
    try {
      const token = getCurrentToken();
      const response = await axios.get(`${API_CONFIG.ADMIN}/categories`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        setCategories(response.data.categories);
      }
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  const fetchReports = async () => {
    setLoading(true);
    try {
      const token = getCurrentToken();
      if (activeTab === "donations") {
        const params = {};
        if (filters.startDate) params.startDate = filters.startDate;
        if (filters.endDate) params.endDate = filters.endDate;
        if (filters.campaignId) params.campaignId = filters.campaignId;

        const response = await axios.get(`${API_CONFIG.ADMIN}/reports/donations`, { 
          params,
          headers: { Authorization: `Bearer ${token}` }
        });
        if (response.data.success) {
          setDonationReport(response.data);
        }
      } else {
        const params = {};
        if (filters.startDate) params.startDate = filters.startDate;
        if (filters.endDate) params.endDate = filters.endDate;
        if (filters.status) params.status = filters.status;
        if (filters.category) params.category = filters.category;

        const response = await axios.get(`${API_CONFIG.ADMIN}/reports/campaigns`, {
          params,
          headers: { Authorization: `Bearer ${token}` }
        });
        if (response.data.success) {
          setCampaignReport(response.data);
        }
      }
    } catch (error) {
      console.error("Error fetching reports:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleExportPDF = () => {
    const doc = new jsPDF("p", "mm", "a4");
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    const margin = 20;
    const contentWidth = pageWidth - (margin * 2);
    const headerHeight = 35; // Space for secure header
    let yPos = headerHeight + 10;

    const data = activeTab === "donations" ? donationReport : campaignReport;
    const reportTitle = activeTab === "donations" ? "Donation Report" : "Campaign Report";

    // Initialize secure PDF with tracking ID and signature
    const pdfMetadata = initializeSecurePDF(doc, {
      reportTitle,
      reportType: activeTab === "donations" ? "DON" : "CMP",
      generatedBy: admin?.name || "Admin",
      data: data,
    });

    /* ================= REPORT PERIOD ================= */
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...PDF_COLORS.gray);
    doc.text(
      `Report Period: ${filters.startDate || "All"} to ${filters.endDate || "All"}`,
      margin,
      yPos
    );
    yPos += 6;
    doc.text(`Tracking ID: ${pdfMetadata.reportId}`, margin, yPos);
    yPos += 10;

    /* ================= EXECUTIVE SUMMARY SECTION ================= */
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...PDF_COLORS.primaryBlue);
    doc.text("EXECUTIVE SUMMARY", margin, yPos);
    yPos += 2;

    // Underline
    doc.setDrawColor(...PDF_COLORS.primaryBlue);
    doc.setLineWidth(1.5);
    doc.line(margin, yPos, margin + 50, yPos);
    yPos += 8;

    // Helper function to format numbers for PDF (avoid toLocaleString encoding issues)
    const formatCurrency = (num) => {
      const number = Number(num) || 0;
      const parts = number.toFixed(2).split('.');
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return 'P ' + parts.join('.');
    };

    // Summary cards
    const cardHeight = 22;
    const cardY = yPos;
    yPos += cardHeight + 8;

    // Card 1
    doc.setFillColor(240, 245, 255);
    doc.setDrawColor(...PDF_COLORS.primaryBlue);
    doc.setLineWidth(1);
    doc.rect(margin, cardY, contentWidth / 3 - 3, cardHeight, "FD");

    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...PDF_COLORS.darkGray);
    doc.text("Total Donations", margin + 4, cardY + 6);

    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...PDF_COLORS.primaryBlue);
    doc.text(`${data.summary.totalDonations || 0}`, margin + 4, cardY + 16);

    // Card 2
    const card2X = margin + contentWidth / 3;
    doc.setFillColor(240, 245, 255);
    doc.setDrawColor(...PDF_COLORS.primaryBlue);
    doc.rect(card2X, cardY, contentWidth / 3 - 3, cardHeight, "FD");

    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...PDF_COLORS.darkGray);
    doc.text(activeTab === "donations" ? "Total Amount Raised" : "Total Raised", card2X + 4, cardY + 6);

    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...PDF_COLORS.green);
    const totalAmount = activeTab === "donations"
      ? formatCurrency(data.summary.totalCash || 0)
      : formatCurrency(data.summary.totalRaised || 0);
    doc.text(totalAmount, card2X + 4, cardY + 16);

    // Card 3
    const card3X = margin + (contentWidth * 2) / 3;
    doc.setFillColor(240, 245, 255);
    doc.setDrawColor(...PDF_COLORS.primaryBlue);
    doc.rect(card3X, cardY, contentWidth / 3 - 2, cardHeight, "FD");

    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...PDF_COLORS.darkGray);
    const card3Label = activeTab === "donations" ? "Goods Donations" : "Total Campaigns";
    doc.text(card3Label, card3X + 4, cardY + 6);

    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...PDF_COLORS.primaryBlue);
    const card3Value = activeTab === "donations"
      ? `${data.summary.goodsDonations || 0}`
      : `${data.summary.totalCampaigns || 0}`;
    doc.text(card3Value, card3X + 4, cardY + 16);

    yPos += 8;

    /* ================= DETAILED RECORDS SECTION ================= */
    const checkPageBreak = (spaceNeeded = 20) => {
      if (yPos + spaceNeeded > pageHeight - 25) {
        doc.addPage();
        yPos = headerHeight + 10;
      }
    };

    checkPageBreak(30);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...PDF_COLORS.primaryBlue);
    doc.text("DETAILED RECORDS", margin, yPos);
    yPos += 2;

    doc.setDrawColor(...PDF_COLORS.primaryBlue);
    doc.setLineWidth(1.5);
    doc.line(margin, yPos, margin + 50, yPos);
    yPos += 8;

    /* ================= TABLE SETUP ================= */
    const tableData = [];
    const rows = activeTab === "donations" ? data.donations : data.campaigns;

    // Table headers
    const headers = activeTab === "donations"
      ? ["Name", "Type", "Amount", "Date"]
      : ["Campaign Title", "Category", "Amount", "Date"];

    // Prepare table data
    rows.slice(0, 25).forEach((item) => {
      const row = [
        activeTab === "donations" ? (item.donor?.name || "N/A").substring(0, 20) : (item.title || "N/A").substring(0, 25),
        activeTab === "donations" ? (item.type || "N/A").substring(0, 15) : (item.category || "N/A").substring(0, 15),
        activeTab === "donations"
          ? item.type?.toLowerCase().includes("cash")
            ? formatCurrency(item.cashAmount || 0)
            : "Goods"
          : formatCurrency(item.currentAmount || 0),
        new Date(item.createdAt).toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        }),
      ];
      tableData.push(row);
    });

    /* ================= DRAW TABLE MANUALLY ================= */
    const colWidths = [45, 35, 55, 30]; // Increased Amount column from 45 to 55
    const rowHeight = 7;

    // Table header
    doc.setFillColor(...PDF_COLORS.primaryBlue);
    doc.setTextColor(...PDF_COLORS.white);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);

    let tableX = margin;
    for (let i = 0; i < headers.length; i++) {
      doc.rect(tableX, yPos, colWidths[i], rowHeight + 1, "F");
      doc.text(headers[i], tableX + 2, yPos + 5);
      tableX += colWidths[i];
    }

    yPos += rowHeight + 1;

    // Table rows
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);

    tableData.forEach((row, rowIndex) => {
      checkPageBreak(10);

      // Alternate row colors
      if (rowIndex % 2 === 0) {
        doc.setFillColor(...PDF_COLORS.lightGray);
        tableX = margin;
        for (let i = 0; i < colWidths.length; i++) {
          doc.rect(tableX, yPos, colWidths[i], rowHeight, "F");
          tableX += colWidths[i];
        }
      }

      // Draw borders
      doc.setDrawColor(...PDF_COLORS.border);
      doc.setLineWidth(0.2);
      tableX = margin;
      for (let i = 0; i < colWidths.length; i++) {
        doc.rect(tableX, yPos, colWidths[i], rowHeight);
        tableX += colWidths[i];
      }

      // Text
      doc.setTextColor(...PDF_COLORS.darkGray);
      tableX = margin;
      for (let i = 0; i < row.length; i++) {
        const text = String(row[i]).substring(0, 25);
        doc.text(text, tableX + 2, yPos + 4.5);
        tableX += colWidths[i];
      }

      yPos += rowHeight;
    });

    // Finalize PDF with headers, footers, page numbers, and signature page
    finalizeSecurePDF(doc, pdfMetadata);

    // Save with professional filename
    const fileName = `${activeTab === "donations" ? "Donation" : "Campaign"}_Report_${pdfMetadata.reportId}.pdf`;
    doc.save(fileName);
  };

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-800">
      {/* SIDEBAR */}
      <AdminSidebar />

      {/* MAIN CONTENT */}
      <main className="flex-1 p-6 ml-55">
        <header className="flex justify-between items-center border-b-2 border-indigo-950 pb-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-indigo-950">
              Reports & Analytics
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Generate and export comprehensive donation and campaign reports
            </p>
          </div>
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-2 px-6 py-2.5 bg-indigo-950 hover:bg-indigo-900 text-white rounded-lg font-semibold transition-all duration-300 shadow-md hover:shadow-lg"
          >
            <Download className="w-5 h-5" />
            Export PDF
          </button>
        </header>

        {/* TABS - Modern Style */}
        <div className="flex gap-4 mb-8 border-b border-gray-300">
          <button
            onClick={() => setActiveTab("donations")}
            className={`px-6 py-3 font-semibold text-sm transition-all relative ${
              activeTab === "donations"
                ? "text-orange-500"
                : "text-gray-600 hover:text-gray-800"
            }`}
          >
            Donation Reports
            {activeTab === "donations" && (
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-orange-500 rounded-t-full"></div>
            )}
          </button>
          <button
            onClick={() => setActiveTab("campaigns")}
            className={`px-6 py-3 font-semibold text-sm transition-all relative ${
              activeTab === "campaigns"
                ? "text-green-500"
                : "text-gray-600 hover:text-gray-800"
            }`}
          >
            Campaign Reports
            {activeTab === "campaigns" && (
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-green-500 rounded-t-full"></div>
            )}
          </button>
        </div>

        {/* FILTERS - Modern Card Style */}
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 mb-8">
          <div className="flex items-center gap-3 mb-5">
            <div className="p-2 bg-indigo-50 rounded-lg">
              <Filter className="w-5 h-5 text-indigo-600" />
            </div>
            <h3 className="font-bold text-lg text-gray-800">Quick Filters</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Start Date</label>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">End Date</label>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                {activeTab === "donations" ? "Campaign" : "Category"}
              </label>
              {activeTab === "donations" ? (
                <select
                  value={filters.campaignId}
                  onChange={(e) => setFilters({ ...filters, campaignId: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                >
                  <option value="">All Campaigns</option>
                  {campaigns.map((camp) => (
                    <option key={camp._id} value={camp._id}>
                      {camp.title}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={filters.category}
                  onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                >
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            {activeTab === "campaigns" && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Status</label>
                <select
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                >
                  <option value="">All Status</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <div className="text-center py-16">
            <div className="inline-block">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
              <p className="text-gray-500 font-medium">Loading reports...</p>
            </div>
          </div>
        ) : (
          <>
            {activeTab === "donations" && donationReport && (
              <div className="space-y-8">
                {/* SUMMARY CARDS */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <SummaryCard 
                    title="Total Donations" 
                    value={donationReport.summary.totalDonations}
                    color="blue"
                  />
                  <SummaryCard 
                    title="Total Cash" 
                    value={`₱${Number(donationReport.summary.totalCash).toLocaleString()}`}
                    color="green"
                  />
                  <SummaryCard 
                    title="Cash Donations" 
                    value={donationReport.summary.cashDonations}
                    color="orange"
                  />
                  <SummaryCard 
                    title="Goods Donations" 
                    value={donationReport.summary.goodsDonations}
                    color="purple"
                  />
                </div>

                {/* DONATIONS TABLE */}
                <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 hover:shadow-lg transition">
                  <h2 className="text-lg font-bold text-gray-800 mb-5">Donation Details</h2>
                  <div className="overflow-x-auto">
                    <table className="min-w-full">
                      <thead>
                        <tr className="border-b-2 border-gray-200 bg-gray-50">
                          <th className="text-left py-3 px-4 font-semibold text-gray-700">Donor</th>
                          <th className="text-left py-3 px-4 font-semibold text-gray-700">Campaign</th>
                          <th className="text-left py-3 px-4 font-semibold text-gray-700">Type</th>
                          <th className="text-left py-3 px-4 font-semibold text-gray-700">Amount/Item</th>
                          <th className="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {donationReport.donations.slice(0, 10).map((donation) => (
                          <tr key={donation._id} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="py-3 px-4">{donation.donor?.name || "N/A"}</td>
                            <td className="py-3 px-4">{donation.driveId?.title || "N/A"}</td>
                            <td className="py-3 px-4">{donation.type || "N/A"}</td>
                            <td className="py-3 px-4">
                              {donation.type?.toLowerCase().includes("cash")
                                ? `₱${Number(donation.cashAmount || 0).toLocaleString()}`
                                : donation.goodsDescription || "Goods"}
                            </td>
                            <td className="py-3 px-4">
                              {new Date(donation.createdAt).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "campaigns" && campaignReport && (
              <div className="space-y-8">
                {/* SUMMARY CARDS */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <SummaryCard 
                    title="Total Campaigns" 
                    value={campaignReport.summary.totalCampaigns}
                    color="blue"
                  />
                  <SummaryCard 
                    title="Total Goal" 
                    value={`₱${Number(campaignReport.summary.totalGoal).toLocaleString()}`}
                    color="orange"
                  />
                  <SummaryCard 
                    title="Total Raised" 
                    value={`₱${Number(campaignReport.summary.totalRaised).toLocaleString()}`}
                    color="green"
                  />
                  <SummaryCard 
                    title="Completion Rate" 
                    value={`${campaignReport.summary.completionRate}%`}
                    color="purple"
                  />
                </div>

                {/* CAMPAIGNS TABLE */}
                <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 hover:shadow-lg transition">
                  <h2 className="text-lg font-bold text-gray-800 mb-5">Campaign Details</h2>
                  <div className="overflow-x-auto">
                    <table className="min-w-full">
                      <thead>
                        <tr className="border-b-2 border-gray-200 bg-gray-50">
                          <th className="text-left py-4 px-4 font-bold text-gray-700">Title</th>
                          <th className="text-left py-4 px-4 font-bold text-gray-700">Category</th>
                          <th className="text-left py-4 px-4 font-bold text-gray-700">Status</th>
                          <th className="text-left py-4 px-4 font-bold text-gray-700">Goal</th>
                          <th className="text-left py-4 px-4 font-bold text-gray-700">Raised</th>
                          <th className="text-left py-4 px-4 font-bold text-gray-700">Progress</th>
                        </tr>
                      </thead>
                      <tbody>
                        {campaignReport.campaigns.slice(0, 10).map((campaign) => {
                          const progress = campaign.goalAmount > 0
                            ? ((campaign.currentAmount / campaign.goalAmount) * 100).toFixed(1)
                            : 0;
                          return (
                            <tr key={campaign._id} className="border-b border-gray-100 hover:bg-gray-50">
                              <td className="py-3 px-4 font-medium">{campaign.title}</td>
                              <td className="py-3 px-4">{campaign.category}</td>
                              <td className="py-3 px-4">
                                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                  campaign.status === "Approved" ? "bg-green-100 text-green-700" :
                                  campaign.status === "Pending" ? "bg-orange-100 text-orange-700" :
                                  "bg-red-100 text-red-700"
                                }`}>
                                  {campaign.status}
                                </span>
                              </td>
                              <td className="py-3 px-4">₱{Number(campaign.goalAmount || 0).toLocaleString()}</td>
                              <td className="py-3 px-4">₱{Number(campaign.currentAmount || 0).toLocaleString()}</td>
                              <td className="py-3 px-4">
                                <div className="w-full bg-gray-200 rounded-full h-2">
                                  <div
                                    className="bg-indigo-600 h-2 rounded-full"
                                    style={{ width: `${Math.min(progress, 100)}%` }}
                                  ></div>
                                </div>
                                <span className="text-xs text-gray-600">{progress}%</span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

const SummaryCard = ({ title, value, color = "blue" }) => {
  const colorClasses = {
    blue: "bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200 text-blue-700",
    green: "bg-gradient-to-br from-green-50 to-green-100 border-green-200 text-green-700",
    orange: "bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200 text-orange-700",
    purple: "bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200 text-purple-700",
  };

  return (
    <div className={`${colorClasses[color]} border-2 rounded-2xl p-6 shadow-md hover:shadow-lg transition-all duration-300 transform hover:scale-105`}>
      <h3 className="text-gray-600 text-sm font-semibold mb-3">{title}</h3>
      <p className="text-3xl font-bold text-gray-800">{value}</p>
    </div>
  );
};

export default Report;

