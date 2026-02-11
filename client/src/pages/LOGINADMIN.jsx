import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { setAdminData, setAdminToken } from "../utils/storageHelper.js";
import API_CONFIG from "../config/apiConfig.js";

const LOGINADMIN = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!email || !password) {
      alert("Please enter both email and password.");
      return;
    }

    try {
      setLoading(true);
      const response = await axios.post(`${API_CONFIG.AUTH}/manual-auth/login`, {
        email,
        password,
        userType: "admin",
      });

      if (response.data.success) {
        // Save admin data to sessionStorage using helper
        const adminData = response.data.data.admin || { email: email };
        setAdminData(adminData);
        setAdminToken(response.data.data.token);
        sessionStorage.setItem("currentAdminId", adminData._id || adminData.id);
        sessionStorage.setItem("userType", "admin");

        alert("✅ Login successful!");
        navigate("/admin-dashboard");
      } else {
        alert(response.data.message || "Login failed.");
      }
    } catch (error) {
      console.error("❌ Login error:", error);
      alert(error.response?.data?.message || "Server error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-0 m-0 min-h-screen bg-gray-300" id="BODY">
      {/* HEADER */}
      <div className="h-20 w-auto bg-indigo-950 border flex items-center justify-between">
        <div className="p-2 ml-5 flex flex-wrap items-center gap-3">
          <img src="logo_white.png" alt="logo_white" className="h-15 w-15" />
          <h1 className="text-3xl text-white font-bold">SDDMS</h1>
        </div>
      </div>

      {/* CONTENT */}
      <div
        className="relative lg:min-h-screen p-2 flex items-center justify-center lg:w-auto bg-cover bg-center"
        style={{ backgroundImage: "url('/BUKSU.jpg')" }}
      >
        <div className="absolute inset-0 bg-indigo-950/55"></div>
        <div className="relative z-10 bg-white rounded-xl shadow-lg p-8 max-w-md w-full">
          <h2 className="text-2xl font-semibold text-center text-gray-800 mb-4">
            Admin Login
          </h2>

          <form onSubmit={handleLogin}>
            <div className="mb-4">
              <label className="block text-gray-700 text-sm font-bold mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="border rounded w-full py-2 px-3 text-gray-700 focus:outline-none"
              />
            </div>

            <div className="mb-6">
              <label className="block text-gray-700 text-sm font-bold mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="border rounded w-full py-2 px-3 text-gray-700 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="bg-orange-400 hover:bg-orange-500 text-white font-bold py-2 px-4 rounded-xl w-full"
            >
              {loading ? "Logging in..." : "LOGIN"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LOGINADMIN;
