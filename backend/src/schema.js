import { query } from "./db.js";

export async function ensureSchema() {
  await query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);

  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS patients (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      mrn TEXT,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      dob DATE,
      sex TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS prescriptions (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
      drug_name TEXT NOT NULL,
      rxnorm_cui TEXT,
      ndc TEXT,
      dose TEXT,
      route TEXT,
      frequency TEXT,
      sig TEXT,
      quantity NUMERIC,
      days_supply INT,
      start_date DATE,
      end_date DATE,
      prescribed_date DATE,
      last_fill_date DATE,
      next_refill_due DATE,
      cost_amount NUMERIC,
      currency TEXT DEFAULT 'USD',
      status TEXT NOT NULL DEFAULT 'active', -- active|discontinued
      adherence_status TEXT DEFAULT 'unknown', -- taking|missed|unknown
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await query(`CREATE INDEX IF NOT EXISTS idx_patients_user ON patients(user_id);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_rx_user ON prescriptions(user_id);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_rx_patient ON prescriptions(patient_id);`);
}
  await query(`
    CREATE TABLE IF NOT EXISTS encounters (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
      encounter_type TEXT NOT NULL DEFAULT 'inpatient',
      admission_date DATE,
      discharge_date DATE,
      diagnosis_text TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS notes (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
      encounter_id UUID REFERENCES encounters(id) ON DELETE SET NULL,
      note_type TEXT NOT NULL DEFAULT 'progress',
      body TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await query(`CREATE INDEX IF NOT EXISTS idx_enc_user ON encounters(user_id);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_enc_patient ON encounters(patient_id);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_notes_user ON notes(user_id);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_notes_patient ON notes(patient_id);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_notes_encounter ON notes(encounter_id);`);
