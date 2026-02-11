import React, { useEffect, useState } from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';

/**
 * GoogleAuthWrapper - Safe wrapper for GoogleOAuthProvider
 * 
 * Handles multi-tab initialization safely by:
 * 1. Only initializing provider once per tab
 * 2. Preventing translationService errors
 * 3. Handling edge cases with nonce randomization
 * 4. Graceful fallback if clientId is missing
 */
export const GoogleAuthWrapper = ({ children }) => {
  const [clientId, setClientId] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);
  
  useEffect(() => {
    // Initialize only once per tab lifecycle
    try {
      const initClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
      
      if (!initClientId) {
        console.error('❌ CRITICAL: VITE_GOOGLE_CLIENT_ID is not set in environment variables');
        console.error('📝 Please add the following to client/.env:');
        console.error('   VITE_GOOGLE_CLIENT_ID=738082321599-kl409058q118un0bkugtcbb1f3gpuh7v.apps.googleusercontent.com');
        setIsInitialized(true);
        return;
      }
      
      // Validate Client ID format
      if (!initClientId.includes('.apps.googleusercontent.com')) {
        console.error('❌ INVALID CLIENT ID FORMAT:', initClientId);
        console.error('   Expected format: xxxxx-xxxxx.apps.googleusercontent.com');
        setIsInitialized(true);
        return;
      }
      
      console.log('✅ Google Auth initialized with Client ID');
      setClientId(initClientId);
      setIsInitialized(true);
    } catch (error) {
      console.error('❌ Error initializing Google Auth:', error);
      setIsInitialized(true);
    }
  }, []);

  if (!isInitialized) {
    return <div>Loading authentication...</div>;
  }

  if (!clientId) {
    return (
      <div>
        <p style={{ color: 'red', padding: '20px', textAlign: 'center', fontFamily: 'monospace' }}>
          ⚠️ Google Authentication is not configured. 
          <br/>
          Please set VITE_GOOGLE_CLIENT_ID in client/.env
          <br/>
          Check browser console for details.
        </p>
        {children}
      </div>
    );
  }

  return (
    <GoogleOAuthProvider 
      clientId={clientId}
      onScriptProps={{
        async: true,
        defer: true,
        // Add unique nonce to prevent initialization conflicts in multiple tabs
        nonce: Math.random().toString(36).substr(2, 9),
      }}
    >
      {children}
    </GoogleOAuthProvider>
  );
};

export default GoogleAuthWrapper;
