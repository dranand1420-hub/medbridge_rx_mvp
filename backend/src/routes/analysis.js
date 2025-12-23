import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { query } from "../db.js";
import { interactionCheckForMeds } from "../services/interactions.js";

const router = express.Router();
router.use(requireAuth);

router.get("/interactions", async (req, res) => {
  const { patientId } = req.query;
  if (!patientId) return res.status(400).json({ error: "patientId is required" });

  const r = await query(
    `SELECT drug_name, rxnorm_cui, status
     FROM prescriptions
     WHERE user_id=$1 AND patient_id=$2 AND status='active'`,
    [req.user.id, patientId]
  );

  const meds = r.rows.map(x => ({ drug_name: x.drug_name, rxnorm_cui: x.rxnorm_cui }));
  const result = await interactionCheckForMeds(meds);
  res.json(result);
});

router.get("/cost-efficiency", async (req, res) => {
  const { from, to } = req.query;

  const params = [req.user.id];
  let where = "user_id=$1";
  if (from) { params.push(from); where += ` AND COALESCE(prescribed_date, start_date, created_at::date) >= $${params.length}`; }
  if (to) { params.push(to); where += ` AND COALESCE(prescribed_date, start_date, created_at::date) <= $${params.length}`; }

  const r = await query(
    `SELECT drug_name, cost_amount, days_supply, status, created_at::date as created_date
     FROM prescriptions
     WHERE ${where}`,
    params
  );

  const rows = r.rows;
  const byDrug = new Map();
  for (const x of rows) {
    const k = x.drug_name;
    const cost = Number(x.cost_amount ?? 0);
    const ds = Number(x.days_supply ?? 0);
    const costPerDay = (cost > 0 && ds > 0) ? cost/ds : null;

    if (!byDrug.has(k)) byDrug.set(k, { drug_name: k, total_cost: 0, count: 0, avg_cost_per_day: null, _cpd: [] });
    const agg = byDrug.get(k);
    agg.total_cost += cost;
    agg.count += 1;
    if (costPerDay !== null) agg._cpd.push(costPerDay);
  }

  const summary = Array.from(byDrug.values()).map(a => {
    const avg = a._cpd.length ? a._cpd.reduce((s,v)=>s+v,0)/a._cpd.length : null;
    return { drug_name: a.drug_name, total_cost: Number(a.total_cost.toFixed(2)), rx_count: a.count, avg_cost_per_day: avg ? Number(avg.toFixed(2)) : null };
  }).sort((a,b)=> (b.total_cost - a.total_cost));

  res.json({ summary, rows });
});

router.get("/trends", async (req, res) => {
  const groupBy = (req.query.groupBy || "month").toString();
  // group by month based on start/prescribed date
  const r = await query(
    `SELECT drug_name,
            COALESCE(prescribed_date, start_date, created_at::date) as d
     FROM prescriptions
     WHERE user_id=$1`,
    [req.user.id]
  );

  const buckets = new Map();
  for (const x of r.rows) {
    if (!x.d) continue;
    const d = new Date(x.d);
    const key = groupBy === "week"
      ? `${d.getUTCFullYear()}-W${Math.ceil((d.getUTCDate()+6)/7)}`
      : `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,"0")}`;

    if (!buckets.has(key)) buckets.set(key, {});
    const b = buckets.get(key);
    b[key] = b[key] || { period: key, total: 0, drugs: {} };
    b[key].total += 1;
    b[key].drugs[x.drug_name] = (b[key].drugs[x.drug_name] || 0) + 1;
  }

  const series = [];
  for (const key of Array.from(buckets.keys()).sort()) {
    const obj = buckets.get(key)[key];
    // top 5 drugs in that period
    const top = Object.entries(obj.drugs).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([name,count])=>({ name, count }));
    series.push({ period: obj.period, total: obj.total, top });
  }

  res.json({ groupBy, series });
});

router.get("/adherence", async (req, res) => {
  const { patientId } = req.query;
  if (!patientId) return res.status(400).json({ error: "patientId is required" });

  const r = await query(
    `SELECT id, drug_name, days_supply, last_fill_date, next_refill_due, adherence_status, status
     FROM prescriptions
     WHERE user_id=$1 AND patient_id=$2`,
    [req.user.id, patientId]
  );

  const today = new Date();
  const rows = r.rows.map(x => {
    let overdue = false;
    if (x.status === "active" && x.next_refill_due) {
      overdue = new Date(x.next_refill_due) < today;
    }
    return { ...x, overdue };
  });

  const stats = {
    total: rows.length,
    active: rows.filter(r => r.status === "active").length,
    overdue_refills: rows.filter(r => r.overdue).length,
    taking: rows.filter(r => r.adherence_status === "taking").length,
    missed: rows.filter(r => r.adherence_status === "missed").length
  };

  res.json({ stats, rows });
});

export default router;
