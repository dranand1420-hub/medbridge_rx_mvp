import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { searchDrugLabels } from "../services/openfda.js";

const router = express.Router();
router.use(requireAuth);

router.get("/search", async (req, res) => {
  const q = (req.query.q || "").toString().trim();
  if (!q) return res.status(400).json({ error: "q is required" });
  try {
    const data = await searchDrugLabels(q, 5);
    res.json(data);
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: "Drug lookup failed", detail: String(e.message || e) });
  }
});

export default router;
