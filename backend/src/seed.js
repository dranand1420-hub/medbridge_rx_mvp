import dotenv from "dotenv";
dotenv.config();

import { query } from "./db.js";
import bcrypt from "bcryptjs";

function getArg(name, defVal) {
  const idx = process.argv.indexOf(`--${name}`);
  if (idx === -1) return defVal;
  const v = process.argv[idx+1];
  return v ?? defVal;
}

function randFrom(arr){ return arr[Math.floor(Math.random()*arr.length)]; }

const firstNames = ["Ava","Noah","Mia","Liam","Olivia","Ethan","Amelia","James","Sofia","Henry","Isla","Leo","Grace","Arjun","Anaya","Priya","Daniel","Chloe"];
const lastNames = ["Smith","Patel","Khan","Brown","Taylor","Jones","Singh","Williams","Johnson","Garcia","Martin","Clark","Lewis","Walker","Young","Allen"];

const meds = [
  { name:"Warfarin", dose:"5 mg", freq:"OD", route:"PO", cost:18.0, rxcui:null },
  { name:"Amiodarone", dose:"200 mg", freq:"OD", route:"PO", cost:22.0, rxcui:null },
  { name:"Clarithromycin", dose:"500 mg", freq:"BD", route:"PO", cost:12.0, rxcui:null },
  { name:"Simvastatin", dose:"20 mg", freq:"OD", route:"PO", cost:9.0, rxcui:null },
  { name:"Metformin", dose:"500 mg", freq:"BD", route:"PO", cost:6.0, rxcui:null },
  { name:"Lisinopril", dose:"10 mg", freq:"OD", route:"PO", cost:7.0, rxcui:null },
  { name:"Potassium chloride", dose:"20 mEq", freq:"OD", route:"PO", cost:15.0, rxcui:null },
  { name:"Sertraline", dose:"50 mg", freq:"OD", route:"PO", cost:8.0, rxcui:null },
  { name:"Linezolid", dose:"600 mg", freq:"BD", route:"PO", cost:60.0, rxcui:null },
  { name:"Omeprazole", dose:"20 mg", freq:"OD", route:"PO", cost:5.0, rxcui:null },
  { name:"Clopidogrel", dose:"75 mg", freq:"OD", route:"PO", cost:14.0, rxcui:null },
  { name:"Ibuprofen", dose:"400 mg", freq:"TDS", route:"PO", cost:3.0, rxcui:null },
];

async function ensureDemoUser() {
  const email = "demo@medbridge.ai";
  const existing = await query("SELECT id FROM users WHERE email=$1", [email]);
  if (existing.rows[0]) return existing.rows[0].id;

  const password_hash = await bcrypt.hash("demo12345", 12);
  const r = await query("INSERT INTO users(email, password_hash) VALUES($1,$2) RETURNING id", [email, password_hash]);
  return r.rows[0].id;
}

function randomDateWithin(daysBack=365) {
  const now = new Date();
  const d = new Date(now.getTime() - Math.floor(Math.random()*daysBack)*24*3600*1000);
  return d.toISOString().slice(0,10);
}

async function main(){
  const patientsN = Number(getArg("patients", "60"));
  const rxPerPatient = Number(getArg("rxPerPatient", "3"));
  const userId = await ensureDemoUser();

  console.log("Seeding for user:", userId, "patients:", patientsN, "rx/patient:", rxPerPatient);

  // create patients
  const patientIds = [];
  for (let i=0;i<patientsN;i++){
    const fn = randFrom(firstNames);
    const ln = randFrom(lastNames);
    const dobYear = 1940 + Math.floor(Math.random()*60);
    const dob = `${dobYear}-${String(1+Math.floor(Math.random()*12)).padStart(2,"0")}-${String(1+Math.floor(Math.random()*28)).padStart(2,"0")}`;
    const sex = Math.random()<0.5 ? "M" : "F";
    const mrn = "MRN" + String(100000+i);
    const r = await query(
      `INSERT INTO patients(user_id, mrn, first_name, last_name, dob, sex)
       VALUES($1,$2,$3,$4,$5,$6) RETURNING id`,
      [userId, mrn, fn, ln, dob, sex]
    );
    patientIds.push(r.rows[0].id);
  }

  // prescriptions
  for (const pid of patientIds){
    const chosen = [];
    while (chosen.length < rxPerPatient){
      const m = randFrom(meds);
      if (!chosen.includes(m.name)) chosen.push(m.name);
    }
    for (const name of chosen){
      const m = meds.find(x=>x.name===name);
      const start = randomDateWithin(180);
      const days_supply = [7,14,28,30,60,90][Math.floor(Math.random()*6)];
      const last_fill = randomDateWithin(60);
      const next_refill = new Date(new Date(last_fill).getTime() + days_supply*24*3600*1000).toISOString().slice(0,10);
      const adherence_status = Math.random()<0.75 ? "taking" : "missed";
      const status = Math.random()<0.9 ? "active" : "discontinued";
      await query(
        `INSERT INTO prescriptions(
          user_id, patient_id, drug_name, dose, route, frequency, sig,
          quantity, days_supply, start_date, prescribed_date, last_fill_date, next_refill_due,
          cost_amount, currency, status, adherence_status
        ) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
        [
          userId, pid, m.name, m.dose, m.route, m.freq, `${m.dose} ${m.route} ${m.freq}`,
          1, days_supply, start, start, last_fill, next_refill,
          m.cost * (days_supply/30), "USD", status, adherence_status
        ]
      );
    }
  }

  console.log("✅ Seed complete. Login: demo@medbridge.ai / demo12345");
}

main().then(()=>process.exit(0)).catch((e)=>{ console.error(e); process.exit(1); });
