import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Swal from "sweetalert2";
import { 
  LayoutDashboard, Gift, Users, FileText, LogOut, Settings, 
  Activity, Eye, CheckCircle, XCircle, Archive, X, MapPin, Mail, Phone
} from "lucide-react";
import axios from "axios";
import { getAdminData, getSuperAdminData, getAdminToken, getSuperAdminToken, getCurrentToken, clearAdminStorage } from "../utils/storageHelper.js";
import AdminSidebar from "../components/AdminSidebar.jsx";
import API_CONFIG from "../config/apiConfig.js";

const ManageCampaigns = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [admin, setAdmin] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("pending"); // "pending" or "approved"
  const [showModal, setShowModal] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState(null);

  useEffect(() => {
    // Try to get admin or superadmin data
    let userData = getAdminData();
    if (!userData) {
      userData = getSuperAdminData();
    }
    
    if (!userData) {
      console.log("❌ No user logged in");
      navigate("/login-admin");
      return;
    }
    
    // Permission guard: Check if admin has view_campaigns permission (for regular admins)
    if (userData.role === "Admin" && !userData.permissions?.includes("view_campaigns")) {
      console.log("❌ Access denied: Admin lacks 'view_campaigns' permission");
      navigate("/admin-dashboard");
      return;
    }
    
    if (userData) {
      const firstName = userData.name ? userData.name.split(" ")[0] : "Admin";
      setAdmin({ ...userData, firstName });
    }
    fetchCampaigns();
  }, [navigate]);

  const fetchCampaigns = async () => {
    try {
      const token = getCurrentToken();
      if (!token) {
        console.error("❌ No authentication token available");
        Swal.fire({
          title: "Error",
          text: "Authentication failed. Please log in again.",
          icon: "error",
        });
        navigate("/login-admin");
        return;
      }
      const response = await axios.get(`${API_CONFIG.ADMIN}/campaigns`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        setCampaigns(response.data.campaigns);
      }
    } catch (error) {
      console.error("Error fetching campaigns:", error);
      Swal.fire({
        title: "Error",
        text: "Failed to load campaigns",
        icon: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (campaignId) => {
    try {
      let adminData = getAdminData() || {};
      if (!adminData._id) {
        adminData = getSuperAdminData() || {};
      }
      const token = getCurrentToken();
      const response = await axios.put(`${API_CONFIG.ADMIN}/campaigns/${campaignId}/approve`, {
        adminId: adminData._id || "system",
        adminName: adminData.name || "Admin",
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        Swal.fire({
          title: "Success!",
          text: "Campaign approved successfully",
          icon: "success",
          timer: 1500,
        });
        fetchCampaigns();
      }
    } catch (error) {
      console.error("Error approving campaign:", error);
      Swal.fire({
        title: "Error",
        text: "Failed to approve campaign",
        icon: "error",
      });
    }
  };

  const handleReject = async (campaignId) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "This campaign will be rejected",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, reject it",
    });

    if (result.isConfirmed) {
      try {
        let adminData = getAdminData() || {};
        if (!adminData._id) {
          adminData = getSuperAdminData() || {};
        }
        const token = getCurrentToken();
        const response = await axios.put(`${API_CONFIG.ADMIN}/campaigns/${campaignId}/reject`, {
          adminId: adminData._id || "system",
          adminName: adminData.name || "Admin",
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (response.data.success) {
          Swal.fire({
            title: "Rejected!",
            text: "Campaign has been rejected",
            icon: "success",
            timer: 1500,
          });
          fetchCampaigns();
        }
      } catch (error) {
        console.error("Error rejecting campaign:", error);
        Swal.fire({
          title: "Error",
          text: "Failed to reject campaign",
          icon: "error",
        });
      }
    }
  };

  const handleArchive = async (campaignId) => {
    // First confirmation dialog
    const confirmResult = await Swal.fire({
      title: "Archive Campaign?",
      text: "This campaign will be archived. An email notification will be sent to the campaign creator.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Continue",
      cancelButtonText: "Cancel",
    });

    if (!confirmResult.isConfirmed) {
      return;
    }

    // Message composition dialog
    const { value: archiveReason } = await Swal.fire({
      title: "Archive Campaign",
      html: `
        <div style="text-align: left;">
          <p style="margin-bottom: 10px;">Please provide a reason for archiving this campaign (optional):</p>
          <textarea 
            id="archive-reason" 
            class="swal2-textarea" 
            placeholder="Enter reason for archiving..."
            style="width: 100%; min-height: 100px; padding: 10px; border: 1px solid #ddd; border-radius: 5px; font-family: inherit;"
          ></textarea>
        </div>
      `,
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Send & Archive",
      cancelButtonText: "Cancel",
      focusConfirm: false,
      preConfirm: () => {
        const reason = document.getElementById("archive-reason").value;
        return reason || "";
      },
      didOpen: () => {
        const textarea = document.getElementById("archive-reason");
        if (textarea) {
          textarea.focus();
        }
      },
    });

    if (archiveReason !== undefined) {
      try {
        let adminData = getAdminData() || {};
        if (!adminData._id) {
          adminData = getSuperAdminData() || {};
        }
        const token = getCurrentToken();
        const response = await axios.put(`${API_CONFIG.ADMIN}/campaigns/${campaignId}/archive`, {
          archiveReason: archiveReason || "No reason provided",
          adminId: adminData._id || "system",
          adminName: adminData.name || "Admin",
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (response.data.success) {
          Swal.fire({
            title: "Archived!",
            text: "Campaign has been archived and notification email sent",
            icon: "success",
            timer: 2000,
          });
          fetchCampaigns();
        }
      } catch (error) {
        console.error("Error archiving campaign:", error);
        Swal.fire({
          title: "Error",
          text: error.response?.data?.message || "Failed to archive campaign",
          icon: "error",
        });
      }
    }
  };

  const handleView = (campaignId) => {
    const campaign = campaigns.find(c => c._id === campaignId);
    if (campaign) {
      setSelectedCampaign(campaign);
      setShowModal(true);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedCampaign(null);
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

  const handleSidebar = (path) => {
    navigate(path);
  };

  const isActive = (path) => location.pathname === path;

  const getStatusBadge = (status) => {
    switch (status) {
      case "Approved":
        return <span className="px-2 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">Approved</span>;
      case "Pending":
        return <span className="px-2 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-700">Pending</span>;
      case "Rejected":
        return <span className="px-2 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">Rejected</span>;
      case "Archived":
        return <span className="px-2 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">Archived</span>;
      default:
        return <span className="px-2 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">{status}</span>;
    }
  };

  // Filter campaigns based on active tab
  const displayCampaigns = campaigns.filter(c => {
    if (c.status === "Archived") return false;
    if (activeTab === "pending") return c.status === "Pending";
    if (activeTab === "approved") return c.status === "Approved";
    return true;
  });

  const pendingCount = campaigns.filter(c => c.status === "Pending" && c.status !== "Archived").length;
  const approvedCount = campaigns.filter(c => c.status === "Approved" && c.status !== "Archived").length;

  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-800">
      {/* SIDEBAR */}
      <AdminSidebar />

      {/* MAIN CONTENT */}
      <main className="flex-1 p-6 ml-60 ">
        <header className="flex justify-between items-center border-b-2 border-indigo-950 pb-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-indigo-950">
              Manage Campaigns
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Total Campaigns: <span className="font-semibold text-indigo-600">{campaigns.length}</span>
            </p>
          </div>
          <button
            onClick={fetchCampaigns}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-950 text-white rounded-lg hover:bg-indigo-900 transition-all duration-300 shadow-md hover:shadow-lg"
          >
            <Activity className="w-5 h-5" />
            <span className="font-semibold">Refresh</span>
          </button>
        </header>
          {/* TABS - Modern Style */}
          <div className="flex gap-4 mb-8 border-b border-gray-300">
            <button
              onClick={() => setActiveTab("pending")}
              className={`px-6 py-3 font-semibold text-sm transition-all relative ${
                activeTab === "pending"
                  ? "text-orange-500"
                  : "text-gray-600 hover:text-gray-800"
              }`}
            >
              Pending
              <span className="ml-2 inline-block px-2 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-bold">
                {campaigns.filter(c => c.status === "Pending").length}
              </span>
              {activeTab === "pending" && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-orange-500 rounded-t-full"></div>
              )}
            </button>
            <button
              onClick={() => setActiveTab("approved")}
              className={`px-6 py-3 font-semibold text-sm transition-all relative ${
                activeTab === "approved"
                  ? "text-green-500"
                  : "text-gray-600 hover:text-gray-800"
              }`}
            >
              Approved
              <span className="ml-2 inline-block px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold">
                {campaigns.filter(c => c.status === "Approved").length}
              </span>
              {activeTab === "approved" && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-green-500 rounded-t-full"></div>
              )}
            </button>
          </div>

          {loading ? (
            <div className="text-center py-16">
              <div className="inline-block">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
                <p className="text-gray-500 font-medium">Loading campaigns...</p>
              </div>
            </div>
          ) : displayCampaigns.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
              <Gift className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 font-medium text-lg">No campaigns found</p>
              <p className="text-gray-400 text-sm mt-2">Try checking another status</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayCampaigns.map((campaign) => (
                <div
                  key={campaign._id}
                  className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden hover:shadow-xl hover:border-orange-200 transition-all duration-300 transform hover:-translate-y-1"
                >
                  {/* Campaign Image with Badge */}
                  <div className="relative h-52 bg-gradient-to-br from-gray-100 to-gray-200 overflow-hidden">
                    {campaign.campaignPhoto ? (
                      <img
                        src={campaign.campaignPhoto}
                        alt={campaign.title}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-100 to-blue-100">
                        <Gift className="w-20 h-20 text-indigo-300" />
                      </div>
                    )}
                    {/* Status Badge */}
                    <div className="absolute top-4 right-4">
                      {campaign.status === "Pending" ? (
                        <span className="px-3 py-1 bg-orange-500 text-white rounded-full text-xs font-bold shadow-lg">Pending</span>
                      ) : (
                        <span className="px-3 py-1 bg-green-500 text-white rounded-full text-xs font-bold shadow-lg">Approved</span>
                      )}
                    </div>
                  </div>

                  {/* Campaign Info */}
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-3">
                      <h3 className="text-lg font-bold text-gray-800 line-clamp-2 flex-1">
                        {campaign.title}
                      </h3>
                    </div>
                    
                    {/* Category & Priority */}
                    <div className="flex items-center gap-2 mb-4">
                      <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">
                        {campaign.category}
                      </span>
                      {campaign.isHighPriority && (
                        <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-semibold">
                          High Priority
                        </span>
                      )}
                    </div>

                    {/* Goal Amount */}
                    <div className="mb-4 pb-4 border-b border-gray-100">
                      <p className="text-sm text-gray-600 mb-1">Goal Amount</p>
                      <p className="text-2xl font-bold text-indigo-950">
                        ₱{parseFloat(campaign.goalAmount).toLocaleString("en-PH", { minimumFractionDigits: 2 })}
                      </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2 mt-4">
                      <button
                        onClick={() => handleView(campaign._id)}
                        className="flex-1 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-2 shadow-sm hover:shadow-md"
                      >
                        <Eye className="w-4 h-4" />
                        View
                      </button>
                      {campaign.status === "Pending" && (
                        <button
                          onClick={() => handleApprove(campaign._id)}
                          className="flex-1 bg-green-500 hover:bg-green-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-2 shadow-sm hover:shadow-md"
                        >
                          <CheckCircle className="w-4 h-4" />
                          Approve
                        </button>
                      )}
                      {campaign.status === "Pending" && (
                        <button
                          onClick={() => handleReject(campaign._id)}
                          className="bg-red-500 hover:bg-red-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-2 shadow-sm hover:shadow-md"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleArchive(campaign._id)}
                        className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-2 shadow-sm hover:shadow-md"
                      >
                        <Archive className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
      </main>

      {/* CAMPAIGN DETAIL MODAL */}
      {showModal && selectedCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm bg-black/30">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-gradient-to-r from-indigo-950 to-indigo-900 px-8 py-6 flex items-center justify-between rounded-t-2xl">
              <h2 className="text-3xl font-bold text-white">Campaign Details</h2>
              <button
                onClick={closeModal}
                className="text-white hover:bg-orange-400 hover:text-indigo-950 rounded-full p-2 transition-all duration-300 hover:scale-110"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-8 space-y-6">
              {/* Campaign Image */}
              {selectedCampaign.campaignPhoto && (
                <div className="rounded-xl overflow-hidden shadow-lg">
                  <img
                    src={selectedCampaign.campaignPhoto}
                    alt={selectedCampaign.title}
                    className="w-full h-80 object-cover"
                  />
                </div>
              )}

              {/* Campaign Title and Status */}
              <div className="space-y-3">
                <h3 className="text-3xl font-bold text-indigo-950">{selectedCampaign.title}</h3>
                <div className="flex items-center gap-4">
                  <span className="px-4 py-2 rounded-full text-sm font-semibold bg-indigo-100 text-indigo-700">
                    {selectedCampaign.category}
                  </span>
                  <span className={`px-4 py-2 rounded-full text-sm font-semibold ${
                    selectedCampaign.status === "Pending" ? "bg-orange-100 text-orange-700" :
                    selectedCampaign.status === "Approved" ? "bg-green-100 text-green-700" :
                    "bg-red-100 text-red-700"
                  }`}>
                    {selectedCampaign.status}
                  </span>
                  {selectedCampaign.isHighPriority && (
                    <span className="px-4 py-2 rounded-full text-sm font-semibold bg-yellow-100 text-yellow-700">
                      🚨 High Priority
                    </span>
                  )}
                </div>
              </div>

              {/* Description */}
              <div className="bg-indigo-50 rounded-xl p-6 space-y-3">
                <h4 className="text-lg font-semibold text-indigo-950">Short Description</h4>
                <p className="text-indigo-900">{selectedCampaign.shortDescription}</p>
              </div>

              <div className="bg-indigo-50 rounded-xl p-6 space-y-3">
                <h4 className="text-lg font-semibold text-indigo-950">Full Story</h4>
                <p className="text-indigo-900 leading-relaxed">{selectedCampaign.fullDescription}</p>
              </div>

              {/* Goal Amount */}
              <div className="bg-gradient-to-r from-indigo-100 to-indigo-50 rounded-xl p-6">
                <p className="text-sm text-indigo-700 mb-2">Goal Amount</p>
                <p className="text-4xl font-bold text-indigo-950">₱{selectedCampaign.goalAmount.toLocaleString()}</p>
              </div>

              {/* Donation Type */}
              <div className="bg-indigo-50 rounded-xl p-6 space-y-4">
                <h4 className="text-lg font-semibold text-indigo-950">Donation Type</h4>
                <p className="text-lg font-bold text-indigo-900">{selectedCampaign.donationType}</p>

                {/* Payment Details */}
                {selectedCampaign.donationType === "Cash" && (
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    {selectedCampaign.gcashName && (
                      <div className="bg-white p-4 rounded-lg">
                        <p className="text-sm text-gray-600 mb-1">GCash Name</p>
                        <p className="font-semibold text-indigo-950">{selectedCampaign.gcashName}</p>
                      </div>
                    )}
                    {selectedCampaign.gcashNumber && (
                      <div className="bg-white p-4 rounded-lg">
                        <p className="text-sm text-gray-600 mb-1">GCash Number</p>
                        <p className="font-semibold text-indigo-950">{selectedCampaign.gcashNumber}</p>
                      </div>
                    )}
                    {selectedCampaign.bankName && (
                      <div className="bg-white p-4 rounded-lg">
                        <p className="text-sm text-gray-600 mb-1">Bank Name</p>
                        <p className="font-semibold text-indigo-950">{selectedCampaign.bankName}</p>
                      </div>
                    )}
                    {selectedCampaign.bankNumber && (
                      <div className="bg-white p-4 rounded-lg">
                        <p className="text-sm text-gray-600 mb-1">Bank Number</p>
                        <p className="font-semibold text-indigo-950">{selectedCampaign.bankNumber}</p>
                      </div>
                    )}
                    {selectedCampaign.paypalLink && (
                      <div className="bg-white p-4 rounded-lg col-span-2">
                        <p className="text-sm text-gray-600 mb-1">PayPal Link</p>
                        <a href={selectedCampaign.paypalLink} target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-600 hover:text-blue-800 break-all">
                          {selectedCampaign.paypalLink}
                        </a>
                      </div>
                    )}
                  </div>
                )}

                {selectedCampaign.donationType === "In Kind" && selectedCampaign.acceptedGoods && (
                  <div className="bg-white p-4 rounded-lg mt-4">
                    <p className="text-sm text-gray-600 mb-2">Accepted Items</p>
                    <p className="text-indigo-950">{selectedCampaign.acceptedGoods}</p>
                  </div>
                )}

                {selectedCampaign.donationType === "Services" && selectedCampaign.acceptedGoods && (
                  <div className="bg-white p-4 rounded-lg mt-4">
                    <p className="text-sm text-gray-600 mb-2">Services Needed</p>
                    <p className="text-indigo-950">{selectedCampaign.acceptedGoods}</p>
                  </div>
                )}
              </div>

              {/* Beneficiary Information */}
              <div className="bg-indigo-50 rounded-xl p-6 space-y-4">
                <h4 className="text-lg font-semibold text-indigo-950">Beneficiary Information</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white p-4 rounded-lg space-y-1">
                    <p className="text-sm text-gray-600">Name / Organization</p>
                    <p className="font-semibold text-indigo-950">{selectedCampaign.beneficiaryName}</p>
                  </div>
                  <div className="bg-white p-4 rounded-lg space-y-1 flex items-center gap-2">
                    <Mail className="w-5 h-5 text-indigo-600" />
                    <div>
                      <p className="text-sm text-gray-600">Email</p>
                      <a href={`mailto:${selectedCampaign.email}`} className="font-semibold text-blue-600 hover:text-blue-800">
                        {selectedCampaign.email}
                      </a>
                    </div>
                  </div>
                  <div className="bg-white p-4 rounded-lg space-y-1 flex items-center gap-2">
                    <Phone className="w-5 h-5 text-indigo-600" />
                    <div>
                      <p className="text-sm text-gray-600">Contact Number</p>
                      <a href={`tel:${selectedCampaign.contactNumber}`} className="font-semibold text-blue-600 hover:text-blue-800">
                        {selectedCampaign.contactNumber}
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* Timestamps */}
              <div className="bg-gray-50 rounded-xl p-6 text-sm text-gray-600 space-y-2">
                <p>Created: {new Date(selectedCampaign.createdAt).toLocaleString()}</p>
                {selectedCampaign.updatedAt && <p>Updated: {new Date(selectedCampaign.updatedAt).toLocaleString()}</p>}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-gray-50 px-8 py-4 border-t-2 border-gray-200 flex gap-4 justify-end rounded-b-2xl">
              <button
                onClick={closeModal}
                className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 font-semibold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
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

export default ManageCampaigns;

