/**
 * API Configuration
 * Centralized configuration for API base URL
 * Backend: Port 50001 (fallback when 5000 is in use)
 */

// Get the API base URL from environment or use intelligent default
const getAPIBase = () => {
  // Check for environment variable first
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  
  // Default to localhost:50001 (server fallback port when 5000 is in use)
  return "http://localhost:50001";
};

const API_BASE = getAPIBase();

export const API_CONFIG = {
  BASE_URL: API_BASE,
  ADMIN: `${API_BASE}/api/admin`,
  ADMIN_MANAGE_ROLES: `${API_BASE}/api/admin/manage-roles`,
  SUPERADMIN: `${API_BASE}/api/superadmin`,
  DONOR: `${API_BASE}/api/donor`,
  AUTH: `${API_BASE}/api/auth`,
  RESET: `${API_BASE}/api/reset`,
  NOTIFICATIONS: `${API_BASE}/api/notifications`,
  MANUAL_AUTH: `${API_BASE}/api/manual-auth`,
};

// Export the base URL so it can be logged/debugged
console.log(`📡 API Base URL: ${API_BASE}`);

export default API_CONFIG;

