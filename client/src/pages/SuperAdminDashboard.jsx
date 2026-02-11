import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Users, Settings, ActivitySquare, Plus, TrendingUp, Users2, LayoutDashboard, Shield, BarChart3, Activity, LogOut } from "lucide-react";
import Swal from "sweetalert2";
import { getSuperAdminData, getSuperAdminToken, clearSuperAdminStorage } from "../utils/storageHelper.js";
import API_CONFIG from "../config/apiConfig.js";

const SuperAdminDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [admin, setAdmin] = useState(null);
  const [stats, setStats] = useState({
    totalAdmins: 0,
    superAdmins: 0,
    limitedAdmins: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      console.log("📋 SuperAdminDashboard - Checking sessionStorage...");
      
      // Diagnostic: Log relevant sessionStorage keys
      console.log("📍 Relevant sessionStorage keys:", [
        sessionStorage.getItem("currentSuperAdminId"),
        sessionStorage.getItem("userType"),
      ]);
      
      const adminData = getSuperAdminData();
      const token = getSuperAdminToken();
      
      console.log("🔍 SuperAdmin data returned:", adminData);
      console.log("🔍 Token returned:", token ? "✓ Present" : "✗ Missing");
      
      // Check if user is SuperAdmin
      if (!adminData) {
        console.error("❌ adminData is null/undefined");
        Swal.fire({
          icon: "error",
          title: "Not Authenticated",
          text: "Please login as SuperAdmin first",
        }).then(() => navigate("/superadmin-login"));
        return;
      }
      
      if (adminData.role !== "SuperAdmin") {
        console.error("❌ Role mismatch. Expected 'SuperAdmin', got:", adminData.role);
        Swal.fire({
          icon: "error",
          title: "Access Denied",
          text: "Only SuperAdmins can access this panel",
        }).then(() => navigate("/superadmin-login"));
        return;
      }
      
      // Ensure token exists
      if (!token) {
        console.error("❌ No token found");
        Swal.fire({
          icon: "error",
          title: "Unauthorized",
          text: "Session expired. Please login again.",
        }).then(() => navigate("/superadmin-login"));
        return;
      }
      
      console.log("✅ All checks passed, loading dashboard...");
      setAdmin(adminData);
      fetchStats();
    } catch (err) {
      console.error("Error initializing dashboard:", err);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: "Failed to load dashboard: " + err.message,
      }).then(() => navigate("/superadmin-login"));
    }
  }, [navigate]);

  const fetchStats = async () => {
    try {
      // Get token with multi-user support
      const token = getSuperAdminToken();
      
      console.log("🔐 Token available:", token ? "✓ Yes" : "✗ No");
      
      if (!token) {
        throw new Error("No authentication token found");
      }
      
      // Fetch admins from Admin collection
      console.log("📡 Fetching admins from /api/admin/rbac/admins...");
      const adminResponse = await fetch(`${API_CONFIG.ADMIN}/rbac/admins`, {
        headers: { 
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      console.log("📝 Admin response status:", adminResponse.status);

      if (!adminResponse.ok) {
        const errorText = await adminResponse.text();
        console.error("❌ Admin API Error Response:", errorText);
        
        if (adminResponse.status === 401) {
          console.error("❌ 401 Unauthorized - clearing session");
          clearSuperAdminStorage();
          navigate("/superadmin-login");
          return;
        }
        throw new Error(`Failed to fetch admins (${adminResponse.status}): ${errorText}`);
      }

      // Fetch SuperAdmins from SuperAdmin collection
      console.log("📡 Fetching superadmins from /api/superadmin/all...");
      const superAdminResponse = await fetch(`${API_CONFIG.SUPERADMIN}/all`, {
        headers: { 
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      console.log("📝 SuperAdmin response status:", superAdminResponse.status);

      const adminData = await adminResponse.json();
      console.log("✅ Admin data received:", adminData);
      const admins = adminData.data || adminData.admins || [];

      let superAdminCount = 0;
      if (superAdminResponse.ok) {
        const superAdminData = await superAdminResponse.json();
        console.log("✅ SuperAdmin data received:", superAdminData);
        const superAdmins = superAdminData.data || superAdminData.admins || [];
        superAdminCount = superAdmins.length;
        console.log("📊 SuperAdmins from SuperAdmin collection:", superAdminCount);
      } else {
        console.warn("⚠️ SuperAdmin response not OK:", superAdminResponse.status);
      }

      console.log("📊 Admin Stats:", {
        totalAdmins: admins.length,
        superAdminsFromAdminCollection: admins.filter((a) => a.role === "SuperAdmin").length,
        superAdminsFromSuperAdminCollection: superAdminCount,
        limitedAdmins: admins.filter((a) => a.accessLevel < 100).length,
      });

      setStats({
        totalAdmins: admins.length,
        superAdmins: superAdminCount > 0 ? superAdminCount : admins.filter((a) => a.role === "SuperAdmin").length,
        limitedAdmins: admins.filter((a) => a.accessLevel < 100).length,
      });
    } catch (err) {
      console.error("❌ Error fetching stats:", err.message);
      console.error("Stack:", err.stack);
      // Show a notification but don't crash
      Swal.fire({
        icon: "error",
        title: "Data Fetching Error",
        text: `Could not load admin statistics: ${err.message}`,
        timer: 5000,
      });
    } finally {
      setLoading(false);
    }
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
        clearSuperAdminStorage();
        navigate("/superadmin-login");
      }
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-950"></div>
          <p className="mt-4 text-gray-500 font-medium">Loading SuperAdmin Dashboard...</p>
        </div>
      </div>
    );
  }

  if (!admin) {
    return null;
  }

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

      {/* MAIN CONTENT (Scrollable) */}
      <main className="flex-1 ml-72 overflow-y-auto">
        {/* Header */}
        <div className="bg-white border-b-2 border-indigo-950 sticky top-0 z-10">
          <div className="px-8 py-6">
            <h1 className="text-3xl font-bold text-indigo-950">Dashboard</h1>
            <p className="text-gray-500 text-sm mt-1">
              Welcome back, <span className="font-semibold text-indigo-600">{admin?.name}</span>
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="p-8">
          {loading ? (
            <div className="text-center py-16">
              <div className="inline-block">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500 mb-4"></div>
                <p className="text-gray-500 font-medium">Loading dashboard...</p>
              </div>
            </div>
          ) : (
            <>
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {/* Total Admins */}
                <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-500 text-sm font-medium">Total Admins</p>
                      <p className="text-3xl font-bold text-indigo-950 mt-2">{stats.totalAdmins}</p>
                    </div>
                    <div className="p-3 bg-indigo-100 rounded-lg">
                      <Users className="h-8 w-8 text-indigo-950" />
                    </div>
                  </div>
                </div>

                {/* SuperAdmins */}
                <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-500 text-sm font-medium">SuperAdmins</p>
                      <p className="text-3xl font-bold text-indigo-950 mt-2">{stats.superAdmins}</p>
                    </div>
                    <div className="p-3 bg-indigo-100 rounded-lg">
                      <Users2 className="h-8 w-8 text-indigo-950" />
                    </div>
                  </div>
                </div>

                {/* Limited Access Admins */}
                <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-500 text-sm font-medium">Limited Access</p>
                      <p className="text-3xl font-bold text-indigo-950 mt-2">{stats.limitedAdmins}</p>
                    </div>
                    <div className="p-3 bg-indigo-100 rounded-lg">
                      <TrendingUp className="h-8 w-8 text-indigo-950" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                {/* RBAC Management Card */}
                <div 
                  onClick={() => navigate("/super-admin-rbac")} 
                  className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition cursor-pointer group"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="px-2 py-1 text-xs font-bold bg-indigo-950 text-white rounded-full">PRIMARY</span>
                        <h3 className="text-xl font-bold text-indigo-950 group-hover:text-orange-400 transition">
                          RBAC Management
                        </h3>
                      </div>
                      <p className="text-gray-600 text-sm">
                        Complete CRUD control over all admins. Create, edit, delete, and manage permissions.
                      </p>
                      <button 
                        onClick={() => navigate("/super-admin-rbac")}
                        className="mt-4 px-4 py-2 bg-indigo-950 text-white rounded-lg hover:bg-orange-400 transition font-medium"
                      >
                        Manage Admins →
                      </button>
                    </div>
                    <Settings className="h-10 w-10 text-indigo-950 group-hover:scale-110 group-hover:text-orange-400 transition" />
                  </div>
                </div>

                {/* Manage Admin Roles Card */}
                <div 
                  onClick={() => navigate("/manage-admin-roles")} 
                  className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition cursor-pointer group"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="px-2 py-1 text-xs font-bold bg-orange-400 text-white rounded-full">QUICK</span>
                        <h3 className="text-xl font-bold text-indigo-950 group-hover:text-orange-400 transition">
                          Manage Admin Roles
                        </h3>
                      </div>
                      <p className="text-gray-600 text-sm">
                        Update admin roles, permissions, and access levels with instant navigation.
                      </p>
                      <button 
                        onClick={() => navigate("/manage-admin-roles")}
                        className="mt-4 px-4 py-2 bg-indigo-950 text-white rounded-lg hover:bg-orange-400 transition font-medium"
                      >
                        Manage Roles →
                      </button>
                    </div>
                    <Shield className="h-10 w-10 text-indigo-950 group-hover:scale-110 group-hover:text-orange-400 transition" />
                  </div>
                </div>
              </div>

              {/* Activity Logs Section */}
              <div className="mb-8">
                <div 
                  onClick={() => navigate("/super-admin-activity-logs")} 
                  className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition cursor-pointer group"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-indigo-950 mb-2 group-hover:text-orange-400 transition">
                        Activity Logs
                      </h3>
                      <p className="text-gray-600 text-sm">
                        Monitor all admin activities, permission changes, and system events.
                      </p>
                      <button 
                        onClick={() => navigate("/super-admin-activity-logs")}
                        className="mt-4 px-4 py-2 bg-indigo-950 text-white rounded-lg hover:bg-orange-400 transition font-medium"
                      >
                        View Logs →
                      </button>
                    </div>
                    <ActivitySquare className="h-10 w-10 text-indigo-950 group-hover:scale-110 group-hover:text-orange-400 transition" />
                  </div>
                </div>
              </div>

              {/* Create New Admin */}
              <div className="bg-gradient-to-r from-indigo-950 to-indigo-900 rounded-lg shadow-md p-8 text-white hover:shadow-lg transition">
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div>
                    <h3 className="text-2xl font-bold mb-2">Create New Admin Account</h3>
                    <p className="text-indigo-100">
                      Add new admin users and configure their permissions from the start.
                    </p>
                  </div>
                  <button
                    onClick={() => navigate("/create-admin")}
                    className="flex items-center gap-2 px-6 py-3 bg-white text-indigo-950 rounded-lg hover:bg-orange-400 hover:text-white transition font-bold whitespace-nowrap"
                  >
                    <Plus className="h-5 w-5" />
                    Create Admin
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default SuperAdminDashboard;