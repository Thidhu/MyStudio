(function () {
  var KEY = 'thinleyDraft';
  var $ = function (id) { return document.getElementById(id); };
  var ed = $('editor');
  var data = load();

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function load() {
    try { var s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch (e) {}
    return clone(window.SITE_DATA);
  }
  function say(t) { $('status').textContent = t; }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); say('Draft saved in this browser. Click Download data.js to publish it.'); }
    catch (e) { say('Browser storage is full (large images). Download data.js now so you do not lose changes.'); }
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // ---------- field helpers ----------
  function field(label, obj, key, area) {
    var w = el('label', 'f', label), i = el(area ? 'textarea' : 'input');
    i.value = obj[key] || '';
    i.addEventListener('input', function () { obj[key] = i.value; save(); });
    w.appendChild(i); return w;
  }
  function select(label, obj, key, options) {
    var w = el('label', 'f', label), s = el('select');
    options.forEach(function (o) { var op = el('option', null, o.label); op.value = o.id; s.appendChild(op); });
    s.value = obj[key];
    s.addEventListener('change', function () { obj[key] = s.value; save(); });
    w.appendChild(s); return w;
  }
  function resize(file, max, keepAlpha, cb) {
    var r = new FileReader();
    r.onload = function () {
      var im = new Image();
      im.onload = function () {
        var k = Math.min(1, max / Math.max(im.width, im.height)), c = el('canvas');
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        var type = keepAlpha ? 'image/png' : 'image/jpeg', url = c.toDataURL(type, 0.85);
        c.toBlob(function (b) { cb(url, b); }, type, 0.85);
      };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  }
  function imageField(label, obj, key, keepAlpha) {
    var w = el('div', 'f', label), pic = el('img', 'thumb');
    pic.alt = ''; pic.hidden = !obj[key]; pic.src = obj[key] || '';
    var f = el('input'); f.type = 'file'; f.accept = 'image/*';
    f.addEventListener('change', function () {
      if (!f.files[0]) return;
      resize(f.files[0], keepAlpha ? 500 : 1200, keepAlpha, function (url, blob) {
        function set(v) { obj[key] = v; pic.src = v; pic.hidden = false; save(); }
        if (window.Cloud && Cloud.on && Cloud.loggedIn()) {
          say('Uploading image...');
          Cloud.upload(blob, keepAlpha ? 'png' : 'jpg').then(function (pub) { set(pub); say('Image uploaded. Click Save to website to publish it.'); })
            .catch(function (e) { say('Upload failed: ' + e.message); });
        } else set(url);
      });
    });
    var u = el('input'); u.placeholder = 'or type an image link or file path (https://... or images/logo.png)';
    u.value = obj[key] && !/^data:/.test(obj[key]) ? obj[key] : '';
    u.addEventListener('input', function () { obj[key] = u.value; pic.src = u.value; pic.hidden = !u.value; save(); });
    var rm = el('button', 'mini', 'Remove image');
    rm.addEventListener('click', function () { obj[key] = ''; pic.hidden = true; u.value = ''; save(); });
    w.appendChild(pic); w.appendChild(f); w.appendChild(u); w.appendChild(rm); return w;
  }

  // ---------- list editor ----------
  function list(title, arr, blank, fill, hint) {
    var fs = el('fieldset'); fs.appendChild(el('legend', null, title));
    if (hint) fs.appendChild(el('p', 'hint', hint));
    arr.forEach(function (item, i) {
      var box = el('div', 'item'), row = el('div', 'row');
      [['Up', -1], ['Down', 1]].forEach(function (m) {
        var b = el('button', 'mini', m[0]);
        b.addEventListener('click', function () {
          var j = i + m[1]; if (j < 0 || j >= arr.length) return;
          arr.splice(j, 0, arr.splice(i, 1)[0]); save(); draw();
        });
        row.appendChild(b);
      });
      var del = el('button', 'mini', 'Delete');
      del.addEventListener('click', function () { if (confirm('Delete this item?')) { arr.splice(i, 1); save(); draw(); } });
      row.appendChild(del); box.appendChild(row); fill(box, item); fs.appendChild(box);
    });
    var add = el('button', 'add', '+ Add'); add.addEventListener('click', function () { arr.push(clone(blank)); save(); draw(); });
    fs.appendChild(add); return fs;
  }
  function group(title, build) { var fs = el('fieldset'); fs.appendChild(el('legend', null, title)); build(fs); return fs; }

  // ---------- page ----------
  function draw() {
    ed.textContent = '';
    ed.appendChild(group('Brand', function (g) {
      g.appendChild(field('Name (black)', data.brand, 'name'));
      g.appendChild(field('Second word (blue)', data.brand, 'suffix'));
    }));
    ed.appendChild(group('Top of the page', function (g) {
      g.appendChild(field('Small line above the headline', data.hero, 'eyebrow'));
      g.appendChild(field('Headline', data.hero, 'title'));
      g.appendChild(field('Headline ending (shown in blue italics)', data.hero, 'accent'));
      g.appendChild(field('Short description', data.hero, 'sub', true));
      g.appendChild(imageField('Featured artwork (shown in the circle)', data.hero, 'image', false));
    }));
    ed.appendChild(list('Client logos', data.clients, { name: '', image: '' }, function (b, c) {
      b.appendChild(field('Client name', c, 'name')); b.appendChild(imageField('Logo', c, 'image', true));
    }, 'The "Trusted by" section is hidden while this list is empty.'));
    ed.appendChild(list('Services', data.services, { title: '', text: '' }, function (b, s) {
      b.appendChild(field('Title', s, 'title')); b.appendChild(field('Description', s, 'text', true));
    }));
    ed.appendChild(list('Work categories', data.categories, { id: 'new', label: 'New' }, function (b, c) {
      b.appendChild(field('Short ID (letters only, no spaces)', c, 'id')); b.appendChild(field('Label shown on the site', c, 'label'));
    }, 'Projects use the ID to find their category. If you change an ID, re-pick it on the projects.'));
    ed.appendChild(list('Projects', data.work, { title: 'New project', category: (data.categories[0] || {}).id, image: '' }, function (b, w) {
      b.appendChild(field('Title', w, 'title')); b.appendChild(select('Category', w, 'category', data.categories));
      b.appendChild(imageField('Image', w, 'image', false));
    }));
    ed.appendChild(list('Process steps', data.steps, { title: '', text: '' }, function (b, s) {
      b.appendChild(field('Title', s, 'title')); b.appendChild(field('Description', s, 'text', true));
    }));
    ed.appendChild(group('Contact', function (g) {
      g.appendChild(field('Heading', data.contact, 'heading'));
      g.appendChild(field('Heading ending (blue italics)', data.contact, 'accent'));
      g.appendChild(field('Text', data.contact, 'text', true));
      g.appendChild(field('Email address', data.contact, 'email'));
      g.appendChild(field('WhatsApp link (https://wa.me/975XXXXXXXX)', data.contact, 'whatsapp'));
      g.appendChild(field('Facebook page link', data.contact, 'facebook'));
    }));
  }

  // ---------- top buttons ----------
  $('download').addEventListener('click', function () {
    var blob = new Blob(['window.SITE_DATA = ' + JSON.stringify(data, null, 2) + ';\n'], { type: 'text/javascript' });
    var a = el('a'); a.href = URL.createObjectURL(blob); a.download = 'data.js'; a.click();
    URL.revokeObjectURL(a.href);
    say('data.js downloaded. Upload it to your hosting, replacing the old data.js.');
  });
  $('import').addEventListener('click', function () { $('file').click(); });
  $('file').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var t = String(r.result).replace(/^[\s\S]*?window\.SITE_DATA\s*=\s*/, '').replace(/;\s*$/, '');
        data = JSON.parse(t); save(); draw(); say('Imported. Check the preview, then download data.js.');
      } catch (e) { say('That file could not be read. Use a data.js downloaded from this admin panel.'); }
    };
    r.readAsText(f); this.value = '';
  });
  $('reset').addEventListener('click', function () {
    if (!confirm('Throw away the draft and go back to the data.js on this server?')) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    data = clone(window.SITE_DATA); draw(); say('Draft cleared.');
  });

  function enter() {
    $('login').hidden = true; $('publish').hidden = false; $('logout').hidden = false;
    say('Loading your site...');
    Cloud.load().then(function (r) { data = r && r.brand ? r : clone(window.SITE_DATA); draw(); say('Logged in. Changes go live when you click Save to website.'); })
      .catch(function (e) { say('Could not load: ' + e.message); });
  }
  function showLogin() { ed.textContent = ''; $('login').hidden = false; $('publish').hidden = true; $('logout').hidden = true; }
  if (window.Cloud && Cloud.on) {
    function doLogin() { say('Logging in...'); Cloud.login($('em').value.trim(), $('pw').value).then(enter).catch(function (e) { say(e.message); }); }
    $('go').addEventListener('click', doLogin);
    $('pw').addEventListener('keydown', function (e) { if (e.key === 'Enter') doLogin(); });
    $('publish').addEventListener('click', function () {
      say('Saving...');
      Cloud.save(data).then(function () { say('Saved. Your website is updated.'); })
        .catch(function (e) { say(e.message); if (/log in again/i.test(e.message)) { Cloud.logout(); showLogin(); } });
    });
    $('logout').addEventListener('click', function () { Cloud.logout(); showLogin(); say('Logged out.'); });
    if (Cloud.loggedIn()) enter(); else showLogin();
  } else draw();
})();
