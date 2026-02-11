/**
 * Login Security Utility
 * Manages login attempt tracking, account lockouts, and security checks
 * 
 * Configuration:
 * - MAX_LOGIN_ATTEMPTS: 5 attempts allowed before lockout
 * - LOCKOUT_DURATION: 5 minutes (300,000 milliseconds)
 */

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION = 5 * 60 * 1000; // 5 minutes in milliseconds

/**
 * Check if a user account is locked due to too many failed login attempts
 * @param {Object} user - User document from database
 * @returns {Object} { isLocked: boolean, remainingTime: number (in seconds) }
 */
export function checkIfLocked(user) {
  if (!user.lockoutUntil) {
    return { isLocked: false, remainingTime: 0 };
  }

  const now = new Date();
  const lockoutTime = new Date(user.lockoutUntil);

  // If lockout duration has expired, user is no longer locked
  if (now > lockoutTime) {
    return { isLocked: false, remainingTime: 0 };
  }

  // Calculate remaining lockout time in seconds
  const remainingTime = Math.ceil((lockoutTime - now) / 1000);
  return { isLocked: true, remainingTime };
}

/**
 * Record a failed login attempt for a user
 * Locks the account IMMEDIATELY after MAX_LOGIN_ATTEMPTS is reached
 * @param {Object} user - User document from database
 * @returns {Promise<Object>} Updated user object
 */
export async function recordFailedAttempt(user) {
  user.failedLoginAttempts += 1;
  user.lastFailedLoginAt = new Date();

  // Lock account if max attempts reached
  if (user.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS) {
    user.lockoutUntil = new Date(Date.now() + LOCKOUT_DURATION);
    console.log(`⚠️ ACCOUNT LOCKED: ${user.email} (Attempt ${user.failedLoginAttempts}/${MAX_LOGIN_ATTEMPTS}) - Locked until ${user.lockoutUntil}`);
  } else {
    console.log(`❌ Failed login attempt ${user.failedLoginAttempts}/${MAX_LOGIN_ATTEMPTS} for ${user.email}`);
  }

  await user.save();
  return user;
}

/**
 * Reset login attempts on successful login
 * Clears failed attempt counters and lockout status
 * @param {Object} user - User document from database
 * @returns {Promise<Object>} Updated user object
 */
export async function resetLoginAttempts(user) {
  if (user.failedLoginAttempts > 0 || user.lockoutUntil) {
    user.failedLoginAttempts = 0;
    user.lastFailedLoginAt = null;
    user.lockoutUntil = null;
    await user.save();
    console.log(`✅ Login attempts reset for: ${user.email}`);
  }
  return user;
}

/**
 * Unlock a manually locked account (admin operation)
 * @param {Object} user - User document from database
 * @returns {Promise<Object>} Updated user object
 */
export async function unlockAccount(user) {
  user.failedLoginAttempts = 0;
  user.lastFailedLoginAt = null;
  user.lockoutUntil = null;
  await user.save();
  console.log(`🔓 Account unlocked: ${user.email}`);
  return user;
}

/**
 * Get formatted time remaining until lockout expires
 * @param {number} seconds - Remaining time in seconds
 * @returns {string} Formatted time string
 */
export function formatLockoutTime(seconds) {
  const minutes = Math.ceil(seconds / 60);
  if (minutes === 1) {
    return "1 minute";
  }
  return `${minutes} minutes`;
}

export default {
  MAX_LOGIN_ATTEMPTS,
  LOCKOUT_DURATION,
  checkIfLocked,
  recordFailedAttempt,
  resetLoginAttempts,
  unlockAccount,
  formatLockoutTime,
};
