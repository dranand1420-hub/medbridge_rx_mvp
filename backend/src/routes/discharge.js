import { Router } from "express";
import { query } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const r = Router();
r.use(requireAuth);

const interactionRules = [
  { a: "warfarin", b: "amiodarone", severity: "high", note: "Amiodarone can increase warfarin effect → bleeding risk. Consider dose reduction/INR monitoring." },
  { a: "warfarin", b: "trimethoprim", severity: "high", note: "Trimethoprim can raise INR with warfarin. Monitor INR closely." },
  { a: "ibuprofen", b: "naproxen", severity: "medium", note: "Duplicate NSAID therapy → GI/renal risk. Avoid combination." },
];

r.get("/", async (req, res) => {
  const { patientId, encounterId } = req.query;
  if (!patientId) return res.status(400).json({ error: "patientId required" });

  const p = await query(`SELECT * FROM patients WHERE user_id=$1 AND id=$2`, [req.user.id, patientId]);
  if (!p.rows[0]) return res.status(404).json({ error: "patient not found" });

  let enc = null;
  if (encounterId) {
    const e = await query(`SELECT * FROM encounters WHERE user_id=$1 AND id=$2 AND patient_id=$3`,
      [req.user.id, encounterId, patientId]);
    enc = e.rows[0] || null;
  } else {
    const e = await query(`SELECT * FROM encounters WHERE user_id=$1 AND patient_id=$2 ORDER BY created_at DESC LIMIT 1`,
      [req.user.id, patientId]);
    enc = e.rows[0] || null;
  }

  const rx = await query(
    `SELECT * FROM prescriptions WHERE user_id=$1 AND patient_id=$2 ORDER BY created_at DESC`,
    [req.user.id, patientId]
  );

  const notes = await query(
    `SELECT * FROM notes WHERE user_id=$1 AND patient_id=$2 ${enc?.id ? "AND encounter_id=$3" : ""} ORDER BY created_at DESC LIMIT 3`,
    enc?.id ? [req.user.id, patientId, enc.id] : [req.user.id, patientId]
  );

  const meds = rx.rows.map(x => (x.drug_name || "").toLowerCase());
  const pairs = [];
  for (let i = 0; i < meds.length; i++) {
    for (let j = i + 1; j < meds.length; j++) {
      const ai = meds[i], bj = meds[j];
      for (const rule of interactionRules) {
        const match =
          (ai.includes(rule.a) && bj.includes(rule.b)) ||
          (ai.includes(rule.b) && bj.includes(rule.a));
        if (match) pairs.push(rule);
      }
    }
  }

  const patient = p.rows[0];
  const medLines = rx.rows.slice(0, 20).map(m =>
    `- ${m.drug_name}${m.dose ? `, ${m.dose}` : ""}${m.route ? `, ${m.route}` : ""}${m.frequency ? `, ${m.frequency}` : ""}`
  );

  const warningLines = pairs.length
    ? pairs.map(x => `- **${x.severity.toUpperCase()}**: ${x.note}`).slice(0, 10)
    : ["- No high-priority interaction rules triggered for current meds (rule-based MVP)."];

  const noteLines = notes.rows.length
    ? notes.rows.map(n => `- (${n.note_type}) ${n.body}`).slice(0, 3)
    : ["- No notes recorded."];

  const summary = [
    `# Discharge Summary`,
    ``,
    `## Patient`,
    `- Name: ${patient.first_name} ${patient.last_name}`,
    `- MRN: ${patient.mrn || "-"}`,
    ``,
    `## Encounter`,
    enc
      ? `- Type: ${enc.encounter_type}\n- Admission: ${enc.admission_date || "-"}\n- Discharge: ${enc.discharge_date || "-"}\n- Diagnosis: ${enc.diagnosis_text || "-"}`
      : `- No encounter on file (create one to improve realism).`,
    ``,
    `## Medications on discharge`,
    ...(medLines.length ? medLines : ["- No prescriptions on file."]),
    ``,
    `## Safety / interactions`,
    ...warningLines,
    ``,
    `## Recent clinical notes`,
    ...noteLines,
    ``,
    `## Follow-up / plan (template)`,
    `- Review symptoms and medication tolerance in 7–14 days`,
    `- Monitor labs if applicable (e.g., INR if on warfarin)`,
    `- Patient education provided: adherence + red-flag symptoms`,
  ].join("\n");

  res.json({ summary });
});

export default r;
