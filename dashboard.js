/* Study data dashboard (analytics.html). Reads every event from /api/events (Netlify Blobs);
   when that is not available (e.g. GitHub Pages or a local server) it falls back to the events
   stored in this browser by analytics.js. */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let EVENTS = [], SESSIONS = [], selected = null;

  async function load() {
    $("src").textContent = "Loading…";
    try {
      const r = await fetch("/api/events", { cache: "no-store" });
      if (!r.ok) throw new Error(r.status);
      const data = await r.json();
      EVENTS = data.events || [];
      $("src").textContent = `Netlify database · ${EVENTS.length} events`;
      $("src").className = "src live";
    } catch (e) {
      try { EVENTS = JSON.parse(localStorage.getItem("wf-log") || "[]"); } catch (er) { EVENTS = []; }
      EVENTS.sort((a, b) => a.t_utc - b.t_utc);
      $("src").textContent = `This browser only · ${EVENTS.length} events (database not reachable)`;
      $("src").className = "src";
    }
    build();
  }

  function build() {
    const by = new Map();
    EVENTS.forEach((e) => { if (!by.has(e.sid)) by.set(e.sid, []); by.get(e.sid).push(e); });
    SESSIONS = [...by.entries()].map(([sid, ev]) => {
      const devices = [...new Set(ev.map((e) => e.device))];
      const route = (ev.find((e) => e.device === "phone" && e.route) || ev.find((e) => e.route) || {}).route || "";
      const mode = (ev.slice().reverse().find((e) => e.mode) || {}).mode || "";
      const steps = ev.filter((e) => e.type === "view" && e.step);
      const total = (ev.find((e) => e.steps) || {}).steps || "";
      const arrive = ev.find((e) => e.type === "arrive");
      const langs = [...new Set(ev.map((e) => e.lang).filter(Boolean))];
      const first = ev[0], last = ev[ev.length - 1];
      const t0 = Math.min(...ev.map((e) => e.t_utc - (e.elapsed_ms || 0)));
      return {
        sid, ev, devices, route, mode, total, langs,
        maxStep: steps.length ? Math.max(...steps.map((e) => e.step)) : 0,
        arrived: !!arrive,
        timeToArrive: arrive ? arrive.elapsed_ms : null,
        start: first.t_utc, end: last.t_utc,
        duration: last.t_utc - Math.min(first.t_utc, t0),
        clicks: ev.filter((e) => e.type === "click").length,
      };
    }).sort((a, b) => b.start - a.start);
    kpis(); sessionsTable(); heatControls(); buttonsTable();
    if (selected && !SESSIONS.find((s) => s.sid === selected)) selected = null;
    detail();
  }

  const fmtMs = (ms) => ms == null ? "–" : ms < 1000 ? `${ms} ms` : ms < 60000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.floor(ms / 60000)} min ${Math.round((ms % 60000) / 1000)} s`;
  const median = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };

  function kpis() {
    const hand = SESSIONS.filter((s) => s.devices.includes("kiosk") && s.devices.includes("phone")).length;
    const arrived = SESSIONS.filter((s) => s.arrived);
    const langCount = {};
    SESSIONS.forEach((s) => s.langs.forEach((l) => (langCount[l] = (langCount[l] || 0) + 1)));
    const cards = [
      [SESSIONS.length, "Sessions"],
      [hand, "Kiosk → phone"],
      [arrived.length, "Arrived"],
      [fmtMs(median(arrived.map((s) => s.timeToArrive))), "Median time to arrive"],
      [EVENTS.filter((e) => e.type === "click").length, "Taps recorded"],
      [Object.entries(langCount).map(([l, n]) => `${l.toUpperCase()} ${n}`).join(" · ") || "–", "Language"],
    ];
    $("kpis").innerHTML = cards.map(([v, l]) => `<div class="kpi"><b>${esc(v)}</b><span>${l}</span></div>`).join("");
  }

  function sessionsTable() {
    if (!SESSIONS.length) { $("sessions").innerHTML = '<div class="empty">No sessions yet. Open the kiosk, tap a destination and scan the QR code.</div>'; return; }
    $("sessions").innerHTML = `<table><thead><tr><th>Session id</th><th>Started (UTC)</th><th>Devices</th><th>Language</th><th>Destination</th><th>Route</th><th>Steps</th><th>Arrived</th><th>Time to arrive</th><th>Duration</th><th>Taps</th></tr></thead><tbody>
      ${SESSIONS.map((s) => `<tr class="pick ${s.sid === selected ? "sel" : ""}" data-sid="${esc(s.sid)}">
        <td><code>${esc(s.sid)}</code></td>
        <td class="num">${new Date(s.start).toISOString().replace("T", " ").replace("Z", "")}</td>
        <td>${s.devices.map((d) => `<span class="tag ${d}">${d}</span>`).join(" ")}</td>
        <td>${esc(s.langs.join(", ").toUpperCase())}</td>
        <td>${esc(s.route)}</td>
        <td>${esc(s.mode === "lift" ? "step-free" : s.mode)}</td>
        <td class="num">${s.maxStep ? `${s.maxStep} / ${s.total}` : "–"}</td>
        <td>${s.arrived ? '<span class="tag yes">yes</span>' : "–"}</td>
        <td class="num">${fmtMs(s.timeToArrive)}</td>
        <td class="num">${fmtMs(s.duration)}</td>
        <td class="num">${s.clicks}</td></tr>`).join("")}</tbody></table>`;
  }
  $("sessions").addEventListener("click", (e) => {
    const tr = e.target.closest("tr[data-sid]");
    if (!tr) return;
    selected = tr.dataset.sid;
    sessionsTable(); detail();
    $("detail-panel").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  function detail() {
    const s = SESSIONS.find((x) => x.sid === selected);
    $("detail-panel").hidden = !s;
    if (!s) return;
    $("detail-title").textContent = `Session ${s.sid}`;
    $("detail").innerHTML = `<table><thead><tr><th>t_utc (ms)</th><th>UTC time</th><th>Elapsed</th><th>Device</th><th>Event</th><th>Screen</th><th>Button / value</th><th>Tap x, y</th><th>Lang</th></tr></thead><tbody>
      ${s.ev.map((e) => `<tr><td class="num">${e.t_utc}</td><td class="num">${esc((e.iso || new Date(e.t_utc).toISOString()).slice(11, 23))}</td>
        <td class="num">${e.elapsed_ms} ms</td><td><span class="tag ${e.device}">${e.device}</span></td><td>${esc(e.type)}</td>
        <td>${esc(e.screen)}</td><td>${esc([e.label, e.value && e.value !== e.label ? e.value : ""].filter(Boolean).join(" · ") || (e.type === "click" && !e.hit ? "(missed: no button)" : ""))}</td>
        <td class="num">${e.x != null ? `${e.x.toFixed(3)}, ${e.y.toFixed(3)}` : ""}</td><td>${esc((e.lang || "").toUpperCase())}</td></tr>`).join("")}</tbody></table>`;
  }

  function buttonsTable() {
    const dev = $("hm-device").value;
    const m = new Map();
    EVENTS.filter((e) => e.type === "click" && e.device === dev).forEach((e) => {
      const k = e.hit ? `${e.label || e.act}` : "(missed: no button)";
      const r = m.get(k) || { k, n: 0, act: e.act };
      r.n++; m.set(k, r);
    });
    const rows = [...m.values()].sort((a, b) => b.n - a.n);
    $("buttons").innerHTML = rows.length
      ? `<table><thead><tr><th>Button</th><th>Action</th><th>Taps</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(r.k)}</td><td><code>${esc(r.act)}</code></td><td class="num">${r.n}</td></tr>`).join("")}</tbody></table>`
      : '<div class="empty">No taps yet on this device.</div>';
  }

  /* ---------- heat map ---------- */
  const SIZES = { kiosk: { w: 450, h: 828 }, phone: { w: 390, h: 844 } };
  function heatControls() {
    const dev = $("hm-device").value, prev = $("hm-screen").value;
    const counts = {};
    EVENTS.filter((e) => e.type === "click" && e.device === dev && e.x != null).forEach((e) => (counts[e.screen] = (counts[e.screen] || 0) + 1));
    const list = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    if (!list.length) list.push([dev === "kiosk" ? "kiosk:welcome" : "phone:list", 0]);
    $("hm-screen").innerHTML = list.map(([s, n]) => `<option value="${esc(s)}">${esc(s.replace(/^(kiosk|phone):/, ""))} (${n})</option>`).join("");
    if (list.some(([s]) => s === prev)) $("hm-screen").value = prev;
    drawHeat();
  }
  function screenUrl(screen) {
    const [dev, view, path] = screen.split(":");
    if (dev === "kiosk") return `kiosk.html?noTrack=1${view === "qr" && path ? "#" + path : view === "welcome" ? "#start" : ""}`;
    if (view === "list" || !path) return "route.html?noTrack=1";
    if (view === "overview" || view === "choice") return `route.html?noTrack=1#${path}`;
    if (view === "arrived") return `route.html?noTrack=1#${path}/arrived`;
    return `route.html?noTrack=1#${path}`;
  }
  let frameKey = "";
  function drawHeat() {
    const dev = $("hm-device").value, screen = $("hm-screen").value;
    const size = SIZES[dev], stage = $("hm-stage"), inner = $("hm-inner");
    const scale = Math.min(1, (stage.clientWidth || 420) / size.w);
    stage.style.height = `${size.h * scale}px`;
    inner.style.transform = `scale(${scale})`;
    const pts = EVENTS.filter((e) => e.type === "click" && e.device === dev && e.screen === screen && e.x != null);
    $("hm-count").textContent = `${pts.length} tap${pts.length === 1 ? "" : "s"} on this screen`;
    const key = dev + "|" + screen;
    if (key !== frameKey) {
      frameKey = key;
      inner.innerHTML = `<iframe title="Screen preview" width="${size.w}" height="${size.h}" src="${screenUrl(screen)}" tabindex="-1"></iframe><canvas></canvas>`;
      inner.querySelector("iframe").addEventListener("load", () => setTimeout(() => paint(dev, pts), 350));
    } else paint(dev, pts);
  }
  function paint(dev, pts) {
    const inner = $("hm-inner"), frame = inner.querySelector("iframe"), cv = inner.querySelector("canvas");
    if (!frame || !cv) return;
    // area the tap positions are relative to: the kiosk panel, or the whole phone screen
    let r = { left: 0, top: 0, width: SIZES[dev].w, height: SIZES[dev].h };
    if (dev === "kiosk") {
      try { const k = frame.contentDocument.querySelector(".kiosk"); if (k) r = k.getBoundingClientRect(); } catch (e) {}
    }
    Object.assign(cv.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    cv.width = Math.round(r.width); cv.height = Math.round(r.height);
    const ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!pts.length) return;
    const rad = Math.max(18, cv.width * 0.07);
    const a = document.createElement("canvas"); a.width = cv.width; a.height = cv.height;
    const ac = a.getContext("2d");
    const strength = Math.min(0.5, Math.max(0.12, 3 / Math.sqrt(pts.length)));
    pts.forEach((p) => {
      const x = p.x * cv.width, y = p.y * cv.height;
      const g = ac.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, `rgba(0,0,0,${strength})`); g.addColorStop(1, "rgba(0,0,0,0)");
      ac.fillStyle = g; ac.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    });
    const img = ac.getImageData(0, 0, a.width, a.height), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = d[i + 3] / 255;
      if (v < 0.02) { d[i + 3] = 0; continue; }
      // blue → green → yellow → red
      const stops = [[0, 90, 255], [0, 200, 83], [255, 214, 0], [255, 61, 0]];
      const f = Math.min(0.999, v) * (stops.length - 1), k = Math.floor(f), t = f - k;
      for (let c = 0; c < 3; c++) d[i + c] = stops[k][c] + (stops[k + 1][c] - stops[k][c]) * t;
      d[i + 3] = Math.min(220, 90 + v * 200);
    }
    ctx.putImageData(img, 0, 0);
  }
  $("hm-device").addEventListener("change", () => { heatControls(); buttonsTable(); });
  $("hm-screen").addEventListener("change", drawHeat);
  window.addEventListener("resize", () => { frameKey = frameKey; drawHeat(); });

  /* ---------- export ---------- */
  const COLS = ["sid", "device", "type", "screen", "t_utc", "iso", "elapsed_ms", "lang", "route", "mode", "step", "steps", "act", "value", "label", "hit", "x", "y", "vw", "vh", "from", "reason", "id"];
  function download(name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const stamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  $("csv").addEventListener("click", () => {
    const cell = (v) => v == null ? "" : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
    download(`wayfinding-events-${stamp()}.csv`, [COLS.join(",")].concat(EVENTS.map((e) => COLS.map((c) => cell(e[c])).join(","))).join("\n"), "text/csv");
  });
  $("json").addEventListener("click", () => download(`wayfinding-events-${stamp()}.json`, JSON.stringify(EVENTS, null, 2), "application/json"));
  $("refresh").addEventListener("click", load);

  load();
})();
