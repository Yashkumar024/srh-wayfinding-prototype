/* Phone route page — opened by the kiosk QR code (route.html#<destination>).
   Hash states: ""            → destination list
                "#cube"       → route overview
                "#cube/1".."5"→ step n
                "#cube/arrived" → arrival
   Routes with stairs (event, service) first ask for step-free or stairs:
                "#event"      → choice screen
                "#event/lift" or "#event/stairs" → overview, then
                "#event/lift/1".., "#event/lift/arrived"
   The student moves forward manually; there is no GPS or location tracking. */
(function () {
  const W = window.WFS;
  W.setReal(true);
  const app = document.getElementById('app');

  // Language: from the kiosk (?lang=de, kept for this visit) or the EN/DE switch in the header
  const ss = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
               set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };
  let lang = (window.WFA && window.WFA.lang) || ss.get('wf-lang') || 'en';
  function setLang(l) {
    lang = l === 'de' ? 'de' : 'en';
    W.setPhoneLang(lang);
    document.documentElement.lang = lang;
    ss.set('wf-lang', lang);
  }
  setLang(lang);
  const L = {
    en: { where: 'Where would you like to go?', here: 'You are at the university entrance', two: 'Two buildings',
      shed: 'Main building. Service Hub (1st floor) and Event Space (5th floor).', notSrh: 'Floors 2–3: not SRH',
      cube: 'Separate building, a short walk outside. Library on the 2nd floor.',
      note: 'Student design prototype. Routes were walked and photographed on site, but are not official SRH directions. Anonymous taps and screens are recorded for a student study; no personal data.',
      sub: { cube: 'Separate building', lib: 'The Cube · 2nd floor', event: 'The Shed · 5th floor', service: 'The Shed · 1st floor' },
      tChoose: 'Choose a destination', tChoice: 'Step-free or stairs?', tRoute: 'Route to', tStep: 'Step', tArrived: 'Arrived' },
    de: { where: 'Wohin möchten Sie?', here: 'Sie sind am Eingang der Hochschule', two: 'Zwei Gebäude',
      shed: 'Hauptgebäude. Service Hub (1. OG) und Veranstaltungsraum (5. OG).', notSrh: '2.–3. OG: nicht SRH',
      cube: 'Eigenes Gebäude, ein kurzer Weg draußen. Bibliothek im 2. OG.',
      note: 'Studentischer Design-Prototyp. Die Wege wurden vor Ort abgegangen und fotografiert, sind aber keine offizielle Wegbeschreibung der SRH. Anonyme Klicks und Ansichten werden für eine Studie erfasst; keine personenbezogenen Daten.',
      sub: { cube: 'Eigenes Gebäude', lib: 'The Cube · 2. OG', event: 'The Shed · 5. OG', service: 'The Shed · 1. OG' },
      tChoose: 'Ziel wählen', tChoice: 'Stufenlos oder Treppe?', tRoute: 'Route zu', tStep: 'Schritt', tArrived: 'Angekommen' },
  };

  function parse() {
    const parts = decodeURIComponent(location.hash.replace(/^#/, '')).split('/');
    const id = parts[0];
    if (!id || !W.R[id] || !W.byId(id)) return { view: 'list' };
    let mode = null, part = parts[1];
    if (W.needsChoice(id)) {
      if (parts[1] !== 'lift' && parts[1] !== 'stairs') return { view: 'choice', id };
      mode = parts[1]; part = parts[2];
    }
    const route = W.routeOf(id, mode);
    const base = mode ? `#${id}/${mode}` : `#${id}`;
    if (part === 'arrived') return { view: 'arrived', id, mode, base };
    const n = parseInt(part, 10);
    if (n >= 1 && n <= route.steps.length) return { view: 'step', id, mode, base, i: n - 1 };
    return { view: 'overview', id, mode, base };
  }

  function listScreen() {
    const t = L[lang];
    const body = `
      <div class="p-ask p-hello"><div><h1>${t.where}</h1>
        <p class="start-row"><span class="dot"></span>${t.here}</p></div>
        <div class="p-cubi cubi-host" data-act="mascot" data-on="0" aria-hidden="true">${W.cubiSVG()}</div></div>
      <div class="p-cards">
        ${W.D.map((d, i) => `<a class="kcard" href="#${d.id}" style="--i:${i}">${d.card ? `<img src="${d.card}" alt="">` : ''}<span class="kc-ic" aria-hidden="true">${W.icon[d.icon]}</span><span class="kc-go" aria-hidden="true">${W.icon.arrowR}</span><span class="kc-txt"><b>${W.nameParts(d).n}</b>${t.sub[d.id] ? `<small>${t.sub[d.id]}</small>` : ''}</span></a>`).join('')}
      </div>
      <h2 class="bldg-title">${t.two}</h2>
      <div class="bldg-cards">
        <div class="bldg-card">
          ${W.shedSVG()}
          <b>The Shed</b>
          <p>${t.shed}</p>
          <p class="bldg-key"><i></i>${t.notSrh}</p>
        </div>
        <div class="bldg-card">
          ${W.cubeSVG()}
          <b>The Cube</b>
          <p>${t.cube}</p>
        </div>
      </div>
      <p class="placeholder-note real-note">${t.note}</p>`;
    return W.phoneChrome(null, body);
  }

  let lastHash = null, lastScreen = null, busy = false;
  function render() {
    lastHash = location.hash;
    const s = parse();
    let html, title;
    const t = L[lang], nm = s.id ? W.nameParts(W.byId(s.id)).n.replace(/\u00AD/g, '') : '';
    if (s.view === 'list') { html = listScreen(); title = t.tChoose; }
    else if (s.view === 'choice') { html = W.phoneAccessChoice(s.id); title = `${t.tChoice} · ${nm}`; }
    else if (s.view === 'overview') { html = W.phoneOverview(s.id, s.mode); title = `${t.tRoute} ${nm}`; }
    else if (s.view === 'step') { html = W.phoneStep(s.id, s.i, s.mode); title = `${t.tStep} ${s.i + 1} · ${nm}`; }
    else { html = W.phoneArrival(s.id, s.mode); title = `${t.tArrived} · ${nm}`; }
    app.innerHTML = html;
    // Same entrance as the kiosk: the new screen slides in (not on a language or Photos/Text switch)
    const key = [s.view, s.id, s.mode, s.i].join('|');
    if (key !== lastScreen) { const ph = app.querySelector('.phone'); if (ph) ph.classList.add('enter'); }
    // Route line draws itself: use its measured length (iPhone Safari ignores pathLength for dashes)
    const line = app.querySelector('.phone.enter .m-route');
    if (line && line.getTotalLength) {
      const len = Math.ceil(line.getTotalLength()) + 2;
      line.removeAttribute('pathLength');
      line.style.setProperty('--len', len);
      line.classList.add('measured');
    }
    lastScreen = key;
    if (window.WFA) {
      const n = s.id && s.view !== 'choice' ? W.routeOf(s.id, s.mode).steps.length : undefined;
      const path = [s.id, s.mode, s.view === 'step' ? s.i + 1 : null].filter(Boolean).join('/');
      window.WFA.screen(`phone:${s.view}${path ? ':' + path : ''}`, {
        route: s.id, mode: s.mode || undefined, step: s.view === 'step' ? s.i + 1 : undefined, steps: n,
      });
      if (s.view === 'arrived') window.WFA.track('arrive', {});
    }
    document.title = `${title} · Campus Berlin Wayfinding`;
    window.scrollTo(0, 0);
    const focusEl = app.querySelector('.instruction, h1');
    if (focusEl) { focusEl.setAttribute('tabindex', '-1'); focusEl.focus({ preventScroll: true }); }
  }

  // Same touch feedback as the kiosk: a ripple from the finger on buttons and cards
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  app.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button, a.kcard');
    if (!b || calm()) return;
    const r = b.getBoundingClientRect(), size = Math.max(r.width, r.height) * 2.2;
    const sp = document.createElement('span');
    sp.className = 'rpl';
    sp.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
    b.appendChild(sp);
    setTimeout(() => sp.remove(), 650);
  });

  // Photo cards are links: same pressed moment, then go
  app.addEventListener('click', (e) => {
    const c = e.target.closest('a.kcard');
    if (!c || calm()) return;
    e.preventDefault();
    if (busy) return;
    busy = true; c.classList.add('pressed');
    setTimeout(() => { busy = false; location.hash = c.getAttribute('href'); }, 200);
  });

  app.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const a = b.dataset.act;
    // Tapping the mascot makes it jump (no screen change)
    if (a === 'mascot') { b.classList.remove('jump'); void b.offsetWidth; b.classList.add('jump'); return; }
    if (a === 'view') { W.setStepView(b.dataset.v); render(); return; }
    if (a === 'lang') {
      setLang(b.dataset.v);
      if (window.WFA) window.WFA.setLang(lang);
      render();
      const again = app.querySelector(`[data-act=lang][data-v=${lang}]`);
      if (again) again.focus({ preventScroll: true });
      return;
    }
    if (!['mode', 'choose', 'start', 'next', 'prev', 'done'].includes(a)) return;
    // Like the kiosk: show the pressed button for a moment, then move to the next screen
    if (calm()) { go(a, b); return; }
    if (busy) return;
    busy = true; b.classList.add('pressed');
    setTimeout(() => { busy = false; go(a, b); }, 170);
  });

  function go(a, b) {
    const s = parse();
    const n = s.base ? W.routeOf(s.id, s.mode).steps.length : 0;
    if (a === 'mode') location.hash = `#${s.id}/${b.dataset.v}`;
    else if (a === 'choose') location.hash = `#${s.id}`;
    else if (a === 'start') location.hash = `${s.base}/1`;
    else if (a === 'next') location.hash = s.i + 1 < n ? `${s.base}/${s.i + 2}` : `${s.base}/arrived`;
    else if (a === 'prev') location.hash = s.i > 0 ? `${s.base}/${s.i}` : s.base;
    else if (a === 'done') location.hash = '';
    // render straight away so every step is shown (and recorded) even with very fast taps
    if (location.hash !== lastHash) render();
  }

  window.addEventListener('hashchange', () => { if (location.hash !== lastHash) render(); });
  render();
})();
