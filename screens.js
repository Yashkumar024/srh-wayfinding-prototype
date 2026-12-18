/* Shared screen renderers for the review page, the kiosk app and the phone route.
   No GPS, no camera: routes and step photos come from routes.js. */
window.WFS = (function () {
  const D = window.DESTINATIONS;
  const R = window.ROUTES;
  const byId = (id) => D.find((d) => d.id === id);
  const $ = (s, el = document) => el.querySelector(s);

  const T = {
    en: {
      welcome: 'Welcome to <span>SRH Berlin</span>',
      hello: "Hi there!",
      atTitle: 'Where are you<br>headed <span>today?</span>', atSub: "Tap a place. Your phone shows you the way, step by step.", seeMap: "See all places on the campus map",
      cubiTap: "Tap it and I’ll show you the way.",
      introTitle: 'Welcome to <span>Campus Berlin</span>',
      introSub: "Lost? No worries. Pick a place and I’ll show you the way.",
      introSteps: ["Choose a place", "Scan the QR code", "Follow your phone"],
      go: "Let’s go",
      tapBldg: "Tap a building", showIn: "Show places in", inBldg: "In",
      where: "Where would you like to go?",
      help: "Need help?", reception: "Reception",
      routeTo: "Route to",
      scan: "Scan with your phone camera to open this route.",
      noApp: "No app needed. The route opens in your phone’s web browser.",
      phoneNote: "Step-by-step directions will appear on your phone.",
      stepFree: "This route has stairs. Your phone will offer a step-free route with the lift.",
      back: "Back to destinations",
      here: "You are here: outside the main entrance",
      entrance: "Main entrance",
      helpTitle: "Need help?",
      helpBody: "Please ask at Reception. Staff can guide you to your destination.",
      helpNote: "Reception location and contact details to be confirmed.",
      close: "Close",
    },
    de: {
      welcome: 'Willkommen an der <span>SRH Berlin</span>',
      hello: "Hallo!",
      atTitle: 'Wohin geht’s<br><span>heute?</span>', atSub: "Ziel antippen. Ihr Handy zeigt Ihnen den Weg, Schritt für Schritt.", seeMap: "Alle Orte auf dem Campusplan",
      cubiTap: "Antippen, ich zeige Ihnen den Weg.",
      introTitle: 'Willkommen am <span>Campus Berlin</span>',
      introSub: "Verlaufen? Kein Problem. Wählen Sie ein Ziel, ich zeige Ihnen den Weg.",
      introSteps: ["Ziel wählen", "QR-Code scannen", "Dem Handy folgen"],
      go: "Los geht’s",
      tapBldg: "Gebäude antippen", showIn: "Orte zeigen in", inBldg: "In",
      where: "Wohin möchten Sie?",
      help: "Hilfe?", reception: "Empfang",
      routeTo: "Route zu",
      scan: "Mit der Handykamera scannen und loslaufen.",
      noApp: "Keine App nötig. Öffnet sich im Browser.",
      phoneNote: "Die Wegbeschreibung erscheint Schritt für Schritt auf Ihrem Handy.",
      stepFree: "Diese Route hat Treppen. Ihr Handy bietet eine stufenlose Route mit dem Aufzug an.",
      back: "Zurück zur Zielauswahl",
      here: "Sie sind hier: vor dem Haupteingang",
      entrance: "Haupteingang",
      helpTitle: "Brauchen Sie Hilfe?",
      helpBody: "Bitte fragen Sie am Empfang. Das Team hilft Ihnen gern weiter.",
      helpNote: "Ort und Kontakt des Empfangs werden noch bestätigt.",
      close: "Schließen",
    },
  };

  /* ---------- Icons ---------- */
  const icon = {
    room: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M5 21V3h11v18"/><path d="M16 5h3v16"/><circle cx="12.5" cy="12" r="1.2" fill="currentColor"/><path d="M3 21h18"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M4 4h6a2 2 0 0 1 2 2v15a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a2 2 0 0 0-2 2v15a2 2 0 0 1 2-2h6z"/></svg>',
    event: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg>',
    hand: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11V5a2 2 0 0 1 4 0v6"/><path d="M13 10.5V9a2 2 0 0 1 4 0v3"/><path d="M17 11a2 2 0 0 1 4 0v3a8 8 0 0 1-8 8h-1.2a7 7 0 0 1-5.6-2.8L3.4 15.6a2 2 0 0 1 3-2.6L9 15"/></svg>',
    arrowR: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"><path d="M4 12h15M13 5l7 7-7 7"/></svg>',
    arrowL: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"><path d="M20 12H5M11 5l-7 7 7 7"/></svg>',
    phone: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10 18.5h4"/></svg>',
    pin: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 22s-7-7.4-7-12.5a7 7 0 0 1 14 0C19 14.6 12 22 12 22z"/><circle cx="12" cy="9.5" r="2.6" fill="#1F1D1B"/></svg>',
    check: '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="square"><path d="M4 12.5l5 5L20 6.5"/></svg>',
    lock: '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M7 10V7a5 5 0 0 1 10 0v3h1v12H6V10zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>',
    cube: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7z"/><path d="M3.5 7 12 11.5 20.5 7M12 11.5v10"/></svg>',
    service: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><path d="M3 18h18"/><path d="M5 18a7 7 0 0 1 14 0"/><path d="M12 11V8M10 8h4"/></svg>',
    lift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="4" y="2.5" width="16" height="19" rx="2"/><path d="M12 2.5v19"/><path d="M6.5 9.5 8.5 7l2 2.5M13.5 14.5l2 2.5 2-2.5" stroke-linecap="round"/></svg>',
    stairs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M3 20h5v-5h5v-5h5V5h3"/></svg>',
    camera: '<svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/></svg>',
  };

  /* Large direction symbols for the phone steps */
  function dirSVG(dir, cls = "big") {
    const s = 'fill="none" stroke="currentColor" stroke-width="13" stroke-linecap="square" stroke-linejoin="miter"';
    const p = {
      straight: `<path ${s} d="M50 92 V22"/><path ${s} d="M24 46 L50 20 L76 46"/>`,
      right: `<path ${s} d="M30 92 V50 H76"/><path ${s} d="M56 26 L80 50 L56 74"/>`,
      left: `<path ${s} d="M70 92 V50 H24"/><path ${s} d="M44 26 L20 50 L44 74"/>`,
      door: `<path fill="none" stroke="currentColor" stroke-width="7" d="M22 94 V8 H78 V94"/><path ${s} stroke-width="11" d="M50 84 V36"/><path ${s} stroke-width="11" d="M32 54 L50 34 L68 54"/>`,
      up: `<path ${s} stroke-width="9" d="M8 92 H28 V72 H48 V52 H68 V32 H92"/><path ${s} stroke-width="10" d="M30 40 V8"/><path ${s} stroke-width="10" d="M16 22 L30 8 L44 22"/>`,
      lift: `<rect fill="none" stroke="currentColor" stroke-width="7" x="14" y="6" width="72" height="88" rx="6"/><path fill="none" stroke="currentColor" stroke-width="5" d="M50 6 V94"/><path fill="currentColor" d="M32 30 L44 46 H20 Z M68 70 L56 54 H80 Z"/>`,
      arrive: `<path fill="currentColor" d="M50 96 S20 62 20 40 a30 30 0 0 1 60 0 c0 22-30 56-30 56z"/><circle cx="50" cy="40" r="11" fill="#F26A21"/>`,
    }[dir];
    return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">${p}</svg>`;
  }

  /* Schematic map — illustrative only */
  function mapSVG(destId, { wf = false, lang = "en" } = {}) {
    const de = lang === "de";
    const r = R[destId];
    // map.outside: the destination is a separate building, drawn as its own block to the right
    const out = !!r.map.outside;
    const blocks = out
      ? [[15, 12, 80, 32], [105, 12, 80, 32], [15, 68, 80, 32], [105, 68, 80, 32], [15, 122, 80, 52], [105, 122, 80, 52]]
      : [[15, 12, 125, 32], [160, 12, 125, 32], [15, 68, 125, 32], [160, 68, 125, 32], [15, 122, 125, 52], [160, 122, 125, 52]];
    const blockFill = wf ? "#fff" : "#FBF8F4";
    const blockStroke = wf ? "#9a9a9a" : "#E2DCD3";
    const route = wf ? "#444" : "#F26A21";
    const pts = r.map.path.map((p) => p.join(",")).join(" ");
    const end = r.map.path[r.map.path.length - 1];
    const d = byId(destId);
    return `<svg viewBox="0 0 300 205" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${de ? "Karte des Wegs vom Eingang" : "Map of the route from the entrance"}">
      <rect width="300" height="205" fill="${wf ? "#f3f3f3" : "#EFEBE5"}"/>
      ${blocks.map((b) => `<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" rx="5" fill="${blockFill}" stroke="${blockStroke}" stroke-width="1.5"/>`).join("")}
      ${out ? `<rect x="7" y="5" width="186" height="176" rx="8" fill="${wf ? "#e9e9e9" : "#F7D9C4"}"/>
        ${wf ? "" : [0,1,2,3,4,5].map((k) => `<rect x="7" y="${12 + k * 28}" width="186" height="14" fill="${k % 2 ? "#fff" : "#F26A21"}" opacity="${k % 2 ? .75 : .55}"/>`).join("")}
        <rect x="68" y="47" width="64" height="18" rx="5" fill="${wf ? "#444" : "#1F1D1B"}"/>
        <text x="100" y="60" text-anchor="middle" font-size="11" font-weight="800" font-family="Inter, Arial" fill="#fff">The Shed</text>` : ""}
      ${out ? `<rect x="222" y="36" width="66" height="66" rx="5" fill="${wf ? "#e6e6e6" : "#F26A21"}" stroke="${wf ? "#888" : "#C9541A"}" stroke-width="2.5"/>
        ${wf ? "" : `<path d="M244 37v64M266 37v64M223 58h64M223 80h64" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>`}
        <text x="255" y="122" text-anchor="middle" font-size="11" font-weight="800" font-family="Inter, Arial" fill="#1F1D1B">${r.map.label}</text>` : ""}
      <polyline class="m-route" pathLength="1" points="${pts}" fill="none" stroke="${route}" stroke-width="6" stroke-dasharray="${wf ? "6 5" : "0"}" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="150" cy="192" r="8" fill="${wf ? "#fff" : "#1F1D1B"}" stroke="${wf ? "#222" : "#fff"}" stroke-width="3"/>
      <text x="${out ? 136 : 164}" y="197" text-anchor="${out ? "end" : "start"}" font-size="11" font-weight="700" font-family="Inter, Arial" fill="#1F1D1B">${de ? "Eingang" : "Entrance"}</text>
      <g class="m-pin" transform="translate(${end[0] - 12},${end[1] - 30})">
        <path d="M12 30 S0 17 0 11 a12 12 0 0 1 24 0 c0 6-12 19-12 19z" fill="${wf ? "#444" : "#1F1D1B"}"/>
        <circle cx="12" cy="11" r="4.5" fill="${wf ? "#fff" : "#F26A21"}"/>
      </g>
      <g transform="translate(232,176)">
        <rect width="58" height="22" rx="6" fill="${wf ? "#444" : "#1F1D1B"}"/>
        <text x="29" y="15" text-anchor="middle" font-size="11" font-weight="800" font-family="Inter, Arial" fill="#fff">${out ? (de ? "Draußen" : "Outside") : r.map.label || (de ? r.map.floor + ". OG" : "Floor " + r.map.floor)}</text>
      </g>
    </svg>`;
  }

  /* Stacked floors illustration (inspired by the mood board kiosk) */
  // Floors listed in NOT_SRH_FLOORS (routes.js) are not used by the university and are greyed out.
  const NOT_SRH = window.NOT_SRH_FLOORS || [];
  function floorsSVG(highlight, { note = false } = {}) {
    const labels = ["G", "1", "2", "3", "4", "5"];
    let g = "";
    labels.forEach((lab, i) => {
      const y = 200 - i * 30;
      const hl = highlight === lab;
      const off = NOT_SRH.includes(lab);
      const top = hl ? "#1F1D1B" : off ? "#DCD7D0" : i % 2 ? "#F58A4F" : "#F26A21";
      const side = hl ? "#000" : off ? "#B9B3AB" : "#C9501A";
      const side2 = hl ? "#2b2b2b" : off ? "#C8C2BA" : "#E0601E";
      g += `<polygon points="10,${y} 120,${y - 42} 230,${y} 120,${y + 42}" fill="${top}"/>
            <polygon points="10,${y} 120,${y + 42} 120,${y + 50} 10,${y + 8}" fill="${side}"/>
            <polygon points="230,${y} 120,${y + 42} 120,${y + 50} 230,${y + 8}" fill="${side2}"/>
            <text x="244" y="${y + 6}" font-size="${note ? 20 : 13}" font-weight="800" font-family="Inter, Arial" fill="${off ? "#8A847C" : "#1F1D1B"}">${lab}</text>
            ${note && off ? `<text x="266" y="${y + 6}" font-size="17" font-weight="700" font-family="Inter, Arial" fill="#6B645D">not SRH</text>` : ""}`;
    });
    const label = `Building floors G to 5${NOT_SRH.length ? `. Floors ${NOT_SRH.join(" and ")} are not part of the university` : ""}`;
    return `<svg class="floors" viewBox="0 0 ${note ? 345 : 260} 260" role="img" aria-label="${label}">${g}</svg>`;
  }

  /* Two campus buildings for the phone list screen.
     The Shed: the main building (G–5) with the Service Hub and Event Space; floors in
     NOT_SRH_FLOORS are grey. The Cube: a separate, lower building outside. Both stand on
     the same ground line (y 186) so their sizes read side by side. Isometric, illustrative. */
  function isoBox(x0, y0, a, b, h, z, cols) {
    // front corner (x0, y0) at height z; left side length a, right side length b, box height h
    const c = 0.866, s = 0.5;
    const P = (dx, dy, dz) => `${(x0 + dx).toFixed(1)},${(y0 + dy - dz).toFixed(1)}`;
    const L = [-a * c, -a * s], Rv = [b * c, -b * s];
    const left = [P(0, 0, z), P(L[0], L[1], z), P(L[0], L[1], z + h), P(0, 0, z + h)].join(" ");
    const right = [P(0, 0, z), P(Rv[0], Rv[1], z), P(Rv[0], Rv[1], z + h), P(0, 0, z + h)].join(" ");
    let out = `<polygon points="${left}" fill="${cols.l}"/><polygon points="${right}" fill="${cols.r}"/>`;
    if (cols.win) {
      // window band across the middle of each face
      const w1 = z + h * 0.35, w2 = z + h * 0.7;
      out += `<polygon points="${[P(L[0] * 0.1, L[1] * 0.1, w1), P(L[0] * 0.9, L[1] * 0.9, w1), P(L[0] * 0.9, L[1] * 0.9, w2), P(L[0] * 0.1, L[1] * 0.1, w2)].join(" ")}" fill="${cols.win}"/>`;
      out += `<polygon points="${[P(Rv[0] * 0.1, Rv[1] * 0.1, w1), P(Rv[0] * 0.9, Rv[1] * 0.9, w1), P(Rv[0] * 0.9, Rv[1] * 0.9, w2), P(Rv[0] * 0.1, Rv[1] * 0.1, w2)].join(" ")}" fill="${cols.win}"/>`;
    }
    if (cols.t) out += `<polygon points="${[P(0, 0, z + h), P(L[0], L[1], z + h), P(L[0] + Rv[0], L[1] + Rv[1], z + h), P(Rv[0], Rv[1], z + h)].join(" ")}" fill="${cols.t}"/>`;
    return out;
  }
  function shedSVG() {
    const labels = ["G", "1", "2", "3", "4", "5"], fh = 24, x0 = 70, y0 = 186, a = 64, b = 40;
    let g = `<ellipse cx="${x0 - 6}" cy="${y0 + 2}" rx="66" ry="7" fill="rgba(31,29,27,.08)"/>`;
    labels.forEach((lab, i) => {
      const off = NOT_SRH.includes(lab), top = i === labels.length - 1;
      g += isoBox(x0, y0, a, b, fh - 1.5, i * fh, off
        ? { l: "#DAD4CC", r: "#C4BDB4", win: "rgba(255,255,255,.45)", t: top ? "#E8E3DC" : null }
        : { l: "#F26A21", r: "#C9501A", win: "rgba(255,255,255,.32)", t: top ? "#F58A4F" : null });
      const ly = y0 - b * 0.5 - i * fh - fh / 2 + 5;
      g += `<text x="${x0 + b * 0.866 + 8}" y="${ly.toFixed(1)}" font-size="13" font-weight="800" font-family="Inter, Arial" fill="${off ? "#9A948C" : "#1F1D1B"}">${lab}</text>`;
    });
    const label = `The Shed, floors G to 5${NOT_SRH.length ? `. Floors ${NOT_SRH.join(" and ")} are not part of the university` : ""}`;
    return `<svg class="bldg" viewBox="0 0 150 200" role="img" aria-label="${label}">${g}</svg>`;
  }
  function cubeSVG() {
    const x0 = 75, y0 = 186, a = 50, b = 50, h = 66;
    let g = `<ellipse cx="${x0}" cy="${y0 + 2}" rx="56" ry="7" fill="rgba(31,29,27,.08)"/>`;
    g += isoBox(x0, y0, a, b, h, 0, { l: "#F26A21", r: "#C9501A", t: "#F58A4F" });
    // window grid: 3 × 3 panes on each visible face
    const c = 0.866, s = 0.5, lines = [];
    for (let k = 1; k < 3; k++) {
      const f = k / 3;
      lines.push([x0 - a * c * f, y0 - a * s * f, x0 - a * c * f, y0 - a * s * f - h]);
      lines.push([x0 + b * c * f, y0 - b * s * f, x0 + b * c * f, y0 - b * s * f - h]);
      lines.push([x0, y0 - h * f, x0 - a * c, y0 - a * s - h * f]);
      lines.push([x0, y0 - h * f, x0 + b * c, y0 - b * s - h * f]);
    }
    g += lines.map((l) => `<line x1="${l[0].toFixed(1)}" y1="${l[1].toFixed(1)}" x2="${l[2].toFixed(1)}" y2="${l[3].toFixed(1)}" stroke="rgba(255,255,255,.4)" stroke-width="1.5"/>`).join("");
    g += `<polyline points="${x0},${y0} ${x0},${y0 - h}" stroke="#1F1D1B" stroke-opacity=".15" stroke-width="1"/>`;
    return `<svg class="bldg" viewBox="0 0 150 200" role="img" aria-label="The Cube, a separate building outside">${g}</svg>`;
  }

  /* Kiosk destination list: both buildings side by side, with their names */
  function campusSVG(lang = "en") {
    const place = (svg, x) => svg.replace('<svg class="bldg" viewBox="0 0 150 200"', `<svg x="${x}" y="0" width="150" height="200" viewBox="0 0 150 200"`);
    const lbl = (x, t) => `<text x="${x}" y="218" text-anchor="middle" font-size="13" font-weight="700" font-family="Inter, Arial" fill="#7A736B" letter-spacing=".3">${t}</text>`;
    return `<svg class="campus" viewBox="0 0 300 226" role="img" aria-label="${lang === "de" ? "Zwei Gebäude: The Shed (Hauptgebäude) und The Cube" : "Two buildings: The Shed (main building) and The Cube"}">
      ${place(shedSVG(), 0)}${place(cubeSVG(), 150)}${lbl(68, "The Shed")}${lbl(225, "The Cube")}</svg>`;
  }

  /* Real QR code (from qr-codes.js, generated by tools/make-qr.swift) with a 4-module quiet zone */
  // Kiosk: when window.WF_QR_URL is set (by kiosk.js) the code is drawn live for this session's
  // hand-off URL (route.html?sid=…#dest), using the qrcode-generator library.
  function qrLive(text) {
    const q = window.qrcode(0, "M");
    q.addData(text); q.make();
    const n = q.getModuleCount(), pad = 4;
    let path = "";
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) path += `M${x + pad} ${y + pad}h1v1h-1z`;
    return `<svg viewBox="0 0 ${n + pad * 2} ${n + pad * 2}" shape-rendering="crispEdges" role="img" aria-label="QR code that opens the route on your phone"><rect width="${n + pad * 2}" height="${n + pad * 2}" fill="#fff"/><path fill="#1F1D1B" d="${path}"/></svg>`;
  }
  function qrSVG(destId) {
    if (window.WF_QR_URL && window.qrcode && destId !== "home") {
      try { return qrLive(window.WF_QR_URL(destId)); } catch (e) {}
    }
    const q = (window.QR_CODES || {})[destId];
    if (!q) return '<svg viewBox="0 0 10 10" role="img" aria-label="QR code missing"><rect width="10" height="10" fill="#fff"/></svg>';
    const n = q.rows.length, pad = 4;
    let path = "";
    q.rows.forEach((row, y) => { for (let x = 0; x < n; x++) if (row[x] === "1") path += `M${x + pad} ${y + pad}h1v1h-1z`; });
    return `<svg viewBox="0 0 ${n + pad * 2} ${n + pad * 2}" shape-rendering="crispEdges" role="img" aria-label="QR code that opens the route on your phone"><rect width="${n + pad * 2}" height="${n + pad * 2}" fill="#fff"/><path fill="#1F1D1B" d="${path}"/></svg>`;
  }
  const routeUrl = (destId) => ((window.QR_CODES || {})[destId] || {}).url || `route.html#${destId}`;

  const wordmark = '<div class="wordmark"><span class="mark">SRH</span>University · Campus Berlin</div>';
  const reachOverlay = '<div class="reach-overlay"><span>Seated-reach interaction zone (to be validated on site)</span></div>';

  /* ---------- Kiosk: hi-fi ---------- */
  function kioskBottom(lang) {
    const t = T[lang];
    return `<div class="k-bottom">
      <button class="help-btn" data-act="help"><span class="q">?</span>${t.help} <small>${t.reception}</small></button>
      <div class="lang" role="group" aria-label="Language">
        <button data-act="lang" data-v="en" aria-pressed="${lang === "en"}">EN</button>
        <button data-act="lang" data-v="de" aria-pressed="${lang === "de"}">DE</button>
      </div>
    </div>`;
  }
  function helpSheet(lang) {
    const t = T[lang];
    return `<div class="help-sheet" role="dialog" aria-modal="true" aria-labelledby="help-title"><h2 id="help-title" tabindex="-1">${t.helpTitle}</h2><p>${t.helpBody}</p><p style="font-size:14px;color:#a9a39c">${t.helpNote}</p>
      <button class="back-btn" data-act="closehelp">${t.close}</button></div>`;
  }


  /* Friendly greeter for the kiosk welcome screen: a cartoon guide in an SRH-orange hoodie who waves. */
  function greeterSVG(lang = "en", { bubble = true } = {}) {
    const hi = lang === "de" ? "Hallo!" : "Hi!";
    const skin = "#F3C9A6", skinD = "#E0A982", hair = "#2B2522", char = "#1F1D1B", or = "#F26A21", orD = "#C9501A";
    return `<svg class="greeter" viewBox="${bubble ? "-40 40 260 210" : "20 36 200 214"}" role="img" aria-label="${lang === "de" ? "Eine Person winkt zur Begrüßung" : "A friendly guide waving hello"}">
      ${bubble ? `<g class="g-bubble">
        <path d="M-34 90 a14 14 0 0 1 14 -14 h68 a14 14 0 0 1 14 14 v12 l12 10 l-12 2 v2 a14 14 0 0 1 -14 14 h-68 a14 14 0 0 1 -14 -14z" fill="#fff" stroke="${char}" stroke-width="3" stroke-linejoin="round"/>
        <text x="14" y="110" text-anchor="middle" font-family="Inter, sans-serif" font-weight="900" font-size="${hi.length > 3 ? 20 : 24}" fill="${char}">${hi}</text>
      </g>` : ""}
      <!-- body -->
      <path d="M46 250 v-40 c0 -34 24 -54 64 -54 s64 20 64 54 v40z" fill="${or}"/>
      <path d="M92 158 l18 22 l18 -22" fill="none" stroke="${orD}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M100 176 v46 M120 176 v46" stroke="${char}" stroke-width="3"/>
      <rect x="96" y="214" width="28" height="22" rx="4" fill="#fff" stroke="${char}" stroke-width="3"/>
      <text x="110" y="230" text-anchor="middle" font-family="Inter, sans-serif" font-weight="900" font-size="10" fill="${orD}">SRH</text>
      <!-- resting arm -->
      <path d="M58 186 c-10 18 -12 36 -8 54" fill="none" stroke="${orD}" stroke-width="20" stroke-linecap="round"/>
      <!-- neck + head -->
      <rect x="99" y="138" width="22" height="22" rx="8" fill="${skinD}"/>
      <ellipse cx="72" cy="104" rx="8" ry="10" fill="${skinD}"/>
      <ellipse cx="148" cy="104" rx="8" ry="10" fill="${skinD}"/>
      <circle cx="110" cy="100" r="40" fill="${skin}"/>
      <path d="M70 98 c-2 -32 18 -48 42 -48 c26 0 44 16 40 46 c-6 -16 -18 -24 -30 -26 c-8 10 -30 18 -52 28z" fill="${hair}"/>
      <circle cx="96" cy="104" r="4.5" fill="${char}"/>
      <circle cx="126" cy="104" r="4.5" fill="${char}"/>
      <circle cx="88" cy="118" r="6" fill="${or}" opacity=".28"/>
      <circle cx="134" cy="118" r="6" fill="${or}" opacity=".28"/>
      <path d="M98 120 q12 12 24 0" fill="none" stroke="${char}" stroke-width="3.5" stroke-linecap="round"/>
      <!-- waving arm -->
      <g class="g-wave">
        <path d="M160 182 c14 -10 22 -30 24 -54" fill="none" stroke="${or}" stroke-width="20" stroke-linecap="round"/>
        <g transform="translate(185 112)">
          <rect x="-13" y="-6" width="26" height="22" rx="10" fill="${skin}"/>
          <rect x="-12" y="-24" width="7" height="22" rx="3.5" fill="${skin}"/>
          <rect x="-4" y="-28" width="7" height="26" rx="3.5" fill="${skin}"/>
          <rect x="4" y="-25" width="7" height="23" rx="3.5" fill="${skin}"/>
          <rect x="-20" y="0" width="8" height="15" rx="4" transform="rotate(-30 -16 8)" fill="${skin}"/>
        </g>
      </g>
      <path d="M142 66 l8 -6 M150 76 l10 -2" stroke="${or}" stroke-width="3" stroke-linecap="round" class="g-spark"/>
    </svg>`;
  }

  /* Kiosk: full-screen welcome (attract screen). Tap anywhere or "Let's go" to choose a destination. */
  /* The kiosk mascot (unnamed): a small orange cube (like The Cube building) that waves, blinks and bounces */
  function cubiSVG() {
    const ink = "#1F1D1B";
    // Faces (shown by CSS from data-on on .at-cubi): 0 one brow up + "o" mouth, 1 both brows up + smile,
    // 2 wide "wow" mouth + "!", 3 head tilt + wry mouth + "?"
    return `<svg class="cubi" viewBox="-14 -6 168 148" overflow="visible" aria-hidden="true">
      <g class="c-body">
        <rect x="52" y="112" width="11" height="18" rx="5" fill="${ink}"/><rect x="80" y="112" width="11" height="18" rx="5" fill="${ink}"/>
        <ellipse cx="56" cy="130" rx="9" ry="4.5" fill="${ink}"/><ellipse cx="87" cy="130" rx="9" ry="4.5" fill="${ink}"/>
        <g class="c-tilt">
          <line x1="72" y1="32" x2="72" y2="16" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>
          <circle class="c-bulb" cx="72" cy="13" r="6" fill="#FFD24D" stroke="${ink}" stroke-width="2.5"/>
          <polygon points="34,44 48,30 116,30 102,44" fill="#FF8D52" stroke="#FF8D52" stroke-width="8" stroke-linejoin="round"/>
          <polygon points="102,44 116,30 116,98 102,112" fill="#C9541A" stroke="#C9541A" stroke-width="8" stroke-linejoin="round"/>
          <rect x="30" y="40" width="74" height="74" rx="12" fill="#F26A21"/>
          <path d="M55 41v72M79 41v72M31 65h72M31 89h72" stroke="#fff" stroke-opacity=".16" stroke-width="2"/>
          <path class="c-brow c-brow-l" d="M45 52 Q53 47 61 51" stroke="${ink}" stroke-width="3.2" stroke-linecap="round" fill="none"/>
          <path class="c-brow c-brow-r" d="M73 51 Q81 47 89 52" stroke="${ink}" stroke-width="3.2" stroke-linecap="round" fill="none"/>
          <g class="c-eyes">
            <ellipse cx="54" cy="67" rx="9" ry="10.5" fill="#fff"/><ellipse cx="80" cy="67" rx="9" ry="10.5" fill="#fff"/>
            <g class="c-pupils"><circle cx="54" cy="68" r="5" fill="${ink}"/><circle cx="80" cy="68" r="5" fill="${ink}"/>
              <circle cx="56" cy="65.5" r="1.8" fill="#fff"/><circle cx="82" cy="65.5" r="1.8" fill="#fff"/></g>
          </g>
          <ellipse cx="43" cy="85" rx="6" ry="3.5" fill="#FFB892"/><ellipse cx="91" cy="85" rx="6" ry="3.5" fill="#FFB892"/>
          <ellipse class="c-mouth m0" cx="67" cy="89" rx="4" ry="5" fill="${ink}"/>
          <g class="c-mouth m1"><path d="M58 85 Q67 97 76 85 Z" fill="${ink}" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/><path d="M63 90.5 Q67 93.5 71 90.5" stroke="#FF8D52" stroke-width="3" stroke-linecap="round" fill="none"/></g>
          <g class="c-mouth m2"><ellipse cx="67" cy="90" rx="7.5" ry="8.5" fill="${ink}"/><ellipse cx="67" cy="94" rx="4" ry="3" fill="#FF8D52"/></g>
          <path class="c-mouth m3" d="M59 90 Q66 86 75 88" stroke="${ink}" stroke-width="3.2" stroke-linecap="round" fill="none"/>
        </g>
        <g class="c-mark k0"><text x="118" y="18" font-size="24" font-weight="900" font-family="Inter, Arial" fill="${ink}">?</text></g>
        <g class="c-mark k2"><text x="120" y="18" font-size="24" font-weight="900" font-family="Inter, Arial" fill="${ink}">!</text></g>
        <g class="c-mark k1"><path d="M124 6 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#FFD24D" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/></g>
        <g class="c-mark k3"><text x="116" y="18" font-size="24" font-weight="900" font-family="Inter, Arial" fill="${ink}">?</text><text x="130" y="10" font-size="15" font-weight="900" font-family="Inter, Arial" fill="${ink}">?</text></g>
        <g class="c-point">
          <path d="M33 82 L4 82" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>
          <g class="c-finger"><path d="M-1 80 L-12 80" stroke="${ink}" stroke-width="7.5" stroke-linecap="round"/>
          <path d="M-1 80 L-12 80" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/></g>
          <circle cx="1" cy="83" r="7.5" fill="#fff" stroke="${ink}" stroke-width="2.5"/>
        </g>
        <g class="c-point-r">
          <path d="M101 82 L130 82" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>
          <path d="M135 80 L146 80" stroke="${ink}" stroke-width="7.5" stroke-linecap="round"/>
          <path d="M135 80 L146 80" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
          <circle cx="133" cy="83" r="7.5" fill="#fff" stroke="${ink}" stroke-width="2.5"/>
        </g>
        <g class="c-wave">
          <path d="M102 76 Q120 66 126 46" stroke="${ink}" stroke-width="6" stroke-linecap="round" fill="none"/>
          <circle cx="127" cy="40" r="8" fill="#fff" stroke="${ink}" stroke-width="2.5"/>
        </g>
      </g>
    </svg>`;
  }

  /* Kiosk: attract screen. A slideshow of the real places with the four destinations right under it:
     one tap on a place goes straight to its QR code. kiosk.js turns the slides and moves the tap hint. */
  const SLIDE = { cube: "photos/cube-9.jpg", lib: "photos/lib-4.jpg", event: "photos/event-lift-8.jpg", service: "photos/service-9.jpg" };
  function kioskIntro({ lang = "en" } = {}) {
    const t = T[lang];
    const nm = (d) => (lang === "de" ? d.de : d.name);
    return `<div class="kiosk k-attract" data-act="start">
      <div class="at-slides" aria-hidden="true">${D.map((d, i) => `<div class="at-slide ${i === 0 ? "on" : ""}" style="background-image:url('${SLIDE[d.id] || d.card}')"></div>`).join("")}</div>
      <div class="at-shade" aria-hidden="true"></div>
      <div class="k-bar at-bar">${wordmark}
        <div class="lang" role="group" aria-label="Language">
          <button data-act="lang" data-v="en" aria-pressed="${lang === "en"}">EN</button>
          <button data-act="lang" data-v="de" aria-pressed="${lang === "de"}">DE</button>
        </div>
      </div>
      <div class="at-panel">
        <div class="at-cubi cubi-host" data-act="mascot" data-on="0" aria-hidden="true">
          <div class="at-bubble"><b class="at-bubble-q">${nm(D[0]).split(" · ")[0]}?</b><span>${t.cubiTap}</span></div>
          ${cubiSVG()}
        </div>
        <div class="at-caption" aria-hidden="true"><span class="dot"></span><span class="at-cap-t">${nm(D[0])}</span></div>
        <p class="ki-hello">${t.hello}</p>
        <h1>${t.atTitle}</h1>
        <p class="at-sub">${t.atSub}</p>
        <div class="at-dests" data-on="0">
          ${D.map((d, i) => `<button class="at-dest ${i === 0 ? "on" : ""}" data-act="select" data-v="${d.id}" data-cap="${nm(d)}"><span class="ic">${icon[d.icon]}</span><span class="nm">${nm(d).split(" · ")[0]}</span></button>`).join("")}
        </div>
        <button class="at-map" data-act="start">${t.seeMap}<span class="arr">${icon.arrowR}</span></button>
      </div>
    </div>`;
  }

  // Which building a destination is in, from the route data (map.outside = The Cube, else the main building)
  const bldgOf = (id) => (R[id] && R[id].map && R[id].map.outside ? "cube" : "shed");
  const BLDG = { shed: "The Shed", cube: "The Cube" };

  function kioskWelcome({ lang = "en", pressed = null, help = false, bldg = null, enter = false } = {}) {
    const t = T[lang];
    const bBtn = (k) => `<button class="bh bh-${k} ${bldg === k ? "on" : ""}" data-act="bldg" data-v="${k}" aria-pressed="${bldg === k}" aria-label="${t.showIn} ${BLDG[k]}"><span class="tap-ring" aria-hidden="true"></span></button>`;
    return `<div class="kiosk ${enter ? "enter" : ""} ${bldg ? "has-bldg" : ""}">
      <div class="k-top k-hero">
        <h1>${t.welcome}</h1>
        <div class="campus-wrap">${campusSVG(lang)}${bBtn("shed")}${bBtn("cube")}
          <span class="bldg-hint" aria-hidden="true">${icon.hand || ""}${t.tapBldg}</span></div>
        <div class="here"><span class="dot"></span>${t.here}</div>
      </div>
      <div class="k-reach">
        <p class="k-prompt">${bldg ? `${t.inBldg} <span class="accent">${BLDG[bldg]}</span>` : t.where}</p>
        <div class="dest-grid">
          ${D.map((d, i) => { const b = bldgOf(d.id); const cls = bldg ? (b === bldg ? "hl" : "dim") : "";
            const [n, ...r] = (lang === "de" ? d.de : d.name).split(" · ");
            return `<button class="kcard ${cls} ${pressed === d.id ? "pressed" : ""}" style="--i:${i}" data-act="select" data-v="${d.id}" data-b="${b}">
            ${d.card ? `<img src="${d.card}" alt="" draggable="false">` : ""}<span class="kc-ic" aria-hidden="true">${icon[d.icon]}</span><span class="kc-go" aria-hidden="true">${icon.arrowR}</span>
            <span class="kc-txt"><b>${n}</b>${r.length ? `<small>${r.join(" · ")}</small>` : ""}</span></button>`; }).join("")}
        </div>
        ${kioskBottom(lang)}
        ${help ? helpSheet(lang) : ""}
      </div>
      ${reachOverlay}
    </div>`;
  }

  function kioskQR(destId, { lang = "en", help = false, enter = false } = {}) {
    const t = T[lang];
    const d = byId(destId);
    const name = lang === "de" ? d.de : d.name;
    return `<div class="kiosk k-qr ${enter ? "enter" : ""}">
      <div class="k-top k-route">
        <div style="margin-top:10px" class="eyebrow">${t.routeTo}</div>
        <h1 class="${name.split(" · ")[0].length > 16 ? "long" : ""}"><span class="accent">${name.split(" · ")[0]}</span>${name.includes(" · ") ? `<small class="h-sub">${name.split(" · ").slice(1).join(" · ")}</small>` : ""}</h1>
        <div class="map-wrap">${mapSVG(destId, { lang })}</div>
      </div>
      <div class="k-reach">
        <div class="qr-card">
          <div class="qr-box">${qrSVG(destId)}<span class="qr-corners" aria-hidden="true"></span></div>
          <div class="qr-text"><div class="scan-ic">${icon.phone}</div><b>${t.scan}</b><p>${t.noApp}</p></div>
        </div>
        <p class="phone-note">${needsChoice(destId) ? `<span class="sf-note">${icon.lift}${t.stepFree}</span>` : ""}</p>
        <button class="back-btn" data-act="back">${icon.arrowL}${t.back}</button>
        ${kioskBottom(lang)}
        ${help ? helpSheet(lang) : ""}
      </div>
      ${reachOverlay}
    </div>`;
  }

  /* ---------- Phone: hi-fi ---------- */
  // Phone language (EN/DE). German route text comes from routes-de.js, looked up by the English text.
  let plang = "en";
  const setPhoneLang = (l) => { plang = l === "de" ? "de" : "en"; };
  const P = {
    en: { followMe: "Follow me!", yay: "We made it!", routeTo: "Route to", here: "You are at the university entrance", walk: "walk", route: "route", steps: "steps",
      start: "Start directions", allSteps: "All steps", step: "Step", of: "of", photos: "Photos", text: "Text", view: "Step view",
      next: "Next:", last: "This is the last step.", nextStep: "Next step", arrivedBtn: "I’ve arrived", prev: "Previous step",
      complete: "complete", arrived: "You’ve arrived", allDest: "All destinations", done: "Done",
      choiceTitle: 'Do you need a <span class="accent">step-free route?</span>',
      choiceLede: (n) => `One way to ${n} uses stairs. Choose how you would like to go.`,
      yesSF: "Yes, step-free", usesLift: "Uses the lift, no stairs", noStairs: "No, stairs are fine", withStairs: "Route with stairs",
      sfNote: "Step-free is best for wheelchairs, prams, heavy luggage, or if you prefer not to climb stairs.",
      badgeLift: "<b>Step-free route</b> · uses the lift", badgeStairs: "<b>Route with stairs</b>", change: "Change",
      scanTitle: "Scan the kiosk QR code", scanBody: "Open your phone camera and point it at the QR code on the kiosk screen.",
      language: "Language" },
    de: { followMe: "Mir nach!", yay: "Geschafft!", routeTo: "Route zu", here: "Sie sind am Eingang der Hochschule", walk: "zu Fuß", route: "Weg", steps: "Schritte",
      start: "Wegbeschreibung starten", allSteps: "Alle Schritte", step: "Schritt", of: "von", photos: "Fotos", text: "Text", view: "Ansicht",
      next: "Als Nächstes:", last: "Das ist der letzte Schritt.", nextStep: "Nächster Schritt", arrivedBtn: "Ich bin da", prev: "Vorheriger Schritt",
      complete: "geschafft", arrived: "Sie sind angekommen", allDest: "Alle Ziele", done: "Fertig",
      choiceTitle: 'Brauchen Sie einen <span class="accent">stufenlosen Weg?</span>',
      choiceLede: (n) => `Ein Weg zu ${n} führt über Treppen. Wählen Sie, wie Sie gehen möchten.`,
      yesSF: "Ja, stufenlos", usesLift: "Mit Aufzug, ohne Treppen", noStairs: "Nein, Treppen sind okay", withStairs: "Weg mit Treppen",
      sfNote: "Stufenlos ist ideal mit Rollstuhl, Kinderwagen, schwerem Gepäck oder wenn Sie keine Treppen steigen möchten.",
      badgeLift: "<b>Stufenloser Weg</b> · mit Aufzug", badgeStairs: "<b>Weg mit Treppen</b>", change: "Ändern",
      scanTitle: "QR-Code am Kiosk scannen", scanBody: "Öffnen Sie die Kamera Ihres Handys und richten Sie sie auf den QR-Code am Kiosk.",
      language: "Sprache" },
  };
  const pt = () => P[plang];
  const DE = () => window.ROUTES_DE || {};
  const tr = (en) => (plang === "de" && en && typeof DE()[en] === "string" ? DE()[en] : en);
  const stext = (st) => (plang === "de" && Array.isArray(DE()[st.text]) ? DE()[st.text][0] : st.text);
  const salt = (st) => {
    if (plang !== "de") return st.photoAlt || "";
    const byAlt = DE()["@" + st.photoAlt];
    const e = DE()[st.text];
    return byAlt || (Array.isArray(e) && e[1]) || st.photoAlt || "";
  };
  const dname = (d) => (plang === "de" ? d.de : d.name);
  const nameParts = (d) => { const [n, ...r] = dname(d).split(" · "); return { n, sub: r.join(" · ") }; };
  // real = true renders for an actual phone browser (no mock status bar or address bar)
  let real = false;
  const setReal = (v) => { real = !!v; };
  // The mascot on the phone: same character and faces as the kiosk (data-on = face 0–3)
  const pMascot = (face, bubble = "", cls = "") => `<div class="p-cubi cubi-host ${cls}" data-act="mascot" data-on="${face}" aria-hidden="true">${bubble ? `<div class="p-bubble">${bubble}</div>` : ""}${cubiSVG()}</div>`;

  function phoneChrome(destId, body, foot = "") {
    const d = destId ? byId(destId) : null;
    return `<div class="phone${real ? " real" : ""}">
      ${real ? "" : `<div class="p-status"><span>9:41</span><span class="icons"><i style="width:17px;height:10px"></i><i style="width:15px;height:10px;border-radius:50%"></i><i style="width:24px;height:11px;border-radius:3px"></i></span></div>
      <div class="p-url">${icon.lock} campus-route.example${d ? "/" + d.id : ""}</div>`}
      <div class="p-head">${real ? "" : `<div class="wordmark"><span class="mark">SRH</span>Wayfinding</div>`}
        <div class="p-head-r">${d ? `<span class="dest-pill" title="${dname(d)}">${icon.pin}<span class="pill-txt">${nameParts(d).n}</span></span>` : ""}
        <div class="lang p-lang" role="group" aria-label="${pt().language}">
          <button data-act="lang" data-v="en" lang="en" aria-pressed="${plang === "en"}">EN</button>
          <button data-act="lang" data-v="de" lang="de" aria-pressed="${plang === "de"}">DE</button>
        </div></div></div>
      <div class="p-body">${body}</div>
      ${foot ? `<div class="p-foot">${foot}</div>` : ""}
    </div>`;
  }

  function phoneWaiting() {
    return phoneChrome(null, `<div class="waiting"><div class="cam">${icon.camera}</div>
      <b>${pt().scanTitle}</b><span>${pt().scanBody}</span></div>`);
  }

  /* Routes with stairs have a step-free (lift) version; the phone asks which one first. */
  const needsChoice = (destId) => !!(R[destId] && R[destId].stepFree);
  function routeOf(destId, mode) {
    const r = R[destId];
    return mode === "lift" && r.stepFree ? Object.assign({}, r, r.stepFree) : r;
  }
  function modeBadge(destId, mode) {
    if (!needsChoice(destId)) return "";
    const lift = mode === "lift";
    return `<div class="mode-badge ${lift ? "lift" : "stairs"}"><span class="ic">${lift ? icon.lift : icon.stairs}</span>
      <span>${lift ? pt().badgeLift : pt().badgeStairs}</span>
      <button class="mode-change" data-act="choose">${pt().change}</button></div>`;
  }

  function phoneAccessChoice(destId) {
    const d = byId(destId), r = R[destId], sf = r.stepFree;
    return phoneChrome(destId, `
      <div class="p-ask"><h1>${pt().choiceTitle}</h1>${pMascot(3)}</div>
      <p class="choice-lede">${pt().choiceLede(nameParts(d).n)}</p>
      <div class="choice-list">
        <button class="choice-btn" data-act="mode" data-v="lift">
          <span class="ic">${icon.lift}</span>
          <span class="lbl"><b>${pt().yesSF}</b><small>${pt().usesLift} · ${sf.time}</small></span>
          <span class="go">${icon.arrowR}</span></button>
        <button class="choice-btn" data-act="mode" data-v="stairs">
          <span class="ic">${icon.stairs}</span>
          <span class="lbl"><b>${pt().noStairs}</b><small>${pt().withStairs} · ${r.time}</small></span>
          <span class="go">${icon.arrowR}</span></button>
      </div>
      <p class="placeholder-note">${pt().sfNote}${r.real ? "" : " Times are placeholder estimates."}</p>`);
  }

  function phoneOverview(destId, mode) {
    const d = byId(destId), r = routeOf(destId, mode);
    return phoneChrome(destId, `
      <div class="p-dest-hero">${d.card ? `<div class="pdh-photo"><img src="${d.card}" alt=""></div>` : ""}
        <div class="pdh-txt"><p class="eyebrow p-eyebrow">${pt().routeTo}</p><h1 class="p-title${nameParts(d).n.length > 14 ? " long" : ""}">${nameParts(d).n}${nameParts(d).sub ? `<small class="h-sub">${nameParts(d).sub}</small>` : ""}</h1></div>
        ${pMascot(1, pt().followMe)}</div>
      <div class="start-row"><span class="dot"></span>${pt().here}</div>
      ${modeBadge(destId, mode)}
      <div class="map-wrap">${mapSVG(destId, { lang: plang })}</div>
      <div class="stats">
        <div class="stat"><b>${r.time}</b><span>${pt().walk}</span></div>
        <div class="stat wide"><b>${tr(r.dist)}</b><span>${pt().route}</span></div>
        <div class="stat"><b>${r.steps.length}</b><span>${pt().steps}</span></div>
      </div>
      ${real ? `<ol class="step-preview" aria-label="${pt().allSteps}">${r.steps.map((st) => `<li>${stext(st)}</li>`).join("")}</ol>` : ""}
      <div class="placeholder-note">${r.real ? tr(r.credit) : "Time and distance are placeholder estimates."}</div>`,
      `<button class="p-btn primary" data-act="start">${pt().start} ${icon.arrowR}</button>`);
  }

  function progressHTML(i, n, realRoute = false) {
    return `<div class="progress" role="progressbar" aria-label="${pt().step} ${i + 1} ${pt().of} ${n}" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${i + 1}">
      <div class="top"><span class="count">${pt().step} ${i + 1} <small>${pt().of} ${n}</small></span>${realRoute ? '' : '<span class="illus-tag">Placeholder route</span>'}</div>
      <div class="bar">${Array.from({ length: n }, (_, k) => `<i class="${k < i ? "done" : k === i ? "now" : ""}"></i>`).join("")}</div>
    </div>`;
  }

  /* Step photos: optional steps[].photo in routes.js. The student can switch between
     Photos and Text (arrow) view; the switch only appears when the route has photos. */
  let stepView = "photos";
  try { stepView = localStorage.getItem("wf-step-view") || "photos"; } catch (e) {}
  function setStepView(v) {
    stepView = v === "text" ? "text" : "photos";
    try { localStorage.setItem("wf-step-view", stepView); } catch (e) {}
  }
  const hasPhotos = (r) => r.steps.some((s) => s.photo);
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  function viewSwitch(r) {
    if (!hasPhotos(r)) return "";
    const b = (v, label) => `<button data-act="view" data-v="${v}" aria-pressed="${stepView === v}">${label}</button>`;
    return `<div class="view-switch" role="group" aria-label="${pt().view}">${b("photos", pt().photos)}${b("text", pt().text)}</div>`;
  }
  function stepVisual(s, i) {
    const arrow = `<div class="arrow-card"><span class="stepno">${String(i + 1).padStart(2, "0")}</span>${dirSVG(s.dir)}</div>`;
    if (!s.photo || stepView !== "photos") return arrow;
    // If the photo file is missing, fall back to the arrow card.
    return `<figure class="photo-card" data-fallback="${esc(arrow)}">
      <img src="${esc(s.photo)}" alt="${esc(salt(s))}" onerror="const f=this.parentNode;f.outerHTML=f.dataset.fallback">
      <span class="photo-dir" aria-hidden="true">${dirSVG(s.dir, "small")}</span><span class="stepno">${String(i + 1).padStart(2, "0")}</span></figure>`;
  }

  function phoneStep(destId, i, mode) {
    const r = routeOf(destId, mode), s = r.steps[i], n = r.steps.length;
    const next = r.steps[i + 1];
    return phoneChrome(destId, `
      ${progressHTML(i, n, r.real)}
      ${viewSwitch(r)}
      ${stepVisual(s, i)}
      <p class="instruction">${stext(s)}</p>
      <div class="next-hint">${next ? `${pt().next} <b>${stext(next)}</b>` : pt().last}</div>`,
      `<button class="p-btn ghost" data-act="prev" aria-label="${pt().prev}">${icon.arrowL}</button>
       <button class="p-btn primary" data-act="next">${i === n - 1 ? pt().arrivedBtn : pt().nextStep} ${icon.arrowR}</button>`);
  }

  /* Arrival confetti: a burst from the middle, then a steady colourful fall.
     Fixed pseudo-random values so every arrival looks lively but the same. */
  const CONF_COL = ["#FF6B35", "#FFD23F", "#3BCEAC", "#4D9DE0", "#E15FED", "#FF4F79", "#FFFFFF", "#7BE36B"];
  function confettiHTML() {
    let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const shapes = ["rect", "round", "strip", "rect", "tri"];
    let out = "";
    for (let k = 0; k < 44; k++) {   // falling pieces
      const sh = shapes[k % shapes.length];
      out += `<i class="cf ${sh}" style="--x:${(rnd() * 100).toFixed(1)}%;--c:${CONF_COL[k % CONF_COL.length]};--s:${(0.7 + rnd() * 0.8).toFixed(2)};--d:${(2.6 + rnd() * 2.4).toFixed(2)}s;--w:${(-1 - rnd() * 5).toFixed(2)}s;--sway:${(14 + rnd() * 26).toFixed(0)}px;--r:${(360 + rnd() * 720).toFixed(0)}deg"></i>`;
    }
    for (let k = 0; k < 28; k++) {   // one burst when you arrive
      const a = (k / 28) * Math.PI * 2 + rnd() * 0.3, dist = 90 + rnd() * 110;
      out += `<i class="burst ${shapes[k % shapes.length]}" style="--c:${CONF_COL[(k * 3) % CONF_COL.length]};--bx:${(Math.cos(a) * dist).toFixed(0)}px;--by:${(Math.sin(a) * dist - 40).toFixed(0)}px;--r:${(rnd() * 540).toFixed(0)}deg;--s:${(0.8 + rnd() * 0.7).toFixed(2)}"></i>`;
    }
    return out;
  }

  function phoneArrival(destId, mode) {
    const d = byId(destId), n = routeOf(destId, mode).steps.length;
    return phoneChrome(destId, `
      <div class="progress"><div class="top"><span class="count">${pt().step} ${n} <small>${pt().of} ${n} · ${pt().complete}</small></span></div>
        <div class="bar">${Array.from({ length: n }, () => '<i class="done"></i>').join("")}</div></div>
      <div class="arrive-hero" style="${d.card ? `--bg:url('${d.card}')` : ""}">
        <div class="confetti" aria-hidden="true">${confettiHTML()}</div>
        ${pMascot(2, pt().yay, "party")}
        <h1>${pt().arrived}</h1><div class="dname">${dname(d)}</div>
        <p>${R[destId].real ? tr(R[destId].credit) : "This route is an illustrative placeholder. Final wording will use verified campus directions."}</p></div>`,
      `<button class="p-btn ghost wide" data-act="done">${pt().allDest}</button>
       <button class="p-btn primary" data-act="done">${pt().done}</button>`);
  }

  return { setReal, setPhoneLang, get phoneLang() { return plang; }, nameParts, routeUrl, D, R, T, byId, icon, dirSVG, mapSVG, floorsSVG, shedSVG, cubeSVG, qrSVG, setStepView, needsChoice, routeOf, phoneAccessChoice, wordmark, reachOverlay,
    kioskWelcome, kioskIntro, greeterSVG, kioskQR, phoneChrome, phoneWaiting, phoneOverview, phoneStep, phoneArrival, progressHTML, cubiSVG };
})();
