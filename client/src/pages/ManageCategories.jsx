import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { 
  LayoutDashboard, Gift, Users, FileText, LogOut, Settings, 
  Activity, Plus, Edit, X, Trash2, Search
} from "lucide-react";
import axios from "axios";
import Swal from "sweetalert2";
import { getAdminData, getSuperAdminData, getCurrentToken, clearAdminStorage } from "../utils/storageHelper.js";
import API_CONFIG from "../config/apiConfig.js";

const ManageCategories = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [admin, setAdmin] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({ name: "", description: "" });

  useEffect(() => {
    const adminData = getAdminData();
    if (adminData) {
      const firstName = adminData.name ? adminData.name.split(" ")[0] : "Admin";
      setAdmin({ ...adminData, firstName });
    }
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const token = getCurrentToken();
      const response = await axios.get(`${API_CONFIG.ADMIN}/categories`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        setCategories(response.data.categories);
      }
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  const handleCreate = () => {
    setEditingCategory(null);
    setFormData({ name: "", description: "" });
    setShowModal(true);
  };

  const handleEdit = (category) => {
    setEditingCategory(category);
    setFormData({ name: category.name, description: category.description || "" });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      Swal.fire({
        title: "Error",
        text: "Category name is required",
        icon: "error",
      });
      return;
    }

    try {
      const adminData = getAdminData() || {};
      const token = getCurrentToken();
      
      if (editingCategory) {
        const response = await axios.put(
          `${API_CONFIG.ADMIN}/categories/${editingCategory._id}`,
          {
            ...formData,
            adminId: adminData._id || "system",
            adminName: adminData.name || "Admin",
          },
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );
        if (response.data.success) {
          Swal.fire({
            title: "Success!",
            text: "Category updated successfully",
            icon: "success",
            timer: 1500,
          });
        }
      } else {
        const response = await axios.post(`${API_CONFIG.ADMIN}/categories`, {
          ...formData,
          adminId: adminData._id || "system",
          adminName: adminData.name || "Admin",
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (response.data.success) {
          Swal.fire({
            title: "Success!",
            text: "Category created successfully",
            icon: "success",
            timer: 1500,
          });
        }
      }
      setShowModal(false);
      fetchCategories();
    } catch (error) {
      console.error("Error saving category:", error);
      Swal.fire({
        title: "Error",
        text: error.response?.data?.message || "Failed to save category",
        icon: "error",
      });
    }
  };

  const handleDelete = async (category) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: `Delete category "${category.name}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, delete it",
    });

    if (result.isConfirmed) {
      try {
        const adminData = getAdminData() || {};
        const token = getCurrentToken();
        const response = await axios.delete(
          `${API_CONFIG.ADMIN}/categories/${category._id}`,
          {
            data: {
              adminId: adminData._id || "system",
              adminName: adminData.name || "Admin",
            },
            headers: { Authorization: `Bearer ${token}` }
          }
        );
        if (response.data.success) {
          Swal.fire({
            title: "Deleted!",
            text: "Category has been deleted",
            icon: "success",
            timer: 1500,
          });
          fetchCategories();
        }
      } catch (error) {
        console.error("Error deleting category:", error);
        Swal.fire({
          title: "Error",
          text: error.response?.data?.message || "Failed to delete category",
          icon: "error",
        });
      }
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
        clearAdminStorage();
        navigate("/login-admin");
      }
    });
  };

  const handleSidebar = (path) => navigate(path);
  const isActive = (path) => location.pathname === path;

  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-800">
      {/* SIDEBAR - Same as other admin pages */}
      <aside className="w-60 bg-indigo-950 text-white flex flex-col py-6 relative h-screen overflow-y-auto">
        <div className="flex flex-col items-center flex-1">
          <div className="text-center mb-8">
            <img src="/logo_white.png" alt="Logo" className="w-14 mx-auto mb-2" />
            <h1 className="text-sm font-medium leading-tight text-center">
              Student Donation Drive <br /> Management System
            </h1>
          </div>

          <div className="flex items-center justify-center bg-indigo-900 rounded-full px-3 py-2 mb-5 w-44">
            {admin?.profileImage ? (
              <img 
                src={admin.profileImage} 
                alt="Profile" 
                className="w-8 h-8 rounded-full mr-2 flex-shrink-0 object-cover border-2 border-white"
              />
            ) : (
              <div className="w-8 h-8 bg-white rounded-full mr-2 flex-shrink-0"></div>
            )}
            <span className="font-semibold text-sm text-center truncate justify-center">
              {admin?.firstName || admin?.name || "Admin"}
            </span>
          </div>

          <h2 className="text-lg font-bold mb-3 tracking-wide text-center">ADMIN</h2>
          <hr className="border-white/30 w-3/4 mb-5 mx-auto" />

          <nav className="w-full flex flex-col items-center space-y-1 flex-1">
            <SidebarBtn
              icon={<LayoutDashboard className="w-4 h-4" />}
              text="Dashboard"
              onClick={() => handleSidebar("/admin-dashboard")}
              active={isActive("/admin-dashboard")}
            />
            <SidebarBtn
              icon={<Gift className="w-4 h-4" />}
              text="Manage Campaigns"
              onClick={() => handleSidebar("/manage-campaigns")}
              active={isActive("/manage-campaigns")}
            />
            <SidebarBtn
              icon={<Archive className="w-4 h-4" />}
              text="Archive"
              onClick={() => handleSidebar("/archive")}
              active={isActive("/archive")}
            />
            <SidebarBtn
              icon={<FileText className="w-4 h-4" />}
              text="Reports"
              onClick={() => handleSidebar("/reports")}
              active={isActive("/reports")}
            />
            <SidebarBtn
              icon={<Gift className="w-4 h-4" />}
              text="Past Donations"
              onClick={() => handleSidebar("/admin-past-donations")}
              active={isActive("/admin-past-donations")}
            />
            <SidebarBtn
              icon={<Users className="w-4 h-4" />}
              text="Manage Donors"
              onClick={() => handleSidebar("/manage-donors")}
              active={isActive("/manage-donors")}
            />
            <SidebarBtn
              icon={<Activity className="w-4 h-4" />}
              text="Activity Logs"
              onClick={() => handleSidebar("/activity-logs")}
              active={isActive("/activity-logs")}
            />
            <SidebarBtn
              icon={<Settings className="w-4 h-4" />}
              text="Settings"
              onClick={() => handleSidebar("/admin-settings")}
              active={isActive("/admin-settings")}
            />
          </nav>
        </div>

        <div className="flex flex-col items-center mt-auto sticky bottom-0 bg-indigo-950 pt-4">
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 bg-orange-400 hover:bg-orange-500 text-white px-4 py-2 rounded-lg shadow-sm transition"
          >
            <LogOut className="w-4 h-4" />
            <span className="text-sm font-semibold">Logout</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-6 overflow-y-auto">
        <header className="flex justify-between items-center border-b-2 border-indigo-950 pb-3 mb-6">
          <div>
            <h1 className="text-xl font-semibold text-indigo-950">Manage Categories</h1>
            <p className="text-gray-500 text-xs">Organize campaigns and donations by categories</p>
          </div>
          <button
            onClick={handleCreate}
            className="flex items-center gap-2 bg-indigo-950 hover:bg-indigo-900 text-white px-4 py-2 rounded-lg font-semibold transition"
          >
            <Plus className="w-4 h-4" />
            Add Category
          </button>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((category) => (
            <div
              key={category._id}
              className="bg-white rounded-xl shadow-md border border-gray-200 p-6 hover:shadow-lg transition"
            >
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-bold text-gray-800">{category.name}</h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(category)}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(category)}
                    className="text-red-600 hover:text-red-800"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {category.description && (
                <p className="text-gray-600 text-sm mb-2">{category.description}</p>
              )}
              <div className="flex items-center gap-2">
                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                  category.isActive
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-100 text-gray-700"
                }`}>
                  {category.isActive ? "Active" : "Inactive"}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* MODAL */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-2xl p-6 max-w-md w-full mx-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-800">
                  {editingCategory ? "Edit Category" : "Create Category"}
                </h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Category Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    placeholder="Enter category name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    rows="3"
                    placeholder="Enter description (optional)"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="px-4 py-2 bg-indigo-950 text-white rounded-lg font-semibold hover:bg-indigo-900 flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  Save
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

export default ManageCategories;

