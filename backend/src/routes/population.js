import { Router } from "express";
import { query } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const r = Router();
r.use(requireAuth);

r.get("/top-drugs", async (req, res) => {
  const { rows } = await query(
    `SELECT drug_name, COUNT(*)::int AS rx_count, COALESCE(SUM(cost_amount),0)::float AS total_cost
     FROM prescriptions
     WHERE user_id=$1
     GROUP BY drug_name
     ORDER BY rx_count DESC
     LIMIT 12`,
    [req.user.id]
  );
  res.json({ top: rows });
});

r.get("/cost-trend", async (req, res) => {
  const groupBy = (req.query.groupBy || "month").toLowerCase();
  const periodExpr = groupBy === "day"
    ? "to_char(created_at, 'YYYY-MM-DD')"
    : "to_char(created_at, 'YYYY-MM')";

  const { rows } = await query(
    `SELECT ${periodExpr} AS period, COALESCE(SUM(cost_amount),0)::float AS total_cost
     FROM prescriptions
     WHERE user_id=$1
     GROUP BY period
     ORDER BY period ASC
     LIMIT 24`,
    [req.user.id]
  );

  res.json({ series: rows });
});

export default r;
