import express from "express";
import { z } from "zod";
import { query } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();
router.use(requireAuth);

const RxSchema = z.object({
  patient_id: z.string().uuid(),
  drug_name: z.string().min(1),
  rxnorm_cui: z.string().optional().nullable(),
  ndc: z.string().optional().nullable(),
  dose: z.string().optional().nullable(),
  route: z.string().optional().nullable(),
  frequency: z.string().optional().nullable(),
  sig: z.string().optional().nullable(),
  quantity: z.number().optional().nullable(),
  days_supply: z.number().int().optional().nullable(),
  start_date: z.string().optional().nullable(),
  end_date: z.string().optional().nullable(),
  prescribed_date: z.string().optional().nullable(),
  last_fill_date: z.string().optional().nullable(),
  next_refill_due: z.string().optional().nullable(),
  cost_amount: z.number().optional().nullable(),
  currency: z.string().optional().nullable(),
  status: z.enum(["active","discontinued"]).optional().nullable(),
  adherence_status: z.enum(["taking","missed","unknown"]).optional().nullable()
});

router.get("/", async (req, res) => {
  const { patientId } = req.query;
  const params = [req.user.id];
  let sql = "SELECT * FROM prescriptions WHERE user_id=$1";
  if (patientId) {
    sql += " AND patient_id=$2";
    params.push(patientId);
  }
  sql += " ORDER BY created_at DESC";
  const r = await query(sql, params);
  res.json({ prescriptions: r.rows });
});

router.post("/", async (req, res) => {
  const parsed = RxSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const rx = parsed.data;

  // ensure patient belongs to user
  const pr = await query("SELECT id FROM patients WHERE id=$1 AND user_id=$2", [rx.patient_id, req.user.id]);
  if (!pr.rows[0]) return res.status(403).json({ error: "Invalid patient" });

  const r = await query(
    `INSERT INTO prescriptions(
      user_id, patient_id, drug_name, rxnorm_cui, ndc, dose, route, frequency, sig,
      quantity, days_supply, start_date, end_date, prescribed_date, last_fill_date, next_refill_due,
      cost_amount, currency, status, adherence_status
    ) VALUES(
      $1,$2,$3,$4,$5,$6,$7,$8,$9,
      $10,$11,$12,$13,$14,$15,$16,
      $17,$18,$19,$20
    ) RETURNING *`,
    [
      req.user.id, rx.patient_id, rx.drug_name, rx.rxnorm_cui ?? null, rx.ndc ?? null,
      rx.dose ?? null, rx.route ?? null, rx.frequency ?? null, rx.sig ?? null,
      rx.quantity ?? null, rx.days_supply ?? null, rx.start_date ?? null, rx.end_date ?? null,
      rx.prescribed_date ?? null, rx.last_fill_date ?? null, rx.next_refill_due ?? null,
      rx.cost_amount ?? null, rx.currency ?? "USD", rx.status ?? "active", rx.adherence_status ?? "unknown"
    ]
  );
  res.json({ prescription: r.rows[0] });
});

router.put("/:id", async (req, res) => {
  const parsed = RxSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const rx = parsed.data;

  const pr = await query("SELECT id FROM patients WHERE id=$1 AND user_id=$2", [rx.patient_id, req.user.id]);
  if (!pr.rows[0]) return res.status(403).json({ error: "Invalid patient" });

  const r = await query(
    `UPDATE prescriptions SET
      patient_id=$1, drug_name=$2, rxnorm_cui=$3, ndc=$4, dose=$5, route=$6, frequency=$7, sig=$8,
      quantity=$9, days_supply=$10, start_date=$11, end_date=$12, prescribed_date=$13, last_fill_date=$14, next_refill_due=$15,
      cost_amount=$16, currency=$17, status=$18, adherence_status=$19
     WHERE id=$20 AND user_id=$21
     RETURNING *`,
    [
      rx.patient_id, rx.drug_name, rx.rxnorm_cui ?? null, rx.ndc ?? null, rx.dose ?? null, rx.route ?? null, rx.frequency ?? null, rx.sig ?? null,
      rx.quantity ?? null, rx.days_supply ?? null, rx.start_date ?? null, rx.end_date ?? null, rx.prescribed_date ?? null, rx.last_fill_date ?? null, rx.next_refill_due ?? null,
      rx.cost_amount ?? null, rx.currency ?? "USD", rx.status ?? "active", rx.adherence_status ?? "unknown",
      req.params.id, req.user.id
    ]
  );
  if (!r.rows[0]) return res.status(404).json({ error: "Not found" });
  res.json({ prescription: r.rows[0] });
});

router.delete("/:id", async (req, res) => {
  const r = await query("DELETE FROM prescriptions WHERE id=$1 AND user_id=$2 RETURNING id", [req.params.id, req.user.id]);
  if (!r.rows[0]) return res.status(404).json({ error: "Not found" });
  res.json({ ok: true });
});

export default router;
