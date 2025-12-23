import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api/client.js";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, LineChart, Line } from "recharts";

function Card({ title, children }) {
  return (
    <div className="bg-white border rounded-2xl p-4 shadow-sm">
      <div className="font-semibold">{title}</div>
      <div className="mt-3">{children}</div>
    </div>
  );
}

export default function Population() {
  const [top, setTop] = useState([]);
  const [trend, setTrend] = useState([]);
  const [err, setErr] = useState(null);

  useEffect(() => {
    (async () => {
      setErr(null);
      const [t, c] = await Promise.all([
        api("/population/top-drugs"),
        api("/population/cost-trend?groupBy=month"),
      ]);
      setTop(t.top || []);
      setTrend(c.series || []);
    })().catch((e) => setErr(e.message));
  }, []);

  const barData = useMemo(
    () => top.map((x) => ({ name: x.drug_name, rx: x.rx_count, cost: x.total_cost })),
    [top]
  );

  return (
    <div className="space-y-6">
      <div className="text-xl font-semibold">Population Analytics</div>
      {err && <div className="text-sm text-red-600">{err}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Top drugs (Rx count)">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <XAxis dataKey="name" hide />
                <YAxis />
                <Tooltip />
                <Bar dataKey="rx" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Total cost trend (monthly)">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend}>
                <XAxis dataKey="period" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="total_cost" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
