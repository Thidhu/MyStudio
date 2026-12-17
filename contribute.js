/* Sends the Contribute form to your database. */
(function () {
  var form = document.getElementById('giveForm'), status = document.getElementById('giveStatus');
  if (!form) return;
  var cfg = window.SUPABASE || {}, base = String(cfg.url || '').replace(/\/$/, '');
  function headers(type) {
    var h = { apikey: cfg.anonKey, 'Content-Type': type };
    if (!/^sb_/.test(cfg.anonKey)) h.Authorization = 'Bearer ' + cfg.anonKey;
    return h;
  }
  function post(path, type, body) {
    var h = headers(type); if (path.indexOf('/rest/') === 0) h.Prefer = 'return=minimal';
    return fetch(base + path, { method: 'POST', headers: h, body: body }).then(function (r) { if (!r.ok) throw new Error(r.status); });
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements, file = f.file.files[0], button = form.querySelector('button');
    if (f.website.value) return; // hidden trap for spam robots
    if (file && file.size > 10485760) { status.textContent = 'Please choose a file smaller than 10 MB.'; return; }
    var path = file ? Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7) + '-' + file.name.replace(/[^A-Za-z0-9._-]+/g, '-').slice(-80) : null;
    button.disabled = true; status.textContent = 'Sending…';
    (file ? post('/storage/v1/object/contributions/' + path, file.type || 'application/octet-stream', file) : Promise.resolve())
      .then(function () {
        return post('/rest/v1/contributions', 'application/json', JSON.stringify({ name: f.who.value.trim(), contact: f.contact.value.trim(), kind: f.kind.value, message: f.message.value.trim(), file: path }));
      })
      .then(function () { form.reset(); status.textContent = 'Thank you! Your contribution has been received.'; })
      .catch(function () { status.textContent = 'Sorry, it could not be sent. Please try again later.'; })
      .then(function () { button.disabled = false; });
  });
})();