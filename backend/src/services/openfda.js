import dotenv from "dotenv";
dotenv.config();

const OPENFDA_BASE = "https://api.fda.gov/drug/label.json";

export async function searchDrugLabels(q, limit=5) {
  const key = process.env.OPENFDA_API_KEY;
  // Basic query: search openfda brand/generic + fallback to full text
  // openFDA uses an Elasticsearch-like query language.
  const search = encodeURIComponent(`openfda.generic_name:"${q}" OR openfda.brand_name:"${q}" OR "${q}"`);
  const url = `${OPENFDA_BASE}?search=${search}&limit=${limit}${key ? `&api_key=${encodeURIComponent(key)}` : ""}`;

  const resp = await fetch(url);
  if (!resp.ok) {
    const txt = await resp.text();
    throw new Error(`openFDA error ${resp.status}: ${txt.slice(0,200)}`);
  }
  const data = await resp.json();
  return data;
}

export function extractInteractionText(labelJson) {
  // sections can vary by product label
  const results = [];
  for (const item of (labelJson?.results ?? [])) {
    const openfda = item.openfda ?? {};
    const name = (openfda.brand_name?.[0] || openfda.generic_name?.[0] || item.id || "Unknown");
    const interactions = item.drug_interactions?.[0] || item.warnings?.[0] || item.warnings_and_cautions?.[0] || null;
    if (interactions) {
      results.push({ product: name, text: interactions.slice(0, 1200) });
    }
  }
  return results;
}
