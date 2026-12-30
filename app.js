// Payment helpers, shared by the download pop-up and the Contribute page.
function accountBox(own) {
  var pay = document.createElement('div'), who = document.createElement('span'), num = document.createElement('strong'), copy = document.createElement('button');
  pay.className = 'pay-box'; num.className = 'pay-no'; copy.className = 'btn fill'; copy.type = 'button';
  who.textContent = [own.bankName, own.accountName].filter(Boolean).join(' · ');
  num.textContent = own.accountNo; copy.textContent = 'Copy account number(T-bank)';
  function selectIt() { window.getSelection().selectAllChildren(num); copy.textContent = 'Selected. Now copy it'; }
  copy.addEventListener('click', function () {
    if (!navigator.clipboard) return selectIt();
    navigator.clipboard.writeText(String(own.accountNo).replace(/\s+/g, '')).then(function () {
      copy.textContent = 'Copied ✓';
      setTimeout(function () { copy.textContent = 'Copy account number(T-bank)'; }, 2500);
    }, selectIt);
  });
  pay.appendChild(who); pay.appendChild(num); pay.appendChild(copy);
  return pay;
}
function saveQrButton(own) {
  var keep = document.createElement('button');
  keep.className = 'btn ghost pay-save'; keep.type = 'button'; keep.textContent = 'Save QR code';
  keep.addEventListener('click', function () {
    fetch(own.qr).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (file) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = 'payment-qr.' + (file.type.split('/')[1] || 'png');
      document.body.appendChild(a); a.click(); a.remove();
    }).catch(function () { window.open(own.qr, '_blank'); });
  });
  return keep;
}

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
  siteExtras(d);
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
  var extra = [h.image2].concat((h.more || []).map(function (m) { return m && m.image; })).filter(Boolean);
  if (extra.length) {
    // Show the first image, then each extra image in turn, then start again.
    var slides = [el('div', 'slide show')];
    while (art.firstChild) slides[0].appendChild(art.firstChild);
    extra.forEach(function (src, i) { var s = el('div', 'slide'); s.appendChild(img(src, 'Featured artwork ' + (i + 2))); slides.push(s); });
    slides.forEach(function (s) { art.appendChild(s); });
    art.classList.add('swap');
    var now = 0;
    setInterval(function () { slides[now].classList.remove('show'); now = (now + 1) % slides.length; slides[now].classList.add('show'); }, 4500);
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
    if (s.image) {
      var shot = document.createElement('button'), pic = document.createElement('img');
      shot.type = 'button'; shot.className = 'svc-shot';
      pic.src = s.image; pic.alt = 'Sample of ' + (s.title || 'this service'); pic.loading = 'lazy';
      shot.appendChild(pic); box.insertBefore(shot, box.firstChild);
      // Tap the sample to see the whole picture.
      shot.addEventListener('click', function () {
        var view = document.createElement('dialog'), full = pic.cloneNode();
        if (!view.showModal) return;
        view.className = 'svc-view'; view.appendChild(full);
        view.addEventListener('click', function () { view.close(); });
        view.addEventListener('close', function () { view.remove(); });
        document.body.appendChild(view); view.showModal();
      });
    }
    $('servicesList').appendChild(box);
  });

  var cats = d.categories || [], catName = {};
  cats.forEach(function (c) { catName[c.id] = c.label; });
  (d.work || []).forEach(function (w) {
    var f = el('figure'); f.dataset.c = w.category;
    var t = el('div', 'tile');
    var wfile = safeFile(w.file);
    if (w.image) t.appendChild(img(w.image, w.title)); else t.textContent = w.title;
    if (!w.image && wfile) { // no saved picture: draw one that suits the file
      (window.Thumbs ? Promise.resolve() : new Promise(function (ok) { var s = document.createElement('script'); s.src = 'thumbs.js'; s.onload = s.onerror = ok; document.head.appendChild(s); }))
        .then(function () { return window.Thumbs && Thumbs.any(wfile, w.fileName || w.file, 600); })
        .then(function (r) { if (r) { t.textContent = ''; t.appendChild(img(r.url, w.title)); } }).catch(function () {});
    }
    var cap = el('figcaption', null, w.title); cap.appendChild(el('span', null, catName[w.category] || ''));
    if (wfile) { var open = el('a'); open.href = wfile; open.target = '_blank'; open.rel = 'noopener'; open.appendChild(t); f.appendChild(open); } else f.appendChild(t);
    f.appendChild(cap); $('workList').appendChild(f);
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

  // Pop-up shown before a download: give a little, or just download.
  function askToGive(link, counted) {
    var box = document.createElement('dialog');
    if (!box.showModal) { startDownload(); return; } // a very old browser
    box.className = 'ask';
    box.setAttribute('aria-labelledby', 'askTitle');
    box.innerHTML = '<button type="button" class="ask-close" aria-label="Close">&times;</button>'
      + '<div class="ask-top"><span class="ask-heart" aria-hidden="true">&#10084;</span>'
      + '<h3 id="askTitle">You are downloading for free</h3></div>'
      + '<p class="ask-why">A small gift helps us contribute more for Everyone.</p>'
      + '<div class="ask-pay"></div>'
      + '<div class="ask-go"><button type="button" class="btn fill ask-yes">Yes, Want to donate a little as an appreciation</button>'
      + '<button type="button" class="ghost ask-no">No, just download it</button></div>'
      + '<p class="ask-note">Donating is purely optional. Your download is free either way.</p>';
    // QR code, with a button to save it for the banking app.
    var me = d.brand || {}, pay = box.querySelector('.ask-pay');
    if (me.qr) {
      var qr = document.createElement('img'); qr.className = 'ask-qr'; qr.src = me.qr; qr.alt = 'Payment QR code';
      pay.appendChild(qr);
    }
    // Save QR code and Copy account number side by side.
    var buttons = document.createElement('div'); buttons.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:.6rem';
    if (me.qr) { var saveBtn = saveQrButton(me); saveBtn.style.margin = '0'; buttons.appendChild(saveBtn); }
    if (me.accountNo) {
      var copy = document.createElement('button'); copy.type = 'button'; copy.className = 'btn ghost'; copy.style.margin = '0'; copy.textContent = 'Copy account number (T-bank)';
      copy.addEventListener('click', function () {
        var number = String(me.accountNo).replace(/\s+/g, '');
        function done(ok) { copy.textContent = ok ? 'Copied \u2713' : 'Copy failed'; setTimeout(function () { copy.textContent = 'Copy account number (T-bank)'; }, 2500); }
        function fallback() {
          var t = document.createElement('textarea'); t.value = number; t.style.cssText = 'position:fixed;opacity:0';
          box.appendChild(t); t.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} t.remove(); done(ok);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(number).then(function () { done(true); }, fallback); else fallback();
      });
      buttons.appendChild(copy);
    }
    if (buttons.firstChild) pay.appendChild(buttons);
    function startDownload() {
      var a = document.createElement('a');
      a.href = link.href; a.rel = 'noopener';
      if (link.hasAttribute('download')) a.setAttribute('download', '');
      document.body.appendChild(a); a.click(); a.remove();
      counted();
    }
    // Yes: start the download, then open the Contribute page, which shows the QR code and account details.
    box.querySelector('.ask-yes').addEventListener('click', function () {
      startDownload();
      setTimeout(function () { window.location.href = 'contribute.html#appreciate'; }, 700);
    });
    // No: just download. The pop-up appears again on the next download.
    box.querySelector('.ask-no').addEventListener('click', function () {
      startDownload(); box.close();
    });
    box.querySelector('.ask-close').addEventListener('click', function () { box.close(); });
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
    box.addEventListener('close', function () { box.remove(); });
    document.body.appendChild(box); box.showModal();
  }

  var prods = d.products || [], cards = [];
  if (!prods.length) $('prods').appendChild(el('p', null, 'New downloads are coming soon.'));
  prods.forEach(function (p) {
    var card = el('article', 'prod'), pv = el('div', 'pv');
    var ext = (String(p.fileName || p.file || '').split('?')[0].match(/\.([a-z0-9]{2,5})$/i) || [])[1] || '', fsrc = safeFile(p.file);
    if (p.image) { pv.appendChild(img(p.image, p.title)); if (p.autoThumb) pv.classList.add('doc'); }
    else if (/^(png|jpe?g|gif|webp|avif)$/i.test(ext) && fsrc) pv.appendChild(img(fsrc, p.title));
    else {
      pv.textContent = ext ? ext.toUpperCase() : (p.type || 'File');
      // No saved preview: draw one for the file's type (PDF page, font sample or file-type picture) when the card scrolls into view.
      if (fsrc && window.Thumbs) (function (box, src, name, title) {
        function draw() { Thumbs.any(src, name, 500).then(function (t) { box.textContent = ''; box.classList.add('doc'); box.appendChild(img(t.url, title)); }).catch(function () {}); }
        if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); draw(); } }); io.observe(box); } else draw();
      })(pv, fsrc, p.fileName || p.file, p.title);
    }
    card.appendChild(pv);
    if (p.type) card.appendChild(el('span', 'tag', p.type));
    card.appendChild(el('h3', null, p.title));
    if (p.author) card.appendChild(el('small', null, 'By ' + p.author));
    if (p.description) card.appendChild(el('p', null, p.description));
    var row = el('div', 'dlrow'), btn = el('a', 'btn fill', 'Download'), cnt = el('small', 'count');
    var f = safeFile(p.file);
    if (/\/storage\/v1\/object\/public\//.test(f)) f += (f.indexOf('?') === -1 ? '?' : '&') + 'download=' + encodeURIComponent(p.fileName || '');
    else btn.setAttribute('download', '');
    if (f) { btn.href = f; btn.rel = 'noopener'; }
    else { btn.removeAttribute('href'); btn.setAttribute('aria-disabled', 'true'); btn.classList.add('disabled'); btn.textContent = 'File unavailable'; }
    function show(n) { cnt.textContent = n + (Number(n) === 1 ? ' download' : ' downloads'); }
    btn.addEventListener('click', function (e) {
      if (!btn.getAttribute('href')) return;
      e.preventDefault();
      askToGive(btn, function () {
        if (window.Cloud && Cloud.on && p.id) Cloud.hit(p.id).then(function (n) { if (n) show(n); });
      });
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


/* Search, quick links, and today's date and time */
function siteExtras(d) {
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  var css = make('style');
  css.textContent = 'body,p,li{line-height:1.45}body h1,body .hero h1,body h2{line-height:1.05}body h3{line-height:1.2}'
    + 'nav .find{position:relative;flex:0 1 200px;min-width:120px;margin:0 0 0 auto}.find input{box-sizing:border-box;width:100%;padding:10px 16px;font:16px inherit;border:1px solid #cfdad2;border-radius:99px;background:#fff;color:#1e211f}'
    + '@media(max-width:860px){nav .find{order:10;flex:1 1 100%;margin:0}}'
    + '@media(min-width:861px){nav>ul{margin-left:auto}nav .find{margin:0 0 0 12px}}'
    + '.hits{position:absolute;right:0;top:100%;width:max(100%,260px);background:#fff;border-radius:14px;box-shadow:0 12px 30px rgba(0,0,0,.15);max-height:300px;overflow:auto}.hits a,.hits p{display:block;margin:0;padding:10px 18px;color:#1e211f;text-decoration:none}.hits a:hover,.hits a:focus{background:#eef3ef}'
    + '.extra{text-align:center;margin:0 auto 1.5rem;padding:0 16px}.extra nav{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:8px 0 16px}.extra nav a{padding:7px 14px;border:1px solid #cfdad2;border-radius:99px;background:#fff;color:#315c49;text-decoration:none}';
  document.head.appendChild(css);

  var foot = document.querySelector('footer'), extra = make('div', 'extra'), clock = make('div');
  var links = String((d.brand || {}).links || '').split('\n').map(function (line) {
    var at = line.search(/https?:\/\//);
    if (at < 0) return null;
    var url = line.slice(at).trim();
    return { url: url, name: line.slice(0, at).replace(/[|\s:-]+$/, '') || url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0] };
  }).filter(Boolean);
  function outside(l) { var a = make('a', '', l.name); a.href = l.url; a.target = '_blank'; a.rel = 'noopener'; return a; }
  if (links.length) {
    extra.appendChild(make('strong', '', 'Quick links'));
    var nav = make('nav'); links.forEach(function (l) { nav.appendChild(outside(l)); }); extra.appendChild(nav);
  }
  extra.appendChild(clock);
  if (foot) foot.insertBefore(extra, foot.firstChild);
  function tick() {
    var now = new Date(), z = { timeZone: 'Asia/Thimphu' };
    clock.textContent = now.toLocaleDateString('en-GB', Object.assign({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, z))
      + '  •  ' + now.toLocaleTimeString('en-US', z) + ' (Bhutan time)';
  }
  tick(); setInterval(tick, 1000);

  var bar = document.querySelector('.top nav');
  if (!bar) return;
  var items = [];
  ['Home|index.html', 'Services|services.html', 'Work|work.html', 'Downloads|downloads.html', 'Contact|contact.html'].forEach(function (p) {
    items.push({ name: p.split('|')[0], url: p.split('|')[1] });
  });
  [['products', 'downloads.html'], ['services', 'services.html'], ['work', 'work.html']].forEach(function (g) {
    (d[g[0]] || []).forEach(function (x) {
      var name = x.title || x.name;
      if (name) items.push({ name: name, more: name + ' ' + (x.desc || x.description || x.text || ''), url: g[1] });
    });
  });
  links.forEach(function (l) { items.push({ name: l.name, url: l.url, out: true }); });
  var here = document.body.dataset.page === 'Tutorials';
  var menu = bar.querySelector('ul');
  if (menu) {
    var li = make('li'), tab = make('a', here ? 'on' : '', 'Tutorials');
    tab.href = 'tutorials.html'; li.appendChild(tab); menu.insertBefore(li, menu.lastElementChild);
  }
  if (menu) {
    var hub = make('li'), link = make('a', document.body.dataset.page === 'TL Hub' ? 'on' : '', 'TL Hub');
    link.href = 'tlhub.html'; hub.appendChild(link); menu.insertBefore(hub, menu.lastElementChild);
    css.textContent += '@media(min-width:861px) and (max-width:1200px){nav ul{gap:.7rem}nav ul a{font-size:.9rem}}';
  }
  items.push({ name: 'TL Hub (SherigSpace)', more: 'tl hub teaching learning platform sherigspace', url: 'tlhub.html' });
  // My own background and TL Hub artwork from the admin page.
  var own = d.brand || {};
  if (own.siteBg) css.textContent += 'main:before{background-image:url("' + encodeURI(decodeURI(own.siteBg)) + '")}';
  var art = document.querySelector('.tl svg');
  if (art) {
    var pictureOf = function (src, x, y, w, h, fit) {
      var p = document.createElementNS('http://www.w3.org/2000/svg', 'image');
      [['href', src], ['x', x], ['y', y], ['width', w], ['height', h], ['preserveAspectRatio', fit]].forEach(function (a) { p.setAttribute(a[0], a[1]); });
      return p;
    };
    if (own.tlBg) {
      var circles = art.querySelector('g[opacity]'), shade = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      shade.setAttribute('width', 800); shade.setAttribute('height', 450); shade.setAttribute('fill', 'rgba(8,25,16,.45)');
      art.insertBefore(pictureOf(own.tlBg, 0, 0, 800, 450, 'xMidYMid slice'), circles);
      art.insertBefore(shade, circles); circles.remove();
    }
    var book = art.querySelector('g[stroke]');
    if (own.tlLogo && book) book.replaceWith(pictureOf(own.tlLogo, 290, 28, 220, 140, 'xMidYMid meet'));
  }
  // Cloud pattern in the footer, strongest on the left and fading towards the right.
  css.textContent += 'footer{position:relative;isolation:isolate;background:#e3eee5}footer:before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:url(pattern.png) left top/max(100%,700px) auto no-repeat;opacity:.3;-webkit-mask-image:linear-gradient(to right,#000,transparent 85%);mask-image:linear-gradient(to right,#000,transparent 85%)}';
  if (menu) {
    var give = make('li'), giveLink = make('a', 'give' + (document.body.dataset.page === 'Contribute' ? ' on' : ''), 'Contribute');
    giveLink.href = 'contribute.html'; give.appendChild(giveLink); menu.insertBefore(give, menu.lastElementChild);
  }
  items.push({ name: 'Contribute your work', url: 'contribute.html' });
  var support = document.getElementById('support');
  if (support && own.qr) { document.getElementById('qr').src = own.qr; support.hidden = false; }
  // Quick ways to pay: copy the account number, or save the QR code to open in a banking app.
  if (support) {
    if (own.accountNo) {
      support.parentNode.insertBefore(accountBox(own), support.nextSibling);
      var none = document.getElementById('noQr'); if (none) none.remove();
    }
    if (own.qr) support.appendChild(saveQrButton(own));
  }
  // Home image in its real shape, with a soft shadow that makes it look lifted off the page.
  css.textContent += '.hero .disc:before,.hero .disc:after{display:none}'
    + '.hero .disc{aspect-ratio:auto;width:min(100%,460px)}'
    + '.hero .disc svg,.hero .disc img{aspect-ratio:auto;border-radius:0;object-fit:contain;width:auto;max-width:100%;height:auto;max-height:460px;margin:0 auto;filter:drop-shadow(0 26px 22px rgba(20,40,28,.38)) drop-shadow(0 4px 6px rgba(0,0,0,.25));animation:zoomIn 1.4s cubic-bezier(.2,.8,.2,1) both,liftFloat 6s ease-in-out 1.4s infinite}'
    + '@keyframes liftFloat{0%,100%{transform:translateY(0);filter:drop-shadow(0 26px 22px rgba(20,40,28,.38)) drop-shadow(0 4px 6px rgba(0,0,0,.25))}50%{transform:translateY(-14px);filter:drop-shadow(0 42px 30px rgba(20,40,28,.26)) drop-shadow(0 6px 8px rgba(0,0,0,.2))}}'
    + '@media(max-width:860px){.hero .disc{width:min(80vw,340px)}}'
    + '@media(prefers-reduced-motion:reduce){.hero .disc svg,.hero .disc img{animation:none}}';
  var list = document.getElementById('videos');
  String((d.brand || {}).videos || '').split('\n').forEach(function (line) {
    var id = (line.match(/(?:youtu\.be\/|[?&]v=|shorts\/|embed\/|live\/)([\w-]{11})/) || [])[1];
    if (!id) return;
    var name = line.slice(0, line.search(/https?:\/\//)).replace(/[|\s:-]+$/, '') || 'Tutorial video';
    items.push({ name: name, url: 'tutorials.html' });
    if (!list) return;
    var card = make('div'), frame = make('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id;
    frame.title = name; frame.loading = 'lazy'; frame.allowFullscreen = true;
    frame.allow = 'encrypted-media; picture-in-picture; fullscreen';
    frame.style.cssText = 'display:block;width:100%;aspect-ratio:16/9;border:0;border-radius:14px';
    card.appendChild(frame); card.appendChild(make('h3', '', name)); list.appendChild(card);
  });
  if (list && !list.firstChild) list.appendChild(make('p', '', 'Tutorial videos are coming soon.'));

  var box = make('div', 'find'), input = make('input'), hits = make('div', 'hits');
  input.type = 'search'; input.placeholder = 'Search this site…'; input.setAttribute('aria-label', 'Search this site');
  input.oninput = function () {
    var q = input.value.trim().toLowerCase();
    hits.textContent = '';
    if (!q) return;
    var found = items.filter(function (x) { return (x.more || x.name).toLowerCase().indexOf(q) > -1; }).slice(0, 8);
    found.forEach(function (x) {
      if (x.out) return hits.appendChild(outside(x));
      var a = make('a', '', x.name); a.href = x.url; hits.appendChild(a);
    });
    if (!found.length) hits.appendChild(make('p', '', 'Nothing found.'));
  };
  input.onkeydown = function (e) {
    if (e.key === 'Enter' && hits.querySelector('a')) hits.querySelector('a').click();
    if (e.key === 'Escape') { input.value = ''; hits.textContent = ''; }
  };
  box.appendChild(input); box.appendChild(hits);
  var start = bar.querySelector(':scope > a.btn');
  if (start) start.remove();
  bar.appendChild(box);
}