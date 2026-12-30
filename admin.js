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
  function imageField(label, obj, key, keepAlpha, max, nameKey) {
    var w = el('div', 'f', label), pic = el('img', 'thumb');
    pic.alt = ''; pic.hidden = !obj[key]; pic.src = obj[key] || '';
    var f = el('input'); f.type = 'file'; f.accept = 'image/*';
    f.addEventListener('change', function () {
      var file = f.files[0]; if (!file) return;
      resize(file, max || (keepAlpha ? 500 : 1200), keepAlpha, function (url, blob) {
        function set(v) { obj[key] = v; pic.src = v; pic.hidden = false; save(); if (nameKey && autoFill(obj, file.name, nameKey)) redrawItem(obj); }
        if (window.Cloud && Cloud.on && Cloud.loggedIn()) {
          say('Uploading image...');
          Cloud.ensure().then(function () { return Cloud.upload(blob, keepAlpha ? 'png' : 'jpg'); }).then(function (pub) { set(pub); say('Image uploaded. Click Save to website to publish it.'); })
            .catch(function (e) { say('Upload failed: ' + e.message); });
        } else set(url);
      });
    });
    f.addEventListener('change', function () { obj.autoThumb = false; });
    var u = el('input'); u.placeholder = 'or type an image link or file path (https://... or images/logo.png)';
    u.value = obj[key] && !/^data:/.test(obj[key]) ? obj[key] : '';
    u.addEventListener('input', function () { obj[key] = u.value; pic.src = u.value; pic.hidden = !u.value; save(); });
    var rm = el('button', 'mini', 'Remove image');
    rm.addEventListener('click', function () { obj[key] = ''; pic.hidden = true; u.value = ''; save(); });
    w.appendChild(pic); w.appendChild(f); w.appendChild(u); w.appendChild(rm); return w;
  }

  // ---------- previews (thumbnails) ----------
  function isPdf(n) { return /\.pdf($|\?)/i.test(n || ''); }
  function isImg(n) { return /\.(png|jpe?g|gif|webp|avif)($|\?)/i.test(n || ''); }
  function cleanName(n) { return String(n || '').replace(/^[a-z0-9]{8}-/, ''); }
  function fmtSize(n) { n = Number(n) || 0; return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function imgThumb(src) {
    return (typeof src === 'string' ? fetch(src).then(function (r) { return r.blob(); }) : Promise.resolve(src)).then(function (b) {
      return new Promise(function (ok) { resize(b, 600, false, function (url, blob) { ok({ url: url, blob: blob }); }); });
    });
  }
  // ---------- names filled in from file names ----------
  function niceName(n) {
    var s = String(n || '').split('?')[0].split('/').pop();
    try { s = decodeURIComponent(s); } catch (e) {}
    return s.replace(/\.[^.\s]{1,6}$/, '').replace(/_+/g, ' ').replace(/\s*-\s*/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function typeFor(n) {
    var e = ((String(n || '').split('?')[0].match(/\.([a-z0-9]{1,6})$/i) || [])[1] || '').toLowerCase();
    if (/^(ttf|otf|woff2?)$/.test(e)) return 'Font';
    if (e === 'pdf') return 'PDF';
    if (/^(docx?|txt|rtf|odt|pptx?|xlsx?|csv)$/.test(e)) return 'Document';
    if (/^(mp3|wav|m4a|ogg)$/.test(e)) return 'Audio';
    if (/^(mp4|mov|webm)$/.test(e)) return 'Video';
    return '';
  }
  // Fills the title (and, for downloads, the type) from a file's name. It never replaces a title you typed yourself.
  function autoFill(obj, fileName, key) {
    var k = key || 'title', name = niceName(fileName), changed = false;
    if (name && (!obj[k] || /^New (product|project)$/.test(obj[k]) || obj[k] === obj.autoTitle)) {
      if (obj[k] !== name) { obj[k] = name; changed = true; }
      obj.autoTitle = name;
    }
    if ('type' in obj) {
      var t = typeFor(fileName);
      if (t && (!obj.type || obj.type === 'Logo' || obj.type === obj.autoType)) {
        if (obj.type !== t) { obj.type = t; changed = true; }
        obj.autoType = t;
      }
    }
    if (changed) save();
    return changed;
  }
  function redrawItem(obj) {
    [data.clients, data.work, data.products].forEach(function (a) { var i = a.indexOf(obj); if (i > -1) { openArr = a; openIdx = i; } });
    draw();
  }
  function reopen(obj) { openArr = data.work.indexOf(obj) > -1 ? data.work : data.products; openIdx = openArr.indexOf(obj); draw(); }
  // Makes a preview picture from a PDF (first page) or an image file and stores it as the item's preview.
  function autoPreview(obj, src, name) {
    var make = null;
    try {
      if (isPdf(name)) { if (!window.Thumbs) { say('Preview maker not loaded: upload thumbs.js and the new admin.html, then refresh the page (Ctrl+F5).'); return Promise.resolve(false); } make = Thumbs.pdf(src, 600); }
      else if (isImg(name)) make = imgThumb(src);
      else if (window.Thumbs) make = Thumbs.any(src, name, 600);
    } catch (e) { say('Could not make a preview: ' + e.message); return Promise.resolve(false); }
    if (!make) { say('No automatic preview for this file type. Upload a preview image instead.'); return Promise.resolve(false); }
    say('Making a preview...');
    return make.then(function (r) {
      function done(v) { obj.image = v; obj.autoThumb = true; save(); return true; }
      if (online()) return Cloud.ensure().then(function () { return Cloud.upload(r.blob, 'jpg'); }).then(done);
      return done(r.url);
    }).catch(function (e) { console.error(e); say('Could not make a preview: ' + (e && e.message || e) + '. You can upload a preview image yourself.'); return false; });
  }

  function fileField(label, obj) {
    var w = el('div', 'f', label), info = el('div', 'hint', obj.file ? 'Current file: ' + (obj.fileName || obj.file) : 'No file yet');
    var f = el('input'); f.type = 'file';
    var u = el('input'); u.placeholder = 'or type a file link or path (https://... or files/logo.zip)'; u.value = obj.file || '';
    // Sets the file, then makes a preview automatically unless a custom preview image was added by hand.
    function chosen(url, name, src) {
      obj.file = url; obj.fileName = name; u.value = url; info.textContent = 'Current file: ' + name; save();
      var filled = autoFill(obj, name);
      var auto = (!obj.image || obj.autoThumb) ? autoPreview(obj, src, name) : Promise.resolve(false);
      return auto.then(function (ok) {
        if (ok || filled) reopen(obj);
        say(ok ? 'File and preview are ready' + (filled ? ', and its name is filled in' : '') + '. Click Save to website to publish them.'
               : filled ? 'File added and its name filled in. Click Save to website to publish it.' : 'File added. Click Save to website to publish it.');
      });
    }
    f.addEventListener('change', function () {
      var file = f.files[0]; if (!file) return;
      if (!(window.Cloud && Cloud.on && Cloud.loggedIn())) { say('To upload files, turn on online saving and log in. Or type a file link below.'); f.value = ''; return; }
      if (file.size > 50 * 1024 * 1024) { say('This file is over 50 MB. Use a smaller file or paste a link instead.'); f.value = ''; return; }
      say('Uploading ' + file.name + '...');
      Cloud.ensure().then(function () { return Cloud.uploadFile(file); }).then(function (r) { return chosen(r.url, r.name, file); })
        .catch(function (e) { say('Upload failed: ' + e.message); });
    });
    u.addEventListener('input', function () { obj.file = u.value; save(); });
    u.addEventListener('change', function () {
      var last = String(u.value || '').split('?')[0].split('/').pop();
      if (!/\.[a-z0-9]{1,6}$/i.test(last)) return;
      if (!obj.fileName) obj.fileName = last;
      if (autoFill(obj, last)) { reopen(obj); say('Name filled in from the file link.'); }
    });
    var pick = el('button', 'mini', 'Choose from uploaded files'); pick.type = 'button';
    pick.addEventListener('click', function () {
      if (!online()) { say('Log in with online saving turned on to see your uploaded files.'); return; }
      pick.disabled = true; say('Loading your uploaded files...');
      Cloud.listFiles('site-files').then(function (rows) {
        pick.remove();
        var s = el('select'), o0 = el('option', null, rows.length ? 'Select a file...' : 'No uploaded files yet'); o0.value = ''; s.appendChild(o0);
        rows.forEach(function (r) { var o = el('option', null, cleanName(r.name) + (r.metadata ? ' (' + fmtSize(r.metadata.size) + ')' : '')); o.value = r.name; s.appendChild(o); });
        s.addEventListener('change', function () { if (s.value) { var url = Cloud.fileUrl('site-files', s.value); chosen(url, cleanName(s.value), url); } });
        w.appendChild(s); say('Pick a file from the list.');
      }).catch(function (e) { pick.disabled = false; say('Could not load files: ' + e.message + ' (Run setup-library.sql in Supabase if you have not yet.)'); });
    });
    w.appendChild(info); w.appendChild(f); w.appendChild(u); w.appendChild(pick); return w;
  }
  function previewButton(p) {
    var b = el('button', 'mini', 'Make preview from the file'); b.type = 'button';
    b.addEventListener('click', function () {
      var n = isPdf(p.fileName) || isImg(p.fileName) ? p.fileName : p.file;
      if (!p.file) { say('Add a download file first.'); return; }
      if (!isPdf(n) && !isImg(n)) { say('Automatic previews work for PDF and image files. For other files, upload a preview image.'); return; }
      autoPreview(p, p.file, n).then(function (ok) { if (ok) { reopen(p); say('Preview made. Click Save to website to publish it.'); } });
    });
    return b;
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
      var left = el('div', 'sum-left');
      if (item.image) { var st = el('img', 'sum-thumb'); st.alt = ''; st.src = item.image; left.appendChild(st); }
      var txt = el('div', 'sum-txt'); txt.appendChild(el('strong', null, label));
      if (item.fileName) txt.appendChild(el('small', 'sum-meta', (item.type ? item.type + ' · ' : '') + item.fileName));
      left.appendChild(txt); summary.appendChild(left);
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
    { id: 'library', label: 'File library', icon: '▤', subtitle: 'Everything you have uploaded, so you can find, reuse and clean up files.' },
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
    if (row.file && window.Thumbs) {
      var shown = row.file.replace(/^[a-z0-9]+-[a-z0-9]{5}-/, ''), look = el('div', 'lib-pv'); look.style.cssText = 'max-width:220px;margin:8px 0';
      look.textContent = (shown.split('.').pop() || 'file').slice(0, 5).toUpperCase(); card.appendChild(look);
      Cloud.contribLink(row.file).then(function (u) { return Thumbs.any(u, shown, 300); })
        .then(function (t) { var i = el('img'); i.alt = ''; i.src = t.url; look.textContent = ''; look.appendChild(i); }).catch(function () {});
    }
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
            var np = { id: 'p' + Date.now().toString(36), title: row.title, type: row.kind || 'File', description: row.message || '', image: '', file: url, fileName: fileName, author: row.name };
            data.products.push(np);
            save();
            return Cloud.contribUpdate(row.id, { status: 'added' }).then(function () { return url ? autoPreview(np, url, fileName) : false; });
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
  // ---------- file library ----------
  var thumbQueue = Promise.resolve();
  function usedBy(url) {
    return data.products.filter(function (p) { return String(p.file || '').split('?')[0] === url || String(p.image || '').split('?')[0] === url; });
  }
  function libCard(r) {
    var url = Cloud.fileUrl('site-files', r.name), name = cleanName(r.name), users = usedBy(url);
    var card = el('div', 'lib-card'), pv = el('div', 'lib-pv');
    if (isImg(name)) { var im = el('img'); im.alt = ''; im.loading = 'lazy'; im.src = url; pv.appendChild(im); }
    else {
      pv.textContent = (name.split('.').pop() || 'file').slice(0, 5).toUpperCase();
      if (window.Thumbs) thumbQueue = thumbQueue.then(function () {
        return Thumbs.any(url, name, 300).then(function (t) { var i = el('img'); i.alt = ''; i.src = t.url; pv.textContent = ''; pv.appendChild(i); }).catch(function () {});
      });
    }
    card.appendChild(pv);
    card.appendChild(el('strong', 'lib-name', name));
    card.appendChild(el('small', 'hint', (r.metadata ? fmtSize(r.metadata.size) + ' · ' : '') + (r.created_at ? new Date(r.created_at).toLocaleDateString() : '')));
    card.appendChild(el('small', 'lib-use' + (users.length ? '' : ' free'), users.length ? 'Used by: ' + users.map(function (p) { return p.title || p.id; }).join(', ') : 'Not used'));
    var bar = el('div', 'row');
    var open = el('a', 'mini', 'Open'); open.href = url; open.target = '_blank'; open.rel = 'noopener'; bar.appendChild(open);
    var copy = el('button', 'mini', 'Copy link'); copy.type = 'button';
    copy.addEventListener('click', function () { (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { say('Link copied.'); }).catch(function () { say(url); }); });
    bar.appendChild(copy);
    if (!users.length) {
      var add = el('button', 'mini', 'Add to Downloads'); add.type = 'button';
      add.addEventListener('click', function () {
        add.disabled = true;
        var p = { id: 'p' + Date.now().toString(36), title: niceName(name), type: typeFor(name) || 'File', description: '', image: '', file: url, fileName: name };
        data.products.push(p); save();
        autoPreview(p, url, name).then(function () { activeSection = 'downloads'; openArr = data.products; openIdx = data.products.length - 1; draw(); say('Added to Downloads. Add a description, then click Save to website.'); });
      });
      bar.appendChild(add);
    }
    var del = el('button', 'mini', 'Delete'); del.type = 'button';
    del.addEventListener('click', function () {
      var msg = users.length ? 'This file is used by "' + users.map(function (p) { return p.title || p.id; }).join('", "') + '". Deleting it will break that download. Delete anyway?' : 'Delete this file permanently?';
      if (!confirm(msg)) return;
      Cloud.removeFile('site-files', r.name).then(function () { card.remove(); say('File deleted.'); }).catch(function (e) { say('Could not delete: ' + e.message); });
    });
    bar.appendChild(del); card.appendChild(bar);
    return card;
  }
  function renderLibrary() {
    panel('library', 'Uploaded files', 'Newest first. A file marked "Not used" is not attached to any download, so it is safe to delete.', function (g) {
      if (!online()) { g.appendChild(el('p', 'hint', 'Log in with online saving turned on to see your uploaded files.')); return; }
      var holder = el('div'); holder.appendChild(el('p', 'hint', 'Loading...')); g.appendChild(holder);
      Cloud.listFiles('site-files').then(function (rows) {
        holder.textContent = '';
        if (!rows.length) { holder.appendChild(el('p', 'hint', 'No files uploaded yet.')); return; }
        var unused = rows.filter(function (r) { return !usedBy(Cloud.fileUrl('site-files', r.name)).length; }).length;
        holder.appendChild(el('p', 'hint', rows.length + ' file' + (rows.length === 1 ? '' : 's') + ' · ' + unused + ' not used'));
        var grid = el('div', 'lib-grid'); rows.forEach(function (r) { grid.appendChild(libCard(r)); }); holder.appendChild(grid);
      }).catch(function (e) {
        holder.textContent = '';
        holder.appendChild(el('p', 'hint', 'Could not load files: ' + e.message + ' (Run setup-library.sql in Supabase if you have not yet.)'));
      });
    });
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
        g.appendChild(field('Name (black)', data.brand, 'name')); g.appendChild(field('Second word (blue)', data.brand, 'suffix')); g.appendChild(imageField('Support payment QR code (shown on the Contribute page)', data.brand, 'qr', true)); g.appendChild(field('Bank name for contributions (e.g. Bank of Bhutan)', data.brand, 'bankName')); g.appendChild(field('Account holder name', data.brand, 'accountName')); g.appendChild(field('Account number (shown publicly with a Copy button)', data.brand, 'accountNo')); g.appendChild(imageField('Site background (replaces the cloud pattern)', data.brand, 'siteBg', true, 1600)); g.appendChild(imageField('TL Hub logo', data.brand, 'tlLogo', true)); g.appendChild(imageField('TL Hub background', data.brand, 'tlBg', false)); g.appendChild(field('Tutorial videos: one per line, for example  How to install the font | https://youtu.be/...', data.brand, 'videos', true)); g.appendChild(field('Quick links: one per line, for example  Dzongkha Dictionary | https://example.com', data.brand, 'links', true)); g.appendChild(imageField('Header logo (shown before the name)', data.brand, 'logo', true));
      });
      panel('brand', 'Homepage introduction', 'The first content visitors see when they open your website.', function (g) {
        g.appendChild(field('Small line above the headline', data.hero, 'eyebrow')); g.appendChild(field('Headline', data.hero, 'title')); g.appendChild(field('Headline ending (blue italics)', data.hero, 'accent')); g.appendChild(field('Short description', data.hero, 'sub', true)); g.appendChild(imageField('First home image or logo (empty shows the lotus)', data.hero, 'image', true, 900)); g.appendChild(imageField('Second home image or logo (takes turns with the first)', data.hero, 'image2', true, 900));
        data.hero.more = data.hero.more || [];
        data.hero.more.forEach(function (slot, i) {
          g.appendChild(imageField('Home image or logo ' + (i + 3), slot, 'image', true, 900));
          var gone = el('button', 'mini', 'Remove image slot ' + (i + 3)); gone.type = 'button';
          gone.addEventListener('click', function () { data.hero.more.splice(i, 1); save(); draw(); });
          g.appendChild(gone);
        });
        var more = el('button', 'add', '+ Add another home image'); more.type = 'button';
        more.addEventListener('click', function () { data.hero.more.push({ image: '' }); save(); draw(); });
        g.appendChild(more);
      });
    } else if (activeSection === 'clients') {
      panel('clients', 'Client logos', 'The trusted-by section is hidden on your website while this list is empty.', function (g) { g.appendChild(list('Client list', data.clients, { name: '', image: '' }, function (b, c) { b.appendChild(field('Client name', c, 'name')); b.appendChild(imageField('Logo', c, 'image', true, undefined, 'name')); })); });
      panel('clients', 'Services', 'Describe the creative services you provide.', function (g) { g.appendChild(list('Services list', data.services, { title: '', text: '' }, function (b, s) { b.appendChild(field('Title', s, 'title')); b.appendChild(field('Description', s, 'text', true)); b.appendChild(imageField('Sample of your work (shown with this service)', s, 'image', false, 1200)); })); });
    } else if (activeSection === 'projects') {
      panel('projects', 'Work categories', 'Projects use the category ID. If you change an ID, reselect it on affected projects.', function (g) { g.appendChild(list('Categories', data.categories, { id: 'new', label: 'New' }, function (b, c) { b.appendChild(field('Short ID (letters only, no spaces)', c, 'id')); b.appendChild(field('Label shown on the site', c, 'label')); })); });
      panel('projects', 'Portfolio projects', 'Add your work and assign each project to a category.', function (g) { g.appendChild(list('Projects', data.work, { title: 'New project', category: (data.categories[0] || {}).id, image: '' }, function (b, w) { b.appendChild(field('Title', w, 'title')); b.appendChild(select('Category', w, 'category', data.categories)); b.appendChild(imageField('Image', w, 'image', false, undefined, 'title')); b.appendChild(fileField('Or add a project file (PDF, font, document...). A preview picture is made automatically.', w)); })); });
    } else if (activeSection === 'downloads') {
      panel('downloads', 'Download library', 'Each item appears on your website with a download button. The section is hidden while this list is empty.', function (g) {
        g.appendChild(list('Files and resources', data.products, function () { return { id: 'p' + Date.now().toString(36), title: 'New product', type: 'Logo', description: '', image: '', file: '', fileName: '' }; }, function (b, p) { b.appendChild(field('Title', p, 'title')); b.appendChild(field('Author or publisher (credit shown on the card)', p, 'author')); b.appendChild(field('Type (Logo, Font, Template...)', p, 'type')); b.appendChild(field('Short description', p, 'description', true)); b.appendChild(imageField('Preview image (made automatically from a PDF or image file; upload your own to replace it)', p, 'image', false)); b.appendChild(previewButton(p)); b.appendChild(fileField('Download file (max 50 MB)', p)); }));
      });
    } else if (activeSection === 'library') {
      renderLibrary();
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