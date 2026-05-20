import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import axios from "axios";

import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import { protect } from "./middleware/authMiddleware.js";
import { authorizeRoles } from "./middleware/roleMiddleware.js";
import Case from "./models/caseModel.js";

dotenv.config();
connectDB();

const app = express();

// =====================
// MIDDLEWARES
// =====================
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true
}));

app.use(express.json());

// =====================
// AUTH ROUTES
// =====================
app.use("/api/auth", authRoutes);

// =====================
// BASIC ROUTES
// =====================
app.get("/", (req, res) => {
  res.json({ message: "Backend is running..." });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// =====================
// ML TEST ROUTE
// =====================
app.get("/test-ml", async (req, res) => {
  try {
    const response = await axios.get("http://localhost:8000/");
    res.json(response.data);
  } catch (error) {
    res.status(503).json({ error: "ML service not reachable" });
  }
});

// =====================
// 🔥 AI PREDICTION ROUTE (FIXED)
// =====================
app.post(
  "/api/predict",
  protect,
  authorizeRoles("patient", "doctor", "user"),
  async (req, res) => {
    try {
      const { symptoms } = req.body;

      if (!symptoms || !Array.isArray(symptoms) || symptoms.length === 0) {
        return res.status(400).json({
          message: "Symptoms are required"
        });
      }

      const mlResponse = await axios.post("http://localhost:8000/predict", {
        symptoms
      });

      // IMPORTANT: FastAPI returns predictions array
      res.json({
        predictions: mlResponse.data.predictions
      });

    } catch (error) {
      console.error("ML ERROR:", error.message);

      res.status(500).json({
        message: "Prediction failed",
        error: error.message
      });
    }
  }
);

// =====================
// PATIENT - SUBMIT SYMPTOMS
// =====================
app.post(
  "/api/patient/submit",
  protect,
  authorizeRoles("patient", "doctor", "user"),
  async (req, res) => {
    try {
      const { symptoms } = req.body;

      if (!symptoms || !Array.isArray(symptoms) || symptoms.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Symptoms are required"
        });
      }

      // Call ML service again (for storing result)
      const mlResponse = await axios.post("http://localhost:8000/predict", {
        symptoms
      });

      // Save TOP prediction (important fix)
      const topPrediction = mlResponse.data.predictions?.[0]?.disease || "Unknown";

      const newCase = await Case.create({
        patient: req.user.id,
        symptoms,
        mlPrediction: topPrediction
      });

      res.status(201).json({
        success: true,
        message: "Submitted successfully. Await doctor review.",
        caseId: newCase._id,
        status: newCase.status
      });

    } catch (error) {
      console.error(error.message);
      res.status(500).json({
        success: false,
        message: "Submission failed"
      });
    }
  }
);

// =====================
// DOCTOR - VIEW CASES
// =====================
app.get(
  "/api/doctor/cases",
  protect,
  authorizeRoles("doctor"),
  async (req, res) => {
    try {
      const cases = await Case.find()
        .populate("patient", "name email")
        .sort({ createdAt: -1 });

      res.json({
        success: true,
        cases
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch cases" });
    }
  }
);

// =====================
// DOCTOR - UPDATE CASE
// =====================
app.put(
  "/api/doctor/cases/:id",
  protect,
  authorizeRoles("doctor"),
  async (req, res) => {
    try {
      const { doctorComment } = req.body;

      const updated = await Case.findByIdAndUpdate(
        req.params.id,
        {
          doctorComment,
          status: "reviewed"
        },
        { new: true }
      );

      res.json({
        success: true,
        message: "Case updated",
        case: updated
      });

    } catch (error) {
      res.status(500).json({ error: "Update failed" });
    }
  }
);

// =====================
// PROTECTED TEST ROUTE
// =====================
app.get("/api/protected", protect, (req, res) => {
  res.json({
    message: "Access granted",
    user: req.user
  });
});

// =====================
// ROLE TEST ROUTES
// =====================
app.get("/api/patient", protect, authorizeRoles("patient"), (req, res) => {
  res.json({ message: "Patient access" });
});

app.get("/api/doctor", protect, authorizeRoles("doctor"), (req, res) => {
  res.json({ message: "Doctor access" });
});

// =====================
// PATIENT - VIEW OWN CASES
// =====================
app.get(
  "/api/patient/cases",
  protect,
  authorizeRoles("patient", "user"),
  async (req, res) => {
    try {
      const cases = await Case.find({ patient: req.user.id })
        .sort({ createdAt: -1 });

      res.json({
        success: true,
        cases
      });

    } catch (error) {
      res.status(500).json({ error: "Failed to fetch patient cases" });
    }
  }
);

// =====================
// 404 HANDLER
// =====================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

// =====================
// START SERVER
// =====================
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});