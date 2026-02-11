import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { 
  LogOut, Settings, Activity, Download, Calendar, Filter, 
  LayoutDashboard, Shield, Users, Users2, BarChart3, Archive
} from "lucide-react";
import axios from "axios";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import Swal from "sweetalert2";
import { getSuperAdminData, getSuperAdminToken, clearSuperAdminStorage } from "../utils/storageHelper.js";
import API_CONFIG from "../config/apiConfig.js";
import {
  initializeSecurePDF,
  finalizeSecurePDF,
  PDF_COLORS,
} from "../utils/pdfSecurityUtils.js";

const SuperAdminActivityLogs = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [admin, setAdmin] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [filters, setFilters] = useState({
    userType: "",
    resourceType: "",
    startDate: "",
    endDate: "",
  });
  const [error, setError] = useState(null);

  useEffect(() => {
    const adminData = getSuperAdminData();
    if (adminData) {
      const firstName = adminData.name ? adminData.name.split(" ")[0] : "Admin";
      setAdmin({ ...adminData, firstName });
    }
  }, []);

  useEffect(() => {
    console.log("🔄 [FILTER CHANGED] Filters updated:", filters);
    setCurrentPage(1);
    setError(null);
    console.log("📡 [EFFECT] Triggering fetchLogs...");
    fetchLogs();
  }, [filters]);

  const fetchLogs = async () => {
    console.log("📡 [FETCH START] Fetching activity logs...");
    setLoading(true);
    try {
      console.log("📋 [FILTERS] Current filter state:", filters);
      
      const params = {};
      if (filters.userType) {
        params.userType = filters.userType;
        console.log("✅ [PARAM ADDED] userType:", filters.userType);
      }
      if (filters.resourceType) {
        params.resourceType = filters.resourceType;
        console.log("✅ [PARAM ADDED] resourceType:", filters.resourceType);
      }
      if (filters.startDate) {
        params.startDate = filters.startDate;
        console.log("✅ [PARAM ADDED] startDate:", filters.startDate);
      }
      if (filters.endDate) {
        params.endDate = filters.endDate;
        console.log("✅ [PARAM ADDED] endDate:", filters.endDate);
      }

      console.log("🔗 [REQUEST] Full params object:", params);

      const token = getSuperAdminToken();
      if (!token) {
        console.error("❌ [TOKEN ERROR] No token found");
        throw new Error("No authentication token");
      }
      console.log("🔐 [TOKEN] Token found");

console.log("🌐 [API] Calling: ${API_CONFIG.ADMIN}/activity-logs");
      const response = await axios.get(`${API_CONFIG.ADMIN}/activity-logs`, {
        params,
        headers: { Authorization: `Bearer ${token}` }
      });
      
      console.log("📦 [RESPONSE] Received:", response.data);
      
      if (response.data.success) {
        console.log("✅ [SUCCESS] API returned success");
        console.log(`📊 [DATA] Retrieved ${response.data.logs?.length || 0} logs`);
        setLogs(response.data.logs);
        console.log("💾 [STATE] setLogs called with:", response.data.logs?.length, "items");
      } else {
        console.warn("⚠️ [NO SUCCESS] Response doesn't have success flag");
        console.log("📦 [FALLBACK] Response data:", response.data);
      }
    } catch (error) {
      console.error("❌ [ERROR]", error.message);
      console.error("📋 [ERROR DETAILS]", error.response?.data);
      setError(error.message);
    } finally {
      setLoading(false);
      console.log("✅ [FETCH END] Loading set to false");
    }
  };

  const exportPDF = () => {
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 15;
      const headerHeight = 35;

      // Initialize secure PDF with tracking ID and signature
      const pdfMetadata = initializeSecurePDF(doc, {
        reportTitle: "System Activity Logs Report",
        reportType: "ACT",
        generatedBy: admin?.name || "SuperAdmin",
        data: { logs },
      });

      // Summary info
      let y = headerHeight + 15;
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...PDF_COLORS.primaryBlue);
      doc.text("Report Summary", margin, y);
      y += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...PDF_COLORS.darkGray);
      doc.text(`Tracking ID: ${pdfMetadata.reportId}`, margin, y);
      y += 5;
      doc.text(`Total Log Entries: ${logs.length}`, margin, y);
      y += 5;
      doc.text(`Filter Period: ${filters.startDate || "All"} to ${filters.endDate || "All"}`, margin, y);
      y += 10;

      const tableData = logs.map((log) => [
        new Date(log.createdAt).toLocaleString(),
        log.userName,
        log.userType,
        log.action,
        log.resourceType,
        (log.details || "—").substring(0, 30)
      ]);

      autoTable(doc, {
        head: [["Timestamp", "User", "Type", "Action", "Resource", "Details"]],
        body: tableData,
        startY: y,
        styles: {
          fontSize: 8,
          cellPadding: 4,
          textColor: [...PDF_COLORS.darkGray],
        },
        headStyles: {
          fillColor: [...PDF_COLORS.primaryBlue],
          textColor: [...PDF_COLORS.white],
          fontStyle: "bold",
        },
        alternateRowStyles: {
          fillColor: [...PDF_COLORS.lightGray],
        },
        columnStyles: {
          0: { cellWidth: 38 },
          1: { cellWidth: 30 },
          2: { cellWidth: 20 },
          3: { cellWidth: 25 },
          4: { cellWidth: 25 },
          5: { cellWidth: 42 }
        },
        margin: { top: headerHeight + 10, right: 15, bottom: 25, left: 15 },
      });

      // Finalize PDF with headers, footers, page numbers, and signature page
      finalizeSecurePDF(doc, pdfMetadata);

      const fileName = `activity_logs_${pdfMetadata.reportId}.pdf`;
      doc.save(fileName);
    } catch (error) {
      console.error("Error exporting PDF:", error);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: "Failed to export PDF",
      });
    }
  };

  const handleLogout = () => {
    clearSuperAdminStorage();
    navigate("/login-super-admin");
  };

  const handleSidebar = (path) => navigate(path);
  const isActive = (path) => location.pathname === path;

  const paginatedLogs = logs.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(logs.length / itemsPerPage);

  const getActionColor = (action) => {
    if (action.includes("Created") || action.includes("Approved")) return "bg-green-100 text-green-800";
    if (action.includes("Updated") || action.includes("Changed")) return "bg-blue-100 text-blue-800";
    if (action.includes("Deleted") || action.includes("Rejected")) return "bg-red-100 text-red-800";
    if (action.includes("Archived")) return "bg-yellow-100 text-yellow-800";
    return "bg-gray-100 text-gray-800";
  };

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
              <h1 className="text-3xl font-bold text-indigo-950">Activity Logs</h1>
              <p className="text-gray-500 text-sm mt-1">
                Monitor all <span className="font-semibold text-indigo-600">admin activities, permission changes, and system events</span>
              </p>
            </div>
            <button
              onClick={exportPDF}
              className="flex items-center gap-2 px-6 py-2.5 bg-orange-400 hover:bg-orange-500 text-white rounded-lg font-semibold transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
            >
              <Download className="w-5 h-5" />
              <span>Export PDF</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-8">
          {/* FILTER SECTION */}
          <div className="bg-indigo-50 rounded-2xl shadow-md border border-gray-100 p-6 mb-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-indigo-950 rounded-xl flex items-center justify-center shadow-md">
                  <Filter size={24} className="text-orange-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-800">Filter Activity Logs</h3>
              </div>
              <button
                onClick={() => {
                  console.log("🔄 [CLEAR FILTERS] Resetting all filters to default");
                  setFilters({
                    userType: "",
                    resourceType: "",
                    startDate: "",
                    endDate: "",
                  });
                }}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-semibold transition-all text-sm"
              >
                Clear Filters
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2.5">User Type</label>
                <select
                  value={filters.userType}
                  onChange={(e) => {
                    console.log("🔧 [FILTER CHANGE] userType:", e.target.value);
                    setFilters({ ...filters, userType: e.target.value });
                  }}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-lg bg-white text-gray-700 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
                >
                  <option value="">All Users</option>
                  <option value="admin">Admin</option>
                  <option value="donor">Donor</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2.5">Resource Type</label>
                <select
                  value={filters.resourceType}
                  onChange={(e) => {
                    console.log("🔧 [FILTER CHANGE] resourceType:", e.target.value);
                    setFilters({ ...filters, resourceType: e.target.value });
                  }}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-lg bg-white text-gray-700 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
                >
                  <option value="">All Resources</option>
                  <option value="campaign">Campaign</option>
                  <option value="donation">Donation</option>
                  <option value="donor">Donor</option>
                  <option value="category">Category</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2.5">Start Date</label>
                <input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => {
                    console.log("🔧 [FILTER CHANGE] startDate:", e.target.value);
                    setFilters({ ...filters, startDate: e.target.value });
                  }}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-lg bg-white text-gray-700 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2.5">End Date</label>
                <input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => {
                    console.log("🔧 [FILTER CHANGE] endDate:", e.target.value);
                    setFilters({ ...filters, endDate: e.target.value });
                  }}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-lg bg-white text-gray-700 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
                />
              </div>
            </div>
          </div>

          {/* ERROR SECTION */}
          {error && (
            <div className="bg-red-50 rounded-2xl shadow-md border border-red-200 p-4 mb-8 flex items-start gap-3">
              <div className="text-red-600 mt-1">
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-red-800">Error Loading Logs</h3>
                <p className="text-red-700 text-sm mt-1">{error}</p>
              </div>
              <button
                onClick={() => {
                  setError(null);
                  fetchLogs();
                }}
                className="text-red-600 hover:text-red-800 font-semibold text-sm"
              >
                Retry
              </button>
            </div>
          )}

          {/* ACTIVITY LOGS */}
          {loading ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-950"></div>
              <p className="mt-4 text-gray-500 font-medium">Loading activity logs...</p>
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
              <Activity className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 font-medium text-lg">No activity logs found</p>
              <p className="text-gray-400 text-sm mt-2">Try adjusting your filters</p>
            </div>
          ) : (
            <div>
              <div className="space-y-4 mb-8">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-gray-800">
                    📋 Activity Logs <span className="text-indigo-950 font-semibold">({logs.length})</span>
                  </h2>
                  <span className="text-sm text-gray-600 font-medium">
                    Showing <span className="text-indigo-950 font-bold">{(currentPage - 1) * itemsPerPage + 1}</span> to <span className="text-indigo-950 font-bold">{Math.min(currentPage * itemsPerPage, logs.length)}</span> of <span className="text-indigo-950 font-bold">{logs.length}</span>
                  </span>
                </div>
                {paginatedLogs.map((log) => {
                  const initials = log.userName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase();

                  const userBgColor = log.userType === "SuperAdmin" ? "bg-purple-100" : log.userType === "Admin" ? "bg-blue-100" : "bg-green-100";

                  return (
                    <div key={log._id}
                      className="bg-white rounded-2xl shadow-md border border-gray-100 p-5 hover:shadow-lg hover:border-indigo-300 transition-all duration-300 transform hover:-translate-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4 flex-1">
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-white text-sm shadow-md flex-shrink-0 overflow-hidden ${userBgColor} ${log.userImage ? 'p-0' : ''}`}>
                            {log.userImage ? (
                              <img 
                                src={log.userImage} 
                                alt={log.userName}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  e.target.nextElementSibling?.style.removeProperty('display');
                                }}
                              />
                            ) : null}
                            {!log.userImage && (
                              <span>{initials}</span>
                            )}
                          </div>

                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="font-bold text-gray-900 text-lg">{log.userName}</h3>
                              <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                                log.userType === "SuperAdmin" 
                                  ? "bg-purple-100 text-purple-700" 
                                  : log.userType === "Admin"
                                  ? "bg-blue-100 text-blue-700"
                                  : "bg-green-100 text-green-700"
                              }`}>
                                {log.userType}
                              </span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className={`px-3 py-1 rounded-full text-xs font-bold ${getActionColor(log.action)}`}>
                                {log.action}
                              </span>
                              <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700">
                                {log.resourceType}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="text-right ml-6">
                          <p className="text-sm font-semibold text-gray-700 mb-2">
                            {new Date(log.createdAt).toLocaleDateString("en-US", {
                              year: "numeric",
                              month: "short",
                              day: "numeric"
                            })}
                          </p>
                          <p className="text-xs text-gray-500 mb-2">
                            {new Date(log.createdAt).toLocaleTimeString("en-US", {
                              hour: "2-digit",
                              minute: "2-digit",
                              second: "2-digit"
                            })}
                          </p>
                          {log.details && (
                            <p className="text-xs text-gray-600 max-w-xs text-right truncate">
                              {log.details}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* PAGINATION */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between bg-white rounded-2xl shadow-md border border-gray-100 p-6">
                  <button
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className={`px-6 py-2.5 rounded-lg font-semibold transition-all duration-200 ${
                      currentPage === 1
                        ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                        : "bg-indigo-950 hover:bg-indigo-900 text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
                    }`}
                  >
                    ← Previous
                  </button>

                  <div className="flex items-center gap-2">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`w-10 h-10 rounded-lg font-bold transition-all duration-200 ${
                          currentPage === pageNum
                            ? "bg-indigo-950 text-white shadow-md"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300"
                        }`}
                      >
                        {pageNum}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    className={`px-6 py-2.5 rounded-lg font-semibold transition-all duration-200 ${
                      currentPage === totalPages
                        ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                        : "bg-indigo-950 hover:bg-indigo-900 text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
                    }`}
                  >
                    Next →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default SuperAdminActivityLogs;
