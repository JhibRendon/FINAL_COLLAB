import axios from "axios";
import API_CONFIG from "../config/apiConfig.js";

/**
 * NotificationManager Class
 * Manages notifications with defensive programming and backend synchronization
 *
 * Features:
 * - localStorage fallback for offline support
 * - Backend API integration for persistence
 * - All operations validated with Array.isArray() checks
 * - Optional chaining and nullish coalescing for safety
 * - Comprehensive error logging with [NotificationManager] prefix
 * - Listener pattern for reactive updates
 *
 * Note: NotificationBell.jsx now calls backend endpoints directly
 * This utility maintains localStorage for fallback/offline support
 */
class NotificationManager {
  constructor() {
    this.notifications = this.loadNotifications();
    this.listeners = [];
  }

  /**
   * Load notifications from localStorage
   */
  loadNotifications() {
    try {
      const stored = localStorage.getItem("donorNotifications");

      // If no stored data, return empty array
      if (!stored) {
        console.log("[NotificationManager] No stored notifications found in localStorage");
        return [];
      }

      const parsed = JSON.parse(stored);

      // Validate that parsed data is an array
      if (!Array.isArray(parsed)) {
        console.error(
          "[NotificationManager] Stored donorNotifications is not an array:",
          typeof parsed,
          parsed
        );
        return [];
      }

      // Filter out null/undefined items
      const validNotifications = parsed.filter((n) => n != null && typeof n === "object");
      console.log(
        `[NotificationManager] Loaded ${validNotifications.length} notifications from localStorage`
      );

      return validNotifications;
    } catch (err) {
      console.error("[NotificationManager] Error loading notifications from localStorage:", err);
      return [];
    }
  }

  /**
   * Save notifications to localStorage
   */
  saveNotifications() {
    try {
      // Defensive check: ensure notifications is an array
      if (!Array.isArray(this.notifications)) {
        console.error(
          "[NotificationManager] notifications is not an array, resetting:",
          this.notifications
        );
        this.notifications = [];
      }

      // Filter out null/undefined items before saving
      const validNotifications = this.notifications.filter((n) => n != null && typeof n === "object");

      localStorage.setItem("donorNotifications", JSON.stringify(validNotifications));
      console.log(`[NotificationManager] Saved ${validNotifications.length} notifications to localStorage`);
      this.notifyListeners();
    } catch (err) {
      console.error("[NotificationManager] Error saving notifications to localStorage:", err);
    }
  }

  /**
   * Add a new notification
   */
  addNotification(type, title, message, action = null) {
    try {
      // Defensive check: ensure notifications is an array
      if (!Array.isArray(this.notifications)) {
        console.warn("[NotificationManager] notifications is not an array, resetting");
        this.notifications = [];
      }

      const notification = {
        id: Date.now() + Math.random(),
        type: type ?? "info",
        title: title ?? "",
        message: message ?? "No message",
        action: action ?? null,
        timestamp: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        read: false,
        isRead: false,
      };

      // Add to beginning (most recent first)
      this.notifications.unshift(notification);

      // Keep only last 50 notifications
      if (this.notifications.length > 50) {
        this.notifications = this.notifications.slice(0, 50);
        console.log("[NotificationManager] Trimmed notifications to last 50");
      }

      this.saveNotifications();
      console.log("[NotificationManager] Added notification:", notification.id);

      return notification;
    } catch (err) {
      console.error("[NotificationManager] Error adding notification:", err);
      return null;
    }
  }

  /**
   * Mark a notification as read (localStorage only)
   * NotificationBell.jsx calls backend endpoint directly for persistence
   */
  markAsRead(id) {
    if (!id) {
      console.warn("[NotificationManager] markAsRead called with missing id");
      return false;
    }

    try {
      // Defensive check: ensure notifications is an array
      if (!Array.isArray(this.notifications)) {
        console.error("[NotificationManager] notifications is not an array, cannot mark as read");
        this.notifications = [];
        return false;
      }

      const notification = this.notifications.find((n) => {
        const notifId = n?._id ?? n?.id ?? null;
        return notifId === id;
      });

      if (!notification) {
        console.warn("[NotificationManager] Notification not found with id:", id);
        return false;
      }

      notification.read = true;
      notification.isRead = true;
      this.saveNotifications();
      console.log("[NotificationManager] Marked as read:", id);

      return true;
    } catch (err) {
      console.error("[NotificationManager] Error marking as read:", err);
      return false;
    }
  }

  /**
   * Mark all notifications as read
   */
  markAllAsRead() {
    try {
      // Defensive check: ensure notifications is an array
      if (!Array.isArray(this.notifications)) {
        console.error("[NotificationManager] notifications is not an array, cannot mark all as read");
        this.notifications = [];
        return false;
      }

      const unreadCount = this.notifications.filter((n) => !(n?.isRead ?? n?.read)).length;

      this.notifications.forEach((n) => {
        if (n != null && typeof n === "object") {
          n.read = true;
          n.isRead = true;
        }
      });

      this.saveNotifications();
      console.log(`[NotificationManager] Marked ${unreadCount} notifications as read`);

      return true;
    } catch (err) {
      console.error("[NotificationManager] Error marking all as read:", err);
      return false;
    }
  }

  /**
   * Delete a notification (localStorage only)
   * NotificationBell.jsx calls backend endpoint directly for persistence
   */
  deleteNotification(id) {
    if (!id) {
      console.warn("[NotificationManager] deleteNotification called with missing id");
      return false;
    }

    try {
      // Defensive check: ensure notifications is an array
      if (!Array.isArray(this.notifications)) {
        console.error("[NotificationManager] notifications is not an array, cannot delete");
        this.notifications = [];
        return false;
      }

      const originalLength = this.notifications.length;

      // Filter out the notification by ID (supports both _id and id fields)
      this.notifications = this.notifications.filter((n) => {
        const notifId = n?._id ?? n?.id ?? null;
        return notifId !== id;
      });

      const deleted = originalLength > this.notifications.length;

      if (deleted) {
        this.saveNotifications();
        console.log("[NotificationManager] Deleted notification:", id);
      } else {
        console.warn("[NotificationManager] Notification not found with id:", id);
      }

      return deleted;
    } catch (err) {
      console.error("[NotificationManager] Error deleting notification:", err);
      return false;
    }
  }

  /**
   * Clear all notifications
   */
  clearAll() {
    try {
      console.log(`[NotificationManager] Clearing ${this.notifications.length} notifications`);
      this.notifications = [];
      this.saveNotifications();
      return true;
    } catch (err) {
      console.error("[NotificationManager] Error clearing all notifications:", err);
      return false;
    }
  }

  /**
   * Get unread notification count
   */
  getUnreadCount() {
    if (!Array.isArray(this.notifications)) {
      console.warn("[NotificationManager] getUnreadCount: notifications is not an array");
      return 0;
    }

    const unreadCount = this.notifications.filter((n) => {
      // Check both isRead and read field names for compatibility
      const isRead = n?.isRead ?? n?.read ?? false;
      return !isRead && n != null;
    }).length;

    return unreadCount;
  }

  /**
   * Get notifications with optional limit
   */
  getNotifications(limit = null) {
    if (!Array.isArray(this.notifications)) {
      console.warn("[NotificationManager] getNotifications: notifications is not an array");
      return [];
    }

    // Filter out null/undefined items
    const validNotifications = this.notifications.filter((n) => n != null && typeof n === "object");

    // Return limited or all notifications
    if (limit && limit > 0) {
      return validNotifications.slice(0, limit);
    }

    return validNotifications;
  }

  /**
   * Subscribe to notification changes
   */
  subscribe(listener) {
    if (typeof listener !== "function") {
      console.warn("[NotificationManager] subscribe: listener is not a function");
      return () => {};
    }

    this.listeners.push(listener);
    console.log(`[NotificationManager] Added listener, total listeners: ${this.listeners.length}`);

    // Return unsubscribe function
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
      console.log(`[NotificationManager] Removed listener, total listeners: ${this.listeners.length}`);
    };
  }

  /**
   * Notify all listeners of changes
   */
  notifyListeners() {
    if (!Array.isArray(this.listeners)) {
      console.error("[NotificationManager] listeners is not an array");
      this.listeners = [];
      return;
    }

    console.log(`[NotificationManager] Notifying ${this.listeners.length} listeners`);

    this.listeners.forEach((listener) => {
      try {
        if (typeof listener === "function") {
          listener(this.getNotifications());
        }
      } catch (err) {
        console.error("[NotificationManager] Error notifying listener:", err);
      }
    });
  }

  /**
   * Get notifications from backend for sync
   * (Used for syncing localStorage with backend state)
   */
  async syncWithBackend(donorId) {
    if (!donorId) {
      console.warn("[NotificationManager] syncWithBackend: Missing donorId");
      return false;
    }

    try {
      console.log("[NotificationManager] Syncing with backend for donorId:", donorId);

      const res = await axios.get(`${API_CONFIG.NOTIFICATIONS}/${donorId}`);

      if (!Array.isArray(res.data)) {
        console.error("[NotificationManager] Backend did not return array:", res.data);
        return false;
      }

      // Update local state with backend data
      this.notifications = res.data.filter((n) => n != null && typeof n === "object");
      this.saveNotifications();

      console.log(`[NotificationManager] Synced ${this.notifications.length} notifications from backend`);
      return true;
    } catch (err) {
      console.error("[NotificationManager] Error syncing with backend:", err.message);
      return false;
    }
  }
}

/**
 * Create singleton instance
 */
const notificationManager = new NotificationManager();

/**
 * Helper functions for common notification types
 * With error handling for safe execution
 */
export const notify = {
  success: (title, message, action = null) => {
    try {
      console.log("[notify.success] Creating success notification:", title);
      return notificationManager.addNotification("success", title, message, action);
    } catch (err) {
      console.error("[notify.success] Error:", err.message);
      // Fail gracefully - still log the message
      console.log("✅", title, "-", message);
    }
  },

  info: (title, message, action = null) => {
    try {
      console.log("[notify.info] Creating info notification:", title);
      return notificationManager.addNotification("info", title, message, action);
    } catch (err) {
      console.error("[notify.info] Error:", err.message);
      console.log("ℹ️", title, "-", message);
    }
  },

  warning: (title, message, action = null) => {
    try {
      console.log("[notify.warning] Creating warning notification:", title);
      return notificationManager.addNotification("warning", title, message, action);
    } catch (err) {
      console.error("[notify.warning] Error:", err.message);
      console.log("⚠️", title, "-", message);
    }
  },

  error: (title, message, action = null) => {
    try {
      console.log("[notify.error] Creating error notification:", title);
      return notificationManager.addNotification("error", title, message, action);
    } catch (err) {
      console.error("[notify.error] Error:", err.message);
      console.log("❌", title, "-", message);
    }
  },
};

export default notificationManager;

