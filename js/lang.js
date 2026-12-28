/* Ten languages. English is written in the pages and in the code, and is the key of every translation in js/lang/.
   The choice is kept in this browser. ?lang=es and the like also work. */
(function () {
  const NAMES = { en: 'English', zh: '中文', hi: 'हिन्दी', es: 'Español', ar: 'العربية', pt: 'Português', de: 'Deutsch', it: 'Italiano', bg: 'Български', hr: 'Hrvatski' };
  const LOCALES = { pt: 'pt-BR', zh: 'zh-CN', ar: 'ar-u-nu-latn' };
  let l = new URLSearchParams(location.search).get('lang'), dict = {};
  try { if (NAMES[l]) localStorage.setItem('learn.lang', l); else l = localStorage.getItem('learn.lang'); } catch (e) { /* no storage */ }
  if (!NAMES[l]) l = 'en';
  window.LOCALE = LOCALES[l] || l;
  const point = (1.5).toLocaleString(window.LOCALE)[1];
  window.dec = s => String(s).replace('.', point);
  /* In Arabic each value is isolated, so that numbers and Latin names do not change the order of the sentence. */
  /* TXT`Layer ${n}` looks up 'Layer {0}'. A missing translation shows the English text. */
  window.TXT = (s, ...v) => { const k = s.reduce((a, x, i) => a + '{' + (i - 1) + '}' + x); return (dict[k] || k).replace(/\{(\d)\}/g, (_, i) => l === 'ar' ? (/[\u0600-\u06ff]/.test(v[i]) ? '\u2068' : '\u2066') + v[i] + '\u2069' : v[i]); };
  const apply = () => {
    const h = document.documentElement; h.lang = l === 'zh' ? 'zh-CN' : l === 'pt' ? 'pt-BR' : l; h.classList.toggle('rtl', l === 'ar');
    for (const e of document.querySelectorAll('[data-t]')) { const k = e.textContent.trim(); e.textContent = dict[k] || k; }
    for (const e of document.querySelectorAll('title[data-tt]')) { const k = e.dataset.tt; if (dict[k]) e.textContent = dict[k]; }
    for (const e of document.querySelectorAll('[data-tl]')) { const k = e.getAttribute('aria-label'); e.setAttribute('aria-label', dict[k] || k); }
  };
  window.I18N = d => { dict = d; apply(); };
  const b = document.getElementById('lang');
  for (const k in NAMES) { const o = document.createElement('option'); o.value = k; o.textContent = NAMES[k]; o.lang = k; b.append(o); }
  b.value = l;
  b.onchange = () => { try { localStorage.setItem('learn.lang', b.value); } catch (e) { /* no storage */ } location.href = location.pathname + '?lang=' + b.value; };
  apply();
  if (l !== 'en') document.write('<script src="' + document.currentScript.src.replace('lang.js', 'lang/' + l + '.js') + '"></' + 'script>');
})();
