import { useNavigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { Heart, Gift, Coins, LogOut, Search, Download, Settings } from "lucide-react";
import Swal from "sweetalert2";
import { getAllDonations } from "../api/donorApi";
import NotificationBell from "../components/NotificationBell.jsx";
import { getDonorData, getDonorEmail, clearDonorStorage } from "../utils/storageHelper.js";

const Mydonation = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [user, setUser] = useState(null);
  const [displayLimit, setDisplayLimit] = useState(5);

  // Function to load user data from localStorage (matches DonorDashboard.jsx logic)
  const loadUserFromStorage = () => {
    const data = getDonorData();
    if (data) {
      const firstName = data.name ? data.name.split(" ")[0] : "Donor";
      console.log("📱 Loading donor from storage:", firstName);
      setUser({ 
        ...data,
        firstName,
        name: data.name || "Donor",
        email: data.email || "",
        avatar: data.avatar || data.profileImage || "",
        contactNumber: data.contactNumber || "",
        address: data.address || ""
      });
    } else {
      console.warn("⚠️ No donor data found in localStorage");
    }
  };

  useEffect(() => {
    loadUserFromStorage();

    // Listen for storage changes from other pages
    const handleStorageChange = (e) => {
      if (e.key === "donor" || e.key === "donorProfile" || e.key === "user") {
        console.log("🔄 Storage changed, reloading user data...");
        loadUserFromStorage();
      }
    };

    // Listen for page visibility changes (when user returns to tab)
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        console.log("📱 Page became visible, checking for updates...");
        loadUserFromStorage();
      }
    };

    // Listen for custom donor data updated event
    const handleDonorDataUpdated = (event) => {
      console.log("🔔 Donor data updated event received:", event.detail);
      loadUserFromStorage();
    };

    window.addEventListener("storage", handleStorageChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("donorDataUpdated", handleDonorDataUpdated);
    
    return () => {
      window.removeEventListener("storage", handleStorageChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("donorDataUpdated", handleDonorDataUpdated);
    };
  }, []);

  useEffect(() => {
    const fetchDonations = async () => {
      try {
        setLoading(true);
        
        // Get donor email using the storage helper (handles multi-user support)
        let donorEmail = getDonorEmail();
        
        if (!donorEmail) {
          console.warn("Donor email not found. Please login again.");
          setLoading(false);
          return;
        }

        const data = await getAllDonations(donorEmail);
        setDonations(data || []);
      } catch (error) {
        console.error("Failed to fetch donations:", error);
        setDonations([]);
      } finally {
        setLoading(false);
      }
    };

    // Wait for user to be loaded, then fetch
    const timer = setTimeout(() => {
      fetchDonations();
    }, 100);

    return () => clearTimeout(timer);
  }, [user]);

  const handleDashboard = () => navigate("/donor-dashboard");
  const handleExplore = () => navigate("/donation-camp");
  const handleDonateAgain = () => navigate("/donation-camp");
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
        clearDonorStorage();
        navigate("/donor-login");
      }
    });
  };

  const isActive = (path) => location.pathname === path;

  // Filter donations based on search query
  const filteredDonations = donations.filter((donation) => {
    const campaignName = donation.driveId?.title || donation.driveName || "";
    const searchLower = searchQuery.toLowerCase();
    return campaignName.toLowerCase().includes(searchLower);
  });

  // Limit donations display
  const displayedDonations = filteredDonations.slice(0, displayLimit);
  const hasMoreDonations = filteredDonations.length > displayLimit;

// Professional Formal Donation Receipt Generator
const generateReceipt = async (donation) => {
  try {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    const contentWidth = pageWidth - (margin * 2);

    // Colors
    const darkBlue = [30, 58, 138];
    const orange = [249, 115, 22];
    const gray = [80, 80, 80];
    const lightGray = [245, 245, 245];

    // Helper functions
    const addLine = (y) => {
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.5);
      doc.line(margin, y, pageWidth - margin, y);
    };

    const addText = (text, x, y, fontSize = 10, isBold = false, color = gray, align = "left") => {
      doc.setFontSize(fontSize);
      doc.setFont("helvetica", isBold ? "bold" : "normal");
      doc.setTextColor(color[0], color[1], color[2]);
      doc.text(String(text), x, y, { align: align });
    };

    const formatCurrency = (amount) => {
      return `P ${Number(amount || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
    };

    let yPos = margin;

    // ========== HEADER ==========
    doc.setFillColor(darkBlue[0], darkBlue[1], darkBlue[2]);
    doc.rect(0, 0, pageWidth, 22, "F");

    // Title
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(255, 255, 255);
    doc.text("OFFICIAL DONATION RECEIPT", pageWidth / 2, 12, { align: "center" });

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text("Student Donation Drive Management System", pageWidth / 2, 18, { align: "center" });

    // Orange accent line
    doc.setFillColor(orange[0], orange[1], orange[2]);
    doc.rect(0, 22, pageWidth, 2, "F");

    yPos = 28;

    // ========== RECEIPT INFO (Top Right) ==========
    const receiptNo = (donation._id || Date.now()).toString().slice(-8).toUpperCase();
    const dateStr = new Date(donation.createdAt || new Date()).toLocaleDateString("en-PH");
    
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(darkBlue[0], darkBlue[1], darkBlue[2]);
    doc.text("RECEIPT NO:", pageWidth - margin - 60, yPos);
    
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(orange[0], orange[1], orange[2]);
    doc.text(receiptNo, pageWidth - margin - 60, yPos + 6);
    
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(gray[0], gray[1], gray[2]);
    doc.text(`Date: ${dateStr}`, pageWidth - margin - 60, yPos + 12);

    yPos = 35;
    addLine(yPos);
    yPos += 5;

    // ========== DONOR INFORMATION ==========
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(darkBlue[0], darkBlue[1], darkBlue[2]);
    doc.text("DONOR INFORMATION", margin, yPos);
    yPos += 7;

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(gray[0], gray[1], gray[2]);
    doc.text(`Name: ${donation.donor?.name || "—"}`, margin + 5, yPos);
    yPos += 6;
    doc.text(`Email: ${donation.donor?.email || "—"}`, margin + 5, yPos);
    yPos += 6;
    doc.text(`Contact: ${donation.donor?.contactNumber || "—"}`, margin + 5, yPos);
    yPos += 8;

    // ========== CAMPAIGN INFORMATION ==========
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(darkBlue[0], darkBlue[1], darkBlue[2]);
    doc.text("CAMPAIGN INFORMATION", margin, yPos);
    yPos += 7;

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(gray[0], gray[1], gray[2]);
    doc.text(`Campaign: ${(donation.driveId?.title || "—").substring(0, 40)}`, margin + 5, yPos);
    yPos += 6;
    doc.text(`Category: ${donation.driveId?.category || "—"}`, margin + 5, yPos);
    yPos += 8;

    // ========== DONATION DETAILS TABLE ==========
    yPos += 3;
    doc.setFillColor(darkBlue[0], darkBlue[1], darkBlue[2]);
    doc.rect(margin, yPos, contentWidth, 8, "F");

    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(255, 255, 255);
    doc.text("Description", margin + 3, yPos + 5.5);
    doc.text("Type", margin + 70, yPos + 5.5);
    doc.text("Quantity", margin + 95, yPos + 5.5);
    doc.text("Unit Price", margin + 125, yPos + 5.5);
    doc.text("Amount", pageWidth - margin - 25, yPos + 5.5, { align: "right" });

    yPos += 10;

    // Table rows
    const donationType = donation.type || "Cash";
    const description = donationType.toLowerCase() === "goods" 
      ? (donation.goodsDescription || "Goods Donation")
      : "Cash Donation";
    const quantity = donation.quantity || 1;
    const unitPrice = donation.cashAmount || 0;
    const amount = donation.cashAmount || 0;

    // Row background
    doc.setFillColor(lightGray[0], lightGray[1], lightGray[2]);
    doc.rect(margin, yPos - 2, contentWidth, 7, "F");

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(gray[0], gray[1], gray[2]);
    doc.text(description.substring(0, 30), margin + 3, yPos + 1.5);
    doc.text(donationType, margin + 70, yPos + 1.5);
    doc.text(String(quantity), margin + 95, yPos + 1.5);
    doc.text(formatCurrency(unitPrice), margin + 125, yPos + 1.5);
    
    doc.setFont("helvetica", "bold");
    doc.setTextColor(orange[0], orange[1], orange[2]);
    doc.text(formatCurrency(amount), pageWidth - margin - 3, yPos + 1.5, { align: "right" });

    yPos += 10;

    // ========== TOTAL SECTION ==========
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.5);
    doc.line(margin + 70, yPos, pageWidth - margin, yPos);

    yPos += 6;
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(darkBlue[0], darkBlue[1], darkBlue[2]);
    doc.text("TOTAL AMOUNT:", margin + 70, yPos);

    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(orange[0], orange[1], orange[2]);
    doc.text(formatCurrency(amount), pageWidth - margin - 3, yPos, { align: "right" });

    yPos += 12;

    // ========== NOTES SECTION ==========
    doc.setFontSize(8);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(120, 120, 120);
    doc.text("Donation Type: " + donationType, margin, yPos);
    yPos += 5;
    doc.text("Status: Complete", margin, yPos);

    yPos += 10;

    // ========== SIGNATURE SECTION ==========
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(gray[0], gray[1], gray[2]);
    doc.text("For Administrative Use:", margin, yPos);

    yPos += 12;
    doc.setDrawColor(100, 100, 100);
    doc.setLineWidth(0.7);
    doc.line(margin, yPos, margin + 50, yPos);
    doc.setFontSize(7);
    doc.text("Authorized Officer", margin + 3, yPos + 3);

    // ========== FOOTER ==========
    yPos = pageHeight - 15;
    addLine(yPos);
    yPos += 5;

    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    doc.text("This receipt is system-generated and is valid proof of donation.", pageWidth / 2, yPos, { align: "center" });
    yPos += 4;
    doc.text("For more information, visit the Student Donation Drive System portal.", pageWidth / 2, yPos, { align: "center" });
    yPos += 4;
    doc.text("Bukidnon State University • Donation Management Office", pageWidth / 2, yPos, { align: "center" });

    // Save
    const safeTitle = (donation.driveId?.title || "Donation").replace(/[^a-z0-9]/gi, "_").substring(0, 30);
    const fileName = `Donation_Receipt_${safeTitle}_${receiptNo}.pdf`;
    doc.save(fileName);
    console.log("✅ Formal receipt generated:", fileName);

  } catch (err) {
    console.error("❌ Error generating receipt PDF:", err);

    alert("❌ Failed to generate receipt. See console for details.");
  }
};

  // Get status badge color
  const getStatusBadge = (status, donation) => {
    // Check if campaign is complete (currentAmount >= goalAmount)
    const isCampaignComplete = donation?.driveId?.goalAmount && 
                                donation?.driveId?.currentAmount >= donation?.driveId?.goalAmount;
    
    // Determine actual status
    let actualStatus = status || "Pending";
    if (isCampaignComplete || actualStatus.toLowerCase() === "complete" || actualStatus.toLowerCase() === "completed") {
      actualStatus = "Complete";
    } else {
      actualStatus = "Pending";
    }
    
    // Return appropriate styling
    if (actualStatus === "Complete") {
      return { 
        className: "bg-green-100 text-green-700 border border-green-300",
        text: "Complete"
      };
    } else {
      return { 
        className: "bg-yellow-100 text-yellow-700 border border-yellow-300",
        text: "Pending"
      };
    }
  };

  // Calculate total donations
  const totalDonations = donations.length;
  const totalAmount = donations.reduce((sum, d) => sum + (Number(d.cashAmount) || 0), 0);

  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-800">
      {/* SIDEBAR */}
      <aside className="w-60 bg-indigo-950 text-white flex flex-col py-6 fixed left-0 top-0 h-screen">
        <div className="flex flex-col items-center flex-1">
          <div className="text-center mb-6">
            <img src="/logo_white.png" alt="Logo" className="w-14 mx-auto mb-2" />
            <h1 className="text-sm font-medium leading-tight text-center">
              Student Donation Drive <br /> Management System
            </h1>
          </div>

          <div className="flex items-center justify-center bg-indigo-900 rounded-full px-3 py-2 mb-5 w-44">
            {user?.avatar ? (
              <img 
                src={user.avatar} 
                alt="Profile" 
                className="w-8 h-8 rounded-full mr-2 flex-shrink-0 object-cover border-2 border-white"
              />
            ) : (
              <div className="w-8 h-8 bg-white rounded-full mr-2 flex-shrink-0"></div>
            )}
            <span className="font-semibold text-sm text-center truncate justify-center">
              {user?.firstName || "Donor"}
            </span>
          </div>

          <h2 className="text-lg font-bold mb-3 tracking-wide text-center">DONOR</h2>
          <hr className="border-white/30 w-3/4 mb-5 mx-auto" />

          <nav className="w-full flex flex-col items-center space-y-1 flex-1">
            <SidebarBtn
              icon={<Heart className="w-4 h-4" />}
              text="Dashboard"
              onClick={handleDashboard}
              active={isActive("/donor-dashboard")}
            />
            <SidebarBtn
              icon={<Gift className="w-4 h-4" />}
              text="Explore Donations"
              onClick={handleExplore}
              active={isActive("/donation-camp")}
            />
            <SidebarBtn
              icon={<Coins className="w-4 h-4" />}
              text="My Donations"
              onClick={() => {}}
              active={isActive("/my-donations")}
            />
            <SidebarBtn
              icon={<Settings className="w-4 h-4" />}
              text="Settings"
              onClick={() => navigate("/donor-settings")}
              active={isActive("/donor-settings")}
            />
          </nav>
        </div>

        {/* Logout - Fixed at bottom */}
  <div className="border-t border-indigo-900 pt-4 px-4">
    <button
      onClick={handleLogout}
      className="w-full text-left px-4 py-3 rounded-lg hover:bg-indigo-900 transition flex items-center gap-3 text-red-400 hover:text-red-300"
    >
      <LogOut className="w-5 h-5" />
      <span>Logout</span>
    </button>
  </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-6 ml-60">
        {/* PROFESSIONAL HEADER */}
        <header className="flex justify-between items-start border-b-2 border-indigo-950 pb-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-indigo-950 mb-1">My Donations</h1>
            <p className="text-gray-600 font-medium">
              Track and manage <span className="text-indigo-950 font-semibold">{user?.firstName || "Donor"}'s</span> donation history
            </p>
          </div>
          <NotificationBell />
        </header>

        {/* SEARCH AND ACTION BAR */}
        <div className="flex justify-between items-center gap-4 mb-6 bg-white p-4 rounded-lg shadow-sm">
          <div className="flex items-center bg-gray-50 border border-gray-300 rounded-lg px-4 py-2.5 flex-1 max-w-md">
            <Search className="w-5 h-5 text-gray-400 mr-3" />
            <input
              type="text"
              placeholder="Search campaigns or keywords..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent flex-1 outline-none text-sm text-gray-700 placeholder-gray-400"
            />
          </div>
          <button
            onClick={handleDonateAgain}
            className="bg-indigo-950 hover:bg-indigo-900 text-white font-semibold px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2"
          >
            <Gift className="w-4 h-4" />
            Donate Again
          </button>
        </div>

        {/* ALL DONATIONS SECTION */}
        <section className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
          <div className="p-5 border-b border-gray-200 flex justify-between items-center bg-indigo-50">
            <h2 className="text-xl font-bold text-indigo-950">All Past Donations</h2>
            <span className="bg-indigo-100 text-indigo-900 text-xs font-bold px-4 py-1.5 rounded-full border border-indigo-200">
              {totalDonations} Total
            </span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-gray-500 font-medium">Loading donations...</div>
          ) : filteredDonations.length === 0 ? (
            <div className="p-8 text-center text-gray-400">
              {searchQuery ? "No donations found matching your search." : "No donations found."}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-indigo-50 border-b-2 border-indigo-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-indigo-950 uppercase tracking-wider">
                      Campaign Name
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-indigo-950 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-indigo-950 uppercase tracking-wider">
                      Amount / Item
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-indigo-950 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-indigo-950 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-indigo-950 uppercase tracking-wider">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {displayedDonations.map((donation) => {
                    const formattedDate = donation.createdAt
                      ? new Date(donation.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: '2-digit',
                          day: '2-digit'
                        })
                      : donation.date
                      ? new Date(donation.date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: '2-digit',
                          day: '2-digit'
                        })
                      : "—";

                    const campaignTitle = donation.driveId?.title || donation.driveName || "Campaign";
                    const donationType = donation.type || "—";
                    
                    const displayAmount = donationType.toLowerCase() === "goods" || donationType.toLowerCase() === "both"
                      ? donation.goodsDescription || "Goods"
                      : donation.cashAmount
                      ? `P ${Number(donation.cashAmount).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`
                      : "—";

                    const status = donation.status || "Pending";
                    const statusBadge = getStatusBadge(status, donation);
                    const isComplete = statusBadge.text === "Complete";

                    // Type badge colors
                    const typeColor = donationType.toLowerCase() === "cash" 
                      ? "bg-blue-100 text-blue-800 border-blue-300"
                      : donationType.toLowerCase() === "goods"
                      ? "bg-green-100 text-green-800 border-green-300"
                      : "bg-purple-100 text-purple-800 border-purple-300";

                    return (
                      <tr key={donation._id} className="hover:bg-indigo-50 transition-colors duration-150">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-semibold text-gray-900">{campaignTitle}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${typeColor}`}>
                            {donationType}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-bold text-indigo-950">{displayAmount}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-600 font-medium">{formattedDate}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`px-3 py-1.5 rounded-full text-xs font-bold border ${statusBadge.className}`}
                          >
                            {statusBadge.text}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <button
                            onClick={() => {
                              console.log("📥 Download button clicked for donation:", donation._id);
                              console.log("Button enabled:", isComplete);
                              generateReceipt(donation);
                            }}
                            disabled={!isComplete}
                            className={`p-2.5 rounded-lg transition-all duration-200 shadow-sm hover:shadow-md ${
                              isComplete
                                ? "bg-indigo-950 hover:bg-indigo-900 text-white cursor-pointer"
                                : "bg-gray-300 text-gray-500 cursor-not-allowed opacity-50"
                            }`}
                            title={isComplete ? "Download Receipt" : "Receipt available when donation is complete"}
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* VIEW MORE BUTTON */}
          {hasMoreDonations && (
            <div className="p-6 border-t border-gray-200 flex justify-center">
              <button
                onClick={() => setDisplayLimit(displayLimit + 5)}
                className="bg-indigo-950 hover:bg-indigo-900 text-white font-semibold px-8 py-3 rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
              >
                View More Donations ({displayLimit} of {filteredDonations.length})
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

// Sidebar Button Component
const SidebarBtn = ({ icon, text, onClick, active }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-4 py-2 rounded-md w-48 font-medium text-sm transition ${
      active ? "bg-gray-700" : "hover:bg-gray-700/60"
    }`}
  >
    {icon}
    <span>{text}</span>
  </button>
);

export default Mydonation;
