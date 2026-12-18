/* Study data dashboard (analytics.html).
   Reads every event from /api/events (Netlify Function → Netlify Blobs). When that is not
   reachable (GitHub Pages, a local server) it falls back to the events this browser stored. */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const DEST = window.DESTINATIONS || [];
  const ROUTES = window.ROUTES || {};
  const destName = (id) => { const d = DEST.find((x) => x.id === id); return d ? d.name.split(" · ")[0] : id || "–"; };
  const median = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const pct = (a, b) => (b ? Math.round((a / b) * 100) + "%" : "–");
  const dur = (ms) => ms == null ? "–" : ms < 1000 ? `${Math.round(ms)} ms` : ms < 60000 ? `${(ms / 1000).toFixed(ms < 10000 ? 1 : 0)} s` : `${Math.floor(ms / 60000)} min ${Math.round((ms % 60000) / 1000)} s`;
  const iso = (t) => new Date(t).toISOString().replace("T", " ").slice(0, 23);

  let ALL = [], EVENTS = [], SESSIONS = [], selected = null, source = "";
  let period = 0;
  try { period = Number(localStorage.getItem("wf-dash-period") || 0); } catch (e) {}

  /* ---------- sample sessions (analytics.html?sample) ----------
     Clearly labelled demo data: 6 made-up visitors in the last hour, so the dashboard
     can be shown with something in it. Never mixed into the CSV/JSON as real data
     without the "sample" flag, and the sids start with "sample-". */
  // On with ?sample or the "Sample data" button (remembered for this tab)
  let SAMPLE = /[?&]sample\b/.test(location.search);

  function makeSample() {
    const R = Math.random, pick = (a) => a[Math.floor(R() * a.length)], between = (a, b) => a + R() * (b - a);
    const ev = [], now = Date.now();
    const plans = [
      { dest: "lib", outcome: "arrived" }, { dest: "cube", outcome: "arrived" }, { dest: "event", outcome: "arrived" },
      { dest: "service", outcome: "arrived" }, { dest: pick(["lib", "event"]), outcome: "dropped" }, { dest: pick(["cube", "service"]), outcome: "kiosk-only" },
    ].sort(() => R() - 0.5);
    plans.forEach((pl, n) => {
      const sid = "sample-" + Math.random().toString(36).slice(2, 8);
      const lang = R() < 0.35 ? "de" : "en";
      let t = now - between(4, 58) * 60000;        // somewhere in the last hour
      const t0 = t;
      const add = (device, type, screen, extra = {}) => ev.push(Object.assign({
        id: Math.random().toString(36).slice(2, 10), sid, device, type, screen, lang, sample: true,
        t_utc: Math.round(t), iso: new Date(t).toISOString(), elapsed_ms: Math.round(t - t0),
        vw: device === "kiosk" ? 1080 : 390, vh: device === "kiosk" ? 1920 : 844,
      }, extra));
      const tap = (device, screen, act, value, x, y, label) => add(device, "click", screen, { act, value, label, x: x + between(-0.04, 0.04), y: y + between(-0.02, 0.02) });
      // kiosk
      add("kiosk", "session_start", "kiosk:intro", { from: "kiosk" });
      add("kiosk", "view", "kiosk:intro");
      t += between(3, 12) * 1000;
      if (R() < 0.5) {   // went via the campus map
        tap("kiosk", "kiosk:intro", "start", "", 0.5, 0.93, "See all places on the campus map");
        t += 400; add("kiosk", "view", "kiosk:welcome");
        t += between(4, 15) * 1000;
        if (R() < 0.25) { tap("kiosk", "kiosk:welcome", "help", "", 0.3, 0.95, "Need help?"); t += between(5, 10) * 1000; tap("kiosk", "kiosk:welcome", "closehelp", "", 0.5, 0.92, "Close"); t += 2000; }
        tap("kiosk", "kiosk:welcome", "select", pl.dest, ["cube", "event"].includes(pl.dest) ? 0.27 : 0.73, ["cube", "lib"].includes(pl.dest) ? 0.58 : 0.79, "");
      } else {
        tap("kiosk", "kiosk:intro", "select", pl.dest, ["cube", "event"].includes(pl.dest) ? 0.27 : 0.73, ["cube", "lib"].includes(pl.dest) ? 0.8 : 0.87, "");
      }
      t += 300; add("kiosk", "view", "kiosk:qr:" + pl.dest, { route: pl.dest });
      if (pl.outcome === "kiosk-only") { t += 60000; add("kiosk", "session_end", "kiosk:qr:" + pl.dest, { reason: "idle" }); return; }
      // phone (QR scanned)
      t += between(6, 20) * 1000;
      let mode, base = pl.dest;
      add("phone", "session_start", "phone:list", { from: "qr", route: pl.dest });
      if (ROUTES[pl.dest] && ROUTES[pl.dest].stepFree) {
        add("phone", "view", "phone:choice:" + pl.dest, { route: pl.dest });
        t += between(3, 8) * 1000; mode = R() < 0.5 ? "lift" : "stairs";
        tap("phone", "phone:choice:" + pl.dest, "mode", mode, 0.5, mode === "lift" ? 0.33 : 0.43, mode === "lift" ? "Yes, step-free" : "No, stairs are fine");
        base = pl.dest + "/" + mode;
      }
      const r = ROUTES[pl.dest] || { steps: new Array(8) }, steps = (mode === "lift" && r.stepFree && r.stepFree.steps ? r.stepFree.steps : r.steps).length;
      const ctx = { route: pl.dest, mode, steps };
      t += 400; add("phone", "view", "phone:overview:" + base, ctx);
      t += between(5, 15) * 1000; tap("phone", "phone:overview:" + base, "start", "", 0.5, 0.94, "Start directions");
      const last = pl.outcome === "dropped" ? 2 + Math.floor(R() * 3) : steps;
      for (let i = 1; i <= last; i++) {
        t += 400; add("phone", "view", "phone:step:" + base + "/" + i, Object.assign({ step: i }, ctx));
        t += between(8, 28) * 1000;
        if (i > 1 && R() < 0.12) { tap("phone", "phone:step:" + base + "/" + i, "prev", "", 0.15, 0.94, "Previous step"); t += 400; add("phone", "view", "phone:step:" + base + "/" + (i - 1), Object.assign({ step: i - 1 }, ctx)); t += between(5, 10) * 1000; tap("phone", "phone:step:" + base + "/" + (i - 1), "next", "", 0.65, 0.94, "Next step"); t += 400; add("phone", "view", "phone:step:" + base + "/" + i, Object.assign({ step: i }, ctx)); t += between(4, 9) * 1000; }
        if (i < last || pl.outcome === "arrived") tap("phone", "phone:step:" + base + "/" + i, "next", "", 0.65, 0.94, i === steps ? "I’ve arrived" : "Next step");
      }
      if (pl.outcome === "arrived") { t += 400; add("phone", "view", "phone:arrived:" + base, ctx); add("phone", "arrive", "phone:arrived:" + base, ctx); }
    });
    return ev.filter((e) => e.t_utc <= now);
  }
  let sampleEv = null;
  function sampleOn(on) {   // same sample for this tab, so a reload or the live refresh doesn't reshuffle it
    SAMPLE = on; sampleEv = null;
    try { sessionStorage.setItem("wf-sample-on", on ? "1" : "0"); } catch (e) {}
    if (on) {
      try { sampleEv = JSON.parse(sessionStorage.getItem("wf-sample") || "null"); } catch (e) {}
      if (!sampleEv) { sampleEv = makeSample(); try { sessionStorage.setItem("wf-sample", JSON.stringify(sampleEv)); } catch (e) {} }
    }
    const b = document.getElementById("sample"); if (b) b.setAttribute("aria-pressed", on);
  }
  sampleOn(SAMPLE);

  let lastCount = -1;
  async function load(quiet) {
    if (!quiet) $("sub").textContent = "Loading…";
    try {
      const r = await fetch("/api/events", { cache: "no-store" });
      if (!r.ok) throw new Error(r.status);
      ALL = (await r.json()).events || [];
      source = '<span class="src live">Live · Netlify database</span>';
    } catch (e) {
      try { ALL = JSON.parse(localStorage.getItem("wf-log") || "[]"); } catch (er) { ALL = []; }
      source = '<span class="src">This browser only · database not reachable</span>';
    }
    if (sampleEv) { ALL = ALL.concat(sampleEv); source += ' <span class="src sample">Includes 6 sample sessions (made up, not participants)</span>'; }
    ALL.sort((a, b) => a.t_utc - b.t_utc);
    if (quiet && ALL.length === lastCount) return;   // nothing new: don't redraw
    lastCount = ALL.length;
    build();
  }
  // Live: redraw as soon as the kiosk (another tab in this browser) records something, and check every 5 s
  window.addEventListener("storage", (e) => { if (e.key === "wf-log") load(true); });
  setInterval(() => { if (!document.hidden) load(true); }, 5000);

  /* ---------- sessions ---------- */
  function build() {
    const since = period ? Date.now() - period * 86400000 : 0;
    EVENTS = ALL.filter((e) => e.t_utc >= since);
    const by = new Map();
    EVENTS.forEach((e) => { if (!by.has(e.sid)) by.set(e.sid, []); by.get(e.sid).push(e); });
    SESSIONS = [...by.entries()].map(([sid, ev]) => session(sid, ev)).sort((a, b) => b.start - a.start);

    document.querySelectorAll("#period button").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.d) === period)));
    $("title").textContent = period ? `Study data, last ${period === 1 ? "24 hours" : period + " days"}` : "Study data, all time";
    $("sub").innerHTML = `${source} &nbsp;<b>${EVENTS.length}</b> events · <b>${SESSIONS.length}</b> sessions · updated ${new Date().toLocaleString("en-GB")}`;

    kpis(); funnel(); langs(); nav(); destTable(); stepTable(); days(); buttons(); heatControls(); sessionsTable();
    if (selected && !SESSIONS.find((s) => s.sid === selected)) selected = null;
    detail();
  }

  function session(sid, ev) {
    const k = ev.filter((e) => e.device === "kiosk"), p = ev.filter((e) => e.device === "phone");
    const qr = [...new Set(k.filter((e) => e.type === "view" && /^kiosk:qr:/.test(e.screen)).map((e) => e.screen.split(":")[2]))];
    const chosen = k.filter((e) => e.type === "click" && e.act === "select").map((e) => e.value);
    const stepViews = p.filter((e) => e.type === "view" && e.step);
    const arrive = p.find((e) => e.type === "arrive");
    const dest = (p.find((e) => e.route) || {}).route || qr[qr.length - 1] || "";
    const mode = (p.slice().reverse().find((e) => e.mode) || {}).mode || "";
    const total = (p.find((e) => e.steps) || {}).steps || (ROUTES[dest] ? ROUTES[dest].steps.length : 0);
    const end = ev.find((e) => e.type === "session_end");
    const first = ev[0], last = ev[ev.length - 1];
    // One phone session can open several destinations: each one is a separate visit
    const routes = [...new Set(p.filter((e) => e.route).map((e) => e.route))];
    const visits = routes.map((route) => {
      const re = p.filter((e) => e.route === route), sv = re.filter((e) => e.type === "view" && e.step), ar = re.find((e) => e.type === "arrive");
      return {
        sid, route, mode: (re.slice().reverse().find((e) => e.mode) || {}).mode || "",
        total: (re.find((e) => e.steps) || {}).steps || (ROUTES[route] ? ROUTES[route].steps.length : 0),
        started: sv.length > 0, maxStep: sv.length ? Math.max(...sv.map((e) => e.step)) : 0,
        arrived: !!ar, navTime: ar && sv.length ? ar.t_utc - sv[0].t_utc : null,
        backs: re.filter((e) => e.type === "click" && e.act === "prev").length,
      };
    });
    return {
      sid, ev, kiosk: k.length > 0, phone: p.length > 0, qr, chosen, dest, mode, total, visits, routes,
      kioskEnd: k.length ? k[k.length - 1].t_utc : null,
      start: first.t_utc, end: last.t_utc, length: last.t_utc - first.t_utc,
      lang: (ev.find((e) => e.type === "session_start") || first).lang || "en",
      langPhone: (p[0] || {}).lang,
      started: stepViews.length > 0,
      maxStep: stepViews.length ? Math.max(...stepViews.map((e) => e.step)) : 0,
      arrived: !!arrive,
      timeToArrive: arrive ? arrive.elapsed_ms : null,
      navTime: arrive && stepViews.length ? arrive.t_utc - stepViews[0].t_utc : null,
      backs: p.filter((e) => e.type === "click" && e.act === "prev").length,
      helps: ev.filter((e) => e.type === "click" && e.act === "help").length,
      taps: ev.filter((e) => e.type === "click").length,
      endedBy: arrive ? "Arrived" : end ? (end.reason === "idle" ? "Kiosk timeout" : end.reason) : "Left open",
    };
  }
  const kioskS = () => SESSIONS.filter((s) => s.kiosk);
  const phoneS = () => SESSIONS.filter((s) => s.phone);
  const visitsAll = () => SESSIONS.flatMap((s) => s.visits);

  /* ---------- top numbers ---------- */
  function card(v, label, sub) { return `<div class="kpi"><b>${esc(v)}</b><span>${label}</span>${sub ? `<em>${sub}</em>` : ""}</div>`; }
  function kpis() {
    const k = kioskS(), shown = k.filter((s) => s.qr.length), scanned = k.filter((s) => s.phone);
    const ph = visitsAll(), arrived = ph.filter((s) => s.arrived), arrS = SESSIONS.filter((s) => s.arrived);
    const clicks = EVENTS.filter((e) => e.type === "click");
    const kc = clicks.filter((e) => e.device === "kiosk").length;
    $("kpis").innerHTML = [
      card(k.length, "Kiosk sessions", k.length ? `median ${dur(median(k.map((s) => s.kioskEnd - s.start)))} at the kiosk` : ""),
      card(shown.length, "QR codes shown", k.length ? `${pct(shown.length, k.length)} of kiosk sessions` : ""),
      card(scanned.length, "QR codes scanned", shown.length ? `${pct(scanned.length, shown.length)} of codes shown` : ""),
      card(arrived.length, "Arrivals", ph.length ? `${pct(arrived.length, ph.length)} of ${ph.length} routes opened on a phone` : ""),
      card(dur(median(arrS.map((s) => s.timeToArrive).filter((x) => x != null))), "Median time to arrive", "first tap → “I’ve arrived”"),
      card(clicks.length, "Taps recorded", `${kc} kiosk · ${clicks.length - kc} phone`),
    ].join("");
  }

  function funnel() {
    const k = kioskS();
    const rows = [
      ["Kiosk sessions", k.length],
      ["Destination chosen", k.filter((s) => s.qr.length).length],
      ["QR code scanned", k.filter((s) => s.phone).length],
      ["Started the steps", k.filter((s) => s.started).length],
      ["Arrived", k.filter((s) => s.arrived).length],
    ];
    const max = Math.max(1, rows[0][1]);
    $("funnel").innerHTML = rows.map(([l, n], i) => `<div class="row"><span>${l}${i ? `<small>${pct(n, rows[i - 1][1])}</small>` : ""}</span><div class="track"><i style="width:${(n / max) * 100}%"></i></div><span class="n">${n}</span></div>`).join("");
    const toArrive = median(k.filter((s) => s.arrived).map((s) => s.navTime).filter((x) => x != null));
    $("funnel-note").textContent = k.length
      ? `${rows[4][1]} of ${k.length} kiosk sessions ended with “I’ve arrived”.` + (toArrive != null ? ` Median time from the first phone step to arrival: ${dur(toArrive)}.` : "")
      : "No kiosk sessions in this period yet.";
  }

  function langs() {
    const k = kioskS(), ph = phoneS();
    const cnt = (arr, f) => ({ en: arr.filter((s) => (f(s) || "en") === "en").length, de: arr.filter((s) => f(s) === "de").length });
    const a = cnt(k, (s) => s.lang), b = cnt(ph, (s) => s.langPhone);
    const multi = ph.filter((s) => ROUTES[s.dest] && ROUTES[s.dest].stepFree);
    const lift = multi.filter((s) => s.mode === "lift").length, stairs = multi.filter((s) => s.mode === "stairs").length;
    $("langs").innerHTML = `<table><thead><tr><th></th><th class="num">English</th><th class="num">Deutsch</th></tr></thead><tbody>
      <tr><td>Kiosk sessions</td><td class="num">${a.en}</td><td class="num">${a.de}</td></tr>
      <tr><td>Phone visits</td><td class="num">${b.en}</td><td class="num">${b.de}</td></tr></tbody></table>
      <table style="margin-top:14px"><thead><tr><th></th><th class="num">Lift</th><th class="num">Stairs</th><th class="num">Not chosen</th></tr></thead><tbody>
      <tr><td>Service Hub visits</td><td class="num">${lift}</td><td class="num">${stairs}</td><td class="num">${multi.length - lift - stairs}</td></tr></tbody></table>
      <p class="note dim">Only the Service Hub offers stairs or the lift; the other routes have one version.</p>`;
  }

  function nav() {
    const started = visitsAll().filter((s) => s.started), arrived = started.filter((s) => s.arrived);
    const done = started.filter((s) => s.total).map((s) => Math.min(1, s.maxStep / s.total));
    const clicks = EVENTS.filter((e) => e.type === "click");
    const missed = clicks.filter((e) => !e.hit).length;
    $("nav").innerHTML = [
      card(pct(arrived.length, started.length), "Arrival success", `${arrived.length} of ${started.length} who started the steps`),
      card(dur(median(arrived.map((s) => s.navTime).filter((x) => x != null))), "Navigation time", "median, first step → arrival"),
      card(done.length ? Math.round((done.reduce((a, b) => a + b, 0) / done.length) * 100) + "%" : "–", "Steps completed", "average share of the route"),
      card(started.filter((s) => s.backs).length, "Went back", "routes where “Previous step” was used"),
      card(SESSIONS.reduce((a, s) => a + s.helps, 0), "Help requests", "“Need help?” on the kiosk"),
      card(pct(missed, clicks.length), "Missed taps", `${missed} taps hit no button`),
    ].join("");
  }

  function destTable() {
    const k = kioskS();
    const rows = DEST.map((d) => {
      const ph = visitsAll().filter((s) => s.route === d.id), st = ph.filter((s) => s.started), arr = ph.filter((s) => s.arrived);
      return `<tr><td><b>${esc(d.name.split(" · ")[0])}</b> <span class="dim">${esc(d.name.split(" · ").slice(1).join(" · "))}</span></td>
        <td class="num">${k.reduce((a, s) => a + s.chosen.filter((v) => v === d.id).length, 0)}</td>
        <td class="num">${k.filter((s) => s.qr.includes(d.id)).length}</td>
        <td class="num">${k.filter((s) => s.phone && s.routes.includes(d.id)).length}</td>
        <td class="num">${ph.length}</td>
        <td class="num">${st.length}</td>
        <td class="num">${arr.length}</td>
        <td class="num">${pct(arr.length, st.length)}</td>
        <td class="num">${dur(median(arr.map((s) => s.navTime).filter((x) => x != null)))}</td>
        <td class="num">${ROUTES[d.id] ? ROUTES[d.id].steps.length : "–"}</td></tr>`;
    }).join("");
    $("dest").innerHTML = `<table><thead><tr><th>Destination</th><th class="num">Tapped at kiosk</th><th class="num">QR shown</th><th class="num">Scanned</th><th class="num">Phone visits</th><th class="num">Started</th><th class="num">Arrived</th><th class="num">Arrival rate</th><th class="num">Median nav time</th><th class="num">Steps</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  /* time on each screen = until the next screen on the same device */
  function dwell(device) {
    const out = [];
    SESSIONS.forEach((s) => {
      const v = s.ev.filter((e) => e.device === device && (e.type === "view" || e.type === "session_end" || e.type === "arrive"));
      for (let i = 0; i < v.length - 1; i++) if (v[i].type === "view") {
        const ms = v[i + 1].t_utc - v[i].t_utc;
        if (ms >= 0 && ms < 300000) out.push({ e: v[i], ms });
      }
    });
    return out;
  }
  function stepTable() {
    const d = dwell("phone").filter((x) => x.e.step);
    const key = (e) => e.route + (e.mode && ROUTES[e.route] && ROUTES[e.route].stepFree ? "/" + e.mode : "");
    const groups = {};
    d.forEach(({ e, ms }) => { const g = (groups[key(e)] = groups[key(e)] || {}); (g[e.step] = g[e.step] || []).push(ms); });
    const keys = Object.keys(groups).sort((a, b) => DEST.findIndex((x) => x.id === a.split("/")[0]) - DEST.findIndex((x) => x.id === b.split("/")[0]));
    if (!keys.length) { $("steps").innerHTML = '<div class="empty">No phone steps in this period yet.</div>'; }
    else {
      const maxSteps = Math.max(...keys.map((k) => Math.max(...Object.keys(groups[k]).map(Number), ROUTES[k.split("/")[0]] ? ROUTES[k.split("/")[0]].steps.length : 0)));
      const hi = Math.max(...keys.flatMap((k) => Object.values(groups[k]).map(median)));
      const cell = (a) => {
        if (!a) return '<td class="num dim">·</td>';
        const m = median(a), t = hi ? m / hi : 0;
        return `<td class="num" title="${a.length} visit${a.length === 1 ? "" : "s"}" style="background:rgba(242,106,33,${(0.08 + t * 0.5).toFixed(2)})">${(m / 1000).toFixed(1)} s</td>`;
      };
      $("steps").innerHTML = `<table><thead><tr><th>Route · step</th>${Array.from({ length: maxSteps }, (_, i) => `<th class="num">${i + 1}</th>`).join("")}</tr></thead><tbody>
        ${keys.map((k) => { const [r, m] = k.split("/"); return `<tr><td><b>${esc(destName(r))}</b>${m ? ` <span class="dim">${m}</span>` : ""}</td>${Array.from({ length: maxSteps }, (_, i) => cell(groups[k][i + 1])).join("")}</tr>`; }).join("")}</tbody></table>`;
    }
    const kind = (s) => s === "kiosk:intro" ? "Welcome" : s === "kiosk:welcome" ? "Destination list" : /^kiosk:qr/.test(s) ? "QR code screen" : null;
    const kg = {};
    dwell("kiosk").forEach(({ e, ms }) => { const k = kind(e.screen); if (k) (kg[k] = kg[k] || []).push(ms); });
    $("kiosk-times").textContent = Object.keys(kg).length
      ? "Kiosk, median time on each screen: " + ["Welcome", "Destination list", "QR code screen"].filter((k) => kg[k]).map((k) => `${k} ${dur(median(kg[k]))} (${kg[k].length})`).join(" · ")
      : "";
  }

  /* ---------- per day ---------- */
  function days() {
    const dayKey = (t) => new Date(t).toISOString().slice(0, 10);
    const span = period || Math.max(7, Math.ceil((Date.now() - (ALL[0] ? ALL[0].t_utc : Date.now())) / 86400000) + 1);
    const n = Math.min(Math.max(span, 7), 90);
    const list = Array.from({ length: n }, (_, i) => dayKey(Date.now() - (n - 1 - i) * 86400000));
    const series = [
      ["Kiosk sessions", kioskS().map((s) => s.start)],
      ["QR scans", kioskS().filter((s) => s.phone).map((s) => s.ev.find((e) => e.device === "phone").t_utc)],
      ["Arrivals", EVENTS.filter((e) => e.type === "arrive").map((e) => e.t_utc)],
    ];
    $("days").innerHTML = series.map(([label, ts]) => {
      const c = {}; ts.forEach((t) => (c[dayKey(t)] = (c[dayKey(t)] || 0) + 1));
      const max = Math.max(1, ...list.map((d) => c[d] || 0));
      return `<section class="card c4"><h2>${label} per day</h2><div class="big">${ts.length}</div>
        <div class="spark">${list.map((d) => `<i title="${d}: ${c[d] || 0}" style="height:${((c[d] || 0) / max) * 100}%"></i>`).join("")}</div>
        <div class="spark-x"><span>${list[0]}</span><span>${list[list.length - 1]}</span></div></section>`;
    }).join("");
  }

  /* ---------- taps ---------- */
  const NICE = { next: "Next step", prev: "Previous step", start: "Start / Let’s go", done: "Done", back: "Back to destinations", help: "Need help?", closehelp: "Close help", mode: "Lift or stairs", view: "Photos / Text", choose: "Choose another place" };
  function btnName(e) {
    if (!e.hit) return "Missed (no button)";
    if (e.act === "select") return `Destination: ${destName(e.value)}`;
    if (e.act === "lang") return `Language: ${(e.value || "").toUpperCase()}`;
    if (e.act === "link") { const m = /#([a-z]+)/.exec(e.value || ""); return m && DEST.find((d) => d.id === m[1]) ? `Destination: ${destName(m[1])}` : e.label ? `Link: ${e.label}` : "Link"; }
    if (e.act === "next" && /arrived/i.test(e.label || "")) return "I’ve arrived";
    if (e.act === "start" && e.device === "kiosk") return "Let’s go";
    if (e.act === "start") return "Start directions";
    if (e.act === "mode") return /stair/i.test(e.value || e.label || "") ? "Stairs" : "Lift (step-free)";
    return NICE[e.act] || e.label || e.act;
  }
  function barList(rows, el) {
    const max = Math.max(1, ...rows.map((r) => r[1]));
    $(el).innerHTML = rows.length ? rows.map(([k, n]) => `<div class="row"><span title="${esc(k)}">${esc(k)}</span><div class="track"><i style="width:${(n / max) * 100}%"></i></div><span class="n">${n}</span></div>`).join("") : '<div class="empty">No taps yet.</div>';
  }
  function count(evts) { const m = {}; evts.forEach((e) => { const k = btnName(e); m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); }
  function buttons() {
    ["kiosk", "phone"].forEach((d) => barList(count(EVENTS.filter((e) => e.type === "click" && e.device === d)).slice(0, 12), "btn-" + d));
  }

  function screenName(s) {
    const [dev, view, path] = s.split(":");
    if (dev === "kiosk") return view === "intro" ? "Kiosk · Welcome" : view === "welcome" ? "Kiosk · Destination list" : view === "qr" ? `Kiosk · QR code · ${destName(path)}` : s;
    if (view === "list") return "Phone · Destination list";
    const [r, a, b] = (path || "").split("/");
    if (view === "step") return `Phone · ${destName(r)} · step ${b || a}${b ? ` (${a})` : ""}`;
    return `Phone · ${destName(r)} · ${view === "overview" ? "overview" : view === "choice" ? "lift or stairs" : view}${a && view !== "choice" ? ` (${a})` : ""}`;
  }
  function screenUrl(s) {
    const [dev, view, path] = s.split(":");
    if (dev === "kiosk") return `kiosk.html?noTrack=1${view === "qr" && path ? "#" + path : view === "welcome" ? "#start" : ""}`;
    if (view === "list" || !path) return "route.html?noTrack=1";
    if (view === "arrived") return `route.html?noTrack=1#${path}/arrived`;
    return `route.html?noTrack=1#${path}`;
  }
  const seg = (id) => document.querySelector(`#${id} [aria-pressed="true"]`).dataset.v;
  const SIZES = { kiosk: { w: 450, h: 828 }, phone: { w: 390, h: 844 } };
  function allScreens(dev) {
    if (dev === "kiosk") return ["kiosk:intro", "kiosk:welcome", ...DEST.map((d) => "kiosk:qr:" + d.id)];
    const out = ["phone:list"];
    DEST.forEach((d) => {
      const r = ROUTES[d.id]; if (!r) return;
      const modes = r.stepFree ? ["lift", "stairs"] : [null];
      if (r.stepFree) out.push("phone:choice:" + d.id);
      modes.forEach((m) => {
        const base = m ? d.id + "/" + m : d.id;
        const n = (m === "lift" && r.stepFree.steps ? r.stepFree.steps : r.steps).length;
        out.push("phone:overview:" + base);
        for (let i = 1; i <= n; i++) out.push("phone:step:" + base + "/" + i);
        out.push("phone:arrived:" + base);
      });
    });
    return out;
  }
  function heatControls() {
    const dev = seg("hm-device"), prev = $("hm-screen").value;
    const c = {};
    EVENTS.filter((e) => e.type === "click" && e.device === dev && e.x != null).forEach((e) => (c[e.screen] = (c[e.screen] || 0) + 1));
    // Every screen of the device in journey order (also ones nobody tapped yet), then any others seen in the data
    const all = allScreens(dev);
    Object.keys(c).forEach((k) => { if (!all.includes(k)) all.push(k); });
    const list = all.map((k) => [k, c[k] || 0]);
    $("hm-screen").innerHTML = list.map(([s, n]) => `<option value="${esc(s)}">${esc(screenName(s))} · ${n} tap${n === 1 ? "" : "s"}</option>`).join("");
    if (list.some(([s]) => s === prev)) $("hm-screen").value = prev;
    drawHeat();
  }
  let frameKey = "";
  function drawHeat() {
    const dev = seg("hm-device"), screen = $("hm-screen").value;
    const size = SIZES[dev], stage = $("hm-stage"), inner = $("hm-inner");
    const scale = Math.min(1, (stage.clientWidth || 380) / size.w);
    stage.style.height = `${size.h * scale}px`;
    inner.style.transform = `scale(${scale})`;
    const pts = EVENTS.filter((e) => e.type === "click" && e.device === dev && e.screen === screen && e.x != null);
    const hits = pts.filter((e) => e.hit).length;
    $("hm-stats").innerHTML = `<div><b>${pts.length}</b><span>taps on this screen</span></div><div><b>${pct(hits, pts.length)}</b><span>hit a button</span></div><div><b>${pts.length - hits}</b><span>missed</span></div>`;
    barList(count(pts).slice(0, 8), "hm-top");
    const key = dev + "|" + screen;
    if (key !== frameKey) {
      frameKey = key;
      inner.innerHTML = `<iframe title="Screen preview" width="${size.w}" height="${size.h}" src="${screenUrl(screen)}" tabindex="-1"></iframe><canvas></canvas>`;
      inner.querySelector("iframe").addEventListener("load", () => setTimeout(() => paint(dev, pts), 400));
    } else paint(dev, pts);
  }
  function paint(dev, pts) {
    const inner = $("hm-inner"), frame = inner.querySelector("iframe"), cv = inner.querySelector("canvas");
    if (!frame || !cv) return;
    let r = { left: 0, top: 0, width: SIZES[dev].w, height: SIZES[dev].h };
    if (dev === "kiosk") { try { const k = frame.contentDocument.querySelector(".kiosk"); if (k) r = k.getBoundingClientRect(); } catch (e) {} }
    Object.assign(cv.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    cv.width = Math.round(r.width); cv.height = Math.round(r.height);
    const ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!pts.length) return;
    if (seg("hm-mode") === "dots") {
      pts.forEach((p) => {
        ctx.beginPath(); ctx.arc(p.x * cv.width, p.y * cv.height, 9, 0, Math.PI * 2);
        ctx.fillStyle = p.hit ? "rgba(242,106,33,.85)" : "rgba(31,29,27,.75)"; ctx.fill();
        ctx.lineWidth = 2.5; ctx.strokeStyle = "#fff"; ctx.stroke();
      });
      return;
    }
    const rad = Math.max(18, cv.width * 0.07);
    const a = document.createElement("canvas"); a.width = cv.width; a.height = cv.height;
    const ac = a.getContext("2d");
    const strength = Math.min(0.5, Math.max(0.12, 3 / Math.sqrt(pts.length)));
    pts.forEach((p) => {
      const x = p.x * cv.width, y = p.y * cv.height, g = ac.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, `rgba(0,0,0,${strength})`); g.addColorStop(1, "rgba(0,0,0,0)");
      ac.fillStyle = g; ac.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    });
    const img = ac.getImageData(0, 0, a.width, a.height), d = img.data;
    const stops = [[0, 90, 255], [0, 200, 83], [255, 214, 0], [255, 61, 0]];
    for (let i = 0; i < d.length; i += 4) {
      const v = d[i + 3] / 255;
      if (v < 0.02) { d[i + 3] = 0; continue; }
      const f = Math.min(0.999, v) * (stops.length - 1), k = Math.floor(f), t = f - k;
      for (let c = 0; c < 3; c++) d[i + c] = stops[k][c] + (stops[k + 1][c] - stops[k][c]) * t;
      d[i + 3] = Math.min(220, 90 + v * 200);
    }
    ctx.putImageData(img, 0, 0);
  }

  /* ---------- sessions ---------- */
  function sessionsTable() {
    if (!SESSIONS.length) { $("sessions").innerHTML = '<div class="empty">No sessions in this period. Open the kiosk, tap a destination and scan the QR code.</div>'; return; }
    $("sessions").innerHTML = `<table><thead><tr><th>Session</th><th>Start (UTC)</th><th class="num">Start (UTC ms)</th><th class="num">Length</th><th>Devices</th><th>Lang</th><th>Destination</th><th class="num">Steps</th><th>Ended by</th><th class="num">Taps</th></tr></thead><tbody>
      ${SESSIONS.map((s) => `<tr class="pick ${s.sid === selected ? "sel" : ""}" data-sid="${esc(s.sid)}">
        <td><code>${esc(s.sid)}</code></td><td style="white-space:nowrap">${iso(s.start)}</td><td class="num">${s.start}</td><td class="num">${dur(s.length)}</td>
        <td style="white-space:nowrap">${s.kiosk ? '<span class="tag t-kiosk">kiosk</span> ' : ""}${s.phone ? '<span class="tag t-phone">phone</span>' : ""}</td>
        <td>${esc((s.lang || "").toUpperCase())}</td>
        <td>${esc((s.routes.length ? s.routes : [s.dest]).map(destName).join(", "))}</td>
        <td class="num">${s.visits.filter((v) => v.started).map((v) => `${v.maxStep}/${v.total}`).join(", ") || "–"}</td>
        <td>${s.arrived ? `<span class="tag yes">Arrived${s.visits.filter((v) => v.arrived).length > 1 ? " ×" + s.visits.filter((v) => v.arrived).length : ""}</span>` : esc(s.endedBy)}</td>
        <td class="num">${s.taps}</td></tr>`).join("")}</tbody></table>`;
  }
  $("sessions").addEventListener("click", (e) => {
    const tr = e.target.closest("tr[data-sid]");
    if (!tr) return;
    selected = selected === tr.dataset.sid ? null : tr.dataset.sid;
    sessionsTable(); detail();
    if (selected) $("detail-panel").scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  function detail() {
    const s = SESSIONS.find((x) => x.sid === selected);
    $("detail-panel").hidden = !s;
    if (!s) return;
    $("detail-title").textContent = `Session ${s.sid} · ${s.ev.length} events`;
    $("detail").innerHTML = `<table><thead><tr><th class="num">t_utc (ms)</th><th>UTC time</th><th class="num">Elapsed</th><th>Device</th><th>Event</th><th>Screen</th><th>Button</th><th class="num">Tap x, y</th><th>Lang</th></tr></thead><tbody>
      ${s.ev.map((e) => `<tr><td class="num">${e.t_utc}</td><td style="white-space:nowrap">${esc(iso(e.t_utc).slice(11))}</td><td class="num">${dur(e.elapsed_ms)}</td>
        <td><span class="tag t-${e.device}">${e.device}</span></td><td>${esc(e.type.replace("_", " "))}</td><td>${esc(e.screen ? screenName(e.screen) : "")}</td>
        <td>${e.type === "click" ? esc(btnName(e)) : esc(e.reason || "")}</td>
        <td class="num">${e.x != null ? `${e.x.toFixed(3)}, ${e.y.toFixed(3)}` : ""}</td><td>${esc((e.lang || "").toUpperCase())}</td></tr>`).join("")}</tbody></table>`;
  }

  /* ---------- controls and export ---------- */
  function segClick(id, fn) {
    $(id).addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      $(id).querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      fn(b);
    });
  }
  segClick("period", (b) => { period = Number(b.dataset.d); try { localStorage.setItem("wf-dash-period", period); } catch (e) {} build(); });
  segClick("hm-device", () => heatControls());
  segClick("hm-mode", () => drawHeat());
  $("hm-screen").addEventListener("change", drawHeat);
  let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(drawHeat, 150); });

  function download(name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const stamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  const cell = (v) => v == null ? "" : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
  const toCsv = (cols, rows) => "﻿" + [cols.join(",")].concat(rows.map((r) => cols.map((c) => cell(r[c])).join(","))).join("\n");
  const COLS = ["sid", "device", "type", "screen", "t_utc", "iso", "elapsed_ms", "lang", "route", "mode", "step", "steps", "act", "value", "label", "hit", "x", "y", "vw", "vh", "from", "reason", "id"];
  $("csv").addEventListener("click", () => download(`wayfinding-events-${stamp()}.csv`, toCsv(COLS, EVENTS), "text/csv"));
  $("scsv").addEventListener("click", () => download(`wayfinding-sessions-${stamp()}.csv`, toCsv(
    ["sid", "start_utc", "start_ms", "end_ms", "length_ms", "kiosk", "phone", "lang", "destination", "mode", "max_step", "steps", "arrived", "time_to_arrive_ms", "nav_time_ms", "back_taps", "help", "taps", "ended_by"],
    SESSIONS.map((s) => ({ sid: s.sid, start_utc: new Date(s.start).toISOString(), start_ms: s.start, end_ms: s.end, length_ms: s.length, kiosk: s.kiosk, phone: s.phone, lang: s.lang, destination: s.dest, mode: s.mode, max_step: s.maxStep, steps: s.total, arrived: s.arrived, time_to_arrive_ms: s.timeToArrive, nav_time_ms: s.navTime, back_taps: s.backs, help: s.helps, taps: s.taps, ended_by: s.endedBy }))), "text/csv"));
  $("json").addEventListener("click", () => download(`wayfinding-events-${stamp()}.json`, JSON.stringify(EVENTS, null, 2), "application/json"));
  $("refresh").addEventListener("click", load);

  load();
})();
