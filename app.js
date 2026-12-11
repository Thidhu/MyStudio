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
  function img(src, alt) { var i = el('img'); i.src = src; i.alt = alt || ''; i.loading = 'lazy'; return i; }
  function withAccent(node, text, accent) {
    node.textContent = text ? text + ' ' : '';
    if (accent) node.appendChild(el('em', null, accent));
  }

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

  var c = d.contact || {};
  withAccent($('ctaTitle'), c.heading, c.accent);
  $('ctaText').textContent = c.text || '';
  if (c.email) { var m = el('a', 'btn fill', 'Email me'); m.href = 'mailto:' + c.email; $('ctaBtns').appendChild(m); }
  if (c.whatsapp) { var w = el('a', 'btn ghost', 'Message on WhatsApp'); w.href = safe(c.whatsapp); $('ctaBtns').appendChild(w); }
  if (c.facebook) { var fb = el('a', null, 'Facebook'); fb.href = safe(c.facebook); $('foot').appendChild(fb); }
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
