/* Contribute page: sends the form to your database, and handles the appreciation amounts. */
(function () {
  var form = document.getElementById('giveForm'), status = document.getElementById('giveStatus');
  var cfg = window.SUPABASE || {}, base = String(cfg.url || '').replace(/\/$/, '');
  var okName = /\.(pdf|docx?|txt|rtf|odt|pptx?|xlsx?|csv|png|jpe?g|gif|webp|svg|psd|ai|eps|indd|ttf|otf|woff2?|zip|mp3|wav|mp4|mov)$/i;
  var MAX = 10485760;

  // ----- suggested amounts -----
  var amounts = document.querySelectorAll('.give-amount'), hint = document.getElementById('giveHint'), other = document.getElementById('giveOther');
  function choose(n, chip) {
    amounts.forEach(function (x) { x.setAttribute('aria-pressed', String(x === chip)); });
    if (hint) hint.textContent = n > 0 ? 'Send Nu. ' + n + ' with your banking app.' : 'Pick an amount if you like, then send it with your banking app.';
  }
  amounts.forEach(function (b) {
    b.addEventListener('click', function () { if (other) other.value = ''; choose(Number(b.dataset.amt.replace(/\D/g, '')), b); });
  });
  if (other) other.addEventListener('input', function () { choose(Math.floor(Number(other.value)), null); });
  // Thank-you note. It does not say the money arrived, because the website cannot check that.
  var sentBtn = document.getElementById('giveSentBtn');
  if (sentBtn) sentBtn.addEventListener('click', function () {
    document.getElementById('giveThanks').textContent = 'Thank you so much for your support!';
    sentBtn.hidden = true;
  });
  // Amount carried in the page address
  var picked = Number((location.search.match(/[?&]amt=(\d+)/) || [])[1]);
  if (picked) {
    var match = Array.prototype.filter.call(amounts, function (b) { return Number(b.dataset.amt.replace(/\D/g, '')) === picked; })[0];
    if (!match && other) other.value = picked;
    choose(picked, match);
  }
  // no QR code saved yet: point people to a message instead
  var support = document.getElementById('support'), noQr = document.getElementById('noQr');
  if (support && noQr) {
    var sync = function () { noQr.hidden = !support.hidden; };
    new MutationObserver(sync).observe(support, { attributes: true, attributeFilter: ['hidden'] });
    setTimeout(sync, 2500);
  }

  if (!form) return;
  // Fills in the title from the file's name (a title typed by the visitor is never replaced).
  (function () {
    var input = form.elements.file, title = form.elements.title, last = '';
    if (!input || !title) return;
    input.addEventListener('change', function () {
      var file = input.files[0]; if (!file) return;
      var nm = file.name.replace(/\.[^.\s]{1,6}$/, '').replace(/_+/g, ' ').replace(/\s*-\s*/g, ' ').replace(/\s+/g, ' ').trim();
      if (nm && (!title.value.trim() || title.value === last)) { title.value = nm; last = nm; }
    });
  })();
  // Shows a picture of the chosen file, the same kind as in Downloads.
  (function () {
    var input = form.elements.file; if (!input) return;
    var box = document.createElement('div'), css = document.createElement('style');
    css.textContent = '.give-prev{display:none;align-items:center;gap:12px;margin-top:8px}.give-prev.on{display:flex}.give-prev img{width:120px;aspect-ratio:4/3;object-fit:cover;border-radius:10px;box-shadow:0 4px 14px rgba(0,0,0,.18)}.give-prev span{font-size:.9rem;word-break:break-all}';
    document.head.appendChild(css); box.className = 'give-prev'; input.parentNode.appendChild(box);
    function ready() { return window.Thumbs ? Promise.resolve() : new Promise(function (ok) { var s = document.createElement('script'); s.src = 'thumbs.js'; s.onload = s.onerror = ok; document.head.appendChild(s); }); }
    input.addEventListener('change', function () {
      var file = input.files[0]; box.textContent = ''; box.classList.remove('on');
      if (!file) return;
      ready().then(function () { return window.Thumbs ? Thumbs.any(file, file.name, 300) : null; }).then(function (t) {
        if (!t || input.files[0] !== file) return;
        var i = document.createElement('img'), s = document.createElement('span'); i.alt = ''; i.src = t.url;
        s.textContent = file.name + ' (' + (file.size > 1048576 ? (file.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(file.size / 1024)) + ' KB') + ')';
        box.appendChild(i); box.appendChild(s); box.classList.add('on');
      }).catch(function () {});
    });
    form.addEventListener('reset', function () { box.textContent = ''; box.classList.remove('on'); });
  })();
  function say(t) { status.textContent = t; }
  function headers(type) {
    var h = { apikey: cfg.anonKey, 'Content-Type': type };
    if (!/^sb_/.test(cfg.anonKey)) h.Authorization = 'Bearer ' + cfg.anonKey;
    return h;
  }
  function post(path, type, body) {
    var h = headers(type); if (path.indexOf('/rest/') === 0) h.Prefer = 'return=minimal';
    return fetch(base + path, { method: 'POST', headers: h, body: body }).then(function (r) { if (r.ok) return; return r.text().then(function (t) { var m = ''; try { m = JSON.parse(t).message || ''; } catch (e) {} throw new Error(r.status + (m ? ': ' + m : '')); }); });
  }
  function recent() { try { return JSON.parse(localStorage.getItem('giveSent') || '[]').filter(function (t) { return Date.now() - t < 3600000; }); } catch (e) { return []; } }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements, file = f.file.files[0], button = form.querySelector('button[type=submit]');
    if (f.website.value) return; // hidden trap for spam robots
    var kind = (form.querySelector('input[name=kind]:checked') || {}).value, msg = f.message.value.trim();
    if (!base || !cfg.anonKey) return say('Online sending is not switched on yet. Please use Email, Telegram or WhatsApp.');
    if (!kind) return say('Please choose what you are sharing.');
    if (!f.title.value.trim() || !f.who.value.trim()) return say('Please add the title of your work and your name.');
    if (!file && !/https?:\/\//i.test(msg)) return say('Please choose a file, or paste a link to your work in the description.');
    if (file && !okName.test(file.name)) return say('That file type is not accepted. Please zip it first, or use a PDF, image, font, document, audio or video file.');
    if (file && file.size > MAX) return say('Please choose a file smaller than 10 MB, or paste a link in the description.');
    if (!f.consent.checked) return say('Please tick the box to confirm you may share this work.');
    var sent = recent(); if (sent.length >= 3) return say('You have sent a few already. Please try again in an hour.');

    var path = file ? Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7) + '-' + file.name.replace(/[^A-Za-z0-9._-]+/g, '-').slice(-80) : null;
    button.disabled = true; say('Sending…');
    (file ? post('/storage/v1/object/contributions/' + path, file.type || 'application/octet-stream', file) : Promise.resolve())
      .then(function () {
        return post('/rest/v1/contributions', 'application/json', JSON.stringify({
          name: f.who.value.trim(), contact: f.contact.value.trim(), kind: kind, title: f.title.value.trim(), message: msg, file: path, consent: true
        }));
      })
      .then(function () {
        sent.push(Date.now()); try { localStorage.setItem('giveSent', JSON.stringify(sent)); } catch (x) {}
        form.reset(); say('Thank you! Your contribution has been received. I will review it soon.');
      })
      .catch(function (err) { say('Sorry, it could not be sent (' + (err && err.message || 'no connection') + '). Please try again later, or use Email, Telegram or WhatsApp.'); })
      .then(function () { button.disabled = false; });
  });
})();