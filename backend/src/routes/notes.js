import { Router } from "express";
import { query } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const r = Router();
r.use(requireAuth);

// GET /notes?patientId=...&encounterId=...
r.get("/", async (req, res) => {
  const { patientId, encounterId } = req.query;
  if (!patientId) return res.status(400).json({ error: "patientId required" });

  const params = [req.user.id, patientId];
  let sql = `SELECT * FROM notes WHERE user_id=$1 AND patient_id=$2`;

  if (encounterId) {
    params.push(encounterId);
    sql += ` AND encounter_id=$3`;
  }

  sql += ` ORDER BY created_at DESC`;

  const { rows } = await query(sql, params);
  res.json({ notes: rows });
});

// POST /notes
r.post("/", async (req, res) => {
  const { patient_id, encounter_id, note_type, body } = req.body;
  if (!patient_id || !body) return res.status(400).json({ error: "patient_id and body required" });

  const { rows } = await query(
    `INSERT INTO notes (user_id, patient_id, encounter_id, note_type, body)
     VALUES ($1,$2,$3,$4,$5)
     RETURNING *`,
    [req.user.id, patient_id, encounter_id || null, note_type || "progress", body]
  );

  res.json({ note: rows[0] });
});

export default r;
