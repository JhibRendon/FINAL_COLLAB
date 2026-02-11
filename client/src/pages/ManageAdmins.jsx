import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Edit2, Trash2, Plus, Search, Filter } from "lucide-react";
import Swal from "sweetalert2";
import { getAdminData, getCurrentToken, getSuperAdminData } from "../utils/storageHelper.js";
import API_CONFIG from "../config/apiConfig.js";

const ManageAdmins = () => {
  const navigate = useNavigate();
  const [admins, setAdmins] = useState([]);
  const [filteredAdmins, setFilteredAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [admin, setAdmin] = useState(null);

  useEffect(() => {
    const adminData = getSuperAdminData() || getAdminData();
    if (!adminData || adminData.role !== "SuperAdmin") {
      navigate("/admin-settings");
      return;
    }
    setAdmin(adminData);
    fetchAdmins();
  }, [navigate]);

  const fetchAdmins = async () => {
    try {
      const token = getCurrentToken();
      const response = await fetch(`${API_CONFIG.ADMIN}/rbac/admins`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error("Failed to fetch admins");

      const data = await response.json();
      const adminsList = data.data || data.admins || [];
      setAdmins(adminsList);
      setFilteredAdmins(adminsList);
    } catch (err) {
      console.error("Error fetching admins:", err);
      Swal.fire("Error", "Failed to load admins", "error");
    } finally {
      setLoading(false);
    }
  };

  // Filter admins based on search and role filter
  useEffect(() => {
    let filtered = admins;

    // Filter by role
    if (filterRole !== "all") {
      filtered = filtered.filter((a) => a.role === filterRole);
    }

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(
        (a) =>
          a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          a.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredAdmins(filtered);
  }, [searchTerm, filterRole, admins]);

  const getAccessLevelColor = (level) => {
    if (level === 100) return "text-green-600 bg-green-50";
    if (level >= 80) return "text-blue-600 bg-blue-50";
    if (level >= 60) return "text-yellow-600 bg-yellow-50";
    return "text-orange-600 bg-orange-50";
  };

  const getAccessLevelBadge = (level) => {
    if (level === 100) return "🟢 100%";
    if (level >= 80) return "🔵 " + level + "%";
    if (level >= 60) return "🟡 " + level + "%";
    return "🟠 " + level + "%";
  };

  const handleDelete = async (adminId, adminName) => {
    const result = await Swal.fire({
      title: "Delete Admin?",
      text: `Are you sure you want to delete ${adminName}? This action cannot be undone.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      const token = getCurrentToken();
      const response = await fetch(`${API_CONFIG.ADMIN}/rbac/admins/${adminId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to delete admin");
      }

      // Show success alert
      await Swal.fire("Deleted!", `${adminName} has been deleted successfully.`, "success");
      
      // Remove deleted admin from state immediately
      setAdmins(admins.filter(admin => admin._id !== adminId));
    } catch (err) {
      console.error("Delete error:", err);
      Swal.fire("Error", err.message || "Failed to delete admin", "error");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading admins...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/super-admin-dashboard")}
              className="p-2 hover:bg-gray-200 rounded-lg transition"
            >
              <ArrowLeft className="h-6 w-6 text-gray-600" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-800">Manage Admins</h1>
              <p className="text-sm text-gray-500">View and manage all admin accounts</p>
            </div>
          </div>
          <button
            onClick={() => navigate("/create-admin")}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition font-medium"
          >
            <Plus className="h-5 w-5" />
            Create Admin
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Role Filter */}
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-gray-400" />
              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all">All Roles</option>
                <option value="SuperAdmin">SuperAdmin Only</option>
                <option value="Admin">Regular Admin Only</option>
              </select>
            </div>
          </div>
        </div>

        {/* Admins Table */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          {filteredAdmins.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <p className="text-lg font-medium">No admins found</p>
              <p className="text-sm mt-2">Try adjusting your search or filters</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-100 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Name</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Email</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Role</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Access Level</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Permissions</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Created</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAdmins.map((adm) => (
                    <tr key={adm._id} className="border-b border-gray-200 hover:bg-gray-50 transition">
                      <td className="px-6 py-4">
                        <p className="font-medium text-gray-800">{adm.name}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-gray-600 text-sm">{adm.email}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                          adm.role === "SuperAdmin"
                            ? "bg-green-100 text-green-800"
                            : "bg-blue-100 text-blue-800"
                        }`}>
                          {adm.role}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-sm font-bold ${getAccessLevelColor(adm.accessLevel)}`}>
                          {getAccessLevelBadge(adm.accessLevel)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-gray-600">{adm.permissions?.length || 0} permissions</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-gray-600">
                          {new Date(adm.createdAt).toLocaleDateString()}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => navigate(`/admin-details/${adm._id}`)}
                            className="p-2 hover:bg-indigo-100 rounded-lg transition text-indigo-600"
                            title="Edit"
                          >
                            <Edit2 className="h-5 w-5" />
                          </button>
                          {adm.role !== "SuperAdmin" && (
                            <button
                              onClick={() => handleDelete(adm._id, adm.name)}
                              className="p-2 hover:bg-red-100 rounded-lg transition text-red-600"
                              title="Delete"
                            >
                              <Trash2 className="h-5 w-5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Summary */}
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800">
            <span className="font-semibold">Total:</span> {filteredAdmins.length} admin(s) shown
          </p>
        </div>
      </div>
    </div>
  );
};

export default ManageAdmins;
