/* Anonymous usage tracking for the study (window.WFA).
   - One session id (sid) per kiosk visit. The kiosk QR code carries it to the phone
     (route.html?sid=…&t0=…&lang=…#dest), so kiosk and phone events share one session.
   - Records every tap (with its position for the heat map), every screen shown, every route
     step, the language, UTC time in milliseconds and the time elapsed since the session began.
   - Events go to /api/events (Netlify Function → Netlify Blobs). A copy is kept in this
     browser's localStorage so the dashboard also works offline.
   - No names, IP addresses or device identifiers are stored. Add ?noTrack=1 to a URL to switch
     tracking off (used by the dashboard's heat map previews). */
(function () {
  const params = new URLSearchParams(location.search);
  const OFF = params.has("noTrack");
  const API = window.WF_API || "/api/events";
  const LOCAL_KEY = "wf-log", OUTBOX_KEY = "wf-outbox", LOCAL_MAX = 4000;
  const device = document.body.classList.contains("kiosk-page") ? "kiosk"
    : document.body.classList.contains("route-page") ? "phone" : "web";

  const rid = (n = 10) => {
    const a = new Uint8Array(n);
    (window.crypto || window.msCrypto).getRandomValues(a);
    return Array.from(a, (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
  };
  const load = (k) => { try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch (e) { return []; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const ss = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
               set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };

  // ---- session ----
  const S = { sid: null, t0: null, lang: params.get("lang") || "en", started: false, screen: "", ctx: {} };
  function newSession(from) {
    S.sid = (device === "kiosk" ? "k-" : "p-") + rid(10);
    S.t0 = Date.now();
    S.started = false;
    S.from = from || null;
  }
  if (device === "phone" && params.get("sid")) {
    // opened from the kiosk QR: continue the kiosk's session
    S.sid = params.get("sid").replace(/[^a-z0-9-]/gi, "").slice(0, 24);
    S.t0 = Number(params.get("t0")) || Date.now();
    S.from = "kiosk-qr";
    ss.set("wf-sid", S.sid); ss.set("wf-t0", String(S.t0)); ss.set("wf-lang", S.lang); ss.set("wf-from", S.from);
  } else if (device === "phone" && ss.get("wf-sid")) {
    S.sid = ss.get("wf-sid"); S.t0 = Number(ss.get("wf-t0")) || Date.now();
    S.lang = ss.get("wf-lang") || S.lang; S.from = ss.get("wf-from"); S.started = true;
  } else {
    newSession(device === "phone" ? "direct" : null);
    if (device === "phone") { ss.set("wf-sid", S.sid); ss.set("wf-t0", String(S.t0)); ss.set("wf-lang", S.lang); ss.set("wf-from", S.from); }
  }
  // Tidy the address bar on the phone (the session lives on in sessionStorage)
  if (device === "phone" && params.get("sid")) {
    try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {}
  }

  // ---- sending ----
  let queue = [], timer = null, apiDead = location.protocol === "file:", sending = false; // opened from a folder: keep data local
  function flush(useBeacon) {
    let box = load(OUTBOX_KEY).concat(queue);
    queue = [];
    save(OUTBOX_KEY, box.slice(-LOCAL_MAX));
    if (!box.length || apiDead || sending) return;
    const batch = box.slice(0, 200), body = JSON.stringify(batch);
    const sent = new Set(batch.map((e) => e.id));
    const drop = () => save(OUTBOX_KEY, load(OUTBOX_KEY).filter((e) => !sent.has(e.id)));
    if (useBeacon && navigator.sendBeacon) {
      if (navigator.sendBeacon(API, new Blob([body], { type: "application/json" }))) drop();
      return;
    }
    sending = true;
    fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true })
      .then((r) => {
        if (r.ok) { drop(); if (load(OUTBOX_KEY).length) schedule(); }
        else if (r.status === 404 || r.status === 405 || r.status === 501) apiDead = true; // static hosting (e.g. GitHub Pages): keep local only
      })
      .catch(() => {})
      .finally(() => { sending = false; });
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(() => flush(false), 1500); }

  function track(type, data = {}) {
    if (OFF) return null;
    const now = Date.now();
    if (!S.started && type !== "session_start") {
      // The kiosk sits idle most of the time: its session only begins with the first tap.
      if (device === "kiosk" && type === "view") return null;
      S.started = true;
      if (device === "kiosk") S.t0 = now; // the kiosk visit starts with the first tap, not when the page loaded
      track("session_start", { from: S.from });
      if (device === "kiosk" && type !== "view") track("view", {});
    }
    const e = Object.assign({
      id: rid(8),
      sid: S.sid,
      device,
      type,
      screen: S.screen,
      lang: S.lang,
      t_utc: now,                         // UTC epoch time in milliseconds
      iso: new Date(now).toISOString(),   // the same moment, readable (UTC)
      elapsed_ms: now - S.t0,             // since this session began (kiosk start, carried to the phone)
      vw: window.innerWidth, vh: window.innerHeight,
    }, S.ctx, data);
    const log = load(LOCAL_KEY); log.push(e); save(LOCAL_KEY, log.slice(-LOCAL_MAX));
    queue.push(e); schedule();
    return e;
  }

  // ---- automatic tap capture (all taps, including ones that miss a button) ----
  function surfaceRect() {
    if (device === "kiosk") { const k = document.querySelector(".kiosk"); if (k) return k.getBoundingClientRect(); }
    return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
  }
  document.addEventListener("click", (ev) => {
    if (OFF) return;
    const r = surfaceRect();
    const x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
    const el = ev.target.closest("[data-act], a, button");
    let label = "";
    if (el) {
      // innerText keeps the gap between a name and its second line ("Library · The Cube · 2nd floor")
      const raw = el.getAttribute("aria-label") || (el.innerText || el.textContent || "");
      label = raw.split(/\n+/).map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean).join(" · ").replace(/^\?\s*·?\s*/, "").slice(0, 60);
    }
    track("click", {
      act: el ? el.dataset.act || (el.tagName === "A" ? "link" : "button") : "none",
      value: el ? el.dataset.v || el.getAttribute("href") || "" : "",
      label,
      x: Math.round(x * 10000) / 10000,
      y: Math.round(y * 10000) / 10000,
      hit: !!el,
    });
  }, true);

  window.addEventListener("pagehide", () => flush(true));
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(true); });
  window.addEventListener("online", () => flush(false));
  // retry anything left over from an earlier visit
  if (load(OUTBOX_KEY).length) setTimeout(() => flush(false), 2000);

  window.WFA = {
    track,
    get sid() { return S.sid; },
    get t0() { return S.t0; },
    get lang() { return S.lang; },
    enabled: !OFF,
    // Screen name for following events, plus context fields (route, mode, step…)
    screen(name, ctx = {}) {
      const changed = name !== S.screen;
      S.screen = name; S.ctx = ctx;
      if (changed) track("view", {});
    },
    setLang(l) { if (l !== S.lang) { S.lang = l; track("lang", { value: l }); } },
    // Kiosk: start a fresh session (after the idle reset)
    reset(reason) {
      if (S.started) track("session_end", { reason });
      flush(false);
      newSession(null);
      S.lang = "en"; S.screen = ""; S.ctx = {};
    },
    // URL the kiosk QR code opens: carries this session to the phone
    handoffUrl(destId) {
      const base = new URL("route.html", location.href);
      base.search = new URLSearchParams({ sid: S.sid, t0: String(S.t0), lang: S.lang }).toString();
      base.hash = destId;
      return base.toString();
    },
    flush,
  };
})();
