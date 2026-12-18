/* Full-screen kiosk app. Choose a destination → real QR code that opens route.html#<destination>.
   Starts on a full-screen welcome; resets to it (English) after 60 seconds without a touch.
   kiosk.html#<destination> opens straight on that destination (used by the home page cards). */
(function () {
  const W = window.WFS;
  const A = window.WFA || { screen() {}, setLang() {}, reset() {}, track() {} };
  // The QR code carries this kiosk session to the phone
  if (window.WFA) window.WF_QR_URL = (id) => window.WFA.handoffUrl(id);
  const stage = document.getElementById('stage');
  const IDLE_MS = 60000;
  // Presenter mode: kiosk.html?demo waits 3 minutes (not 1) before starting over
  const DEMO = /[?&]demo\b/.test(location.search);
  const st = { screen: 'intro', dest: null, lang: 'en', help: false, bldg: null };
  let lastScreen = null, busy = false, slideTimer = null;
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let idle, warnTimer, countdown, focusOnRender = false;
  const WARN_MS = 15000;
  const WARN = {
    en: { title: 'Still there?', body: (n) => `The screen will start over in ${n} seconds.`, keep: 'I’m still here' },
    de: { title: 'Sind Sie noch da?', body: (n) => `Der Bildschirm startet in ${n} Sekunden neu.`, keep: 'Ich bin noch da' },
  };
  function hideWarn() { clearInterval(countdown); const w = stage.querySelector('.idle-warn'); if (w) w.remove(); }
  function showWarn() {
    const k = stage.querySelector('.kiosk');
    if (!k || st.screen === 'intro') return;
    const t = WARN[st.lang] || WARN.en;
    let n = WARN_MS / 1000;
    const w = document.createElement('div');
    w.className = 'idle-warn';
    w.setAttribute('role', 'alertdialog');
    w.setAttribute('aria-modal', 'true');
    w.setAttribute('aria-labelledby', 'idle-title');
    w.setAttribute('aria-describedby', 'idle-body');
    w.innerHTML = `<div class="idle-card"><h2 id="idle-title">${t.title}</h2><p id="idle-body">${t.body(n)}</p>
      <button class="ki-go" data-act="stay">${t.keep}</button></div>`;
    k.appendChild(w);
    w.querySelector('button').focus({ preventScroll: true });
    countdown = setInterval(() => { n -= 1; const p = w.querySelector('#idle-body'); if (p && n > 0) p.textContent = t.body(n); }, 1000);
  }

  function fromHash() {
    const id = location.hash.replace(/^#/, '');
    if (W.byId(id)) { st.screen = 'qr'; st.dest = id; } else { st.screen = id === 'start' ? 'welcome' : 'intro'; st.dest = null; }
    st.help = false;
  }
  function setHash(id) { history.replaceState(null, "", id ? `#${id}` : location.pathname + location.search); }

  function render() {
    // Entrance animation only when the screen itself changes (not on a language switch or help)
    const key = st.screen + ':' + (st.dest || '');
    const enter = key !== lastScreen; lastScreen = key;
    stage.innerHTML = st.screen === 'intro' ? W.kioskIntro({ lang: st.lang })
      : st.screen === 'welcome' ? W.kioskWelcome({ lang: st.lang, help: st.help, bldg: st.bldg, enter })
      : W.kioskQR(st.dest, { lang: st.lang, help: st.help, enter });
    document.documentElement.lang = st.lang;
    fit();
    startSlides();
    // Move focus to the new screen's heading (or the help dialog) so screen readers and keyboards follow along
    const f = stage.querySelector(st.help ? '.help-sheet h2' : 'h1');
    if (f && focusOnRender) { f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); }
    focusOnRender = true;
    A.screen(st.screen === 'qr' ? `kiosk:qr:${st.dest}` : `kiosk:${st.screen}`, { route: st.dest || undefined, help: st.help || undefined });
  }

  // Attract screen: every 4 s show the next place, highlight its button and move the tap hint to it
  function startSlides() {
    clearInterval(slideTimer); slideTimer = null;
    const k = stage.querySelector('.k-attract');
    if (!k || calm()) return;
    const slides = k.querySelectorAll('.at-slide'), dests = k.querySelectorAll('.at-dest');
    const grid = k.querySelector('.at-dests'), cap = k.querySelector('.at-caption'), capT = k.querySelector('.at-cap-t');
    const mascot = k.querySelector('.at-cubi'), q = k.querySelector('.at-bubble-q');
    let i = 0;
    slideTimer = setInterval(() => {
      i = (i + 1) % slides.length;
      slides.forEach((el, n) => el.classList.toggle('on', n === i));
      dests.forEach((el, n) => el.classList.toggle('on', n === i));
      grid.dataset.on = String(i);
      // The mascot points at the highlighted place, looks at it and asks about it
      if (mascot) mascot.dataset.on = String(i);
      if (q) q.textContent = dests[i].querySelector('.nm').textContent + '?';
      cap.classList.add('fade');
      setTimeout(() => { capT.textContent = dests[i].dataset.cap; cap.classList.remove('fade'); }, 350);
    }, 4000);
  }

  // Keep the 9:16 design (450 × 800) and scale it to fill the screen height.
  function fit() {
    const k = stage.querySelector('.kiosk');
    if (!k) return;
    const s = Math.min(window.innerWidth / 450, (window.innerHeight - 44) / 800);
    k.style.transform = `scale(${s})`;
    stage.style.width = `${450 * s}px`;
    stage.style.height = `${800 * s}px`;
  }

  // Back to the start screen and a fresh session for the next visitor
  function startOver(reason) {
    clearTimeout(idle); clearTimeout(warnTimer); hideWarn(); focusOnRender = false;
    A.reset(reason);
    Object.assign(st, { screen: 'intro', dest: null, lang: 'en', help: false, bldg: null }); setHash(null); render();
  }
  function resetIdle() {
    clearTimeout(idle); clearTimeout(warnTimer); hideWarn();
    const wait = DEMO ? 180000 : IDLE_MS;   // presenter mode: 3 minutes, so you can talk
    warnTimer = setTimeout(showWarn, wait - WARN_MS);
    idle = setTimeout(() => startOver('idle'), wait);
  }
  // Esc on the keyboard: start over now (handy between test participants)
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || stage.querySelector('.idle-warn')) return;
    if (st.help) { st.help = false; render(); return; }   // Esc closes the help panel first
    startOver('manual');
  });

  // Touch feedback: a ripple spreads from the finger on any button
  stage.addEventListener('pointerdown', (e) => {
    if (slideTimer) { clearInterval(slideTimer); slideTimer = null; }
    const b = e.target.closest('button');
    if (!b || calm()) return;
    const r = b.getBoundingClientRect(), k = r.width / b.offsetWidth || 1; // the kiosk is scaled
    const size = Math.max(b.offsetWidth, b.offsetHeight) * 2.2;
    const s = document.createElement('span');
    s.className = 'rpl';
    s.style.cssText = `width:${size}px;height:${size}px;left:${(e.clientX - r.left) / k - size / 2}px;top:${(e.clientY - r.top) / k - size / 2}px`;
    b.appendChild(s);
    setTimeout(() => s.remove(), 650);
  });

  stage.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]') || e.target.closest('[data-act]');
    resetIdle();
    if (!b || busy) return;
    const a = b.dataset.act, v = b.dataset.v;
    if (a === 'stay') return;
    // Tapping the mascot makes it jump for joy (no screen change)
    if (a === 'mascot') { b.classList.remove('jump'); void b.offsetWidth; b.classList.add('jump'); return; }
    // Let the pressed state show for a moment before moving on
    if ((a === 'select' || a === 'start') && !calm() && b.tagName === 'BUTTON') {
      busy = true; b.classList.add('pressed');
      setTimeout(() => { busy = false; go(a, v); }, 220);
      return;
    }
    go(a, v);
  });

  function go(a, v) {
    if (a === 'start') { st.screen = 'welcome'; st.bldg = null; setHash('start'); }
    else if (a === 'select') { st.screen = 'qr'; st.dest = v; st.help = false; setHash(v); }
    else if (a === 'back') { st.screen = 'welcome'; st.dest = null; st.help = false; st.bldg = null; setHash('start'); }
    else if (a === 'bldg') st.bldg = st.bldg === v ? null : v;
    else if (a === 'lang') { st.lang = v; A.setLang(v); }
    else if (a === 'help') st.help = true;
    else if (a === 'closehelp') st.help = false;
    render();
    // Keep focus where the visitor was: on the language switch, or back on the help button
    const back = a === 'lang' ? stage.querySelector(`[data-act=lang][data-v=${v}]`) : a === 'closehelp' ? stage.querySelector('[data-act=help]')
      : a === 'bldg' ? stage.querySelector(`[data-act=bldg][data-v=${v}]`) : null;
    if (back) back.focus({ preventScroll: true });
  }

  window.addEventListener('resize', fit);
  window.addEventListener('hashchange', () => { fromHash(); render(); });
  fromHash();
  render();
  resetIdle();
})();
