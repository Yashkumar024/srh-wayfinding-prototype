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
  const st = { screen: 'intro', dest: null, lang: 'en', help: false };
  let idle;

  function fromHash() {
    const id = location.hash.replace(/^#/, '');
    if (W.byId(id)) { st.screen = 'qr'; st.dest = id; } else { st.screen = id === 'start' ? 'welcome' : 'intro'; st.dest = null; }
    st.help = false;
  }
  function setHash(id) { history.replaceState(null, '', id ? `#${id}` : location.pathname); }

  function render() {
    stage.innerHTML = st.screen === 'intro' ? W.kioskIntro({ lang: st.lang })
      : st.screen === 'welcome' ? W.kioskWelcome({ lang: st.lang, help: st.help })
      : W.kioskQR(st.dest, { lang: st.lang, help: st.help });
    document.documentElement.lang = st.lang;
    fit();
    A.screen(st.screen === 'qr' ? `kiosk:qr:${st.dest}` : `kiosk:${st.screen}`, { route: st.dest || undefined, help: st.help || undefined });
  }

  // Keep the 9:16 design (450 × 800) and scale it to fill the screen height.
  function fit() {
    const k = stage.querySelector('.kiosk');
    if (!k) return;
    const s = Math.min(window.innerWidth / 450, (window.innerHeight - 28) / 800);
    k.style.transform = `scale(${s})`;
    stage.style.width = `${450 * s}px`;
    stage.style.height = `${800 * s}px`;
  }

  function resetIdle() {
    clearTimeout(idle);
    idle = setTimeout(() => { A.reset('idle'); Object.assign(st, { screen: 'intro', dest: null, lang: 'en', help: false }); setHash(null); render(); }, IDLE_MS);
  }

  stage.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]') || e.target.closest('[data-act]');
    resetIdle();
    if (!b) return;
    const a = b.dataset.act, v = b.dataset.v;
    if (a === 'start') { st.screen = 'welcome'; setHash('start'); }
    else if (a === 'select') { st.screen = 'qr'; st.dest = v; st.help = false; setHash(v); }
    else if (a === 'back') { st.screen = 'welcome'; st.dest = null; st.help = false; setHash('start'); }
    else if (a === 'lang') { st.lang = v; A.setLang(v); }
    else if (a === 'help') st.help = true;
    else if (a === 'closehelp') st.help = false;
    render();
  });

  window.addEventListener('resize', fit);
  window.addEventListener('hashchange', () => { fromHash(); render(); });
  fromHash();
  render();
  resetIdle();
})();
