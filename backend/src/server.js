import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";

dotenv.config();

import { ensureSchema } from "./schema.js";
import authRoutes from "./routes/auth.js";
import patientsRoutes from "./routes/patients.js";
import prescriptionsRoutes from "./routes/prescriptions.js";
import analysisRoutes from "./routes/analysis.js";
import encountersRoutes from "./routes/encounters.js";
import notesRoutes from "./routes/notes.js";
import dischargeRoutes from "./routes/discharge.js";
import populationRoutes from "./routes/population.js";

const app = express();

// ---- CORS (DEV: allow any localhost port, PROD: allow exact origin) ----
const allowed = process.env.CORS_ORIGIN; // e.g. http://localhost:5173 or your deployed frontend

const corsOptions = {
  origin: (origin, cb) => {
    // allow curl/server-to-server
    if (!origin) return cb(null, true);

    // DEV: allow any localhost port (5173, 5174, 5178, etc.)
    if (process.env.NODE_ENV !== "production" && /^http:\/\/localhost:\d+$/.test(origin)) {
      return cb(null, true);
    }

    // PROD (or strict): allow only the configured origin
    if (allowed && origin === allowed) return cb(null, true);

    return cb(new Error(`Not allowed by CORS: ${origin}`));
  },
  credentials: true,
};

app.use(cors(corsOptions));
// ----------------------------------------------------------------------

app.use(helmet());
app.use(express.json({ limit: "2mb" }));
app.use(morgan("dev"));

app.get("/health", (req, res) => res.json({ ok: true }));

// Routes
app.use("/auth", authRoutes);
app.use("/patients", patientsRoutes);
app.use("/prescriptions", prescriptionsRoutes);
app.use("/analysis", analysisRoutes);
app.use("/encounters", encountersRoutes);
app.use("/notes", notesRoutes);
app.use("/discharge-summary", dischargeRoutes);
app.use("/population", populationRoutes);

// Error handler (keeps frontend from hanging)
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || "Server error" });
});

const PORT = process.env.PORT || 8080;

(async () => {
  await ensureSchema();
  app.listen(PORT, () => {
    console.log(`✅ Backend listening on http://localhost:${PORT}`);
  });
})();
