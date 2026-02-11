import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { 
  LogOut, Settings, Activity, BarChart3, Download, Calendar, Filter, 
  LayoutDashboard, Shield, Users, Users2, Archive, TrendingUp
} from "lucide-react";
import axios from "axios";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import Swal from "sweetalert2";
import { getSuperAdminData, getSuperAdminToken, clearSuperAdminStorage } from "../utils/storageHelper.js";
import API_CONFIG from "../config/apiConfig.js";
import {
  initializeSecurePDF,
  finalizeSecurePDF,
  PDF_COLORS,
} from "../utils/pdfSecurityUtils.js";

const SuperAdminReports = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [admin, setAdmin] = useState(null);
  const [activeTab, setActiveTab] = useState("donations");
  const [loading, setLoading] = useState(false);
  const [donationReport, setDonationReport] = useState(null);
  const [campaignReport, setCampaignReport] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    campaignId: "",
    status: "",
    category: "",
  });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    const adminData = getSuperAdminData();
    if (adminData) {
      const firstName = adminData.name ? adminData.name.split(" ")[0] : "Admin";
      setAdmin({ ...adminData, firstName });
    }
    fetchReports();
    fetchCategories();
    fetchCampaigns();
    setCurrentPage(1); // Reset pagination on mount

    // Real-time polling - refresh data every 30 seconds
    const pollInterval = setInterval(() => {
      fetchReports();
    }, 30000);

    return () => clearInterval(pollInterval);
  }, [activeTab, filters]);

  const fetchCampaigns = async () => {
    try {
      const token = getSuperAdminToken();
      const response = await axios.get(`${API_CONFIG.ADMIN}/campaigns`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        const approved = response.data.campaigns.filter(c => c.status === "Approved");
        setCampaigns(approved);
      }
    } catch (error) {
      console.error("Error fetching campaigns:", error);
    }
  };

  const fetchCategories = async () => {
    try {
      const token = getSuperAdminToken();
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
      const token = getSuperAdminToken();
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
      Swal.fire({
        icon: "error",
        title: "Error",
        text: "Failed to fetch reports",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleExportPDF = async () => {
    try {
      const doc = new jsPDF();
      const data = activeTab === "donations" ? donationReport : campaignReport;
      
      if (!data) {
        Swal.fire({
          icon: "warning",
          title: "No Data",
          text: "No report data available to export",
        });
        return;
      }

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 20;
      const headerHeight = 35; // Space for secure header
      let y = headerHeight + 15;
      const maxY = pageHeight - 30;

      const reportTitle = activeTab === "donations" ? "Donation Analysis Report" : "Campaign Analysis Report";

      // Initialize secure PDF with tracking ID and signature
      const pdfMetadata = initializeSecurePDF(doc, {
        reportTitle,
        reportType: activeTab === "donations" ? "SA-DON" : "SA-CMP",
        generatedBy: admin?.name || "SuperAdmin",
        data: data,
      });

      // Summary Section
      doc.setFontSize(12);
      doc.setTextColor(...PDF_COLORS.primaryBlue);
      doc.setFont("helvetica", "bold");
      doc.text("Summary Statistics", margin, y);
      y += 8;

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...PDF_COLORS.darkGray);

      const summaryData = [
        ["Tracking ID", pdfMetadata.reportId],
        ["Total Records", data?.total || 0],
        ["Time Period", `${filters.startDate || "All"} to ${filters.endDate || "All"}`],
        ["Report Generated", new Date().toLocaleDateString()],
        ["Generated By", admin?.name || "SuperAdmin"],
      ];

      summaryData.forEach(([label, value]) => {
        doc.setFont("helvetica", "bold");
        doc.setTextColor(...PDF_COLORS.primaryBlue);
        doc.text(`${label}:`, margin + 5, y);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(...PDF_COLORS.darkGray);
        doc.text(`${value}`, margin + 50, y);
        y += 6;
      });

      y += 10;

      if (activeTab === "donations" && data?.donations?.length > 0) {
        if (y > maxY) {
          doc.addPage();
          y = headerHeight + 15;
        }

        const tableData = data.donations.map(d => [
          d.donor?.name || d.donorId?.name || "Unknown",
          d.driveId?.title || "N/A",
          `₱${Number(d.cashAmount || d.amount || 0).toFixed(2)}`.replace(/\B(?=(\d{3})+(?!\d))/g, ','),
          d.type || "—",
          new Date(d.createdAt).toLocaleDateString()
        ]);

        autoTable(doc, {
          head: [["Donor", "Campaign", "Amount", "Type", "Date"]],
          body: tableData,
          startY: y,
          styles: { 
            fontSize: 9, 
            cellPadding: 4, 
            textColor: [...PDF_COLORS.darkGray] 
          },
          headStyles: { 
            fillColor: [...PDF_COLORS.primaryBlue], 
            textColor: [...PDF_COLORS.white], 
            fontStyle: "bold" 
          },
          alternateRowStyles: { fillColor: [...PDF_COLORS.lightGray] },
          columnStyles: { 
            0: { cellWidth: 40 },
            1: { cellWidth: 50 },
            2: { halign: "right", cellWidth: 35 }, 
            3: { cellWidth: 25 },
            4: { cellWidth: 30 }
          },
          margin: { top: headerHeight + 10 },
        });
      } else if (activeTab === "campaigns" && data?.campaigns?.length > 0) {
        if (y > maxY) {
          doc.addPage();
          y = headerHeight + 15;
        }

        const tableData = data.campaigns.map(c => [
          c.title || "—",
          c.status || "—",
          c.category || "—",
          `₱${Number(c.goalAmount || c.targetAmount || 0).toFixed(2)}`.replace(/\B(?=(\d{3})+(?!\d))/g, ','),
          new Date(c.createdAt).toLocaleDateString()
        ]);

        autoTable(doc, {
          head: [["Campaign Title", "Status", "Category", "Target Amount", "Created"]],
          body: tableData,
          startY: y,
          styles: { 
            fontSize: 9, 
            cellPadding: 4, 
            textColor: [...PDF_COLORS.darkGray] 
          },
          headStyles: { 
            fillColor: [...PDF_COLORS.primaryBlue], 
            textColor: [...PDF_COLORS.white], 
            fontStyle: "bold" 
          },
          alternateRowStyles: { fillColor: [...PDF_COLORS.lightGray] },
          columnStyles: { 
            0: { cellWidth: 50 },
            1: { cellWidth: 25 },
            2: { cellWidth: 30 },
            3: { halign: "right", cellWidth: 35 },
            4: { cellWidth: 30 }
          },
          margin: { top: headerHeight + 10 },
        });
      }

      // Finalize PDF with headers, footers, page numbers, and signature page
      finalizeSecurePDF(doc, pdfMetadata);

      const fileName = `superadmin_${activeTab}_report_${pdfMetadata.reportId}.pdf`;
      doc.save(fileName);
    } catch (error) {
      console.error("Error exporting PDF:", error);
      Swal.fire({
        icon: "error",
        title: "Export Failed",
        text: "Failed to export PDF. Please try again.",
      });
    }
  };

  const handleLogout = () => {
    clearSuperAdminStorage();
    navigate("/login-super-admin");
  };

  const handleSidebar = (path) => navigate(path);
  const isActive = (path) => location.pathname === path;

  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-800">
      {/* STICKY SIDEBAR */}
      <aside className="w-72 bg-indigo-950 text-white flex flex-col py-8 fixed left-0 top-0 h-screen overflow-y-auto">
        <div className="flex flex-col items-center flex-1">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center mb-2">
              <Shield className="w-10 h-10 text-orange-400" />
            </div>
            <h1 className="text-2xl font-bold">SuperAdmin</h1>
            <p className="text-sm text-gray-300 mt-1">System Control Panel</p>
          </div>

          <nav className="w-full px-4 space-y-2 flex-1">
            <button
              onClick={() => handleSidebar("/super-admin-dashboard")}
              className={`w-full text-left px-4 py-3 rounded-lg transition flex items-center gap-3 ${
                isActive("/super-admin-dashboard")
                  ? "bg-orange-400 text-indigo-950 font-bold"
                  : "hover:bg-indigo-900"
              }`}
            >
              <LayoutDashboard size={20} />
              Dashboard
            </button>

            <button
              onClick={() => handleSidebar("/super-admin-rbac")}
              className={`w-full text-left px-4 py-3 rounded-lg transition flex items-center gap-3 ${
                isActive("/super-admin-rbac")
                  ? "bg-orange-400 text-indigo-950 font-bold"
                  : "hover:bg-indigo-900"
              }`}
            >
              <Shield size={20} />
              RBAC Management
            </button>

            <button
              onClick={() => handleSidebar("/manage-admin-roles")}
              className={`w-full text-left px-4 py-3 rounded-lg transition flex items-center gap-3 ${
                isActive("/manage-admin-roles")
                  ? "bg-orange-400 text-indigo-950 font-bold"
                  : "hover:bg-indigo-900"
              }`}
            >
              <Users2 size={20} />
              Manage Admin Roles
            </button>

            <button
              onClick={() => handleSidebar("/super-admin-activity-logs")}
              className={`w-full text-left px-4 py-3 rounded-lg transition flex items-center gap-3 ${
                isActive("/super-admin-activity-logs")
                  ? "bg-orange-400 text-indigo-950 font-bold"
                  : "hover:bg-indigo-900"
              }`}
            >
              <Activity size={20} />
              Activity Logs
            </button>

            <button
              onClick={() => handleSidebar("/super-admin-reports")}
              className={`w-full text-left px-4 py-3 rounded-lg transition flex items-center gap-3 ${
                isActive("/super-admin-reports")
                  ? "bg-orange-400 text-indigo-950 font-bold"
                  : "hover:bg-indigo-900"
              }`}
            >
              <BarChart3 size={20} />
              Reports
            </button>
          </nav>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-indigo-900 pt-4 px-4">
          <button
            onClick={handleLogout}
            className="w-full text-left px-4 py-3 rounded-lg hover:bg-indigo-900 transition flex items-center gap-3 text-red-400 hover:text-red-300"
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 ml-72 overflow-y-auto">
        {/* Header */}
        <div className="bg-white border-b-2 border-indigo-950 sticky top-0 z-10">
          <div className="px-8 py-6 flex justify-between items-start">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-3xl font-bold text-indigo-950">Reports & Analytics</h1>
                <div className="flex items-center gap-1 px-3 py-1 bg-green-100 rounded-full">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-xs font-semibold text-green-700">Live Data</span>
                </div>
              </div>
              <p className="text-gray-500 text-sm mt-1">
                Comprehensive <span className="font-semibold text-indigo-600">system reports and data analysis (updates every 30s)</span>
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => fetchReports()}
                className="flex items-center gap-2 px-6 py-2.5 bg-indigo-950 hover:bg-indigo-900 text-white rounded-lg font-semibold transition-all duration-200 shadow-md hover:shadow-lg"
                title="Refresh data"
              >
                <Activity className="w-5 h-5" />
                <span>Refresh</span>
              </button>
              <button
                onClick={handleExportPDF}
                className="flex items-center gap-2 px-6 py-2.5 bg-orange-400 hover:bg-orange-500 text-white rounded-lg font-semibold transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
              >
                <Download className="w-5 h-5" />
                <span>Export PDF</span>
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-8">
            {/* Tabs */}
            <div className="flex gap-4 mb-8">
            <button
              onClick={() => setActiveTab("donations")}
              className={`px-6 py-3 rounded-lg font-semibold transition ${
                activeTab === "donations"
                  ? "bg-orange-400 text-white shadow-lg"
                  : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
              }`}
            >
              Donation Reports
            </button>
            <button
              onClick={() => setActiveTab("campaigns")}
              className={`px-6 py-3 rounded-lg font-semibold transition ${
                activeTab === "campaigns"
                  ? "bg-orange-400 text-white shadow-lg"
                  : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
              }`}
            >
              Campaign Reports
            </button>
          </div>

          {/* Filters */}
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <div className="flex items-center gap-2 mb-4">
              <Filter size={20} className="text-indigo-950" />
              <h3 className="text-lg font-semibold text-indigo-950">Filters</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
                <input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-400"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
                <input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-400"
                />
              </div>
              {activeTab === "donations" && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Campaign</label>
                  <select
                    value={filters.campaignId}
                    onChange={(e) => setFilters({ ...filters, campaignId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-400"
                  >
                    <option value="">All Campaigns</option>
                    {campaigns.map(c => (
                      <option key={c._id} value={c._id}>{c.title}</option>
                    ))}
                  </select>
                </div>
              )}
              {activeTab === "campaigns" && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                    <select
                      value={filters.status}
                      onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-400"
                    >
                      <option value="">All Status</option>
                      <option value="Pending">Pending</option>
                      <option value="Approved">Approved</option>
                      <option value="Rejected">Rejected</option>
                      <option value="Archived">Archived</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                    <select
                      value={filters.category}
                      onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-400"
                    >
                      <option value="">All Categories</option>
                      {categories.map(c => (
                        <option key={c._id} value={c._id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Report Content */}
          {loading ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-950"></div>
              <p className="mt-4 text-gray-500 font-medium">Loading reports...</p>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-md p-8">
              {activeTab === "donations" && donationReport ? (
                <div>
                  <h3 className="text-2xl font-bold text-indigo-950 mb-6">Donation Analytics</h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6">
                      <p className="text-gray-600 text-sm font-semibold">Total Donations</p>
                      <p className="text-3xl font-bold text-blue-900 mt-2">{donationReport.total || 0}</p>
                    </div>
                    <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-6">
                      <p className="text-gray-600 text-sm font-semibold">Total Cash</p>
                      <p className="text-3xl font-bold text-green-900 mt-2">₱ {donationReport.totalAmount ? donationReport.totalAmount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",") : '0.00'}</p>
                    </div>
                    <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-6">
                      <p className="text-gray-600 text-sm font-semibold">Cash Donations</p>
                      <p className="text-3xl font-bold text-orange-900 mt-2">{donationReport.summary?.cashDonations || 0}</p>
                    </div>
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-6">
                      <p className="text-gray-600 text-sm font-semibold">Goods Donations</p>
                      <p className="text-3xl font-bold text-purple-900 mt-2">{donationReport.summary?.goodsDonations || 0}</p>
                    </div>
                  </div>
                  
                  {donationReport.donations?.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="bg-indigo-950 text-white">
                            <th className="px-6 py-3 text-left text-sm font-semibold">Donor</th>
                            <th className="px-6 py-3 text-left text-sm font-semibold">Campaign</th>
                            <th className="px-6 py-3 text-left text-sm font-semibold">Amount</th>
                            <th className="px-6 py-3 text-left text-sm font-semibold">Type</th>
                            <th className="px-6 py-3 text-left text-sm font-semibold">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {donationReport.donations.map((d, idx) => (
                            <tr key={idx} className="hover:bg-gray-50 transition-colors">
                              <td className="px-6 py-4 text-sm">{d.donorId?.name || d.donor?.name || "Unknown"}</td>
                              <td className="px-6 py-4 text-sm">{d.driveId?.title || "N/A"}</td>
                              <td className="px-6 py-4 text-sm font-semibold">
                                {d.type?.toLowerCase().includes("cash") 
                                  ? `₱ ${Number(d.cashAmount || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`
                                  : `₱ ${Number(d.cashAmount || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`
                                }
                              </td>
                              <td className="px-6 py-4 text-sm">{d.type || "—"}</td>
                              <td className="px-6 py-4 text-sm">{new Date(d.createdAt).toLocaleDateString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : activeTab === "campaigns" && campaignReport ? (
                <div>
                  <h3 className="text-2xl font-bold text-indigo-950 mb-6">Campaign Analytics</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6">
                      <p className="text-gray-600 text-sm font-semibold">Total Campaigns</p>
                      <p className="text-3xl font-bold text-blue-900 mt-2">{campaignReport.total || 0}</p>
                    </div>
                    <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-6">
                      <p className="text-gray-600 text-sm font-semibold">Total Goal</p>
                      <p className="text-3xl font-bold text-green-900 mt-2">₱ {campaignReport.totalGoal ? campaignReport.totalGoal.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",") : '0.00'}</p>
                    </div>
                    <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-6">
                      <p className="text-gray-600 text-sm font-semibold">Approved</p>
                      <p className="text-3xl font-bold text-orange-900 mt-2">{campaignReport.summary?.approvedCampaigns || 0}</p>
                    </div>
                  </div>

                  {campaignReport.campaigns?.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="bg-indigo-950 text-white">
                            <th className="px-6 py-3 text-left text-sm font-semibold">Campaign Title</th>
                            <th className="px-6 py-3 text-left text-sm font-semibold">Status</th>
                            <th className="px-6 py-3 text-left text-sm font-semibold">Category</th>
                            <th className="px-6 py-3 text-left text-sm font-semibold">Target</th>
                            <th className="px-6 py-3 text-left text-sm font-semibold">Created</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {campaignReport.campaigns.map((c, idx) => (
                            <tr key={idx} className="hover:bg-gray-50 transition-colors">
                              <td className="px-6 py-4 text-sm font-medium">{c.title}</td>
                              <td className="px-6 py-4 text-sm">
                                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                  c.status === 'Approved' ? 'bg-green-100 text-green-800' :
                                  c.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                                  'bg-red-100 text-red-800'
                                }`}>
                                  {c.status}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-sm">{c.category || "—"}</td>
                              <td className="px-6 py-4 text-sm">₱ {Number(c.goalAmount || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</td>
                              <td className="px-6 py-4 text-sm">{new Date(c.createdAt).toLocaleDateString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12">
                  <TrendingUp size={48} className="mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500 text-lg">No data available for the selected filters</p>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default SuperAdminReports;
