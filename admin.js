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
  var dirty = false;
  function mark(t) { var m = document.querySelector('.save-indicator'); if (m) m.textContent = t; }
  function online() { return !!(window.Cloud && Cloud.on && Cloud.loggedIn()); }
  function save() {
    dirty = true;
    try { localStorage.setItem(KEY, JSON.stringify(data)); }
    catch (e) { say('Browser storage is full (large images). Click Save to website or Download data.js now so you do not lose changes.'); return; }
    if (online()) { say('You have changes that are not on your website yet. Click Save to website to publish them.'); mark('● Unsaved changes'); }
    else { say('Draft saved in this browser. Click Download data.js to publish it.'); mark('● Local draft'); }
  }
  addEventListener('beforeunload', function (e) { if (dirty && online()) { e.preventDefault(); e.returnValue = ''; } });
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
        var g = c.getContext('2d');
        if (!keepAlpha) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
        g.drawImage(im, 0, 0, c.width, c.height);
        var type = keepAlpha ? 'image/png' : 'image/jpeg', url = c.toDataURL(type, 0.85);
        c.toBlob(function (b) { cb(url, b); }, type, 0.85);
      };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  }
  function imageField(label, obj, key, keepAlpha, max) {
    var w = el('div', 'f', label), pic = el('img', 'thumb');
    pic.alt = ''; pic.hidden = !obj[key]; pic.src = obj[key] || '';
    var f = el('input'); f.type = 'file'; f.accept = 'image/*';
    f.addEventListener('change', function () {
      if (!f.files[0]) return;
      resize(f.files[0], max || (keepAlpha ? 500 : 1200), keepAlpha, function (url, blob) {
        function set(v) { obj[key] = v; pic.src = v; pic.hidden = false; save(); }
        if (window.Cloud && Cloud.on && Cloud.loggedIn()) {
          say('Uploading image...');
          Cloud.ensure().then(function () { return Cloud.upload(blob, keepAlpha ? 'png' : 'jpg'); }).then(function (pub) { set(pub); say('Image uploaded. Click Save to website to publish it.'); })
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

  function fileField(label, obj) {
    var w = el('div', 'f', label), info = el('div', 'hint', obj.file ? 'Current file: ' + (obj.fileName || obj.file) : 'No file yet');
    var f = el('input'); f.type = 'file';
    var u = el('input'); u.placeholder = 'or type a file link or path (https://... or files/logo.zip)'; u.value = obj.file || '';
    f.addEventListener('change', function () {
      var file = f.files[0]; if (!file) return;
      if (!(window.Cloud && Cloud.on && Cloud.loggedIn())) { say('To upload files, turn on online saving and log in. Or type a file link below.'); f.value = ''; return; }
      if (file.size > 50 * 1024 * 1024) { say('This file is over 50 MB. Use a smaller file or paste a link instead.'); f.value = ''; return; }
      say('Uploading ' + file.name + '...');
      Cloud.ensure().then(function () { return Cloud.uploadFile(file); }).then(function (r) {
        obj.file = r.url; obj.fileName = r.name; u.value = r.url; info.textContent = 'Current file: ' + r.name; save();
        say('File uploaded. Click Save to website to publish it.');
      }).catch(function (e) { say('Upload failed: ' + e.message); });
    });
    u.addEventListener('input', function () { obj.file = u.value; save(); });
    w.appendChild(info); w.appendChild(f); w.appendChild(u); return w;
  }

  // ---------- list editor ----------
  var openArr = null, openIdx = -1;
  function list(title, arr, blank, fill, hint) {
    var fs = el('fieldset'); fs.appendChild(el('legend', null, title));
    if (hint) fs.appendChild(el('p', 'hint', hint));
    arr.forEach(function (item, i) {
      var box = el('details', 'item'), summary = el('summary', 'item-summary');
      if (openArr === arr && openIdx === i) box.open = true;
      var label = item.title || item.name || item.label || item.id || ('Item ' + (i + 1));
      summary.appendChild(el('strong', null, label));
      var row = el('div', 'row');
      [['Up', -1], ['Down', 1]].forEach(function (m) {
        var b = el('button', 'mini', m[0]); b.type = 'button';
        b.addEventListener('click', function (e) {
          e.preventDefault(); e.stopPropagation();
          var j = i + m[1]; if (j < 0 || j >= arr.length) return;
          arr.splice(j, 0, arr.splice(i, 1)[0]); save(); draw();
        });
        row.appendChild(b);
      });
      var del = el('button', 'mini', 'Delete'); del.type = 'button';
      del.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (confirm('Delete this item?')) { arr.splice(i, 1); save(); draw(); } });
      row.appendChild(del); summary.appendChild(row); box.appendChild(summary); fill(box, item); fs.appendChild(box);
    });
    if (openArr === arr) openArr = null;
    var add = el('button', 'add', '+ Add'); add.type = 'button'; add.addEventListener('click', function () { arr.push(typeof blank === 'function' ? blank() : clone(blank)); openArr = arr; openIdx = arr.length - 1; save(); draw(); });
    fs.appendChild(add); return fs;
  }
  function group(title, build) { var fs = el('fieldset'); fs.appendChild(el('legend', null, title)); build(fs); return fs; }

  // ---------- page ----------
  var activeSection = 'overview';
  var sections = [
    { id: 'overview', label: 'Overview', icon: '⌂', subtitle: 'A quick snapshot of your website content.' },
    { id: 'brand', label: 'Brand & Hero', icon: '✦', subtitle: 'Set your studio name and homepage introduction.' },
    { id: 'clients', label: 'Clients & Services', icon: '▦', subtitle: 'Manage client logos and the services you offer.' },
    { id: 'projects', label: 'Categories & Projects', icon: '▧', subtitle: 'Organise your work and portfolio categories.' },
    { id: 'downloads', label: 'Downloads', icon: '⇩', subtitle: 'Manage downloadable logos, fonts and resources.' },
    { id: 'contributions', label: 'Contributions', icon: '✉', subtitle: 'Work sent in by visitors. Review it, then add it to Downloads.' },
    { id: 'process', label: 'Process', icon: '☷', subtitle: 'Explain the steps behind your creative process.' },
    { id: 'contact', label: 'Contact', icon: '✉', subtitle: 'Keep your contact details and social links up to date.' }
  ];
  function panel(id, title, description, build) {
    var section = el('section', 'editor-panel'); section.dataset.section = id;
    var head = el('div', 'panel-heading'); head.appendChild(el('h2', null, title));
    if (description) head.appendChild(el('p', 'hint', description));
    section.appendChild(head); build(section); ed.appendChild(section);
  }
  function navButton(s) {
    var b = el('button', 'nav-link' + (s.id === activeSection ? ' active' : ''));
    var icon = el('span', 'nav-icon', s.icon), label = el('span', null, s.label);
    b.appendChild(icon); b.appendChild(label);
    b.addEventListener('click', function () { activeSection = s.id; draw(); });
    $('admin-nav').appendChild(b);
  }
  function contribCard(row) {
    var card = el('div', 'contrib-card'), top = el('div', 'contrib-top'), added = row.status === 'added';
    top.appendChild(el('strong', null, row.title || 'Untitled'));
    top.appendChild(el('span', 'contrib-badge' + (added ? ' done' : ''), added ? 'Added to Downloads' : 'New'));
    card.appendChild(top);
    card.appendChild(el('p', 'hint', (row.kind || 'Other') + ' · by ' + (row.name || 'Unknown') + ' · ' + new Date(row.created_at).toLocaleString()));
    if (row.contact) card.appendChild(el('p', 'hint', 'Contact: ' + row.contact));
    if (row.message) card.appendChild(el('p', 'contrib-msg', row.message));
    var fileName = row.file ? row.file.replace(/^[a-z0-9]+-[a-z0-9]{5}-/, '') : '';
    var bar = el('div', 'row');
    if (row.file) {
      var open = el('button', 'mini', 'Open file: ' + fileName); open.type = 'button';
      open.addEventListener('click', function () {
        var w = window.open('', '_blank');
        Cloud.contribLink(row.file).then(function (u) { if (w) w.location = u; })
          .catch(function (e) { if (w) w.close(); say('Could not open the file: ' + e.message); });
      });
      bar.appendChild(open);
    }
    if (!added) {
      var add = el('button', 'mini', 'Add to Downloads'); add.type = 'button';
      add.addEventListener('click', function () {
        add.disabled = true; say('Copying the file into Downloads...');
        (row.file ? Cloud.contribPublish(row) : Promise.resolve(''))
          .then(function (url) {
            data.products.push({ id: 'p' + Date.now().toString(36), title: row.title, type: row.kind || 'File', description: row.message || '', image: '', file: url, fileName: fileName, author: row.name });
            save();
            return Cloud.contribUpdate(row.id, { status: 'added' });
          })
          .then(function () { draw(); say('Added to your Downloads list. Click Save to website to publish it.'); })
          .catch(function (e) { add.disabled = false; say('Could not add it: ' + e.message + ' You can open the file, download it, and upload it under Downloads instead.'); });
      });
      bar.appendChild(add);
    }
    var del = el('button', 'mini', 'Delete'); del.type = 'button';
    del.addEventListener('click', function () {
      if (!confirm('Delete this contribution and its file?')) return;
      Cloud.contribDelete(row).then(function () { card.remove(); say('Deleted.'); }).catch(function (e) { say('Could not delete: ' + e.message); });
    });
    bar.appendChild(del); card.appendChild(bar);
    return card;
  }
  function renderContributions() {
    panel('contributions', 'Visitor contributions', 'Work visitors sent through your Contribute page. Open a file to check it, then add it to Downloads.', function (g) {
      if (!online()) { g.appendChild(el('p', 'hint', 'Log in with online saving turned on to see contributions.')); return; }
      var holder = el('div'); holder.appendChild(el('p', 'hint', 'Loading...')); g.appendChild(holder);
      Cloud.contribList().then(function (rows) {
        holder.textContent = '';
        if (!rows.length) { holder.appendChild(el('p', 'hint', 'No contributions yet.')); return; }
        rows.forEach(function (row) { holder.appendChild(contribCard(row)); });
      }).catch(function (e) {
        holder.textContent = '';
        holder.appendChild(el('p', 'hint', 'Could not load contributions: ' + e.message + ' (Run setup-contribute.sql in Supabase if you have not yet.)'));
      });
    });
  }
  function draw() {
    ed.textContent = ''; $('admin-nav').textContent = '';
    ['clients', 'services', 'categories', 'work', 'steps', 'products'].forEach(function (k) { data[k] = data[k] || []; });
    ['brand', 'hero', 'contact'].forEach(function (k) { data[k] = data[k] || {}; });
    sections.forEach(navButton);
    var current = sections.filter(function (s) { return s.id === activeSection; })[0] || sections[0];
    $('page-title').textContent = current.label;
    $('page-subtitle').textContent = current.subtitle;
    if (activeSection === 'overview') {
      var stats = el('div', 'stats-grid');
      [[data.work.length, 'Portfolio projects', '▧'], [data.clients.length, 'Client logos', '▦'], [data.services.length, 'Services', '✦'], [data.products.length, 'Downloads', '⇩']].forEach(function (item) {
        var card = el('div', 'stat-card'); card.appendChild(el('span', 'stat-icon', item[2])); card.appendChild(el('strong', 'stat-number', String(item[0]))); card.appendChild(el('span', 'stat-label', item[1])); stats.appendChild(card);
      });
      ed.appendChild(stats);
      var welcome = el('div', 'welcome-card');
      welcome.appendChild(el('div', 'welcome-kicker', 'YOUR CREATIVE SPACE'));
      welcome.appendChild(el('h2', null, 'Everything in its place.'));
      welcome.appendChild(el('p', null, 'Choose a section from the sidebar to update your website. Your changes are saved as a local draft while you work.'));
      var shortcuts = el('div', 'quick-links');
      [['Brand & Hero', 'brand'], ['Manage projects', 'projects'], ['Manage downloads', 'downloads'], ['Contact details', 'contact']].forEach(function (x) {
        var b = el('button', 'quick-link', x[0] + '  →'); b.addEventListener('click', function () { activeSection = x[1]; draw(); }); shortcuts.appendChild(b);
      });
      welcome.appendChild(shortcuts); ed.appendChild(welcome);
      return;
    }
    if (activeSection === 'brand') {
      panel('brand', 'Brand identity', 'Your studio name appears throughout the website.', function (g) {
        g.appendChild(field('Name (black)', data.brand, 'name')); g.appendChild(field('Second word (blue)', data.brand, 'suffix')); g.appendChild(imageField('Support payment QR code (shown on the Contribute page)', data.brand, 'qr', true)); g.appendChild(imageField('Site background (replaces the cloud pattern)', data.brand, 'siteBg', true, 1600)); g.appendChild(imageField('TL Hub logo', data.brand, 'tlLogo', true)); g.appendChild(imageField('TL Hub background', data.brand, 'tlBg', false)); g.appendChild(field('Tutorial videos: one per line, for example  How to install the font | https://youtu.be/...', data.brand, 'videos', true)); g.appendChild(field('Quick links: one per line, for example  Dzongkha Dictionary | https://example.com', data.brand, 'links', true)); g.appendChild(imageField('Header logo (shown before the name)', data.brand, 'logo', true));
      });
      panel('brand', 'Homepage introduction', 'The first content visitors see when they open your website.', function (g) {
        g.appendChild(field('Small line above the headline', data.hero, 'eyebrow')); g.appendChild(field('Headline', data.hero, 'title')); g.appendChild(field('Headline ending (blue italics)', data.hero, 'accent')); g.appendChild(field('Short description', data.hero, 'sub', true)); g.appendChild(imageField('First home image or logo (empty shows the lotus)', data.hero, 'image', true)); g.appendChild(imageField('Second home image or logo (takes turns with the first)', data.hero, 'image2', true));
      });
    } else if (activeSection === 'clients') {
      panel('clients', 'Client logos', 'The trusted-by section is hidden on your website while this list is empty.', function (g) { g.appendChild(list('Client list', data.clients, { name: '', image: '' }, function (b, c) { b.appendChild(field('Client name', c, 'name')); b.appendChild(imageField('Logo', c, 'image', true)); })); });
      panel('clients', 'Services', 'Describe the creative services you provide.', function (g) { g.appendChild(list('Services list', data.services, { title: '', text: '' }, function (b, s) { b.appendChild(field('Title', s, 'title')); b.appendChild(field('Description', s, 'text', true)); })); });
    } else if (activeSection === 'projects') {
      panel('projects', 'Work categories', 'Projects use the category ID. If you change an ID, reselect it on affected projects.', function (g) { g.appendChild(list('Categories', data.categories, { id: 'new', label: 'New' }, function (b, c) { b.appendChild(field('Short ID (letters only, no spaces)', c, 'id')); b.appendChild(field('Label shown on the site', c, 'label')); })); });
      panel('projects', 'Portfolio projects', 'Add your work and assign each project to a category.', function (g) { g.appendChild(list('Projects', data.work, { title: 'New project', category: (data.categories[0] || {}).id, image: '' }, function (b, w) { b.appendChild(field('Title', w, 'title')); b.appendChild(select('Category', w, 'category', data.categories)); b.appendChild(imageField('Image', w, 'image', false)); })); });
    } else if (activeSection === 'downloads') {
      panel('downloads', 'Download library', 'Each item appears on your website with a download button. The section is hidden while this list is empty.', function (g) {
        g.appendChild(list('Files and resources', data.products, function () { return { id: 'p' + Date.now().toString(36), title: 'New product', type: 'Logo', description: '', image: '', file: '', fileName: '' }; }, function (b, p) { b.appendChild(field('Title', p, 'title')); b.appendChild(field('Author or publisher (credit shown on the card)', p, 'author')); b.appendChild(field('Type (Logo, Font, Template...)', p, 'type')); b.appendChild(field('Short description', p, 'description', true)); b.appendChild(imageField('Preview image', p, 'image', false)); b.appendChild(fileField('Download file (max 50 MB)', p)); }));
      });
    } else if (activeSection === 'contributions') {
      renderContributions();
    } else if (activeSection === 'process') {
      panel('process', 'Creative process', 'Show visitors how you take a project from idea to completion.', function (g) { g.appendChild(list('Process steps', data.steps, { title: '', text: '' }, function (b, s) { b.appendChild(field('Title', s, 'title')); b.appendChild(field('Description', s, 'text', true)); })); });
    } else if (activeSection === 'contact') {
      panel('contact', 'Contact information', 'Make it easy for potential clients to reach you.', function (g) {
        g.appendChild(field('Heading', data.contact, 'heading')); g.appendChild(field('Heading ending (blue italics)', data.contact, 'accent')); g.appendChild(field('Text', data.contact, 'text', true)); g.appendChild(field('Email address', data.contact, 'email')); g.appendChild(field('WhatsApp link (https://wa.me/975XXXXXXXX)', data.contact, 'whatsapp')); g.appendChild(field('Facebook page link', data.contact, 'facebook'));
      });
    }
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
    if (!confirm('Throw away your unsaved changes and go back to the live version?')) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    if (online()) {
      Cloud.load().then(function (r) { data = r && r.brand ? r : clone(window.SITE_DATA); dirty = false; draw(); mark('● Connected'); say('Draft cleared. Showing what is live on your website.'); })
        .catch(function (e) { say('Could not load: ' + e.message); });
      return;
    }
    data = clone(window.SITE_DATA); draw(); say('Draft cleared.');
  });

  function enter() {
    $('login').hidden = true; $('publish').hidden = false; $('logout').hidden = false; document.body.classList.remove('locked');
    say('Loading your site...');
    Cloud.load().then(function (r) { data = r && r.brand ? r : clone(window.SITE_DATA); draw(); dirty = false; mark('● Connected'); say('Logged in' + (Cloud.email() ? ' as ' + Cloud.email() : '') + '. Changes go live when you click Save to website.'); })
      .catch(function (e) { say('Could not load: ' + e.message); });
  }
  function showLogin() { document.body.classList.add('locked'); ed.textContent = ''; $('login').hidden = false; $('publish').hidden = true; $('logout').hidden = true; }
  if (window.Cloud && Cloud.on) {
    var doLogin = function () { var email = $('em').value.trim(); var password = $('pw').value; if (!email || !password) { say('Enter your email address and password.'); return; } say('Logging in...'); Cloud.login(email, password).then(enter).catch(function (e) { say(e.message); }); };
    $('go').addEventListener('click', doLogin);
    $('pw').addEventListener('keydown', function (e) { if (e.key === 'Enter') doLogin(); });
    $('publish').addEventListener('click', function () {
      say('Saving...');
      Cloud.ensure().then(function () { return Cloud.save(data); }).then(function () { dirty = false; mark('● Published'); say('Saved. Your website is updated.'); })
        .catch(function (e) { say(e.message); if (/log in again/i.test(e.message)) { Cloud.logout(); showLogin(); } });
    });
    $('logout').addEventListener('click', function () { Cloud.logout(); showLogin(); say('Logged out.'); });
    if (Cloud.loggedIn()) enter(); else showLogin();
  } else {
    draw();
    say('Online saving is OFF: config.js has no Supabase URL and key, or config.js / cloud.js was not uploaded to GitHub. You can still click Download data.js.');
  }
})();