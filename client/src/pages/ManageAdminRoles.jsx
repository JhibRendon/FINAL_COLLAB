import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  ChevronDown,
  ChevronUp,
  Search,
  Plus,
  Edit2,
  Trash2,
  Lock,
  Unlock,
  Save,
  X,
  Check,
  AlertCircle,
  Eye,
  EyeOff,
  Filter,
  RefreshCw,
  Download,
  Copy,
  Zap,
  Shield,
  User,
  Mail,
  Calendar,
  Activity,
  LayoutDashboard,
  BarChart3,
  LogOut,
  Menu,
  Users,
  Users2,
} from "lucide-react";
import Swal from "sweetalert2";
import axios from "axios";
import { getSuperAdminData, getCurrentToken, getAdminData, clearSuperAdminStorage, getSuperAdminToken } from "../utils/storageHelper.js";
import API_CONFIG from "../config/apiConfig.js";

const ManageAdminRoles = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Authentication & Main State
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [admins, setAdmins] = useState([]);
  const [availableRoles, setAvailableRoles] = useState([]);
  const [availablePermissions, setAvailablePermissions] = useState([]);

  // UI State
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  const [viewMode, setViewMode] = useState("grid");
  const [expandedAdmin, setExpandedAdmin] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Edit State
  const [isEditingModal, setIsEditingModal] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [editFormData, setEditFormData] = useState({
    role: "",
    permissions: [],
    accessLevel: 60,
    isActive: true,
  });
  const [isSaving, setIsSaving] = useState(false);

  // Notification State
  const [notification, setNotification] = useState(null);

  // ============================================
  // AUTHENTICATION & INITIALIZATION
  // ============================================

  useEffect(() => {
    const checkAuthAndFetch = async () => {
      try {
        const storedAdmin = getSuperAdminData() || getAdminData();
        const token = getCurrentToken();

        if (!storedAdmin || !token) {
          navigate("/superadmin-login");
          return;
        }

        if (storedAdmin.role !== "SuperAdmin") {
          showNotification("Access Denied", "Only SuperAdmins can manage roles", "error");
          navigate("/super-admin-dashboard");
          return;
        }

        setAdmin(storedAdmin);
        await fetchAllData();
      } catch (error) {
        console.error("Auth error:", error);
        navigate("/superadmin-login");
      }
    };

    checkAuthAndFetch();
  }, [navigate]);

  // ============================================
  // DATA FETCHING
  // ============================================

  const fetchAllData = useCallback(async () => {
    try {
      setLoading(true);
      const token = getCurrentToken();

      const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      };

      // Default permissions in case API fails
      const defaultPermissions = [
        "create_campaign",
        "view_campaigns",
        "approve_campaign",
        "reject_campaign",
        "delete_campaign",
        "edit_campaign",
        "view_donations",
        "manage_donations",
        "create_admin",
        "view_admins",
        "edit_admin",
        "delete_admin",
        "view_donors",
        "manage_donors",
        "manage_categories",
        "view_activity_logs",
        "manage_system_settings"
      ];

      const [adminsRes, rolesRes, permissionsRes] = await Promise.all([
        axios.get(`${API_CONFIG.ADMIN}/rbac/admins`, { headers }),
        axios.get(`${API_CONFIG.ADMIN}/rbac/roles`, { headers }).catch(() => ({ data: { roles: [] } })),
        axios.get(`${API_CONFIG.ADMIN}/rbac/permissions`, { headers }).catch(() => ({ data: { permissions: defaultPermissions } })),
      ]);

      setAdmins(adminsRes.data.data || adminsRes.data.admins || []);
      setAvailableRoles(rolesRes.data.roles || ["Admin", "SuperAdmin"]);
      // Use API permissions if available, otherwise fallback to defaults
      const permissionsData = permissionsRes.data.permissions || permissionsRes.data.data || defaultPermissions;
      setAvailablePermissions(Array.isArray(permissionsData) ? permissionsData : defaultPermissions);
    } catch (error) {
      console.error("Error fetching data:", error);
      showNotification("Error", "Failed to load admin data", "error");
      // Set default permissions on error
      setAvailablePermissions([
        "create_campaign",
        "view_campaigns",
        "approve_campaign",
        "reject_campaign",
        "delete_campaign",
        "edit_campaign",
        "view_donations",
        "manage_donations",
        "create_admin",
        "view_admins",
        "edit_admin",
        "delete_admin",
        "view_donors",
        "manage_donors",
        "manage_categories",
        "view_activity_logs",
        "manage_system_settings"
      ]);
    } finally {
      setLoading(false);
    }
  }, []);

  // ============================================
  // UTILITY FUNCTIONS
  // ============================================

  const showNotification = (title, message, type = "success") => {
    setNotification({ title, message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const getFilteredAdmins = useCallback(() => {
    let filtered = [...admins];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (a) =>
          a.name?.toLowerCase().includes(term) ||
          a.email?.toLowerCase().includes(term)
      );
    }

    if (filterRole !== "all") {
      filtered = filtered.filter((a) => a.role === filterRole);
    }

    if (filterStatus !== "all") {
      filtered = filtered.filter((a) =>
        filterStatus === "active" ? a.isActive : !a.isActive
      );
    }

    filtered.sort((a, b) => {
      switch (sortBy) {
        case "name":
          return a.name.localeCompare(b.name);
        case "email":
          return a.email.localeCompare(b.email);
        case "role":
          return a.role.localeCompare(b.role);
        case "access":
          return (b.accessLevel || 0) - (a.accessLevel || 0);
        case "newest":
          return new Date(b.createdAt) - new Date(a.createdAt);
        default:
          return 0;
      }
    });

    return filtered;
  }, [admins, searchTerm, filterRole, filterStatus, sortBy]);

  const getRoleColor = (role) => {
    const colors = {
      SuperAdmin: "super-admin",
      Admin: "admin",
      Editor: "editor",
      Viewer: "viewer",
    };
    return colors[role] || "default";
  };

  const getAccessLevelBadge = (level) => {
    if (level === 100) return { text: "Full Access", color: "access-full" };
    if (level >= 80) return { text: "High Access", color: "access-high" };
    if (level >= 60) return { text: "Medium Access", color: "access-medium" };
    return { text: "Limited Access", color: "access-low" };
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // ============================================
  // CRUD OPERATIONS
  // ============================================

  const handleEditAdmin = (admin) => {
    // Calculate access level from permissions when form loads
    const permissions = admin.permissions || [];
    const permissionCount = permissions.length;
    const maxPermissions = 18; // Total available permissions
    let calculatedAccessLevel;
    
    if (permissionCount === 0) {
      calculatedAccessLevel = 0;
    } else if (permissionCount === maxPermissions) {
      calculatedAccessLevel = 100;
    } else {
      // Formula: (count / max) * 100 = 0-100% linear scale
      // Consistent with backend rbacCalculator.js and adminAuthController.js
      const calculated = (permissionCount / maxPermissions) * 100;
      calculatedAccessLevel = Math.round(calculated);
    }
    
    setEditingAdmin(admin);
    setEditFormData({
      role: admin.role || "Admin",
      permissions: permissions,
      accessLevel: calculatedAccessLevel, // ✅ Calculated based on current permissions
      isActive: admin.isActive !== false,
    });
    setIsEditingModal(true);
  };

  const handleSaveChanges = async () => {
    console.log("\n🔍 SAVE TRIGGERED - Starting diagnostic");
    console.log("=" * 60);
    
    if (!editingAdmin) {
      console.error("❌ STEP 1 FAILED: editingAdmin is null/undefined");
      return;
    }
    
    console.log("✅ STEP 1: editingAdmin exists:", editingAdmin.name);
    console.log("   Permissions:", editFormData.permissions.length);
    console.log("   AccessLevel:", editFormData.accessLevel);

    try {
      console.log("✅ STEP 2: Starting save attempt...");
      setIsSaving(true);
      
      // Try to get token - first from getSuperAdminToken (direct), then from getCurrentToken (fallback)
      let token = getSuperAdminToken();
      console.log("✅ STEP 2a: getSuperAdminToken() returned:", token ? `✓ Present (${token.length} chars)` : "null/undefined");
      
      if (!token) {
        token = getCurrentToken();
        console.log("✅ STEP 2b: Fallback to getCurrentToken():", token ? `✓ Present (${token.length} chars)` : "null/undefined");
      }
      
      if (!token) {
        console.error("❌ STEP 2 FAILED: No authentication token from either source");
        console.error("   sessionStorage.userType:", sessionStorage.getItem("userType"));
        console.error("   sessionStorage.superadminToken_*:", Object.keys(sessionStorage).filter(k => k.includes("superadminToken")));
        console.error("   sessionStorage.token:", sessionStorage.getItem("token"));
        Swal.fire("Error", "Not authenticated. Please login again.", "error");
        setIsSaving(false);
        return;
      }
      console.log("✅ STEP 2: Token found");

      // First, fetch the latest admin data to ensure we have the current __v (version)
      let currentAdmin = editingAdmin;
      
      try {
        console.log("✅ STEP 3: Fetching latest admin data...");
        const freshResponse = await axios.get(
          `${API_CONFIG.ADMIN}/manage-roles/admins/${editingAdmin._id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );
        currentAdmin = freshResponse.data.data || freshResponse.data;
        console.log("✅ STEP 3: Fresh data received, __v:", currentAdmin.__v);
      } catch (freshError) {
        console.warn("⚠️ STEP 3 WARNING: Could not fetch fresh data:", freshError.message);
        console.log("   Falling back to editingAdmin");
      }

      if (currentAdmin.__v === undefined || currentAdmin.__v === null) {
        console.error("❌ STEP 4 FAILED: __v is missing!");
        throw new Error("Version information (__v) is missing.");
      }
      
      const versionNumber = typeof currentAdmin.__v === 'number' ? currentAdmin.__v : parseInt(currentAdmin.__v);
      console.log("✅ STEP 4: Version number validated:", versionNumber);
      
      const payload = {
        name: editingAdmin.name,
        email: editingAdmin.email,
        role: editFormData.role,
        permissions: editFormData.permissions,
        __v: versionNumber,
      };
      
      console.log("✅ STEP 5: Sending payload to backend:");
      console.log("   URL: " + `${API_CONFIG.ADMIN}/manage-roles/admins/${editingAdmin._id}`);
      console.log("   Payload:", JSON.stringify(payload, null, 2));

      const response = await axios.put(
        `${API_CONFIG.ADMIN}/manage-roles/admins/${editingAdmin._id}`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      console.log("✅ STEP 6: Backend response received");
      console.log("   Status:", response.status);
      console.log("   Data:", JSON.stringify(response.data, null, 2));

      if (response.data.success || response.status === 200) {
        console.log("✅ STEP 7: Response is successful");
        
        // Use the backend response data (which has the correctly calculated accessLevel)
        const backendData = response.data.data || response.data;
        console.log("   Backend AccessLevel:", backendData.accessLevel);
        
        const updatedAdmin = { 
          ...editingAdmin,
          ...editFormData,
          accessLevel: backendData.accessLevel,
        };
        
        console.log("✅ STEP 8: Updating local state with:", updatedAdmin);
        setAdmins(
          admins.map((a) =>
            a._id === editingAdmin._id ? updatedAdmin : a
          )
        );

        console.log("✅ STEP 9: Showing success alert");
        // Show SweetAlert popup
        Swal.fire({
          title: "✅ Success!",
          text: `${editingAdmin.name}'s role and permissions have been updated successfully`,
          icon: "success",
          confirmButtonText: "OK",
          confirmButtonColor: "#1f3a5f",
          allowOutsideClick: false,
          didClose: () => {
            console.log("✅ STEP 10: Alert closed, clearing form");
            setIsEditingModal(false);
            setEditingAdmin(null);
            setEditFormData({
              role: "",
              permissions: [],
              accessLevel: 0,
              isActive: true,
            });
          }
        });
      } else {
        console.error("❌ STEP 7 FAILED: Response not successful");
        throw new Error("Unexpected response from server");
      }
    } catch (error) {
      console.error("❌ ERROR CAUGHT:", error.message);
      console.error("   Full error:", error);
      console.error("   Response:", error.response?.data);
      console.error("   Status:", error.response?.status);
      
      const errorMsg = error.response?.data?.message || error.message || "Failed to update admin";
      
      Swal.fire({
        title: "❌ Error",
        text: errorMsg,
        icon: "error",
        confirmButtonText: "OK",
        confirmButtonColor: "#1f3a5f",
      });
    } finally {
      console.log("✅ FINALLY: Setting isSaving to false\n");
      setIsSaving(false);
    }
  };

  const handleDeleteAdmin = async (admin) => {
    const result = await Swal.fire({
      title: "Delete Admin?",
      text: `Are you sure you want to delete ${admin.name}? This action cannot be undone.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      const token = getCurrentToken();

      const response = await axios.delete(
        `${API_CONFIG.ADMIN}/rbac/admins/${admin._id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.data.success) {
        setAdmins(admins.filter((a) => a._id !== admin._id));
        Swal.fire({
          title: "✅ Deleted!",
          text: `${admin.name} has been deleted successfully`,
          icon: "success",
          confirmButtonText: "OK",
          confirmButtonColor: "#1f3a5f",
        });
      }
    } catch (error) {
      console.error("Error deleting admin:", error);
      Swal.fire({
        title: "❌ Error",
        text: error.response?.data?.message || "Failed to delete admin",
        icon: "error",
        confirmButtonText: "OK",
        confirmButtonColor: "#1f3a5f",
      });
    }
  };

  const handleToggleStatus = async (admin) => {
    try {
      const token = getCurrentToken();
      const action = admin.isActive ? "deactivate" : "activate";

      const response = await axios.patch(
        `${API_CONFIG.ADMIN}/rbac/admins/${admin._id}/${action}`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.data.success) {
        setAdmins(
          admins.map((a) =>
            a._id === admin._id ? { ...a, isActive: !a.isActive } : a
          )
        );
        Swal.fire({
          title: "Success!",
          text: `Admin ${action}d successfully`,
          icon: "success",
          confirmButtonText: "OK",
          confirmButtonColor: "#1f3a5f",
        });
      }
    } catch (error) {
      console.error("Error toggling status:", error);
      Swal.fire({
        title: "❌ Error",
        text: error.response?.data?.message || `Failed to ${action} admin`,
        icon: "error",
        confirmButtonText: "OK",
        confirmButtonColor: "#1f3a5f",
      });
    }
  };

  const handleCopyAdminInfo = (admin) => {
    const info = `Name: ${admin.name}\nEmail: ${admin.email}\nRole: ${admin.role}\nAccess: ${admin.accessLevel}%`;
    navigator.clipboard.writeText(info);
    Swal.fire({
      title: "✅ Copied!",
      text: "Admin info copied to clipboard",
      icon: "success",
      confirmButtonText: "OK",
      confirmButtonColor: "#1f3a5f",
      timer: 2000,
      showConfirmButton: false,
    });
  };

  const handleExportAdmins = () => {
    const filtered = getFilteredAdmins();
    const csv = [
      ["Name", "Email", "Role", "Access Level", "Status", "Created"],
      ...filtered.map((a) => [
        a.name,
        a.email,
        a.role,
        a.accessLevel,
        a.isActive ? "Active" : "Inactive",
        formatDate(a.createdAt),
      ]),
    ]
      .map((row) => row.map((cell) => `"${cell}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `admins-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    Swal.fire({
      title: "✅ Exported!",
      text: "Admin list exported successfully",
      icon: "success",
      confirmButtonText: "OK",
      confirmButtonColor: "#1f3a5f",
      timer: 2000,
      showConfirmButton: false,
    });
  };

  // ============================================
  // RENDER HELPERS
  // ============================================

  const renderNotification = () => {
    if (!notification) return null;

    const icons = {
      success: <Check className="w-5 h-5" />,
      error: <AlertCircle className="w-5 h-5" />,
      info: <Activity className="w-5 h-5" />,
    };

    return (
      <div className={`fixed top-4 right-4 p-4 rounded-lg shadow-lg flex gap-3 items-start max-w-sm z-50 ${
        notification.type === "success" ? "bg-green-50 border border-green-200" :
        notification.type === "error" ? "bg-red-50 border border-red-200" :
        "bg-blue-50 border border-blue-200"
      }`}>
        <div className={notification.type === "success" ? "text-green-600" : notification.type === "error" ? "text-red-600" : "text-blue-600"}>
          {icons[notification.type]}
        </div>
        <div>
          <div className={`font-semibold ${notification.type === "success" ? "text-green-900" : notification.type === "error" ? "text-red-900" : "text-blue-900"}`}>
            {notification.title}
          </div>
          <div className={`text-sm ${notification.type === "success" ? "text-green-700" : notification.type === "error" ? "text-red-700" : "text-blue-700"}`}>
            {notification.message}
          </div>
        </div>
      </div>
    );
  };

  const renderGridView = () => {
    const filtered = getFilteredAdmins();

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-12 text-center">
            <Shield className="w-12 h-12 text-gray-300 mb-3" />
            <h3 className="text-lg font-semibold text-gray-700">No admins found</h3>
            <p className="text-gray-500 text-sm mt-1">
              {searchTerm || filterRole !== "all" || filterStatus !== "all"
                ? "Try adjusting your filters"
                : "Start by creating a new admin"}
            </p>
          </div>
        ) : (
          filtered.map((admin) => (
            <div key={admin._id} className="bg-white border-2 border-gray-300 rounded-lg p-4 hover:shadow-lg transition hover:border-indigo-300">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 rounded-lg bg-indigo-950 text-white flex items-center justify-center font-bold">
                  {admin.name.charAt(0).toUpperCase()}
                </div>
                <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                  admin.isActive 
                    ? "bg-green-100 text-green-800" 
                    : "bg-gray-100 text-gray-800"
                }`}>
                  {admin.isActive ? "Active" : "Inactive"}
                </span>
              </div>

              <h3 className="font-bold text-indigo-950 text-lg mb-1">{admin.name}</h3>
              <p className="text-sm text-gray-600 mb-4 flex items-center gap-2">
                <Mail size={14} /> {admin.email}
              </p>

              <div className="flex gap-2 mb-4 flex-wrap">
                <span className="text-xs px-3 py-1 rounded-full bg-indigo-100 text-indigo-900 font-semibold">
                  {admin.role}
                </span>
                <span className="text-xs px-3 py-1 rounded-full bg-orange-100 text-orange-900 font-semibold">
                  {admin.accessLevel || 60}% Access
                </span>
              </div>

              <div className="text-xs text-gray-500 mb-4 flex items-center gap-1">
                <Calendar size={12} />
                {formatDate(admin.createdAt)}
                {admin.permissions?.length > 0 && (
                  <>
                    <span>•</span>
                    <Lock size={12} />
                    {admin.permissions.length} perms
                  </>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleEditAdmin(admin)}
                  className="flex-1 px-3 py-2 bg-indigo-950 text-white rounded-lg hover:bg-indigo-900 transition text-sm font-semibold flex items-center justify-center gap-2"
                >
                  <Edit2 size={14} /> Edit
                </button>
                <button
                  onClick={() => handleDeleteAdmin(admin)}
                  className="flex-1 px-3 py-2 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition text-sm font-semibold flex items-center justify-center gap-2"
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    );
  };

  const renderTableView = () => {
    const filtered = getFilteredAdmins();

    return (
      <div className="overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Shield className="w-12 h-12 text-gray-300 mb-3" />
            <h3 className="text-lg font-semibold text-gray-700">No admins found</h3>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-300 bg-gray-50">
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Name</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Email</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Role</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Access</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Created</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((admin) => (
                <tr key={admin._id} className="border-b border-gray-200 hover:bg-gray-50 transition">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-950 text-white flex items-center justify-center text-xs font-bold">
                        {admin.name.charAt(0).toUpperCase()}
                      </div>
                      {admin.name}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{admin.email}</td>
                  <td className="px-4 py-3">
                    <span className="text-xs px-3 py-1 rounded-full bg-indigo-100 text-indigo-900 font-semibold">
                      {admin.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs px-3 py-1 rounded-full bg-orange-100 text-orange-900 font-semibold">
                      {admin.accessLevel || 60}%
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-3 py-1 rounded-full font-semibold ${
                      admin.isActive 
                        ? "bg-green-100 text-green-800" 
                        : "bg-gray-100 text-gray-800"
                    }`}>
                      {admin.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{formatDate(admin.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEditAdmin(admin)}
                        className="p-2 bg-indigo-50 text-indigo-950 rounded hover:bg-indigo-100 transition"
                        title="Edit"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => handleDeleteAdmin(admin)}
                        className="p-2 bg-red-50 text-red-700 rounded hover:bg-red-100 transition"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-950"></div>
          <p className="mt-4 text-gray-500 font-medium">Loading admin role management...</p>
        </div>
      </div>
    );
  }

  const filteredAdmins = getFilteredAdmins();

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
        clearSuperAdminStorage();
        navigate("/superadmin-login");
      }
    });
  };

  const handleSidebar = (path) => {
    navigate(path);
  };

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
        <div className="bg-white border-b-2 border-indigo-950 sticky top-0 z-10">
          <div className="px-8 py-6">
            <h1 className="text-3xl font-bold text-indigo-950">Manage Admin Roles & Permissions</h1>
            <p className="text-gray-500 text-sm mt-1">
              Update roles, permissions, and access levels ({admins.length} {admins.length === 1 ? 'admin' : 'admins'})
            </p>
          </div>
        </div>

        <div className="p-8">
          {renderNotification()}

          <div className="mb-6 flex gap-4 flex-wrap items-center">
            <div className="flex-1 min-w-[250px]">
              <div className="relative">
                <Search className="absolute left-3 top-3 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                />
              </div>
            </div>

            <button
              className={`px-4 py-2 rounded-lg font-semibold transition flex items-center gap-2 ${
                showFilters
                  ? "bg-indigo-950 text-white"
                  : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-50"
              }`}
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter size={18} />
              Filters
            </button>

            <select
              value={viewMode}
              onChange={(e) => setViewMode(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-indigo-500"
            >
              <option value="grid">Grid View</option>
              <option value="table">Table View</option>
            </select>

            <button
              onClick={() => fetchAllData()}
              className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition flex items-center gap-2"
            >
              <RefreshCw size={18} />
              Refresh
            </button>

            <button
              onClick={handleExportAdmins}
              disabled={filteredAdmins.length === 0}
              className="px-4 py-2 bg-indigo-950 text-white rounded-lg hover:bg-indigo-900 transition flex items-center gap-2 disabled:opacity-50"
            >
              <Download size={18} />
              Export
            </button>
          </div>

          {showFilters && (
            <div className="mb-6 p-4 bg-indigo-50 border border-indigo-200 rounded-lg grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold text-indigo-950 mb-2">Role</label>
                <select
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                  className="w-full px-3 py-2 border border-indigo-300 rounded-lg focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">All Roles</option>
                  {availableRoles.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-indigo-950 mb-2">Status</label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-indigo-300 rounded-lg focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-indigo-950 mb-2">Sort By</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full px-3 py-2 border border-indigo-300 rounded-lg focus:outline-none focus:border-indigo-500"
                >
                  <option value="name">Name (A-Z)</option>
                  <option value="email">Email (A-Z)</option>
                  <option value="role">Role</option>
                  <option value="access">Access Level</option>
                  <option value="newest">Newest First</option>
                </select>
              </div>

              <button
                onClick={() => {
                  setFilterRole("all");
                  setFilterStatus("all");
                  setSortBy("name");
                  setSearchTerm("");
                }}
                className="md:col-span-3 px-4 py-2 bg-white border border-indigo-300 text-indigo-950 rounded-lg hover:bg-indigo-50 transition font-semibold"
              >
                Clear Filters
              </button>
            </div>
          )}

          <div className="mb-6 grid grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-lg border-l-4 border-indigo-950 shadow-sm">
              <p className="text-gray-600 text-sm font-semibold">Total Admins</p>
              <p className="text-2xl font-bold text-indigo-950">{admins.length}</p>
            </div>
            <div className="bg-white p-4 rounded-lg border-l-4 border-orange-400 shadow-sm">
              <p className="text-gray-600 text-sm font-semibold">Active</p>
              <p className="text-2xl font-bold text-orange-400">{admins.filter((a) => a.isActive).length}</p>
            </div>
            <div className="bg-white p-4 rounded-lg border-l-4 border-green-500 shadow-sm">
              <p className="text-gray-600 text-sm font-semibold">Showing</p>
              <p className="text-2xl font-bold text-green-500">{filteredAdmins.length}</p>
            </div>
          </div>

          <div className="bg-gray-50 rounded-xl shadow-md border border-gray-300 overflow-hidden p-6">
            {viewMode === "grid" ? renderGridView() : renderTableView()}
          </div>
        </div>
      </main>

      {/* Edit Modal - Professional System Background */}
      {isEditingModal && editingAdmin && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-md flex items-center justify-center z-50 p-4" onClick={() => setIsEditingModal(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            {/* Modal Header - Sticky */}
            <div className="sticky top-0 bg-slate-800 px-8 py-6 flex items-center justify-between border-b border-slate-700 flex-shrink-0">
              <div>
                <h2 className="text-xl font-semibold text-white">Edit Administrator Account</h2>
                <p className="text-slate-400 text-sm mt-1.5 font-normal">Update {editingAdmin.name}'s account role, permissions, and access level</p>
              </div>
              <button onClick={() => setIsEditingModal(false)} className="text-slate-400 hover:text-slate-200 transition-colors p-1 rounded hover:bg-slate-700 flex-shrink-0">
                <X size={24} />
              </button>
            </div>

            {/* Modal Body - Scrollable */}
            <div className="overflow-y-auto flex-1">
              <div className="p-8 space-y-8">
                {/* Account Information Section */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">Account Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-2">Full Name</label>
                      <div className="px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 font-medium">
                        {editingAdmin.name}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-2">Email Address</label>
                      <div className="px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 font-medium">
                        {editingAdmin.email}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Role Selection Section */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">Account Role</h3>
                  <div className="grid grid-cols-2 gap-4">
                    {(availableRoles && availableRoles.length > 0 ? availableRoles : ["Admin", "SuperAdmin"]).map((role) => (
                      <label
                        key={role}
                        className={`relative flex items-center p-4 rounded-lg border-2 cursor-pointer transition-all ${
                          editFormData.role === role
                            ? "border-slate-800 bg-slate-50"
                            : "border-slate-300 bg-white hover:border-slate-400"
                        }`}
                      >
                        <input
                          type="radio"
                          name="role"
                          value={role}
                          checked={editFormData.role === role}
                          onChange={(e) => setEditFormData({ ...editFormData, role: e.target.value })}
                          className="w-4 h-4 accent-slate-800 cursor-pointer"
                        />
                        <div className="ml-3 flex-1">
                          <p className="text-sm font-semibold text-slate-900">{role}</p>
                          <p className="text-xs text-slate-600">
                            {role === "JuniorAdmin" ? "Limited access (1-5 permissions)" :
                             role === "Admin" ? "Standard access (6-11 permissions)" :
                             role === "SeniorAdmin" ? "Extended access (12-17 permissions)" :
                             "Full access (all 18 permissions)"}
                          </p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Access Level Display - Auto-calculated from permissions */}
                {["JuniorAdmin", "Admin", "SeniorAdmin"].includes(editFormData.role) && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">Access Configuration</h3>
                    <div className="p-5 bg-slate-50 border border-slate-300 rounded-lg space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <label className="text-sm font-medium text-slate-700">Access Level (Auto-calculated)</label>
                          <span className="px-3 py-1 bg-orange-100 text-orange-900 rounded-full text-sm font-bold">{editFormData.accessLevel}%</span>
                        </div>
                        <div className="w-full h-2 bg-slate-300 rounded-lg overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-red-400 via-yellow-400 to-green-400 transition-all"
                            style={{ width: `${editFormData.accessLevel}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-xs text-slate-600 mt-2">
                          <span>0% - No Access</span>
                          <span>50% - Medium Access</span>
                          <span>100% - Full Access</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-3 italic">Access level is automatically calculated based on the number of permissions assigned below.</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Permissions Assignment Section - For JuniorAdmin, Admin, and SeniorAdmin Roles */}
                {["JuniorAdmin", "Admin", "SeniorAdmin"].includes(editFormData.role) && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">Access Permissions</h3>
                      <span className="px-3 py-1.5 bg-indigo-100 text-indigo-900 rounded-full text-xs font-semibold">
                        {editFormData.permissions.length} {editFormData.permissions.length === 1 ? 'Permission' : 'Permissions'} Selected
                      </span>
                    </div>
                    {availablePermissions && availablePermissions.length > 0 ? (
                      <div className="border border-slate-300 rounded-lg p-5 bg-slate-50">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-64 overflow-y-auto">
                          {availablePermissions.map((perm) => (
                            <label
                              key={perm}
                              className="flex items-center gap-3 p-3 rounded-lg hover:bg-white cursor-pointer transition-all border border-transparent hover:border-slate-300"
                            >
                              <input
                                type="checkbox"
                                checked={editFormData.permissions.includes(perm)}
                                onChange={(e) => {
                                  let newPermissions;
                                  if (e.target.checked) {
                                    newPermissions = [...editFormData.permissions, perm];
                                  } else {
                                    newPermissions = editFormData.permissions.filter(
                                      (p) => p !== perm
                                    );
                                  }
                                  
                                  // Auto-calculate access level from permission count
                                  const permissionCount = newPermissions.length;
                                  const maxPermissions = 18; // Total available permissions
                                  let calculatedAccessLevel;
                                  
                                  if (permissionCount === 0) {
                                    calculatedAccessLevel = 0;
                                  } else if (permissionCount === maxPermissions) {
                                    calculatedAccessLevel = 100;
                                  } else {
                                    // Formula: (count / max) * 100 = 0-100% linear scale
                                    // Consistent with backend rbacCalculator.js and adminAuthController.js
                                    const calculated = (permissionCount / maxPermissions) * 100;
                                    calculatedAccessLevel = Math.round(calculated);
                                  }
                                  
                                  setEditFormData({
                                    ...editFormData,
                                    permissions: newPermissions,
                                    accessLevel: calculatedAccessLevel,
                                  });
                                }}
                                className="w-4 h-4 text-slate-800 rounded focus:ring-2 focus:ring-slate-800 cursor-pointer"
                              />
                              <span className="text-sm text-slate-700 font-normal capitalize">{perm.replace(/_/g, ' ')}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="border border-slate-300 rounded-lg p-5 bg-slate-50">
                        <p className="text-sm text-slate-600 font-medium">Available permissions: This admin can manage campaigns, donations, and donors.</p>
                        <p className="text-xs text-slate-500 mt-2">Permissions will appear once loaded. Refresh the page if they don't load.</p>
                      </div>
                    )}
                  </div>
                )}

                {/* SuperAdmin Info */}
                {editFormData.role === "SuperAdmin" && (
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm font-semibold text-blue-900">Full System Access</p>
                    <p className="text-xs text-blue-700 mt-1">Super Administrators automatically have access to all system permissions and features</p>
                  </div>
                )}

                {/* Status Toggle Section */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">Account Status</h3>
                  <label className="flex items-center gap-4 p-4 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer transition">
                    <input
                      type="checkbox"
                      id="active-toggle"
                      checked={editFormData.isActive}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          isActive: e.target.checked,
                        })
                      }
                      className="w-5 h-5 text-slate-800 rounded focus:ring-2 focus:ring-slate-800 cursor-pointer"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-slate-900">
                        {editFormData.isActive ? "Active Account" : "Inactive Account"}
                      </p>
                      <p className="text-xs text-slate-600">
                        {editFormData.isActive ? "Account is enabled and can access the system" : "Account is disabled and cannot access the system"}
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold flex-shrink-0 ${
                      editFormData.isActive 
                        ? "bg-green-100 text-green-800" 
                        : "bg-red-100 text-red-800"
                    }`}>
                      {editFormData.isActive ? "Active" : "Inactive"}
                    </span>
                  </label>
                </div>
              </div>
            </div>

            {/* Modal Footer - Sticky */}
            <div className="sticky bottom-0 bg-slate-100 px-8 py-4 flex gap-3 justify-end border-t border-slate-200 flex-shrink-0">
              <button
                onClick={() => setIsEditingModal(false)}
                disabled={isSaving}
                className="px-6 py-2.5 border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-200 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveChanges}
                disabled={isSaving}
                className="px-6 py-2.5 bg-slate-800 text-white font-medium rounded-lg hover:bg-slate-900 transition-colors shadow-md hover:shadow-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSaving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageAdminRoles;
