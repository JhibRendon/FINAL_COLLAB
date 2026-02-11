import mongoose from "mongoose";
import { PERMISSIONS } from "./Admin.js";

const superAdminSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    default: "SuperAdmin",
    enum: ["SuperAdmin"],
  },
  // SuperAdmin has all permissions by default
  permissions: {
    type: [String],
    default: () => Object.values(PERMISSIONS), // All 18 permissions
  },
  // Access level is always 100 for SuperAdmin
  accessLevel: {
    type: Number,
    default: 100,
    immutable: true,
  },
  // Tier level is always 4 for SuperAdmin
  tierLevel: {
    type: Number,
    default: 4,
    immutable: true,
  },
  profileImage: {
    type: String,
    default: null,
  },
  contactNumber: {
    type: String,
    default: "",
  },
  address: {
    type: String,
    default: "",
  },
  city: {
    type: String,
    default: "",
  },
  zipCode: {
    type: String,
    default: "",
  },
  department: {
    type: String,
    default: "System Administration",
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  lastLogin: {
    type: Date,
    default: null,
  },
  // 👇 Login security - failed attempt tracking
  failedLoginAttempts: {
    type: Number,
    default: 0,
  },
  lastFailedLoginAt: {
    type: Date,
    default: null,
  },
  lockoutUntil: {
    type: Date,
    default: null, // null = not locked
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Update the updatedAt timestamp before saving
superAdminSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

export default mongoose.model("SuperAdmin", superAdminSchema);
