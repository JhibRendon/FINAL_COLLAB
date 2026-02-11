#!/usr/bin/env node
/**
 * Generate self-signed certificates for HTTPS dev server
 * This fixes the Google OAuth protocol mismatch error
 */

import { exec } from 'child_process';
import { mkdirSync, existsSync } from 'fs';
import { dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const certDir = __dirname;

// Ensure .dev-certs directory exists
if (!existsSync(certDir)) {
  mkdirSync(certDir, { recursive: true });
  console.log(`✅ Created ${certDir} directory`);
}

// Generate self-signed certificate valid for 365 days
const command = `openssl req -x509 -newkey rsa:2048 -nodes -out "${certDir}/cert.pem" -keyout "${certDir}/key.pem" -days 365 -subj "/CN=localhost"`;

console.log('🔐 Generating self-signed HTTPS certificates...');
console.log('   This is for development only and will show browser warnings.');
console.log('   Click "Advanced" → "Proceed to localhost" in the browser warning.\n');

exec(command, (error, stdout, stderr) => {
  if (error) {
    console.error('❌ Failed to generate certificates');
    console.error('   Error:', error.message);
    console.error('\n   Make sure OpenSSL is installed:');
    console.error('   - Windows: Download from https://slproweb.com/products/Win32OpenSSL.html');
    console.error('   - Mac: brew install openssl');
    console.error('   - Linux: sudo apt-get install openssl\n');
    process.exit(1);
  }
  
  console.log('✅ HTTPS certificates generated successfully!');
  console.log(`   Cert: ${certDir}/cert.pem`);
  console.log(`   Key: ${certDir}/key.pem`);
  console.log('\n🚀 Now run: npm run dev');
  console.log('   The dev server will start on https://localhost:5173\n');
});
