import axios from "axios";

const API_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:50001/api";

// Get all admins
export const getAllAdmins = async () => {
  try {
    const response = await axios.get(`${API_URL}/admin/all`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching admins:", error);
    throw error;
  }
};

// Update admin permissions
export const updateAdminPermissions = async (adminId, permissions) => {
  try {
    const response = await axios.put(
      `${API_URL}/admin/${adminId}/permissions`,
      { permissions },
      { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
    );
    return response.data;
  } catch (error) {
    console.error("Error updating permissions:", error);
    throw error;
  }
};

// Deactivate admin
export const deactivateAdmin = async (adminId) => {
  try {
    const response = await axios.put(
      `${API_URL}/admin/${adminId}/deactivate`,
      {},
      { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
    );
    return response.data;
  } catch (error) {
    console.error("Error deactivating admin:", error);
    throw error;
  }
};

// Delete admin
export const deleteAdmin = async (adminId) => {
  try {
    const response = await axios.delete(`${API_URL}/admin/${adminId}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    return response.data;
  } catch (error) {
    console.error("Error deleting admin:", error);
    throw error;
  }
};

// Get admin dashboard stats
export const getAdminDashboard = async () => {
  try {
    const response = await axios.get(`${API_URL}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching dashboard:", error);
    throw error;
  }
};
