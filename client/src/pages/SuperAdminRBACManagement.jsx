import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Swal from 'sweetalert2';
import { Shield, Plus, Edit, Trash2, Lock, LayoutDashboard, BarChart3, Activity, LogOut, Users2 } from 'lucide-react';
import { getSuperAdminData, getSuperAdminToken, clearSuperAdminStorage } from '../utils/storageHelper.js';
import API_CONFIG from '../config/apiConfig.js';

export default function SuperAdminRBACManagement() {
  const navigate = useNavigate();
  const location = useLocation();
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [availablePermissions, setAvailablePermissions] = useState([]);
  const [createMode, setCreateMode] = useState(false);
  const [isSaving, setIsSaving] = useState(false); // Prevent double-submit
  const isSavingRef = useRef(false); // IMMEDIATE flag (no re-render delay)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Admin',
    permissions: [],
  });

  useEffect(() => {
    // Check if user is SuperAdmin using storage helper
    const adminData = getSuperAdminData();
    
    if (!adminData || adminData.role !== 'SuperAdmin') {
      Swal.fire({
        title: '❌ Access Denied',
        text: 'Only SuperAdmins can access RBAC Management',
        icon: 'error',
      }).then(() => navigate('/superadmin-login'));
      return;
    }

    fetchAdmins();
    fetchAvailablePermissions();
  }, [navigate]);

  const fetchAdmins = async () => {
    try {
      const token = getSuperAdminToken();
      console.log("🔐 Token available:", token ? "✓ Yes" : "✗ No");
      
      if (!token) {
        throw new Error("No authentication token found. Please login again.");
      }
      
      console.log("📡 Fetching admins from /api/admin/rbac/admins...");
      const response = await fetch(`${API_CONFIG.ADMIN}/rbac/admins`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      console.log("📝 Response status:", response.status);
      
      if (!response.ok) {
        const contentType = response.headers.get('content-type');
        let errorText;
        
        // Check if response is HTML (error page) or JSON
        if (contentType && contentType.includes('text/html')) {
          errorText = `Server error (${response.status}): Check browser console for details`;
          console.error("❌ Server returned HTML (likely error page):", response.status);
        } else {
          try {
            const errorData = await response.json();
            errorText = errorData.message || JSON.stringify(errorData);
          } catch {
            errorText = await response.text();
          }
        }
        
        console.error("❌ API Error Response:", errorText);
        throw new Error(`Failed to fetch admins (${response.status}): ${errorText}`);
      }
      
      const data = await response.json();
      console.log("✅ Admin data received:", data);
      
      // Handle both array response and object with data property
      const adminList = Array.isArray(data) ? data : (data.admins || data.data || []);
      setAdmins(adminList);
      setError('');
    } catch (err) {
      console.error("❌ Error fetching admins:", err.message);
      setError(err.message);
      setAdmins([]); // Initialize as empty array on error
      Swal.fire('Error', `Failed to load admins: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailablePermissions = async () => {
    try {
      const token = getSuperAdminToken();
      console.log("📡 Fetching permissions from /api/admin/rbac/permissions...");
      
      const response = await fetch(`${API_CONFIG.ADMIN}/rbac/permissions`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      console.log("📝 Permissions response status:", response.status);
      
      if (!response.ok) {
        const contentType = response.headers.get('content-type');
        let errorText;
        
        // Check if response is HTML (error page) or JSON
        if (contentType && contentType.includes('text/html')) {
          errorText = `Server error (${response.status}): Check browser console for details`;
          console.error("❌ Server returned HTML (likely error page):", response.status);
        } else {
          try {
            const errorData = await response.json();
            errorText = errorData.message || JSON.stringify(errorData);
          } catch {
            errorText = await response.text();
          }
        }
        
        console.error("❌ Permissions API Error:", errorText);
        throw new Error(`Failed to fetch permissions (${response.status}): ${errorText}`);
      }
      
      const data = await response.json();
      console.log("✅ Permissions data received:", data);
      
      // Backend now returns array directly in data property
      const permissionsList = Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : (data.permissions || data.data || []));
      setAvailablePermissions(permissionsList);
    } catch (err) {
      console.error('❌ Failed to load permissions:', err.message);
      setAvailablePermissions([]); // Initialize as empty array on error
      Swal.fire('Warning', `Could not load permissions: ${err.message}`, 'warning');
    }
  };

  const handleEditAdmin = (admin) => {
    setCreateMode(false);
    setSelectedAdmin(admin);
    setFormData({
      name: admin.name,
      email: admin.email,
      password: '',
      role: admin.role,
      permissions: admin.permissions || [],
    });
    setShowModal(true);
  };

  const handleCreateNew = () => {
    setCreateMode(true);
    setSelectedAdmin(null);
    setFormData({
      name: '',
      email: '',
      password: '',
      role: 'Admin',
      permissions: [],
    });
    setShowModal(true);
  };

  const handleFormChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handlePermissionToggle = (permission) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permission)
        ? prev.permissions.filter(p => p !== permission)
        : [...prev.permissions, permission]
    }));
  };

  const handleSaveAdmin = async () => {
    // ============================================================
    // CONCURRENCY CONTROL LAYER 1: REF-BASED SYNCHRONOUS LOCK
    // ============================================================
    // This blocks at the JavaScript event handler level (FASTEST)
    if (isSavingRef.current) {
      console.warn('⚠️ DOUBLE-CLICK BLOCKED (Layer 1: Ref Lock)');
      return; // Exit BEFORE any async operations
    }
    
    // SET REF IMMEDIATELY (synchronous, no render delay)
    isSavingRef.current = true;
    
    // ============================================================
    // CONCURRENCY CONTROL LAYER 2: DOM BUTTON DISABLING
    // ============================================================
    // This prevents click event listener from firing on button element
    const saveButton = document.querySelector('[data-testid="save-admin-button"]');
    if (saveButton) {
      saveButton.disabled = true;
      saveButton.style.pointerEvents = 'none';
      saveButton.style.opacity = '0.5';
      console.log('✓ Save button disabled at DOM level');
    }
    
    // ============================================================
    // CONCURRENCY CONTROL LAYER 3: STATE-BASED UI FEEDBACK
    // ============================================================
    setIsSaving(true); // For UI feedback (loading spinner, text change)
    
    try {
      const token = getSuperAdminToken();
      
      if (createMode) {
        // Create new admin
        if (!formData.name || !formData.email || !formData.password) {
          Swal.fire('Error', 'Name, email, and password are required', 'error');
          setIsSaving(false);
          isSavingRef.current = false;
          return;
        }

        // NEW VALIDATION: Prevent creating admin with zero permissions (except SuperAdmin)
        if (["JuniorAdmin", "Admin", "SeniorAdmin"].includes(formData.role) && (!formData.permissions || formData.permissions.length === 0)) {
          Swal.fire(
            'Error',
            'Please select at least one permission for the admin account. SuperAdmin accounts automatically have all permissions.',
            'error'
          );
          setIsSaving(false);
          isSavingRef.current = false;
          return;
        }
        
        console.log('📤 Sending CREATE ADMIN request with data:', {
          name: formData.name,
          email: formData.email,
          role: formData.role,
          permissionCount: formData.permissions.length,
          permissions: formData.permissions,
        });
        
        const response = await fetch(`${API_CONFIG.ADMIN}/rbac/admins`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            password: formData.password,
            role: formData.role,
            permissions: formData.permissions,
          }),
        });
        
        console.log('📝 Response status:', response.status);
        
        if (!response.ok) {
          let errorMessage = 'Failed to create admin';
          try {
            const error = await response.json();
            console.error('❌ Server error response:', error);
            errorMessage = error.message || error.error || JSON.stringify(error);
          } catch (parseError) {
            console.error('❌ Could not parse error response:', parseError);
            errorMessage = `Server error (HTTP ${response.status})`;
          }
          throw new Error(errorMessage);
        }
        
        const result = await response.json();
        console.log('✅ Admin created successfully:', result.data || result);
        Swal.fire('Success!', 'Admin created successfully', 'success');
      } else {
        // Update existing admin
        if (!formData.name || !formData.email) {
          Swal.fire('Error', 'Name and email are required', 'error');
          setIsSaving(false);
          return;
        }
        
        console.log('📤 Sending UPDATE ADMIN request...');
        const response = await fetch(`${API_CONFIG.ADMIN}/rbac/admins/${selectedAdmin._id}`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            role: formData.role,
            permissions: formData.permissions,
          }),
        });
        
        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.message || 'Failed to update admin');
        }
        
        const result = await response.json();
        console.log('✅ Admin updated successfully:', result.data);
        Swal.fire('Success!', 'Admin updated successfully', 'success');
      }
      
      setShowModal(false);
      fetchAdmins();
    } catch (err) {
      console.error('❌ Error during save:', err);
      Swal.fire('Error', err.message || 'An error occurred while saving', 'error');
    } finally {
      // Reset all locks in correct order
      isSavingRef.current = false; // Reset ref first (CRITICAL)
      
      // Re-enable button after a brief delay to ensure state update
      setTimeout(() => {
        if (saveButton) {
          saveButton.disabled = false;
          saveButton.style.pointerEvents = 'auto';
          saveButton.style.opacity = '1';
          console.log('✓ Save button re-enabled');
        }
        setIsSaving(false); // Update state for UI
      }, 300); // Brief delay to allow state update
    }
  };

  const handleDeleteAdmin = async (adminId) => {
    const result = await Swal.fire({
      title: 'Delete Admin?',
      text: 'This will permanently delete the admin account. This action cannot be undone.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Delete',
    });

    if (result.isConfirmed) {
      try {
        const token = getSuperAdminToken();
        const response = await fetch(`${API_CONFIG.ADMIN}/rbac/admins/${adminId}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!response.ok) throw new Error('Failed to delete admin');
        
        Swal.fire('Deleted!', 'Admin account deleted successfully', 'success');
        fetchAdmins();
      } catch (err) {
        Swal.fire('Error', err.message, 'error');
      }
    }
  };

  const handlePermissionChange = async (adminId, permission, grant = true) => {
    try {
      const token = getSuperAdminToken();
      const endpoint = grant ? 'grant' : 'revoke';
      const response = await fetch(
        `${API_CONFIG.ADMIN}/rbac/admins/${adminId}/permissions/${endpoint}`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ permissions: [permission] }),
        }
      );
      if (!response.ok) throw new Error('Failed to update permission');
      
      fetchAdmins();
      Swal.fire('Success!', `Permission ${grant ? 'granted' : 'revoked'}`, 'success');
    } catch (err) {
      Swal.fire('Error', err.message, 'error');
    }
  };

  const handleSidebar = (path) => navigate(path);
  const isActive = (path) => location.pathname === path;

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
          <div className="px-8 py-6 flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-indigo-950">Admin Management</h1>
              <p className="text-gray-500 text-sm mt-1">
                Create and delete administrator accounts ({admins.length} {admins.length === 1 ? 'admin' : 'admins'})
              </p>
            </div>
            <button
              onClick={handleCreateNew}
              className="flex items-center gap-2 px-6 py-2.5 bg-indigo-950 hover:bg-indigo-900 text-white rounded-lg font-semibold transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
            >
              <Plus className="w-5 h-5" />
              <span>Create Administrator</span>
            </button>
          </div>

          {/* Notice Banner - REMOVED */}
        </div>

        {/* Content */}
        <div className="p-8">
        {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">{error}</div>}

        {loading ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-gray-100">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-950"></div>
            <p className="mt-4 text-gray-500 font-medium">Loading administrators...</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-indigo-950 border-b border-indigo-900">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-white">Name</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-white">Email</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-white">Role</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-white">Permissions</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-white">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {admins.map((admin) => (
                  <tr key={admin._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{admin.name}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{admin.email}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        admin.role === 'SuperAdmin'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-indigo-100 text-indigo-800'
                      }`}>
                        {admin.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {admin.permissions?.length || 0} permissions
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        {admin.role !== 'SuperAdmin' && (
                          <button
                            onClick={() => handleDeleteAdmin(admin._id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Administrator"
                          >
                            <Trash2 className="w-5 h-5" />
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

        {/* Professional Modal Dialog */}
        {showModal && (
          <div className="modal-backdrop fixed inset-0 bg-black/50 backdrop-blur-md flex items-center justify-center p-4 z-50">
            <div className="modal-content bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-screen overflow-y-auto">
              {/* Modal Header */}
              <div className="sticky top-0 bg-slate-800 px-8 py-6 flex items-center justify-between border-b border-slate-700">
                <div>
                  <h2 className="text-xl font-semibold text-white">
                    {createMode ? 'Create Administrator Account' : `Edit Administrator Account`}
                  </h2>
                  <p className="text-slate-400 text-sm mt-1.5 font-normal">
                    {createMode ? 'Register a new system administrator with assigned permissions' : `Update ${selectedAdmin?.name}'s account and role permissions`}
                  </p>
                </div>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-slate-400 hover:text-slate-200 transition-colors p-1 rounded hover:bg-slate-700"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-8 space-y-8">
                {/* Administrator Information Section */}
                {createMode && (
                  <div className="space-y-6">
                    <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">Administrator Information</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Full Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.name}
                          onChange={(e) => handleFormChange('name', e.target.value)}
                          className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent transition-all bg-white text-slate-900 placeholder-slate-400"
                          placeholder="Enter full name"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Email Address <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="email"
                          value={formData.email}
                          onChange={(e) => handleFormChange('email', e.target.value)}
                          className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent transition-all bg-white text-slate-900 placeholder-slate-400"
                          placeholder="administrator@example.com"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Password <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="password"
                        value={formData.password}
                        onChange={(e) => handleFormChange('password', e.target.value)}
                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent transition-all bg-white text-slate-900 placeholder-slate-400"
                        placeholder="Minimum 6 characters"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Account Role <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={formData.role}
                        onChange={(e) => handleFormChange('role', e.target.value)}
                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent transition-all bg-white text-slate-900"
                      >
                        <option value="JuniorAdmin">Junior Administrator - Limited Access (1-5 permissions)</option>
                        <option value="Admin">Administrator - Standard Access (6-11 permissions)</option>
                        <option value="SeniorAdmin">Senior Administrator - Extended Access (12-17 permissions)</option>
                        <option value="SuperAdmin">Super Administrator - Full Access (all 18 permissions)</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* Permissions Assignment Section */}
                {(!createMode || ["JuniorAdmin", "Admin", "SeniorAdmin"].includes(formData.role)) && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">Access Permissions</h3>
                      <span className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-full text-xs font-semibold">
                        {formData.permissions.length} {formData.permissions.length === 1 ? 'Permission' : 'Permissions'} Selected
                      </span>
                    </div>
                    
                    <div className="border border-slate-300 rounded-lg p-5 bg-slate-50">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-72 overflow-y-auto">
                        {Array.isArray(availablePermissions) && availablePermissions.length > 0 ? (
                          availablePermissions.map((permission) => (
                            <label
                              key={permission}
                              className="flex items-center gap-3 p-3 rounded-lg hover:bg-white cursor-pointer transition-all border border-transparent hover:border-slate-200"
                            >
                              <input
                                type="checkbox"
                                checked={formData.permissions.includes(permission) || false}
                                onChange={() => handlePermissionToggle(permission)}
                                className="w-4 h-4 text-slate-800 rounded focus:ring-2 focus:ring-slate-800 cursor-pointer"
                              />
                              <span className="text-sm text-slate-700 font-normal capitalize">
                                {permission.replace(/_/g, ' ')}
                              </span>
                            </label>
                          ))
                        ) : (
                          <p className="text-sm text-slate-500 col-span-2 text-center py-12">
                            No permissions available
                          </p>
                        )}
                      </div>
                    </div>

                    {formData.role === 'SuperAdmin' && (
                      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <p className="text-sm font-semibold text-blue-900">Full System Access</p>
                        <p className="text-xs text-blue-700 mt-1">Super Administrators automatically have access to all system permissions and features</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="sticky bottom-0 bg-slate-100 px-8 py-4 flex gap-3 justify-end border-t border-slate-200">
                <button
                  onClick={() => setShowModal(false)}
                  disabled={isSaving}
                  className="px-6 py-2.5 border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-200 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveAdmin}
                  disabled={isSaving}
                  data-testid="save-admin-button"
                  className="px-6 py-2.5 bg-slate-800 text-white font-medium rounded-lg hover:bg-slate-900 transition-colors shadow-md hover:shadow-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSaving ? '⏳ Saving...' : (createMode ? 'Create Account' : 'Save Changes')}
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
      </main>
    </div>
  );
}
