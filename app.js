(function () {
  function start(d) {
  // Drafts saved by the admin panel are shown only when the page is opened with ?preview
  if (/[?&]preview/.test(location.search)) {
    try { var s = localStorage.getItem('thinleyDraft'); if (s) d = JSON.parse(s); } catch (e) {}
  }
  var $ = function (id) { return document.getElementById(id) || document.createElement('div'); };
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function safe(u) { return /^(https?:|mailto:|#)/i.test(u || '') ? u : '#'; }
  function safeFile(u) {
    u = String(u || '').trim();
    if (!u || /^(javascript|data|vbscript|file):/i.test(u) || u.startsWith('//')) return '';
    return /^(https?:)/i.test(u) || !/^[a-z][a-z0-9+.-]*:/i.test(u) ? u : '';
  }
  function img(src, alt) { var i = el('img'); i.src = src; i.alt = alt || ''; i.loading = 'lazy'; return i; }
  function withAccent(node, text, accent) {
    node.textContent = text ? text + ' ' : '';
    if (accent) node.appendChild(el('em', null, accent));
  }

  var menuToggle = $('menuToggle'), mainNav = $('mainNav');
  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', function () {
      var open = menuToggle.getAttribute('aria-expanded') !== 'true';
      menuToggle.setAttribute('aria-expanded', String(open));
      mainNav.classList.toggle('open', open);
      menuToggle.textContent = open ? 'Close' : 'Menu';
    });
    mainNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        menuToggle.setAttribute('aria-expanded', 'false');
        mainNav.classList.remove('open');
        menuToggle.textContent = 'Menu';
      });
    });
  }
  if (menuToggle) {
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        menuToggle.setAttribute('aria-expanded', 'false');
        mainNav.classList.remove('open');
        menuToggle.textContent = 'Menu';
        menuToggle.focus();
      }
    });
  }
  if (/[?&]preview/.test(location.search)) document.querySelectorAll('a[href$=".html"]').forEach(function (l) {
    if (l.id !== 'adminLink') l.href = l.getAttribute('href') + '?preview=1';
  });

  var b = d.brand || {};
  $('logo').textContent = (b.name || '') + ' ';
  $('logo').appendChild(el('span', null, b.suffix || ''));
  if (b.logo) {
    var mark = img(b.logo, '');
    mark.style.cssText = 'height:71px;width:auto;max-width:113px;object-fit:contain;vertical-align:middle;margin-right:10px';
    $('logo').insertBefore(mark, $('logo').firstChild);
    // Soft golden glow that brightens and fades.
    if (mark.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) mark.animate(
      [{ filter: 'drop-shadow(0 0 1px rgba(230,170,40,.2))' }, { filter: 'drop-shadow(0 0 10px rgba(230,170,40,.95))' }],
      { duration: 1600, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  }
  document.title = (document.body.dataset.page || 'Graphic Designer in Bhutan') + ' | ' + (b.name || '') + ' ' + (b.suffix || '');
  $('copy').textContent = '© ' + new Date().getFullYear() + ' ' + b.name + ' ' + b.suffix + '. Made in Bhutan.';

  var h = d.hero || {};
  $('eyebrow').textContent = h.eyebrow || '';
  withAccent($('heroTitle'), h.title, h.accent);
  $('heroSub').textContent = h.sub || '';
  var art = $('heroArt');
  if (h.image) { art.textContent = ''; art.appendChild(img(h.image, 'Featured artwork')); }
  if (h.image2) {
    // Show the first and second image one after the other.
    var one = el('div', 'slide show'), two = el('div', 'slide');
    while (art.firstChild) one.appendChild(art.firstChild);
    two.appendChild(img(h.image2, 'Second featured artwork'));
    art.appendChild(one); art.appendChild(two); art.classList.add('swap');
    setInterval(function () { one.classList.toggle('show'); two.classList.toggle('show'); }, 4500);
  }

  var clients = d.clients || [];
  if (!clients.length) { $('trust').hidden = true; }
  clients.forEach(function (c) {
    var fig = el('figure', 'client');
    if (c.image) {
      var im = img(c.image, c.name);
      im.addEventListener('error', function () { im.remove(); });
      fig.appendChild(im);
    }
    fig.appendChild(el('figcaption', null, c.name || ''));
    $('clients').appendChild(fig);
  });

  (d.services || []).forEach(function (s) {
    var box = el('div'); box.appendChild(el('h3', null, s.title)); box.appendChild(el('p', null, s.text));
    $('servicesList').appendChild(box);
  });

  var cats = d.categories || [], catName = {};
  cats.forEach(function (c) { catName[c.id] = c.label; });
  (d.work || []).forEach(function (w) {
    var f = el('figure'); f.dataset.c = w.category;
    var t = el('div', 'tile');
    if (w.image) t.appendChild(img(w.image, w.title)); else t.textContent = w.title;
    var cap = el('figcaption', null, w.title); cap.appendChild(el('span', null, catName[w.category] || ''));
    f.appendChild(t); f.appendChild(cap); $('workList').appendChild(f);
  });
  var tabs = [{ id: 'all', label: 'All' }].concat(cats);
  tabs.forEach(function (c, i) {
    var btn = el('button', null, c.label); btn.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
    btn.addEventListener('click', function () {
      $('tabs').querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === btn ? 'true' : 'false'); });
      $('workList').querySelectorAll('figure').forEach(function (f) { f.hidden = !(c.id === 'all' || f.dataset.c === c.id); });
    });
    $('tabs').appendChild(btn);
  });

  (d.steps || []).forEach(function (s) {
    var box = el('div'); box.appendChild(el('h3', null, s.title)); box.appendChild(el('p', null, s.text));
    $('steps').appendChild(box);
  });

  var prods = d.products || [], cards = [];
  if (!prods.length) $('prods').appendChild(el('p', null, 'New downloads are coming soon.'));
  prods.forEach(function (p) {
    var card = el('article', 'prod'), pv = el('div', 'pv');
    if (p.image) pv.appendChild(img(p.image, p.title)); else pv.textContent = p.type || 'File';
    card.appendChild(pv);
    if (p.type) card.appendChild(el('span', 'tag', p.type));
    card.appendChild(el('h3', null, p.title));
    if (p.description) card.appendChild(el('p', null, p.description));
    var row = el('div', 'dlrow'), btn = el('a', 'btn fill', 'Download'), cnt = el('small', 'count');
    var f = safeFile(p.file);
    if (/\/storage\/v1\/object\/public\//.test(f)) f += (f.indexOf('?') === -1 ? '?' : '&') + 'download=' + encodeURIComponent(p.fileName || '');
    else btn.setAttribute('download', '');
    if (f) { btn.href = f; btn.rel = 'noopener'; }
    else { btn.removeAttribute('href'); btn.setAttribute('aria-disabled', 'true'); btn.classList.add('disabled'); btn.textContent = 'File unavailable'; }
    function show(n) { cnt.textContent = n + (Number(n) === 1 ? ' download' : ' downloads'); }
    btn.addEventListener('click', function () {
      if (!(window.Cloud && Cloud.on) || !p.id || !btn.getAttribute('href')) return;
      Cloud.hit(p.id).then(function (n) { if (n) show(n); });
    });
    row.appendChild(btn); row.appendChild(cnt); card.appendChild(row); $('prods').appendChild(card);
    cards.push({ p: p, show: show });
  });
  if (prods.length && window.Cloud && Cloud.on) Cloud.counts().then(function (m) { cards.forEach(function (x) { x.show(m[x.p.id] || 0); }); });

  var c = d.contact || {};
  withAccent($('ctaTitle'), c.heading, c.accent);
  $('ctaText').textContent = c.text || '';
  // My contact details. A real value saved in the admin page replaces the one here.
  function pick(v, mine) { v = String(v || '').trim(); return !v || v === 'you@example.com' || /^https:\/\/wa\.me\/?$/.test(v) ? mine : v; }
  var phone = pick(c.phone, '17272018');
  [['Email me', 'mailto:' + pick(c.email, 'thinleywangchuk478@gmail.com')],
   ['WhatsApp', safe(pick(c.whatsapp, 'https://wa.me/97517272018?s=p'))],
   ['Telegram', safe(pick(c.telegram, 'https://t.me/Thinley_478'))],
   ['Call ' + phone, 'tel:+975' + phone.replace(/\D/g, '').replace(/^975/, '')]
  ].forEach(function (x, i) {
    var a = el('a', 'btn ' + (i ? 'ghost' : 'fill'), x[0]); a.href = x[1];
    if (/^https:/.test(x[1])) { a.target = '_blank'; a.rel = 'noopener'; }
    $('ctaBtns').appendChild(a);
  });
  if (c.facebook && !/^https:\/\/(www\.)?facebook\.com\/?$/.test(c.facebook.trim())) { var fb = el('a', null, 'Facebook'); fb.href = safe(c.facebook); $('foot').appendChild(fb); }
  }
  // Saved copy lets the next page appear at once; fresh data is fetched for the page after.
  var C = window.Cloud, KEY = 'siteCache', cached = null;
  try { cached = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) {}
  if (!(C && C.on)) return start(window.SITE_DATA);
  if (cached) start(cached);
  C.load().then(function (r) {
    var d = r && r.brand ? r : window.SITE_DATA;
    try { sessionStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
    if (!cached) start(d);
  }).catch(function () { if (!cached) start(window.SITE_DATA); });
})();

// Green ring that glides after the mouse (desktop only)
(function () {
  if (!matchMedia('(pointer:fine)').matches || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  var r = document.createElement('div'); r.className = 'ring'; r.setAttribute('aria-hidden', 'true'); document.body.appendChild(r);
  var x = 0, y = 0, tx = 0, ty = 0, seen = false;
  addEventListener('mousemove', function (e) {
    tx = e.clientX; ty = e.clientY;
    if (!seen) { x = tx; y = ty; seen = true; r.classList.add('show'); }
  });
  document.addEventListener('mouseleave', function () { r.classList.remove('show'); seen = false; });
  document.addEventListener('mouseover', function (e) { r.classList.toggle('big', !!(e.target.closest && e.target.closest('a,button'))); });
  (function loop() {
    x += (tx - x) * 0.16; y += (ty - y) * 0.16;
    r.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)';
    requestAnimationFrame(loop);
  })();
})();