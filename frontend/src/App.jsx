import React from "react";
import { Routes, Route, Navigate, Link, useNavigate } from "react-router-dom";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import DischargeSummary from "./pages/DischargeSummary.jsx";
import Population from "./pages/Population.jsx";
import { getToken, setToken } from "./api/client.js";

function Layout({ children }) {
  const nav = useNavigate();
  const token = getToken();

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="font-semibold text-lg">MedBridge Rx MVP</Link>

            {token && (
              <nav className="flex items-center gap-3 text-sm">
                <Link to="/dashboard" className="underline">Dashboard</Link>
                <Link to="/discharge" className="underline">Discharge Summary</Link>
                <Link to="/population" className="underline">Population</Link>
              </nav>
            )}
          </div>

          <div className="flex items-center gap-3">
            {token ? (
              <button
                className="px-3 py-1.5 rounded-lg border hover:bg-gray-100"
                onClick={() => { setToken(null); nav("/login"); }}
              >
                Logout
              </button>
            ) : (
              <>
                <Link to="/login" className="text-sm underline">Login</Link>
                <Link to="/signup" className="text-sm underline">Signup</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}

function RequireAuth({ children }) {
  const token = getToken();
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
        <Route path="/discharge" element={<RequireAuth><DischargeSummary /></RequireAuth>} />
        <Route path="/population" element={<RequireAuth><Population /></RequireAuth>} />
      </Routes>
    </Layout>
  );
}
