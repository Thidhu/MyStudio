(function () {
  function start(d) {
  // Drafts saved by the admin panel are shown only when the page is opened with ?preview
  if (/[?&]preview/.test(location.search)) {
    try { var s = localStorage.getItem('thinleyDraft'); if (s) d = JSON.parse(s); } catch (e) {}
  }
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function safe(u) { return /^(https?:|mailto:|#)/i.test(u || '') ? u : '#'; }
<<<<<<< HEAD
=======
  function safeFile(u) {
    u = String(u || '').trim();
    if (!u || /^(javascript|data|vbscript|file):/i.test(u) || u.startsWith('//')) return '';
    return /^(https?:)/i.test(u) || !/^[a-z][a-z0-9+.-]*:/i.test(u) ? u : '';
  }
>>>>>>> 93c3490 (Update)
  function img(src, alt) { var i = el('img'); i.src = src; i.alt = alt || ''; i.loading = 'lazy'; return i; }
  function withAccent(node, text, accent) {
    node.textContent = text ? text + ' ' : '';
    if (accent) node.appendChild(el('em', null, accent));
  }

<<<<<<< HEAD
=======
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
  // Keep the current section reflected in the desktop navigation.
  if ('IntersectionObserver' in window) {
    var navLinks = Array.prototype.slice.call(document.querySelectorAll('#mainNav a[href^="#"]'));
    var sections = navLinks.map(function (link) { return document.querySelector(link.getAttribute('href')); }).filter(Boolean);
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          var active = link.getAttribute('href') === '#' + entry.target.id;
          if (active) link.classList.add('on'); else link.classList.remove('on');
          if (active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-25% 0px -60% 0px', threshold: 0 });
    sections.forEach(function (section) { observer.observe(section); });
  }

>>>>>>> 93c3490 (Update)
  var b = d.brand || {};
  $('logo').textContent = (b.name || '') + ' ';
  $('logo').appendChild(el('span', null, b.suffix || ''));
  document.title = 'Graphic Designer in Bhutan | ' + (b.name || '') + ' ' + (b.suffix || '');
  $('copy').textContent = '© ' + new Date().getFullYear() + ' ' + b.name + ' ' + b.suffix + '. Made in Bhutan.';

  var h = d.hero || {};
  $('eyebrow').textContent = h.eyebrow || '';
  withAccent($('heroTitle'), h.title, h.accent);
  $('heroSub').textContent = h.sub || '';
  if (h.image) { var art = $('heroArt'); art.textContent = ''; art.appendChild(img(h.image, 'Featured artwork')); }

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

<<<<<<< HEAD
=======
  var prods = d.products || [], cards = [];
  if (!prods.length) { $('downloads').hidden = true; $('navDl').parentNode.hidden = true; }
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

>>>>>>> 93c3490 (Update)
  var c = d.contact || {};
  withAccent($('ctaTitle'), c.heading, c.accent);
  $('ctaText').textContent = c.text || '';
  if (c.email && c.email !== 'you@example.com') { var m = el('a', 'btn fill', 'Email me'); m.href = 'mailto:' + c.email; $('ctaBtns').appendChild(m); }
  if (c.whatsapp && !/^https:\/\/wa\.me\/?$/.test(c.whatsapp.trim())) { var w = el('a', 'btn ghost', 'Message on WhatsApp'); w.href = safe(c.whatsapp); $('ctaBtns').appendChild(w); }
  if (c.facebook && !/^https:\/\/(www\.)?facebook\.com\/?$/.test(c.facebook.trim())) { var fb = el('a', null, 'Facebook'); fb.href = safe(c.facebook); $('foot').appendChild(fb); }
  }
  var C = window.Cloud;
  if (C && C.on) C.load().then(function (r) { start(r && r.brand ? r : window.SITE_DATA); }).catch(function () { start(window.SITE_DATA); });
  else start(window.SITE_DATA);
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
