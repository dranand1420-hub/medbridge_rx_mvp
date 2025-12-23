import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api, setToken } from "../api/client.js";

export default function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState("demo@medbridge.ai");
  const [password, setPassword] = useState("demo12345");
  const [err, setErr] = useState(null);

  async function onSubmit(e) {
    e.preventDefault();
    setErr(null);
    try {
      const data = await api("/auth/login", { method: "POST", body: { email, password }, auth: false });
      setToken(data.token);
      nav("/dashboard");
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <div className="max-w-md mx-auto bg-white border rounded-2xl p-6 shadow-sm">
      <h1 className="text-xl font-semibold">Login</h1>
      <p className="text-sm text-gray-600 mt-1">Use the seeded demo account or create a new one.</p>

      {err && <div className="mt-3 text-sm text-red-600">{err}</div>}

      <form className="mt-4 space-y-3" onSubmit={onSubmit}>
        <div>
          <label className="text-sm">Email</label>
          <input className="mt-1 w-full border rounded-lg px-3 py-2"
            value={email} onChange={e=>setEmail(e.target.value)} />
        </div>
        <div>
          <label className="text-sm">Password</label>
          <input type="password" className="mt-1 w-full border rounded-lg px-3 py-2"
            value={password} onChange={e=>setPassword(e.target.value)} />
        </div>
        <button className="w-full bg-black text-white rounded-lg py-2 hover:opacity-90">
          Login
        </button>
      </form>

      <div className="mt-4 text-sm">
        No account? <Link className="underline" to="/signup">Signup</Link>
      </div>
    </div>
  );
}
