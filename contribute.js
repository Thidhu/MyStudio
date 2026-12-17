/* Contribute page: sends the form to your database, and handles the appreciation amounts. */
(function () {
  var form = document.getElementById('giveForm'), status = document.getElementById('giveStatus');
  var cfg = window.SUPABASE || {}, base = String(cfg.url || '').replace(/\/$/, '');
  var okName = /\.(pdf|docx?|txt|rtf|odt|pptx?|xlsx?|csv|png|jpe?g|gif|webp|svg|psd|ai|eps|indd|ttf|otf|woff2?|zip|mp3|wav|mp4|mov)$/i;
  var MAX = 10485760;

  // ----- suggested amounts -----
  var amounts = document.querySelectorAll('.give-amount'), hint = document.getElementById('giveHint');
  amounts.forEach(function (b) {
    b.addEventListener('click', function () {
      amounts.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      if (hint) hint.textContent = b.dataset.amt
        ? 'Scan the code with your banking app and enter ' + b.dataset.amt + '. Thank you!'
        : 'Scan the code with your banking app and enter any amount you like. Thank you!';
    });
  });
  // no QR code saved yet: point people to a message instead
  var support = document.getElementById('support'), noQr = document.getElementById('noQr');
  if (support && noQr) {
    var sync = function () { noQr.hidden = !support.hidden; };
    new MutationObserver(sync).observe(support, { attributes: true, attributeFilter: ['hidden'] });
    setTimeout(sync, 2500);
  }

  if (!form) return;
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