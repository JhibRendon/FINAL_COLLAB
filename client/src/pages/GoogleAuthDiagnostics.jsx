import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { 
  checkLocalStorage, 
  checkBackendConnection, 
  checkAdminStorage, 
  clearAdminData, 
  runFullDiagnostics 
} from "../../utils/googleAuthDebug";

const GoogleAuthDiagnostics = () => {
  const navigate = useNavigate();
  const [output, setOutput] = useState("");
  
  const addLog = (message) => {
    setOutput(prev => prev + message + "\n");
  };
  
  const handleRunDiagnostics = async () => {
    setOutput("Running diagnostics...\n");
    console.clear();
    console.log("Starting Google Auth Diagnostics...");
    
    // Run all checks
    const checkLS = checkLocalStorage();
    addLog(`localStorage: ${checkLS ? "✅ OK" : "❌ FAILED"}`);
    
    const checkBackend = await checkBackendConnection();
    addLog(`Backend Connection: ${checkBackend ? "✅ OK" : "❌ FAILED"}`);
    
    checkAdminStorage();
    addLog("✅ Admin Storage check complete - see console");
    
    addLog("\n✅ Full diagnostic complete! Check console for details.");
  };
  
  const handleClearStorage = () => {
    clearAdminData();
    setOutput("✅ Admin data cleared from localStorage");
  };
  
  const handleTestRequest = async () => {
    setOutput("Testing Google Auth request with fake token...\n");
    const result = await runFullDiagnostics();
    if (result) {
      setOutput(prev => prev + "✅ Request succeeded\n" + JSON.stringify(result, null, 2));
    } else {
      setOutput(prev => prev + "❌ Request failed - check console for details");
    }
  };
  
  return (
    <div style={{ padding: "20px", fontFamily: "monospace" }}>
      <h1>🔍 Google Auth Diagnostics</h1>
      
      <div style={{ marginBottom: "20px" }}>
        <button 
          onClick={handleRunDiagnostics}
          style={{
            padding: "10px 20px",
            marginRight: "10px",
            backgroundColor: "#4CAF50",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer"
          }}
        >
          Run Full Diagnostics
        </button>
        
        <button 
          onClick={handleTestRequest}
          style={{
            padding: "10px 20px",
            marginRight: "10px",
            backgroundColor: "#2196F3",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer"
          }}
        >
          Test Google Auth Request
        </button>
        
        <button 
          onClick={handleClearStorage}
          style={{
            padding: "10px 20px",
            marginRight: "10px",
            backgroundColor: "#f44336",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer"
          }}
        >
          Clear Admin Storage
        </button>
        
        <button 
          onClick={() => navigate("/login-admin")}
          style={{
            padding: "10px 20px",
            backgroundColor: "#FF9800",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer"
          }}
        >
          Back to Admin Login
        </button>
      </div>
      
      <div style={{
        backgroundColor: "#f5f5f5",
        padding: "15px",
        borderRadius: "4px",
        minHeight: "200px",
        maxHeight: "400px",
        overflow: "auto",
        whiteSpace: "pre-wrap",
        wordWrap: "break-word",
        fontSize: "12px",
        border: "1px solid #ddd"
      }}>
        {output || "Click a button to run diagnostics..."}
      </div>
      
      <p style={{ marginTop: "20px", fontSize: "12px", color: "#666" }}>
        💡 Tip: Open DevTools (F12) and go to Console to see detailed logs for each test.
      </p>
    </div>
  );
};

export default GoogleAuthDiagnostics;
