// Study database: stores and returns the anonymous usage events sent by analytics.js.
// POST /api/events  body: one event or an array of events  → saved as one blob per batch
// GET  /api/events                                         → every event, oldest first
// Storage: Netlify Blobs (built into Netlify, no separate database account needed).
import { getStore } from "@netlify/blobs";

const FIELDS = {
  id: "s", sid: "s", device: "s", type: "s", screen: "s", lang: "s", t_utc: "n", iso: "s", elapsed_ms: "n",
  vw: "n", vh: "n", route: "s", mode: "s", step: "n", steps: "n", help: "b", from: "s", reason: "s",
  act: "s", value: "s", label: "s", x: "n", y: "n", hit: "b",
};
function clean(e) {
  if (!e || typeof e !== "object") return null;
  const out = {};
  for (const [k, t] of Object.entries(FIELDS)) {
    const v = e[k];
    if (v === undefined || v === null) continue;
    if (t === "s" && typeof v === "string") out[k] = v.slice(0, 120);
    else if (t === "n" && typeof v === "number" && Number.isFinite(v)) out[k] = v;
    else if (t === "b" && typeof v === "boolean") out[k] = v;
  }
  return out.sid && out.type && out.t_utc ? out : null;
}
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export default async (req) => {
  const store = getStore({ name: "wayfinding-events", consistency: "strong" });
  if (req.method === "POST") {
    let body;
    try { body = JSON.parse(await req.text()); } catch { return json({ error: "bad json" }, 400); }
    const events = (Array.isArray(body) ? body : [body]).slice(0, 300).map(clean).filter(Boolean);
    if (!events.length) return json({ saved: 0 });
    const key = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    await store.setJSON(key, events);
    return json({ saved: events.length });
  }
  if (req.method === "GET") {
    const { blobs } = await store.list();
    const all = [];
    for (let i = 0; i < blobs.length; i += 50) {
      const part = await Promise.all(blobs.slice(i, i + 50).map((b) => store.get(b.key, { type: "json" })));
      part.forEach((arr) => Array.isArray(arr) && all.push(...arr));
    }
    // the same event can arrive twice (retry after a lost reply): keep one
    const seen = new Set();
    const events = all.filter((e) => (e.id && seen.has(e.id) ? false : (seen.add(e.id), true)))
      .sort((a, b) => a.t_utc - b.t_utc);
    return json({ count: events.length, events });
  }
  return json({ error: "method not allowed" }, 405);
};

export const config = { path: "/api/events" };
