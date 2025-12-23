import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { rxcuiToIngredients, approximateTermToRxCui } from "./rxnorm.js";
import { searchDrugLabels, extractInteractionText } from "./openfda.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const onchigh = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/onchigh.json"), "utf-8"));

function norm(s) {
  return String(s || "").trim().toLowerCase();
}

function matchOnchigh(ingredientsA, ingredientsB, drugNameA, drugNameB) {
  const hits = [];
  const aSet = new Set(ingredientsA.map(norm).concat([norm(drugNameA)]));
  const bSet = new Set(ingredientsB.map(norm).concat([norm(drugNameB)]));
  for (const rule of onchigh) {
    const ra = norm(rule.a), rb = norm(rule.b);
    const aHas = aSet.has(ra) && bSet.has(rb);
    const bHas = aSet.has(rb) && bSet.has(ra);
    if (aHas || bHas) hits.push(rule);
  }
  return hits;
}

export async function interactionCheckForMeds(meds) {
  // meds: [{drug_name, rxnorm_cui}]
  // 1) Ensure RxCUIs where possible
  const enriched = [];
  for (const m of meds) {
    let rxcui = m.rxnorm_cui;
    if (!rxcui) {
      try { rxcui = await approximateTermToRxCui(m.drug_name); } catch { /* ignore */ }
    }
    let ingredients = [];
    if (rxcui) {
      try { ingredients = await rxcuiToIngredients(rxcui); } catch { /* ignore */ }
    }
    enriched.push({ ...m, rxnorm_cui: rxcui || null, ingredients });
  }

  // 2) Pairwise ONCHigh-style match
  const pairs = [];
  for (let i=0; i<enriched.length; i++) {
    for (let j=i+1; j<enriched.length; j++) {
      const a = enriched[i], b = enriched[j];
      const rules = matchOnchigh(a.ingredients, b.ingredients, a.drug_name, b.drug_name);
      if (rules.length) {
        pairs.push({
          a: { drug_name: a.drug_name, rxcui: a.rxnorm_cui, ingredients: a.ingredients },
          b: { drug_name: b.drug_name, rxcui: b.rxnorm_cui, ingredients: b.ingredients },
          rules
        });
      }
    }
  }

  // 3) Label-based interaction hints (best-effort)
  let labelHints = [];
  try {
    const joined = enriched.map(e => e.drug_name).slice(0, 3); // keep it small to avoid rate-limits
    const hints = [];
    for (const term of joined) {
      const data = await searchDrugLabels(term, 1);
      hints.push(...extractInteractionText(data).map(x => ({ query: term, ...x })));
    }
    labelHints = hints;
  } catch {
    labelHints = [];
  }

  return { enriched, pairs, labelHints };
}
