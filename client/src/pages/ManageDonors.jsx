import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Swal from "sweetalert2";
import { 
  LayoutDashboard, Gift, Users, FileText, LogOut, Settings, 
  Activity, Eye, Edit, Search, Archive, X, Mail, Phone, Download
} from "lucide-react";
import axios from "axios";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { getAdminData, getSuperAdminData, getCurrentToken, clearAdminStorage } from "../utils/storageHelper.js";
import AdminSidebar from "../components/AdminSidebar.jsx";
import API_CONFIG from "../config/apiConfig.js";
import {
  initializeSecurePDF,
  finalizeSecurePDF,
  PDF_COLORS,
} from "../utils/pdfSecurityUtils.js";

const ManageDonors = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [admin, setAdmin] = useState(null);
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDonor, setSelectedDonor] = useState(null);

  useEffect(() => {
    const adminData = getAdminData();
    
    // Permission guard: Check if admin has manage_donors permission
    if (adminData && !adminData.permissions?.includes("manage_donors")) {
      console.log("❌ Access denied: Admin lacks 'manage_donors' permission");
      navigate("/admin-dashboard");
      return;
    }
    
    if (adminData) {
      const firstName = adminData.name ? adminData.name.split(" ")[0] : "Admin";
      setAdmin({ ...adminData, firstName });
    }
    fetchDonors();
  }, [navigate]);

  const fetchDonors = async () => {
    setLoading(true);
    try {
      const token = getCurrentToken();
      const response = await axios.get(`${API_CONFIG.ADMIN}/donors`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        setDonors(response.data.donors);
      }
    } catch (error) {
      console.error("Error fetching donors:", error);
    } finally {
      setLoading(false);
    }
  };

  const exportPDF = () => {
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 15;
      const headerHeight = 35;

      // Initialize secure PDF with tracking ID and signature
      const pdfMetadata = initializeSecurePDF(doc, {
        reportTitle: "Donors List Report",
        reportType: "DNR",
        generatedBy: admin?.name || "Admin",
        data: { donors: filteredDonors },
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
      doc.text(`Total Donors: ${filteredDonors.length}`, margin, y);
      y += 10;

      // Table data
      const tableData = filteredDonors.map((donor) => [
        donor.name || "N/A",
        donor.email,
        donor.contactNumber || "—",
        donor.donationCount || 0,
        `₱${Number(donor.totalDonated || 0).toFixed(2)}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
      ]);

      // Create table
      autoTable(doc, {
        head: [["Name", "Email", "Contact", "# Donations", "Total Amount"]],
        body: tableData,
        startY: y,
        styles: {
          fontSize: 9,
          cellPadding: 5,
          textColor: [...PDF_COLORS.darkGray],
        },
        headStyles: {
          fillColor: [...PDF_COLORS.primaryBlue],
          textColor: [...PDF_COLORS.white],
          fontStyle: "bold",
          halign: "left",
        },
        alternateRowStyles: {
          fillColor: [...PDF_COLORS.lightGray],
        },
        margin: { top: headerHeight + 10, right: 15, bottom: 25, left: 15 },
        columnStyles: {
          0: { cellWidth: 40 },
          1: { cellWidth: 50 },
          2: { cellWidth: 30 },
          3: { halign: "center", cellWidth: 25 },
          4: { halign: "right", cellWidth: 35 },
        },
      });

      // Finalize PDF with headers, footers, page numbers, and signature page
      finalizeSecurePDF(doc, pdfMetadata);

      // Download
      const fileName = `donors_list_${pdfMetadata.reportId}.pdf`;
      doc.save(fileName);
    } catch (error) {
      console.error("Error exporting PDF:", error);
      alert("Failed to export PDF. Please try again.");
    }
  };

  const handleViewDonor = async (donorId) => {
    try {
      const token = getCurrentToken();
      const response = await axios.get(`${API_CONFIG.ADMIN}/donors/${donorId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        setSelectedDonor(response.data);
      }
    } catch (error) {
      console.error("Error fetching donor details:", error);
    }
  };

  const filteredDonors = donors.filter(donor =>
    donor.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    donor.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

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

  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-800">
      {/* SIDEBAR */}
      <AdminSidebar />

      {/* MAIN CONTENT */}
      <main className="flex-1 p-6 ml-60 ">
        <header className="flex justify-between items-center border-b-2 border-indigo-950 pb-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-indigo-950">
              Manage Donors
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              View and manage all registered donors - <span className="font-semibold text-indigo-600">{donors.length} total</span>
            </p>
          </div>
          <button
            onClick={exportPDF}
            className="flex items-center gap-2 px-6 py-2.5 bg-indigo-950 hover:bg-indigo-900 text-white rounded-lg font-semibold transition-all duration-300 shadow-md hover:shadow-lg"
          >
            <Download className="w-5 h-5" />
            <span>Export PDF</span>
          </button>
        </header>

        {/* SEARCH */}
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 mb-8">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search donors by name or email..."
              className="w-full border border-gray-300 rounded-lg pl-12 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
            />
          </div>
        </div>

        {/* DONORS TABLE */}
        {loading ? (
          <div className="text-center py-16">
            <div className="inline-block">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
              <p className="text-gray-500 font-medium">Loading donors...</p>
            </div>
          </div>
        ) : filteredDonors.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
            <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 font-medium text-lg">No donors found</p>
            <p className="text-gray-400 text-sm mt-2">Try adjusting your search</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 hover:shadow-lg transition">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold text-gray-800">
                All Donors <span className="text-indigo-600">({filteredDonors.length})</span>
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="border-b-2 border-gray-200 bg-gray-50">
                    <th className="text-left py-4 px-4 font-bold text-gray-700">Name</th>
                    <th className="text-left py-4 px-4 font-bold text-gray-700">Email</th>
                    <th className="text-left py-4 px-4 font-bold text-gray-700">Contact</th>
                    <th className="text-left py-4 px-4 font-bold text-gray-700">Total Donations</th>
                    <th className="text-left py-4 px-4 font-bold text-gray-700">Total Amount</th>
                    <th className="text-left py-4 px-4 font-bold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDonors.map((donor, index) => (
                    <tr key={donor._id} className={`border-b border-gray-100 transition-colors ${
                      index % 2 === 0 ? "hover:bg-indigo-50" : "bg-gray-50 hover:bg-indigo-50"
                    }`}>
                      <td className="py-4 px-4 font-semibold text-gray-800">{donor.name || "N/A"}</td>
                      <td className="py-4 px-4 text-gray-600">{donor.email}</td>
                      <td className="py-4 px-4 text-gray-600">{donor.contactNumber || "—"}</td>
                      <td className="py-4 px-4">
                        <span className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded-full text-sm font-bold">
                          {donor.donationCount || 0}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-bold text-indigo-600">₱{Number(donor.totalDonated || 0).toLocaleString()}</td>
                      <td className="py-4 px-4">
                        <button
                          onClick={() => handleViewDonor(donor._id)}
                          className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-semibold transition-all duration-200 shadow-sm hover:shadow-md"
                        >
                          <Eye className="w-4 h-4" />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* DONOR DETAILS MODAL */}
        {selectedDonor && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm bg-black/30">
            <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="sticky top-0 bg-gradient-to-r from-indigo-950 to-indigo-900 px-8 py-6 flex items-center justify-between rounded-t-2xl">
                <h2 className="text-3xl font-bold text-white">Donor Details</h2>
                <button
                  onClick={() => setSelectedDonor(null)}
                  className="text-white hover:bg-orange-400 hover:text-indigo-950 rounded-full p-2 transition-all duration-300 hover:scale-110"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-8 space-y-6">
                {/* Donor Basic Info */}
                <div className="bg-indigo-50 rounded-xl p-6 space-y-4">
                  <h3 className="text-2xl font-bold text-indigo-950">{selectedDonor.donor.name}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white p-4 rounded-lg space-y-1 flex items-center gap-2">
                      <Mail className="w-5 h-5 text-indigo-600" />
                      <div>
                        <p className="text-sm text-gray-600">Email</p>
                        <a href={`mailto:${selectedDonor.donor.email}`} className="font-semibold text-blue-600 hover:text-blue-800 break-all">
                          {selectedDonor.donor.email}
                        </a>
                      </div>
                    </div>
                    <div className="bg-white p-4 rounded-lg space-y-1 flex items-center gap-2">
                      <Phone className="w-5 h-5 text-indigo-600" />
                      <div>
                        <p className="text-sm text-gray-600">Contact</p>
                        <a href={`tel:${selectedDonor.donor.contactNumber}`} className="font-semibold text-blue-600 hover:text-blue-800">
                          {selectedDonor.donor.contactNumber || "—"}
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Donation Statistics */}
                <div className="bg-gradient-to-r from-indigo-100 to-indigo-50 rounded-xl p-6 grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-indigo-700 mb-2">Total Donations</p>
                    <p className="text-4xl font-bold text-indigo-950">{selectedDonor.stats.totalDonations}</p>
                  </div>
                  <div>
                    <p className="text-sm text-indigo-700 mb-2">Total Amount Donated</p>
                    <p className="text-4xl font-bold text-indigo-950">₱{Number(selectedDonor.stats.totalAmount).toLocaleString()}</p>
                  </div>
                </div>

                {/* Donation History */}
                <div className="bg-indigo-50 rounded-xl p-6 space-y-4">
                  <h4 className="text-lg font-semibold text-indigo-950">Donation History</h4>
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {selectedDonor.donations && selectedDonor.donations.length > 0 ? (
                      selectedDonor.donations.map((donation) => (
                        <div key={donation._id} className="bg-white border-2 border-indigo-200 rounded-lg p-4 hover:shadow-md transition">
                          <div className="flex justify-between items-start mb-2">
                            <p className="font-semibold text-indigo-950">{donation.driveId?.title || "N/A"}</p>
                            <span className="text-xs font-semibold px-2 py-1 bg-indigo-100 text-indigo-700 rounded-full">
                              {donation.type}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mb-2">
                            {donation.cashAmount ? `₱${Number(donation.cashAmount).toLocaleString()}` : donation.goodsDescription || "In-kind donation"}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(donation.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-600 text-center py-4">No donations yet</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="sticky bottom-0 bg-gray-50 px-8 py-4 border-t-2 border-gray-200 flex gap-4 justify-end rounded-b-2xl">
                <button
                  onClick={() => setSelectedDonor(null)}
                  className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 font-semibold transition"
                >
                  Close
                </button>
              </div>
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
      active ? "bg-gray-700" : "hover:bg-gray-700"
    }`}
  >
    {icon}
    <span>{text}</span>
  </button>
);

export default ManageDonors;

