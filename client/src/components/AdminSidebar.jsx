import React, { useState, useMemo, useEffect, memo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Gift,
  Users,
  FileText,
  Settings,
  Activity,
  Archive,
  LogOut,
  Menu,
  X,
  ChevronDown,
} from "lucide-react";
import Swal from "sweetalert2";
import { getAdminData, getAdminToken, clearAdminStorage } from "../utils/storageHelper.js";
import "../styles/AdminSidebar.css";

// Memoized profile component for better performance
const ProfileSection = memo(({ adminData, isOpen }) => {
  if (!isOpen || !adminData) return null;
  
  const profileImage = adminData.profileImage || adminData.avatar;
  
  return (
    <div className="admin-profile-simple">
      <div className="profile-avatar">
        {profileImage ? (
          <img
            src={profileImage}
            alt="Profile"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="avatar-initials">
            {adminData?.name ? adminData.name.charAt(0).toUpperCase() : "A"}
          </div>
        )}
      </div>
      <div className="profile-info">
        <p className="profile-name">{adminData?.name || "Admin User"}</p>
        <p className="profile-role">Administrator</p>
      </div>
    </div>
  );
});

ProfileSection.displayName = "ProfileSection";

const AdminSidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(true);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [adminData, setAdminData] = useState(null);
  const [adminPermissions, setAdminPermissions] = useState([]);
  const [showPermissions, setShowPermissions] = useState(false);

  // Get initial admin permissions from localStorage
  useEffect(() => {
    const data = getAdminData();
    setAdminData(data);
    setAdminPermissions(data?.permissions || []);

    // Listen for storage changes (when SuperAdmin updates permissions)
    const handleStorageChange = () => {
      const updatedAdminData = getAdminData();
      setAdminData(updatedAdminData);
      setAdminPermissions(updatedAdminData?.permissions || []);
    };

    // Listen for custom profile update event - only update if data changed
    const handleProfileUpdate = (event) => {
      // For avatar-only changes, just update the avatar property
      if (event.detail && event.detail.avatar) {
        setAdminData(prev => ({
          ...prev,
          avatar: event.detail.avatar,
          profileImage: event.detail.avatar,
        }));
      } else {
        // For other changes, do full update
        const updatedAdminData = getAdminData();
        setAdminData(updatedAdminData);
        setAdminPermissions(updatedAdminData?.permissions || []);
      }
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("adminDataUpdated", handleProfileUpdate);
    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("adminDataUpdated", handleProfileUpdate);
    };
  }, []);

  // Refresh admin data when location changes (navigating between pages)
  // Only update if admin data exists and is different
  useEffect(() => {
    const updatedAdminData = getAdminData();
    if (updatedAdminData && updatedAdminData.name) {
      setAdminData(updatedAdminData);
      // Only update permissions if they're provided, otherwise keep existing
      if (updatedAdminData.permissions && updatedAdminData.permissions.length > 0) {
        setAdminPermissions(updatedAdminData.permissions);
      }
    }
  }, [location.pathname]);

  // Define all menu items with their permission requirements
  const allMenuItems = [
    {
      label: "Dashboard",
      icon: LayoutDashboard,
      path: "/admin-dashboard",
      permission: null,
    },
    {
      label: "Manage Campaigns",
      icon: Gift,
      path: "/manage-campaigns",
      permission: "view_campaigns",
    },
    {
      label: "Manage Donors",
      icon: Users,
      path: "/manage-donors",
      permission: "manage_donors",
    },
    {
      label: "Past Donations",
      icon: Gift,
      path: "/admin-past-donations",
      permission: "view_donations",
    },
    {
      label: "Reports",
      icon: FileText,
      path: "/reports",
      permission: null,
    },
    {
      label: "Activity Logs",
      icon: Activity,
      path: "/activity-logs",
      permission: "view_activity_logs",
    },
    {
      label: "Archive",
      icon: Archive,
      path: "/archive",
      permission: "delete_campaign",
    },
    {
      label: "Settings",
      icon: Settings,
      path: "/admin-settings",
      permission: null,
    },
  ];

  // Filter visible menu items based on permissions
  const visibleMenuItems = useMemo(() => {
    // Always show Dashboard and Settings (personal account management)
    const alwaysVisible = allMenuItems.filter(
      (item) => item.label === "Dashboard" || item.label === "Settings"
    );
    
    // If no permissions are set, show only Dashboard and Settings
    if (!adminPermissions || adminPermissions.length === 0) {
      return alwaysVisible;
    }
    
    // Special handling for Reports - show if they have view_campaigns OR view_donations
    const hasReportAccess = 
      adminPermissions.includes("view_campaigns") || 
      adminPermissions.includes("view_donations");
    
    // Otherwise, show always-visible items + items based on permissions
    const permissionBasedItems = allMenuItems.filter(
      (item) => {
        // Skip always-visible items (they're already added)
        if (item.label === "Dashboard" || item.label === "Settings") {
          return false;
        }
        
        // Special case: Reports - needs view_campaigns OR view_donations
        if (item.label === "Reports") {
          return hasReportAccess;
        }
        
        // Regular items - need specific permission or null (which we already filtered)
        return item.permission === null || adminPermissions.includes(item.permission);
      }
    );
    
    return [...alwaysVisible, ...permissionBasedItems];
  }, [adminPermissions]);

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

  const isActive = (path) => location.pathname === path;

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
      >
        {isMobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>

      {/* Sidebar */}
      <aside
        className={`admin-sidebar ${isOpen ? "expanded" : "collapsed"} ${
          isMobileOpen ? "mobile-open" : ""
        }`}
      >
        {/* Header - Logo & Brand */}
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="brand-icon">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v4h8v-4zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3z"></path>
              </svg>
            </div>
            {isOpen && <h1>Admin Panel</h1>}
          </div>
        </div>

        {/* Admin Profile - Simplified */}
        <ProfileSection adminData={adminData} isOpen={isOpen} />

        {/* Navigation Menu */}
        <nav className="sidebar-nav">
          {adminPermissions && adminPermissions.length === 0 ? (
            // Show message when admin has NO permissions
            <div className="no-permissions-notice" style={{
              padding: "1rem",
              textAlign: "center",
              color: "#dc2626",
              fontSize: "0.875rem",
              fontWeight: "500"
            }}>
              <p>⛔ No Permissions</p>
              <p style={{ fontSize: "0.75rem", marginTop: "0.5rem" }}>
                SuperAdmin has not assigned you any permissions yet.
              </p>
            </div>
          ) : (
            <>
              <p className="nav-section-title">MENU</p>
              {visibleMenuItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);

                return (
                  <button
                    key={item.path}
                    onClick={() => {
                      navigate(item.path);
                      setIsMobileOpen(false);
                    }}
                    className={`nav-item ${active ? "active" : ""}`}
                    title={item.label}
                  >
                    <Icon className="nav-icon" />
                    {isOpen && <span className="nav-label">{item.label}</span>}
                    {active && isOpen && <div className="active-dot"></div>}
                  </button>
                );
              })}
            </>
          )}
        </nav>

        {/* Permissions Section - Collapsible */}
        {isOpen && adminPermissions.length > 0 && (
          <div className="permissions-section">
            <button
              onClick={() => setShowPermissions(!showPermissions)}
              className="permissions-header"
            >
              <span className="permissions-title">Permissions</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  showPermissions ? "rotate-180" : ""
                }`}
              />
            </button>
            {showPermissions && (
              <div className="permissions-list">
                {adminPermissions.map((perm) => (
                  <div key={perm} className="permission-item">
                    <span className="permission-dot"></span>
                    <span>{perm.replace(/_/g, " ")}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Divider */}
        <div className="sidebar-divider"></div>

        {/* Footer - Logout */}
        <div className="sidebar-footer">
          <button
            onClick={handleLogout}
            className="logout-btn"
            title="Logout"
          >
            <LogOut className="h-5 w-5" />
            {isOpen && <span>Logout</span>}
          </button>
        </div>

        {/* Toggle Button */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="sidebar-toggle"
          title={isOpen ? "Collapse" : "Expand"}
        >
          {isOpen ? "◄" : "►"}
        </button>
      </aside>

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setIsMobileOpen(false)}
        ></div>
      )}
    </>
  );
};

export default AdminSidebar;
