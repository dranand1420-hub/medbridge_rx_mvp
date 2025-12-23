import { Router } from "express";
import { query } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const r = Router();
r.use(requireAuth);

// GET /encounters?patientId=...
r.get("/", async (req, res) => {
  const { patientId } = req.query;
  if (!patientId) return res.status(400).json({ error: "patientId required" });

  const { rows } = await query(
    `SELECT * FROM encounters
     WHERE user_id=$1 AND patient_id=$2
     ORDER BY created_at DESC`,
    [req.user.id, patientId]
  );
  res.json({ encounters: rows });
});

// POST /encounters
r.post("/", async (req, res) => {
  const { patient_id, encounter_type, admission_date, discharge_date, diagnosis_text } = req.body;
  if (!patient_id) return res.status(400).json({ error: "patient_id required" });

  const { rows } = await query(
    `INSERT INTO encounters (user_id, patient_id, encounter_type, admission_date, discharge_date, diagnosis_text)
     VALUES ($1,$2,$3,$4,$5,$6)
     RETURNING *`,
    [
      req.user.id,
      patient_id,
      encounter_type || "inpatient",
      admission_date || null,
      discharge_date || null,
      diagnosis_text || null,
    ]
  );

  res.json({ encounter: rows[0] });
});

export default r;
