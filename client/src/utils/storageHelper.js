/**
 * ============================================
 * STORAGE HELPER - Multi-User Support
 * ============================================
 * 
 * Uses sessionStorage for per-tab isolation (enables concurrent multi-user testing)
 * Previously: localStorage (shared across all tabs)
 * Now: sessionStorage (each tab has independent session)
 * 
 * Handles both multi-user (keyed by ID) and legacy (single-user) storage
 * Ensures consistent data retrieval across all components
 * 
 * CHANGE LOG:
 * - Changed from localStorage to sessionStorage for multi-user concurrency testing
 * - All functionality preserved - only storage mechanism changed
 * - Enables testing: 2 donors + 1 admin simultaneously in different tabs
 */

// Use sessionStorage for per-tab isolation (enables concurrent testing)
// Change to localStorage if you need cross-tab persistence
const storage = sessionStorage;

// ============================================
// DONOR STORAGE HELPERS
// ============================================

export const getDonorData = () => {
  // Try multi-user key first
  const currentDonorId = storage.getItem("currentDonorId");
  if (currentDonorId) {
    const multiUserData = storage.getItem(`donor_${currentDonorId}`);
    if (multiUserData) {
      try {
        return JSON.parse(multiUserData);
      } catch (err) {
        console.error("Error parsing multi-user donor data:", err);
      }
    }
  }

  // Fallback to legacy keys
  const legacyDonor = storage.getItem("donor");
  if (legacyDonor) {
    try {
      return JSON.parse(legacyDonor);
    } catch (err) {
      console.error("Error parsing legacy donor data:", err);
    }
  }

  const legacyDonorProfile = storage.getItem("donorProfile");
  if (legacyDonorProfile) {
    try {
      return JSON.parse(legacyDonorProfile);
    } catch (err) {
      console.error("Error parsing legacy donorProfile data:", err);
    }
  }

  return null;
};

export const getDonorToken = () => {
  // Try multi-user key first
  const currentDonorId = storage.getItem("currentDonorId");
  if (currentDonorId) {
    const multiUserToken = storage.getItem(`token_${currentDonorId}`);
    if (multiUserToken) {
      return multiUserToken;
    }
  }

  // Fallback to legacy key
  return storage.getItem("token");
};

export const getDonorEmail = () => {
  // Try to get from donor data first (both multi-user and legacy)
  const donorData = getDonorData();
  if (donorData && donorData.email) {
    return donorData.email;
  }

  // Fallback to legacy donorEmail key
  return storage.getItem("donorEmail");
};

export const setDonorData = (donorData) => {
  const currentDonorId = storage.getItem("currentDonorId");
  if (currentDonorId && donorData) {
    storage.setItem(`donor_${currentDonorId}`, JSON.stringify(donorData));
  }
  // Also update legacy key for backward compatibility
  if (donorData) {
    storage.setItem("donor", JSON.stringify(donorData));
  }
};

export const setDonorToken = (token) => {
  const currentDonorId = storage.getItem("currentDonorId");
  if (currentDonorId && token) {
    storage.setItem(`token_${currentDonorId}`, token);
  }
  // Also update legacy key
  if (token) {
    storage.setItem("token", token);
  }
};

// ============================================
// ADMIN STORAGE HELPERS
// ============================================

export const getAdminData = () => {
  // Try multi-user key first
  const currentAdminId = storage.getItem("currentAdminId");
  if (currentAdminId) {
    const multiUserData = storage.getItem(`admin_${currentAdminId}`);
    if (multiUserData) {
      try {
        return JSON.parse(multiUserData);
      } catch (err) {
        console.error("Error parsing multi-user admin data:", err);
      }
    }
  }

  // Fallback to legacy key
  const legacyAdmin = storage.getItem("admin");
  if (legacyAdmin) {
    try {
      return JSON.parse(legacyAdmin);
    } catch (err) {
      console.error("Error parsing legacy admin data:", err);
    }
  }

  return null;
};

export const getAdminToken = () => {
  // Try multi-user key first
  const currentAdminId = storage.getItem("currentAdminId");
  if (currentAdminId) {
    const multiUserToken = storage.getItem(`adminToken_${currentAdminId}`);
    if (multiUserToken) {
      return multiUserToken;
    }
  }

  // Fallback to legacy key
  return storage.getItem("token");
};

export const getAdminEmail = () => {
  // Try to get from admin data first (both multi-user and legacy)
  const adminData = getAdminData();
  if (adminData && adminData.email) {
    return adminData.email;
  }

  // Fallback to legacy adminEmail key
  return storage.getItem("adminEmail");
};

export const setAdminData = (adminData) => {
  const currentAdminId = storage.getItem("currentAdminId");
  if (currentAdminId && adminData) {
    storage.setItem(`admin_${currentAdminId}`, JSON.stringify(adminData));
  }
  // Also update legacy key for backward compatibility
  if (adminData) {
    storage.setItem("admin", JSON.stringify(adminData));
  }
};

export const setAdminToken = (token) => {
  const currentAdminId = storage.getItem("currentAdminId");
  if (currentAdminId && token) {
    storage.setItem(`adminToken_${currentAdminId}`, token);
  }
  // Also update legacy key
  if (token) {
    storage.setItem("token", token);
  }
};

// ============================================
// SUPERADMIN STORAGE HELPERS
// ============================================

export const getSuperAdminData = () => {
  // Try multi-user key first
  const currentSuperAdminId = storage.getItem("currentSuperAdminId");
  if (currentSuperAdminId) {
    const multiUserData = storage.getItem(`superadmin_${currentSuperAdminId}`);
    if (multiUserData) {
      try {
        return JSON.parse(multiUserData);
      } catch (err) {
        console.error("Error parsing multi-user superadmin data:", err);
      }
    }
  }

  // Fallback to legacy key
  const legacySuperAdmin = storage.getItem("superadmin");
  if (legacySuperAdmin) {
    try {
      return JSON.parse(legacySuperAdmin);
    } catch (err) {
      console.error("Error parsing legacy superadmin data:", err);
    }
  }

  // Try admin as fallback (some pages may use this)
  const adminData = getAdminData();
  if (adminData && adminData.role === "SuperAdmin") {
    return adminData;
  }

  return null;
};

export const getSuperAdminToken = () => {
  // Try multi-user key first
  const currentSuperAdminId = storage.getItem("currentSuperAdminId");
  if (currentSuperAdminId) {
    const multiUserToken = storage.getItem(`superadminToken_${currentSuperAdminId}`);
    if (multiUserToken) {
      return multiUserToken;
    }
  }

  // Fallback to legacy key
  return storage.getItem("token");
};

export const getSuperAdminEmail = () => {
  // Try to get from superadmin data first (both multi-user and legacy)
  const superAdminData = getSuperAdminData();
  if (superAdminData && superAdminData.email) {
    return superAdminData.email;
  }

  // Fallback to legacy superadminEmail key
  return storage.getItem("superadminEmail");
};

export const setSuperAdminData = (superAdminData) => {
  const currentSuperAdminId = storage.getItem("currentSuperAdminId");
  if (currentSuperAdminId && superAdminData) {
    storage.setItem(`superadmin_${currentSuperAdminId}`, JSON.stringify(superAdminData));
  }
  // Also update legacy key for backward compatibility
  if (superAdminData) {
    storage.setItem("superadmin", JSON.stringify(superAdminData));
  }
};

export const setSuperAdminToken = (token) => {
  const currentSuperAdminId = storage.getItem("currentSuperAdminId");
  if (currentSuperAdminId && token) {
    storage.setItem(`superadminToken_${currentSuperAdminId}`, token);
  }
  // Also update legacy key
  if (token) {
    storage.setItem("token", token);
  }
};

// ============================================
// GENERIC STORAGE HELPERS
// ============================================

export const getCurrentUserType = () => {
  return storage.getItem("userType") || null;
};

/**
 * Get token for current user (Admin or SuperAdmin)
 * Checks for current user type and returns appropriate token
 * Handles both lowercase and capitalized userType values
 */
export const getCurrentToken = () => {
  const userType = storage.getItem("userType");
  
  if (userType === "SuperAdmin") {
    return getSuperAdminToken();
  } else if (userType === "admin" || userType === "Admin") {
    return getAdminToken();
  }
  
  // Fallback: try to find any available token
  const superAdminToken = getSuperAdminToken();
  if (superAdminToken) return superAdminToken;
  
  return getAdminToken();
};

export const getCurrentUserData = () => {
  const userType = getCurrentUserType();

  if (userType === "donor") {
    return getDonorData();
  } else if (userType === "SuperAdmin") {
    return getSuperAdminData();
  } else if (userType === "admin") {
    return getAdminData();
  }

  return null;
};

export const getCurrentUserToken = () => {
  const userType = getCurrentUserType();

  if (userType === "donor") {
    return getDonorToken();
  } else if (userType === "SuperAdmin") {
    return getSuperAdminToken();
  } else if (userType === "admin") {
    return getAdminToken();
  }

  return null;
};

// ============================================
// LOGOUT / CLEAR STORAGE HELPERS
// ============================================

export const clearDonorStorage = () => {
  const currentDonorId = storage.getItem("currentDonorId");
  
  // Remove multi-user keys
  if (currentDonorId) {
    storage.removeItem(`donor_${currentDonorId}`);
    storage.removeItem(`token_${currentDonorId}`);
  }

  // Remove legacy keys
  storage.removeItem("donor");
  storage.removeItem("donorProfile");
  storage.removeItem("donorEmail");
  storage.removeItem("user");
  storage.removeItem("token");
  storage.removeItem("currentDonorId");
  storage.removeItem("userType");
};

export const clearAdminStorage = () => {
  const currentAdminId = storage.getItem("currentAdminId");
  
  // Remove multi-user keys
  if (currentAdminId) {
    storage.removeItem(`admin_${currentAdminId}`);
    storage.removeItem(`adminToken_${currentAdminId}`);
  }

  // Remove legacy keys
  storage.removeItem("admin");
  storage.removeItem("adminEmail");
  storage.removeItem("token");
  storage.removeItem("currentAdminId");
  storage.removeItem("userType");
};

export const clearSuperAdminStorage = () => {
  const currentSuperAdminId = storage.getItem("currentSuperAdminId");
  
  // Remove multi-user keys
  if (currentSuperAdminId) {
    storage.removeItem(`superadmin_${currentSuperAdminId}`);
    storage.removeItem(`superadminToken_${currentSuperAdminId}`);
  }

  // Remove legacy keys
  storage.removeItem("superadmin");
  storage.removeItem("admin");
  storage.removeItem("superadminEmail");
  storage.removeItem("token");
  storage.removeItem("currentSuperAdminId");
  storage.removeItem("userType");
};

export const getCurrentAdminData = () => {
  // Try SuperAdmin first (has higher privilege)
  const superAdminData = getSuperAdminData();
  if (superAdminData) {
    return superAdminData;
  }

  // Fallback to Admin data
  return getAdminData();
};
