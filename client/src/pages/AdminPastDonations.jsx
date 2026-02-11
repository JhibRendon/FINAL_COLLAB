import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { 
  LayoutDashboard, Gift, Users, FileText, LogOut, Settings, 
  Activity, Archive, Filter, Calendar, Search, Download
} from "lucide-react";
import axios from "axios";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import Swal from "sweetalert2";
import { getAdminData, getSuperAdminData, getCurrentToken, clearAdminStorage } from "../utils/storageHelper.js";
import AdminSidebar from "../components/AdminSidebar.jsx";
import API_CONFIG from "../config/apiConfig.js";
import {
  initializeSecurePDF,
  finalizeSecurePDF,
  PDF_COLORS,
} from "../utils/pdfSecurityUtils.js";

const AdminPastDonations = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [admin, setAdmin] = useState(null);
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    donor: "",
    campaign: "",
    type: "",
  });
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const adminData = getAdminData();
    
    // Permission guard: Check if admin has view_donations permission
    if (adminData && !adminData.permissions?.includes("view_donations")) {
      console.log("❌ Access denied: Admin lacks 'view_donations' permission");
      navigate("/admin-dashboard");
      return;
    }
    
    if (adminData) {
      try {
        const firstName = adminData.name ? adminData.name.split(" ")[0] : "Admin";
        setAdmin({ ...adminData, firstName });
      } catch (err) {
        console.error("Error parsing admin:", err);
      }
    }
    fetchDonations();
  }, [filters, navigate]);

  const fetchDonations = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const token = getCurrentToken();
      const response = await axios.get(`${API_CONFIG.ADMIN}/reports/donations`, { 
        params,
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        let filteredDonations = response.data.donations || [];

        // Apply additional filters
        if (filters.donor) {
          filteredDonations = filteredDonations.filter(d => 
            d.donor?.name?.toLowerCase().includes(filters.donor.toLowerCase())
          );
        }
        if (filters.campaign) {
          filteredDonations = filteredDonations.filter(d => 
            d.driveId?.title?.toLowerCase().includes(filters.campaign.toLowerCase())
          );
        }
        if (filters.type) {
          filteredDonations = filteredDonations.filter(d => 
            d.type?.toLowerCase().includes(filters.type.toLowerCase())
          );
        }
        if (searchQuery) {
          filteredDonations = filteredDonations.filter(d => 
            d.donor?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            d.driveId?.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            d.type?.toLowerCase().includes(searchQuery.toLowerCase())
          );
        }

        setDonations(filteredDonations);
      }
    } catch (error) {
      console.error("Error fetching donations:", error);
      Swal.fire({
        title: "Error",
        text: "Failed to load donations",
        icon: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleExportPDF = () => {
    // Validate data before exporting
    if (!donations || donations.length === 0) {
      Swal.fire({
        title: "No Data",
        text: "No donations to export",
        icon: "warning",
      });
      return;
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    const headerHeight = 35;

    // Initialize secure PDF with tracking ID and signature
    const pdfMetadata = initializeSecurePDF(doc, {
      reportTitle: "Past Donations Report",
      reportType: "PDN",
      generatedBy: admin?.name || "Admin",
      data: { donations },
    });

    let y = headerHeight + 15;

    // Summary Section
    doc.setFontSize(12);
    doc.setTextColor(...PDF_COLORS.primaryBlue);
    doc.setFont("helvetica", "bold");
    doc.text("Report Summary", margin, y);
    y += 10;

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...PDF_COLORS.darkGray);
    doc.text(`Tracking ID: ${pdfMetadata.reportId}`, margin, y);
    y += 5;
    doc.text(`Total Donations: ${donations.length}`, margin, y);
    y += 5;
    doc.text(`Report Period: ${filters.startDate || "All"} to ${filters.endDate || "All"}`, margin, y);
    
    // Calculate and show total amount raised
    const totalAmount = donations.reduce((sum, donation) => {
      if (donation.type?.toLowerCase().includes("cash")) {
        return sum + (Number(donation.cashAmount) || 0);
      }
      return sum;
    }, 0);
    
    y += 5;
    const formattedTotal = `PHP ${totalAmount.toFixed(2)}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    doc.text(`Total Amount Raised: ${formattedTotal}`, margin, y);
    y += 10;

    // Prepare table data with real data
    const tableData = donations.map((donation) => {
      // Get real donor name
      const donorName = (donation.donor?.name || "N/A").substring(0, 20);
      
      // Get real campaign name from driveId
      const campaignName = (donation.driveId?.title || "N/A").substring(0, 20);
      
      // Get donation type
      const donationType = (donation.type || "N/A").substring(0, 15);
      
      // Get proper amount/item
      let amount = "N/A";
      if (donation.type?.toLowerCase().includes("cash")) {
        const cashAmount = Number(donation.cashAmount) || 0;
        // Use "PHP" instead of "₱" to avoid encoding issues
        amount = `PHP ${cashAmount.toFixed(2)}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      } else if (donation.type?.toLowerCase().includes("goods")) {
        amount = (donation.goodsDescription || "Goods").substring(0, 20);
      }
      
      // Get date
      const date = new Date(donation.createdAt).toLocaleDateString();
      
      return [donorName, campaignName, donationType, amount, date];
    });

    // Create table using autoTable
    autoTable(doc, {
      head: [["Donor", "Campaign", "Type", "Amount/Item", "Date"]],
      body: tableData,
      startY: y,
      styles: {
        fontSize: 9,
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
      margin: { top: headerHeight + 10, right: 15, bottom: 25, left: 15 },
      columnStyles: {
        0: { cellWidth: 35 },
        1: { cellWidth: 40 },
        2: { cellWidth: 25 },
        3: { halign: "right", cellWidth: 35 },
        4: { cellWidth: 30 },
      },
    });

    // Finalize PDF with headers, footers, page numbers, and signature page
    finalizeSecurePDF(doc, pdfMetadata);
    doc.save(`past_donations_${pdfMetadata.reportId}.pdf`);
  };

  const handleLogout = () => {
    Swal.fire({
      title: "Logout?",
      text: "Are you sure you want to logout?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, logout",
      cancelButtonText: "Cancel",
    }).then((result) => {
      if (result.isConfirmed) {
        clearAdminStorage();
        navigate("/login-admin");
      }
    });
  };

  const handleSidebar = (path) => navigate(path);
  const isActive = (path) => location.pathname === path;

  const clearFilters = () => {
    setFilters({
      startDate: "",
      endDate: "",
      donor: "",
      campaign: "",
      type: "",
    });
    setSearchQuery("");
  };

  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-800">
      {/* SIDEBAR */}
      <AdminSidebar />

      {/* MAIN CONTENT */}
      <main className="flex-1 p-6 ml-55">
        <header className="flex justify-between items-center border-b-2 border-indigo-950 pb-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-indigo-950">
              Past Donations
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              View and manage all past donations history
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

        {/* SEARCH AND FILTERS */}
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 mb-8">
          <div className="flex items-center gap-3 mb-5">
            <div className="p-2 bg-indigo-50 rounded-lg">
              <Filter className="w-5 h-5 text-indigo-600" />
            </div>
            <h3 className="font-bold text-lg text-gray-800">Search & Filters</h3>
          </div>
          
          {/* Search Bar */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by donor name, campaign, or type..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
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
              <label className="block text-sm font-semibold text-gray-700 mb-2">Donor Name</label>
              <input
                type="text"
                value={filters.donor}
                onChange={(e) => setFilters({ ...filters, donor: e.target.value })}
                placeholder="Filter by donor"
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Campaign</label>
              <input
                type="text"
                value={filters.campaign}
                onChange={(e) => setFilters({ ...filters, campaign: e.target.value })}
                placeholder="Filter by campaign"
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Type</label>
              <select
                value={filters.type}
                onChange={(e) => setFilters({ ...filters, type: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
              >
                <option value="">All Types</option>
                <option value="cash">Cash</option>
                <option value="goods">Goods</option>
              </select>
            </div>
          </div>

          <div className="mt-6 flex gap-2">
            <button
              onClick={clearFilters}
              className="px-6 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-semibold transition-all duration-300 text-sm"
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* DONATIONS TABLE */}
        {loading ? (
          <div className="text-center py-16">
            <div className="inline-block">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
              <p className="text-gray-500 font-medium">Loading donations...</p>
            </div>
          </div>
        ) : donations.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
            <Gift className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 font-medium text-lg">No donations found</p>
            <p className="text-gray-400 text-sm mt-2">Try adjusting your filters</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 hover:shadow-lg transition">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold text-gray-800">
                All Donations <span className="text-indigo-600">({donations.length})</span>
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="border-b-2 border-gray-200 bg-gray-50">
                    <th className="text-left py-4 px-4 font-bold text-gray-700">Donor</th>
                    <th className="text-left py-4 px-4 font-bold text-gray-700">Campaign</th>
                    <th className="text-left py-4 px-4 font-bold text-gray-700">Type</th>
                    <th className="text-left py-4 px-4 font-bold text-gray-700">Amount/Item</th>
                    <th className="text-left py-4 px-4 font-bold text-gray-700">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {donations.map((donation, index) => (
                    <tr key={donation._id} className={`border-b border-gray-100 transition-colors ${
                      index % 2 === 0 ? "hover:bg-indigo-50" : "bg-gray-50 hover:bg-indigo-50"
                    }`}>
                      <td className="py-4 px-4 font-medium text-gray-800">{donation.donor?.name || "N/A"}</td>
                      <td className="py-4 px-4 text-gray-700">{donation.driveId?.title || "N/A"}</td>
                      <td className="py-4 px-4">
                        <span className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                          donation.type?.toLowerCase().includes("cash")
                            ? "bg-green-100 text-green-700"
                            : "bg-blue-100 text-blue-700"
                        }`}>
                          {donation.type || "N/A"}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-semibold text-indigo-600">
                        {donation.type?.toLowerCase().includes("cash")
                          ? `₱${Number(donation.cashAmount || 0).toLocaleString()}`
                          : donation.goodsDescription || "Goods"}
                      </td>
                      <td className="py-4 px-4 text-gray-600 text-sm">
                        {new Date(donation.createdAt).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

const SidebarBtn = ({ icon, text, onClick, active }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-4 py-2 rounded-md w-48 font-medium text-sm transition ${
      active ? "bg-gray-700" : "hover:bg-gray-700/60"
    }`}
  >
    {icon}
    <span>{text}</span>
  </button>
);

export default AdminPastDonations;

