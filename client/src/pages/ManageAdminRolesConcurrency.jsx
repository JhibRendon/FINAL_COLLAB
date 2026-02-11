/**
 * ============================================
 * MANAGE ADMIN ROLES PAGE
 * ============================================
 * 
 * SuperAdmin interface for editing admin roles and permissions
 * Uses MVCC (Optimistic Concurrency Control) for safe concurrent editing
 * Separate from RBAC which handles Create/Delete
 */

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Edit2,
  Save,
  X,
  AlertCircle,
  CheckCircle,
  Loader,
  RefreshCw,
  Users,
  Shield,
} from "lucide-react";
import Swal from "sweetalert2";
import SuperAdminLayout from "../components/SuperAdminLayout";
import { notify } from "../utils/notifications";
import { getSuperAdminData, getCurrentToken, getAdminData } from "../utils/storageHelper.js";
import API_CONFIG from "../config/apiConfig.js";
import "../styles/ManageAdminRoles.css";

const API_BASE_URL = `${API_CONFIG.ADMIN}/manage-roles`;

export default function ManageAdminRoles() {
  const navigate = useNavigate();

  // ============================================
  // STATE MANAGEMENT
  // ============================================
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [availableRoles, setAvailableRoles] = useState([]);
  const [availablePermissions, setAvailablePermissions] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("");

  // Edit form state
  const [editForm, setEditForm] = useState({
    _id: null,
    name: "",
    email: "",
    role: "",
    permissions: [],
    __v: null, // Version for MVCC
  });

  const [editError, setEditError] = useState("");
  const [editSuccess, setEditSuccess] = useState("");

  // ============================================
  // AUTHORIZATION CHECK
  // ============================================
  useEffect(() => {
    const adminData = getSuperAdminData() || getAdminData();
    if (!adminData) {
      navigate("/login-admin");
      return;
    }

    try {
      const admin = adminData;
      if (admin.role !== "SuperAdmin") {
        notify.error("Access Denied", "Only SuperAdmins can manage admin roles");
        navigate("/super-admin-dashboard");
        return;
      }
    } catch (err) {
      console.error("Error parsing admin data:", err);
      navigate("/login-admin");
    }
  }, [navigate]);

  // ============================================
  // DATA FETCHING
  // ============================================
  useEffect(() => {
    fetchAdmins();
    fetchAvailableOptions();
  }, []);

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      const token = getCurrentToken();

      const response = await fetch(`${API_BASE_URL}/admins`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to fetch admins");
      }

      const data = await response.json();
      setAdmins(data.data || []);
    } catch (error) {
      console.error("Error fetching admins:", error);
      notify.error("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableOptions = async () => {
    try {
      const token = getCurrentToken();

      const response = await fetch(`${API_BASE_URL}/available-options`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch available options");
      }

      const data = await response.json();
      setAvailableRoles(data.data.roles || []);
      setAvailablePermissions(data.data.permissions || []);
    } catch (error) {
      console.error("Error fetching options:", error);
    }
  };

  // ============================================
  // EDIT HANDLERS
  // ============================================
  const startEdit = (admin) => {
    setEditingId(admin._id);
    setEditForm({
      _id: admin._id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      permissions: [...admin.permissions],
      __v: admin.__v,
    });
    setEditError("");
    setEditSuccess("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({
      _id: null,
      name: "",
      email: "",
      role: "",
      permissions: [],
      __v: null,
    });
    setEditError("");
    setEditSuccess("");
  };

  const handlePermissionChange = (permission) => {
    setEditForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(permission)
        ? prev.permissions.filter((p) => p !== permission)
        : [...prev.permissions, permission],
    }));
  };

  const saveChanges = async () => {
    try {
      setSaving(true);
      setEditError("");
      setEditSuccess("");

      // Validate
      if (!editForm.name.trim()) {
        setEditError("Name is required");
        return;
      }
      if (!editForm.email.trim()) {
        setEditError("Email is required");
        return;
      }
      if (!editForm.role) {
        setEditError("Role is required");
        return;
      }

      const token = getCurrentToken();
      const currentAdmin = getSuperAdminData() || getAdminData();

      // Check if trying to edit own role
      if (editForm._id === currentAdmin._id && editForm.role !== currentAdmin.role) {
        setEditError("Cannot change your own role");
        return;
      }

      // Send update request with version
      const response = await fetch(`${API_BASE_URL}/admins/${editForm._id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: editForm.name,
          email: editForm.email,
          role: editForm.role,
          permissions: editForm.permissions,
          __v: editForm.__v,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Handle MVCC conflict (409)
        if (response.status === 409) {
          setEditError(
            "⚠️ Concurrent Edit Detected!\n\n" +
            "Another user has modified this admin. " +
            "Please refresh to get the latest version and try again."
          );

          // Show detailed conflict modal
          Swal.fire({
            title: "📝 Concurrent Edit Conflict",
            html: `
              <div style="text-align: left; padding: 10px;">
                <p><strong>⚠️ This admin was edited by another user</strong></p>
                <p>Latest Version:</p>
                <pre style="background: #f0f0f0; padding: 10px; border-radius: 5px; font-size: 12px; max-height: 300px; overflow-y: auto;">
${JSON.stringify(data.currentVersion, null, 2)}
                </pre>
                <p style="margin-top: 10px; color: #d32f2f;">Please refresh and try again.</p>
              </div>
            `,
            icon: "warning",
            confirmButtonText: "Refresh Data",
            allowOutsideClick: false,
          }).then(() => {
            fetchAdmins();
            cancelEdit();
          });
          return;
        }

        throw new Error(data.message || "Failed to update admin");
      }

      // Success
      setEditSuccess("✅ Admin role updated successfully!");
      notify.success("Success", "Admin role updated!");

      // Update local state with new data
      setAdmins((prev) =>
        prev.map((admin) =>
          admin._id === data.data._id ? data.data : admin
        )
      );

      // Clear edit after 2 seconds
      setTimeout(() => {
        cancelEdit();
      }, 2000);
    } catch (error) {
      console.error("Error saving admin:", error);
      setEditError(error.message);
      notify.error("Error", error.message);
    } finally {
      setSaving(false);
    }
  };

  // ============================================
  // RENDER HELPERS
  // ============================================
  const filteredAdmins = admins.filter((admin) => {
    const matchesSearch =
      admin.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      admin.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = !filterRole || admin.role === filterRole;
    return matchesSearch && matchesRole;
  });

  const getRoleColor = (role) => {
    switch (role) {
      case "SuperAdmin":
        return "bg-red-100 text-red-800 border-red-300";
      case "Admin":
        return "bg-blue-100 text-blue-800 border-blue-300";
      default:
        return "bg-gray-100 text-gray-800 border-gray-300";
    }
  };

  const getAccessLevelColor = (level) => {
    if (level >= 80) return "text-green-600";
    if (level >= 60) return "text-yellow-600";
    if (level >= 40) return "text-orange-600";
    return "text-red-600";
  };

  if (loading) {
    return (
      <SuperAdminLayout>
        <div className="manage-roles-page">
          <div className="loading-container">
            <Loader className="h-12 w-12 animate-spin text-indigo-600" />
            <p>Loading admins...</p>
          </div>
        </div>
      </SuperAdminLayout>
    );
  }

  return (
    <SuperAdminLayout>
      <div className="manage-roles-page">
        {/* ===== HEADER ===== */}
        <div className="page-header">
          <div className="header-content">
            <div className="header-info">
              <div className="header-icon">
                <Shield className="h-8 w-8 text-indigo-600" />
              </div>
              <div>
                <h1>Manage Admin Roles</h1>
                <p>Edit admin roles and permissions with safe concurrency control</p>
              </div>
            </div>
            <button
              onClick={fetchAdmins}
              className="btn-refresh"
              title="Refresh data"
            >
              <RefreshCw className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* ===== FILTERS ===== */}
        <div className="filters-section">
          <div className="filter-group">
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="filter-input"
            />
          </div>
          <div className="filter-group">
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="filter-select"
            >
              <option value="">All Roles</option>
              {availableRoles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-stats">
            Showing {filteredAdmins.length} of {admins.length} admins
          </div>
        </div>

        {/* ===== ADMIN LIST ===== */}
        <div className="admins-grid">
          {filteredAdmins.length === 0 ? (
            <div className="empty-state">
              <Users className="h-12 w-12 text-gray-400" />
              <p>No admins found</p>
            </div>
          ) : (
            filteredAdmins.map((admin) =>
              editingId === admin._id ? (
                // ===== EDIT MODE =====
                <div key={admin._id} className="admin-card editing">
                  <div className="card-header">
                    <h3>✏️ Edit Admin</h3>
                    <button
                      onClick={cancelEdit}
                      className="btn-close"
                      disabled={saving}
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  {editError && (
                    <div className="alert alert-error">
                      <AlertCircle className="h-5 w-5" />
                      <span>{editError}</span>
                    </div>
                  )}

                  {editSuccess && (
                    <div className="alert alert-success">
                      <CheckCircle className="h-5 w-5" />
                      <span>{editSuccess}</span>
                    </div>
                  )}

                  <div className="form-group">
                    <label>Name</label>
                    <input
                      type="text"
                      value={editForm.name}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, name: e.target.value }))
                      }
                      disabled={saving}
                      className="form-input"
                    />
                  </div>

                  <div className="form-group">
                    <label>Email</label>
                    <input
                      type="email"
                      value={editForm.email}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, email: e.target.value }))
                      }
                      disabled={saving}
                      className="form-input"
                    />
                  </div>

                  <div className="form-group">
                    <label>Role</label>
                    <select
                      value={editForm.role}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, role: e.target.value }))
                      }
                      disabled={
                        saving ||
                        editForm._id === getCurrentAdminData()?._id
                      }
                      className="form-select"
                    >
                      <option value="">Select Role</option>
                      {availableRoles.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Permissions</label>
                    <div className="permissions-list">
                      {availablePermissions.map((permission) => (
                        <label key={permission} className="permission-checkbox">
                          <input
                            type="checkbox"
                            checked={editForm.permissions.includes(permission)}
                            onChange={() => handlePermissionChange(permission)}
                            disabled={saving}
                          />
                          <span>{permission}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="form-actions">
                    <button
                      onClick={saveChanges}
                      disabled={saving}
                      className="btn-save"
                    >
                      {saving ? (
                        <>
                          <Loader className="h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4" />
                          Save Changes
                        </>
                      )}
                    </button>
                    <button
                      onClick={cancelEdit}
                      disabled={saving}
                      className="btn-cancel"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="form-info">
                    <small>Version: {editForm.__v} (MVCC enabled)</small>
                  </div>
                </div>
              ) : (
                // ===== VIEW MODE =====
                <div key={admin._id} className="admin-card">
                  <div className="card-header">
                    <div className="header-text">
                      <h3>{admin.name}</h3>
                      <p className="admin-email">{admin.email}</p>
                    </div>
                    <button
                      onClick={() => startEdit(admin)}
                      className="btn-edit"
                      title="Edit this admin"
                    >
                      <Edit2 className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="card-body">
                    <div className="info-row">
                      <span className="label">Role:</span>
                      <span className={`badge ${getRoleColor(admin.role)}`}>
                        {admin.role}
                      </span>
                    </div>

                    <div className="info-row">
                      <span className="label">Access Level:</span>
                      <span
                        className={`access-level ${getAccessLevelColor(
                          admin.accessLevel
                        )}`}
                      >
                        {admin.accessLevel}%
                      </span>
                    </div>

                    <div className="info-row">
                      <span className="label">Permissions:</span>
                      <span className="permission-count">
                        {admin.permissions.length} active
                      </span>
                    </div>

                    <div className="info-row">
                      <span className="label">Status:</span>
                      <span className={`status ${admin.isActive ? "active" : "inactive"}`}>
                        {admin.isActive ? "✓ Active" : "✗ Inactive"}
                      </span>
                    </div>

                    <div className="info-row">
                      <span className="label">Last Updated:</span>
                      <span className="date">
                        {new Date(admin.updatedAt).toLocaleDateString()} at{" "}
                        {new Date(admin.updatedAt).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>

                  <div className="card-footer">
                    <details className="permissions-details">
                      <summary>View Permissions ({admin.permissions.length})</summary>
                      <ul className="permissions-expanded">
                        {admin.permissions.length > 0 ? (
                          admin.permissions.map((perm) => (
                            <li key={perm}>
                              <span className="permission-tag">{perm}</span>
                            </li>
                          ))
                        ) : (
                          <li className="no-permissions">No permissions assigned</li>
                        )}
                      </ul>
                    </details>
                  </div>
                </div>
              )
            )
          )}
        </div>

        {/* ===== INFO BOX ===== */}
        <div className="info-box">
          <Shield className="h-5 w-5" />
          <div>
            <strong>🔒 Concurrency Control (MVCC) Enabled</strong>
            <p>
              Edits are protected with Optimistic Locking. If another admin edits the same user
              while you're editing, you'll be notified and asked to refresh before saving.
            </p>
          </div>
        </div>
      </div>
    </SuperAdminLayout>
  );
}
