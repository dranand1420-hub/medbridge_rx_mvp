import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { query } from "../db.js";

const router = express.Router();

const SignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

router.post("/signup", async (req, res) => {
  const parsed = SignupSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { email, password } = parsed.data;
  const password_hash = await bcrypt.hash(password, 12);

  try {
    const r = await query(
      "INSERT INTO users(email, password_hash) VALUES($1,$2) RETURNING id, email",
      [email.toLowerCase(), password_hash]
    );
    const user = r.rows[0];
    const token = jwt.sign({ sub: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: "7d" });
    return res.json({ token, user });
  } catch (e) {
    if (String(e).includes("duplicate key")) {
      return res.status(409).json({ error: "Email already in use" });
    }
    console.error(e);
    return res.status(500).json({ error: "Signup failed" });
  }
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

router.post("/login", async (req, res) => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { email, password } = parsed.data;

  const r = await query("SELECT id, email, password_hash FROM users WHERE email=$1", [email.toLowerCase()]);
  const user = r.rows[0];
  if (!user) return res.status(401).json({ error: "Invalid credentials" });

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return res.status(401).json({ error: "Invalid credentials" });

  const token = jwt.sign({ sub: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: "7d" });
  return res.json({ token, user: { id: user.id, email: user.email } });
});

export default router;
