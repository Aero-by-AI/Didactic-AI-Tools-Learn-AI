/* Two languages in one page. English is the default; the choice is kept in this browser. ?lang=pt or ?lang=en also works. */
(function () {
  let l = new URLSearchParams(location.search).get('lang');
  try { if (l === 'pt' || l === 'en') localStorage.setItem('learn.lang', l); else l = localStorage.getItem('learn.lang'); } catch (e) { /* no storage */ }
  const pt = l === 'pt';
  window.L = (en, other) => pt ? other : en;
  window.dec = s => pt ? String(s).replace('.', ',') : String(s);
  window.LOCALE = pt ? 'pt-BR' : 'en';
  document.documentElement.lang = window.LOCALE;
  if (pt) for (const e of document.querySelectorAll('[data-pt]')) e.textContent = e.dataset.pt;
  if (pt) for (const e of document.querySelectorAll('[data-pt-label]')) e.setAttribute('aria-label', e.dataset.ptLabel);
  const b = document.getElementById('lang');
  b.textContent = pt ? 'English' : 'Português'; b.lang = pt ? 'en' : 'pt-BR';
  b.onclick = () => { try { localStorage.setItem('learn.lang', pt ? 'en' : 'pt'); } catch (e) { /* no storage */ } location.href = location.pathname + '?lang=' + (pt ? 'en' : 'pt'); };
})();
