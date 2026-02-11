/**
 * Google Auth Debugging Utility
 * 
 * This file provides functions to debug Google Auth issues step-by-step
 * Can be called from browser console to test the flow
 */

import axios from "axios";
import API_CONFIG from "../config/apiConfig.js";

// 1. Check if localStorage works
export const checkLocalStorage = () => {
  console.log("\n=== LOCAL STORAGE CHECK ===");
  try {
    localStorage.setItem("__test", "test");
    const value = localStorage.getItem("__test");
    localStorage.removeItem("__test");
    console.log("✅ localStorage works");
    return true;
  } catch (err) {
    console.error("❌ localStorage failed:", err.message);
    return false;
  }
};

// 2. Check if backend is reachable
export const checkBackendConnection = async () => {
  console.log("\n=== BACKEND CONNECTION CHECK ===");
  try {
    const response = await axios.get(`${API_CONFIG.BASE_URL}/api`);
    console.log("✅ Backend is reachable");
    console.log("Response:", response.data);
    return true;
  } catch (err) {
    console.log("ℹ️  Backend /api endpoint not found (expected)");
    // Try a different endpoint
    try {
      const res2 = await axios.post(`${API_CONFIG.AUTH}/google`, {
        token: "test",
        userType: "test"
      });
      console.log("✅ Backend Google auth endpoint exists");
      return true;
    } catch (err2) {
      // Expected - will fail because token is invalid
      if (err2.response) {
        console.log("✅ Backend is reachable (got response, error is expected)");
        console.log("Status:", err2.response.status);
        return true;
      } else {
        console.error("❌ Cannot reach backend");
        console.error("Error:", err2.message);
        return false;
      }
    }
  }
};

// 3. Simulate Google token POST
export const testGoogleAuthRequest = async (fakeToken = "fake-jwt-token") => {
  console.log("\n=== TESTING GOOGLE AUTH REQUEST ===");
  console.log("Sending fake token to backend...");
  
  try {
    const response = await axios.post(`${API_CONFIG.AUTH}/google`, {
      token: fakeToken,
      userType: "admin",
    });
    
    console.log("✅ Request succeeded");
    console.log("Response status:", response.status);
    console.log("Response data:", response.data);
    return response.data;
  } catch (err) {
    console.error("❌ Request failed");
    
    if (err.response) {
      console.error("Status:", err.response.status);
      console.error("Data:", err.response.data);
      console.error("Headers:", err.response.headers);
    } else if (err.request) {
      console.error("Request made but no response received");
      console.error("Request:", err.request);
    } else {
      console.error("Error:", err.message);
    }
    
    return null;
  }
};

// 4. Check what's in localStorage
export const checkAdminStorage = () => {
  console.log("\n=== CHECKING ADMIN STORAGE ===");
  
  const admin = localStorage.getItem("admin");
  const adminProfile = localStorage.getItem("adminProfile");
  const token = localStorage.getItem("token");
  
  console.log("Keys in localStorage:");
  Object.keys(localStorage).forEach(key => {
    const value = localStorage.getItem(key);
    const preview = value.length > 100 ? value.substring(0, 100) + "..." : value;
    console.log(`  - ${key}: ${preview}`);
  });
  
  console.log("\nAdmin data:");
  if (admin) {
    try {
      const parsed = JSON.parse(admin);
      console.log("✅ 'admin' key found and valid JSON");
      console.log("Content:", parsed);
    } catch (err) {
      console.error("❌ 'admin' key is not valid JSON:", err.message);
      console.log("Raw value:", admin);
    }
  } else {
    console.log("❌ 'admin' key not found");
  }
  
  console.log("\nToken:");
  if (token) {
    console.log("✅ 'token' key exists");
    console.log("Length:", token.length);
    console.log("Preview:", token.substring(0, 50) + "...");
  } else {
    console.log("❌ 'token' key not found");
  }
};

// 5. Clear admin data
export const clearAdminData = () => {
  console.log("\n=== CLEARING ADMIN DATA ===");
  localStorage.removeItem("admin");
  localStorage.removeItem("adminProfile");
  localStorage.removeItem("token");
  console.log("✅ Cleared admin, adminProfile, and token keys");
};

// 6. Full diagnostic run
export const runFullDiagnostics = async () => {
  console.log("\n\n╔════════════════════════════════════════════════════╗");
  console.log("║      GOOGLE AUTH DIAGNOSTICS - FULL RUN            ║");
  console.log("╚════════════════════════════════════════════════════╝\n");
  
  const results = {
    localStorage: checkLocalStorage(),
    backend: await checkBackendConnection(),
  };
  
  checkAdminStorage();
  
  console.log("\n═════════════════════════════════════════════════════");
  console.log("SUMMARY:");
  console.log("✓ localStorage:", results.localStorage ? "OK" : "FAILED");
  console.log("✓ Backend:", results.backend ? "OK" : "FAILED");
  console.log("═════════════════════════════════════════════════════\n");
  
  return results;
};


