import express from "express";
import { z } from "zod";
import { query } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();
router.use(requireAuth);

const PatientSchema = z.object({
  mrn: z.string().optional().nullable(),
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  dob: z.string().optional().nullable(), // YYYY-MM-DD
  sex: z.string().optional().nullable()
});

router.get("/", async (req, res) => {
  const r = await query(
    "SELECT * FROM patients WHERE user_id=$1 ORDER BY created_at DESC",
    [req.user.id]
  );
  res.json({ patients: r.rows });
});

router.post("/", async (req, res) => {
  const parsed = PatientSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const p = parsed.data;
  const r = await query(
    `INSERT INTO patients(user_id, mrn, first_name, last_name, dob, sex)
     VALUES($1,$2,$3,$4,$5,$6) RETURNING *`,
    [req.user.id, p.mrn ?? null, p.first_name, p.last_name, p.dob ?? null, p.sex ?? null]
  );
  res.json({ patient: r.rows[0] });
});

router.put("/:id", async (req, res) => {
  const parsed = PatientSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const p = parsed.data;

  const r = await query(
    `UPDATE patients
     SET mrn=$1, first_name=$2, last_name=$3, dob=$4, sex=$5
     WHERE id=$6 AND user_id=$7
     RETURNING *`,
    [p.mrn ?? null, p.first_name, p.last_name, p.dob ?? null, p.sex ?? null, req.params.id, req.user.id]
  );
  if (!r.rows[0]) return res.status(404).json({ error: "Not found" });
  res.json({ patient: r.rows[0] });
});

router.delete("/:id", async (req, res) => {
  const r = await query("DELETE FROM patients WHERE id=$1 AND user_id=$2 RETURNING id", [req.params.id, req.user.id]);
  if (!r.rows[0]) return res.status(404).json({ error: "Not found" });
  res.json({ ok: true });
});

export default router;
