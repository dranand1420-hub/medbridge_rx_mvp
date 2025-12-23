// RxNorm / RxNav APIs (NLM)
// Used here for ingredient lookup (for interaction matching) and optional term → RxCUI mapping.

const RXNORM_BASE = "https://rxnav.nlm.nih.gov/REST";

export async function approximateTermToRxCui(term) {
  // Approximate term search
  const url = `${RXNORM_BASE}/approximateTerm.json?term=${encodeURIComponent(term)}&maxEntries=1`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`RxNorm approximateTerm failed: ${resp.status}`);
  const data = await resp.json();
  const cand = data?.approximateGroup?.candidate?.[0];
  return cand?.rxcui || null;
}

export async function rxcuiToIngredients(rxcui) {
  // Get related IN (ingredient) concepts
  const url = `${RXNORM_BASE}/rxcui/${encodeURIComponent(rxcui)}/related.json?tty=IN`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`RxNorm related(IN) failed: ${resp.status}`);
  const data = await resp.json();
  const groups = data?.relatedGroup?.conceptGroup ?? [];
  const ingGroup = groups.find(g => g.tty === "IN");
  const props = ingGroup?.conceptProperties ?? [];
  return props.map(p => (p.name || "").toLowerCase()).filter(Boolean);
}
