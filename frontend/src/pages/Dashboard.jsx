import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api/client.js";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell
} from "recharts";

function Card({ title, children }) {
  return (
    <div className="bg-white border rounded-2xl p-4 shadow-sm">
      <div className="font-semibold">{title}</div>
      <div className="mt-3">{children}</div>
    </div>
  );
}

export default function Dashboard() {
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [prescriptions, setPrescriptions] = useState([]);
  const [newRx, setNewRx] = useState({
    drug_name: "",
    dose: "",
    route: "PO",
    frequency: "OD",
    days_supply: 30,
    cost_amount: 10,
  });

  const [interactions, setInteractions] = useState(null);
  const [costEff, setCostEff] = useState(null);
  const [trends, setTrends] = useState(null);
  const [adherence, setAdherence] = useState(null);
  const [err, setErr] = useState(null);

  // ✅ FIX: renderPieLabel must live in Dashboard scope (not inside Card)
  const renderPieLabel = ({ name, value }) => `${name} (${value})`;

  // Optional: gives slices different colors (otherwise can look identical)
  const pieColors = ["#111827", "#374151", "#6B7280", "#9CA3AF", "#D1D5DB", "#4B5563", "#1F2937", "#E5E7EB"];

  async function refreshAll(patientId) {
    setErr(null);
    try {
      const [rx, ce, tr, ad, it] = await Promise.all([
        api(`/prescriptions?patientId=${encodeURIComponent(patientId)}`),
        api(`/analysis/cost-efficiency`),
        api(`/analysis/trends?groupBy=month`),
        api(`/analysis/adherence?patientId=${encodeURIComponent(patientId)}`),
        api(`/analysis/interactions?patientId=${encodeURIComponent(patientId)}`)
      ]);
      setPrescriptions(rx.prescriptions);
      setCostEff(ce);
      setTrends(tr);
      setAdherence(ad);
      setInteractions(it);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    (async () => {
      setErr(null);
      try {
        const data = await api("/patients");
        setPatients(data.patients);
        if (data.patients[0]) {
          setSelectedPatientId(data.patients[0].id);
        }
      } catch (e) {
        setErr(e.message);
      }
    })();
  }, []);

  useEffect(() => {
    if (selectedPatientId) refreshAll(selectedPatientId);
  }, [selectedPatientId]);

  async function addPatient() {
    const fn = prompt("First name?");
    if (!fn) return;
    const ln = prompt("Last name?");
    if (!ln) return;
    const data = await api("/patients", { method: "POST", body: { first_name: fn, last_name: ln } });
    const list = [data.patient, ...patients];
    setPatients(list);
    setSelectedPatientId(data.patient.id);
  }

  async function addRx(e) {
    e.preventDefault();
    if (!selectedPatientId) return;
    const body = {
      ...newRx,
      patient_id: selectedPatientId,
      route: newRx.route || "PO",
      frequency: newRx.frequency || "OD",
    };
    await api("/prescriptions", { method: "POST", body });
    setNewRx({ drug_name: "", dose: "", route: "PO", frequency: "OD", days_supply: 30, cost_amount: 10 });
    await refreshAll(selectedPatientId);
  }

  const pieData = useMemo(() => {
    const map = new Map();
    for (const r of prescriptions) map.set(r.drug_name, (map.get(r.drug_name) || 0) + 1);
    return Array.from(map.entries()).map(([name, value]) => ({ name, value })).slice(0, 8);
  }, [prescriptions]);

  const barData = useMemo(() => {
    return (costEff?.summary || [])
      .slice(0, 8)
      .map(x => ({ name: x.drug_name, total: x.total_cost, cpd: x.avg_cost_per_day || 0 }));
  }, [costEff]);

  const lineData = useMemo(() => {
    return (trends?.series || []).map(x => ({ period: x.period, total: x.total }));
  }, [trends]);

  return (
    <div className="space-y-6">
      {err && <div className="text-sm text-red-600">{err}</div>}

      <div className="flex items-center gap-3">
        <div className="font-semibold">Patient</div>
        <select
          className="border rounded-lg px-3 py-2 bg-white"
          value={selectedPatientId}
          onChange={e => setSelectedPatientId(e.target.value)}
        >
          {patients.map(p => (
            <option key={p.id} value={p.id}>
              {p.first_name} {p.last_name} {p.mrn ? `(${p.mrn})` : ""}
            </option>
          ))}
        </select>
        <button className="border rounded-lg px-3 py-2 hover:bg-gray-100" onClick={addPatient}>
          + Add patient
        </button>
      </div>

      <Card title="Add prescription">
        <form className="grid grid-cols-1 md:grid-cols-6 gap-3" onSubmit={addRx}>
          <input
            className="border rounded-lg px-3 py-2 md:col-span-2"
            placeholder="Drug name (e.g., Warfarin)"
            value={newRx.drug_name}
            onChange={e => setNewRx({ ...newRx, drug_name: e.target.value })}
          />
          <input
            className="border rounded-lg px-3 py-2"
            placeholder="Dose (e.g., 5 mg)"
            value={newRx.dose}
            onChange={e => setNewRx({ ...newRx, dose: e.target.value })}
          />
          <input
            className="border rounded-lg px-3 py-2"
            placeholder="Route (PO)"
            value={newRx.route}
            onChange={e => setNewRx({ ...newRx, route: e.target.value })}
          />
          <input
            className="border rounded-lg px-3 py-2"
            placeholder="Frequency (OD/BD)"
            value={newRx.frequency}
            onChange={e => setNewRx({ ...newRx, frequency: e.target.value })}
          />
          <input
            type="number"
            className="border rounded-lg px-3 py-2"
            placeholder="Days supply"
            value={newRx.days_supply}
            onChange={e => setNewRx({ ...newRx, days_supply: Number(e.target.value) })}
          />
          <input
            type="number"
            className="border rounded-lg px-3 py-2"
            placeholder="Cost"
            value={newRx.cost_amount}
            onChange={e => setNewRx({ ...newRx, cost_amount: Number(e.target.value) })}
          />
          <button className="md:col-span-6 bg-black text-white rounded-lg py-2 hover:opacity-90">
            Save prescription
          </button>
        </form>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Cost efficiency (Top drugs by total cost)">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <XAxis dataKey="name" hide />
                <YAxis />
                <Tooltip />
                <Bar dataKey="total" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="text-xs text-gray-600 mt-2">
            Tip: click a bar to drill down (you can add this next).
          </div>
        </Card>

        <Card title="Prescription distribution">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip />
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={110}
                  label={renderPieLabel}
                >
                  {pieData.map((_, idx) => (
                    <Cell key={idx} fill={pieColors[idx % pieColors.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Medication trends over time (count)">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData}>
                <XAxis dataKey="period" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="total" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Adherence / refill status">
          <div className="text-sm">
            <div className="grid grid-cols-2 gap-2">
              <div className="border rounded-lg p-2">Total: <b>{adherence?.stats?.total ?? "-"}</b></div>
              <div className="border rounded-lg p-2">Overdue refills: <b>{adherence?.stats?.overdue_refills ?? "-"}</b></div>
              <div className="border rounded-lg p-2">Taking: <b>{adherence?.stats?.taking ?? "-"}</b></div>
              <div className="border rounded-lg p-2">Missed: <b>{adherence?.stats?.missed ?? "-"}</b></div>
            </div>

            <div className="mt-3 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b">
                    <th className="py-2">Drug</th>
                    <th>Next refill</th>
                    <th>Status</th>
                    <th>Adherence</th>
                  </tr>
                </thead>
                <tbody>
                  {(adherence?.rows || []).slice(0, 12).map(r => (
                    <tr key={r.id} className="border-b">
                      <td className="py-2">{r.drug_name}</td>
                      <td>{r.next_refill_due || "-"}</td>
                      <td>{r.status}{r.overdue ? " (OVERDUE)" : ""}</td>
                      <td>{r.adherence_status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      </div>

      <Card title="Drug interaction checker (high-priority + label hints)">
        <div className="text-sm">
          <div className="font-semibold">High-priority detected pairs</div>
          <div className="mt-2 space-y-2">
            {(interactions?.pairs || []).length === 0 && (
              <div className="text-gray-600">No high-priority pairs detected for the current active meds.</div>
            )}
            {(interactions?.pairs || []).map((p, idx) => (
              <div key={idx} className="border rounded-xl p-3">
                <div><b>{p.a.drug_name}</b> + <b>{p.b.drug_name}</b></div>
                <ul className="list-disc pl-5 mt-1">
                  {p.rules.map((r, i) => (
                    <li key={i}><b>{r.severity.toUpperCase()}</b>: {r.note}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="font-semibold mt-4">Label-based interaction hints (OpenFDA)</div>
          <div className="mt-2 space-y-2">
            {(interactions?.labelHints || []).length === 0 && (
              <div className="text-gray-600">No label hints fetched (rate limit / missing label section).</div>
            )}
            {(interactions?.labelHints || []).slice(0, 3).map((h, idx) => (
              <div key={idx} className="border rounded-xl p-3">
                <div className="text-xs text-gray-500">Query: {h.query} • Product: {h.product}</div>
                <div className="mt-2 text-xs whitespace-pre-wrap">{h.text}</div>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
