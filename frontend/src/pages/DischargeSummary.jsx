import React, { useEffect, useState } from "react";
import { api } from "../api/client.js";

function Card({ title, children }) {
  return (
    <div className="bg-white border rounded-2xl p-4 shadow-sm">
      <div className="font-semibold">{title}</div>
      <div className="mt-3">{children}</div>
    </div>
  );
}

export default function DischargeSummary() {
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState("");
  const [encounters, setEncounters] = useState([]);
  const [encounterId, setEncounterId] = useState("");

  const [summary, setSummary] = useState("");
  const [note, setNote] = useState("");
  const [diag, setDiag] = useState("");
  const [admit, setAdmit] = useState("");
  const [disch, setDisch] = useState("");
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const p = await api("/patients");
      setPatients(p.patients);
      if (p.patients[0]) setPatientId(p.patients[0].id);
    })().catch((e) => setErr(e.message));
  }, []);

  useEffect(() => {
    if (!patientId) return;
    (async () => {
      setErr(null);
      const e = await api(`/encounters?patientId=${encodeURIComponent(patientId)}`);
      setEncounters(e.encounters);
      setEncounterId(e.encounters[0]?.id || "");
    })().catch((e) => setErr(e.message));
  }, [patientId]);

  async function createEncounter() {
    if (!patientId) return;
    setBusy(true);
    setErr(null);
    try {
      const res = await api("/encounters", {
        method: "POST",
        body: {
          patient_id: patientId,
          encounter_type: "inpatient",
          admission_date: admit || null,
          discharge_date: disch || null,
          diagnosis_text: diag || null,
        },
      });
      const updated = [res.encounter, ...encounters];
      setEncounters(updated);
      setEncounterId(res.encounter.id);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function addNote() {
    if (!patientId || !note.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      await api("/notes", {
        method: "POST",
        body: {
          patient_id: patientId,
          encounter_id: encounterId || null,
          note_type: "progress",
          body: note.trim(),
        },
      });
      setNote("");
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function generate() {
    if (!patientId) return;
    setBusy(true);
    setErr(null);
    try {
      const url =
        `/discharge-summary?patientId=${encodeURIComponent(patientId)}` +
        (encounterId ? `&encounterId=${encodeURIComponent(encounterId)}` : "");
      const data = await api(url);
      setSummary(data.summary);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="text-xl font-semibold">Discharge Summary</div>
      {err && <div className="text-sm text-red-600">{err}</div>}

      <Card title="Select patient / encounter">
        <div className="flex flex-wrap gap-3 items-center">
          <select
            className="border rounded-lg px-3 py-2 bg-white"
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.first_name} {p.last_name}
              </option>
            ))}
          </select>

          <select
            className="border rounded-lg px-3 py-2 bg-white"
            value={encounterId}
            onChange={(e) => setEncounterId(e.target.value)}
          >
            <option value="">Latest encounter</option>
            {encounters.map((en) => (
              <option key={en.id} value={en.id}>
                {en.encounter_type} • {en.admission_date || "-"} → {en.discharge_date || "-"}
              </option>
            ))}
          </select>

          <button
            className="bg-black text-white rounded-lg px-4 py-2 disabled:opacity-50"
            onClick={generate}
            disabled={busy}
          >
            Generate
          </button>

          <button
            className="border rounded-lg px-4 py-2 disabled:opacity-50"
            onClick={() => summary && navigator.clipboard.writeText(summary)}
            disabled={!summary}
          >
            Copy
          </button>

          <button className="border rounded-lg px-4 py-2" onClick={() => window.print()}>
            Print/PDF
          </button>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Create / update encounter (optional realism)">
          <div className="space-y-3">
            <input
              className="border rounded-lg px-3 py-2 w-full"
              placeholder="Diagnosis (e.g., Stroke, AF)"
              value={diag}
              onChange={(e) => setDiag(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                className="border rounded-lg px-3 py-2 w-full"
                type="date"
                value={admit}
                onChange={(e) => setAdmit(e.target.value)}
              />
              <input
                className="border rounded-lg px-3 py-2 w-full"
                type="date"
                value={disch}
                onChange={(e) => setDisch(e.target.value)}
              />
            </div>
            <button
              className="border rounded-lg px-4 py-2 hover:bg-gray-100 disabled:opacity-50"
              onClick={createEncounter}
              disabled={busy}
            >
              Save encounter
            </button>
          </div>
        </Card>

        <Card title="Add a clinical note (optional realism)">
          <div className="space-y-3">
            <textarea
              className="border rounded-lg px-3 py-2 w-full h-28"
              placeholder="e.g., Patient stable, mobilising with PT, plan for discharge..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <button
              className="border rounded-lg px-4 py-2 hover:bg-gray-100 disabled:opacity-50"
              onClick={addNote}
              disabled={busy}
            >
              Add note
            </button>
          </div>
        </Card>
      </div>

      <Card title="Generated summary">
        <pre className="whitespace-pre-wrap text-sm">
          {summary || "Click Generate to create a discharge summary."}
        </pre>
      </Card>
    </div>
  );
}
