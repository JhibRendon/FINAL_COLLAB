import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import session from "express-session";

// Routes
import donorRoutes from "./route/donorRoute.js";
import adminRoutes from "./route/adminRoute.js";
import googleAuthRoute from "./route/googleAuthRoute.js";
import manualAuthRoute from "./route/ManualAuthRoute.js";


// Load environment variables
dotenv.config();

// Initialize express app
const app = express();

// ✅ CORS setup (allow frontend access)
app.use(
  cors({
    origin: "http://localhost:5173", // your frontend URL
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);

// ✅ Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ Session middleware (must come before passport)
app.use(
  session({
    secret: process.env.SESSION_SECRET || "secretkey",
    resave: false,
    saveUninitialized: false,
  })
);

// ✅ Passport initialization
// app.use(passport.initialize());
// app.use(passport.session());

// ✅ Debug log for incoming requests (optional but helpful)
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

// ✅ API Routes
app.use("/api/donor", donorRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/auth", googleAuthRoute);
app.use("/api/manual-auth", manualAuthRoute);

// ✅ Test route
app.get("/", (req, res) => {
  res.send("✅ Backend is running on port 5000!");
});

// ✅ MongoDB Connection
const MONGODB_URL = process.env.MONGODB_URL || "mongodb://127.0.0.1:27017/SDDMS_FINAL";
// const MONGODB_URL = process.env.MONGODB_URL || "mmongodb+srv://SDDMS:arayko@sddms.xn2sjxp.mongodb.net/?appName=SDDMS";

mongoose
  .connect(MONGODB_URL)
  .then(() => console.log("✅ MongoDB connected successfully"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

// ✅ Start the Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
