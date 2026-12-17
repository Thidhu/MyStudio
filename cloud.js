(function () {
  var cfg = window.SUPABASE || {}, TK = 'thinleyToken';
  var on = !!(cfg.url && cfg.anonKey);
  function base() { return cfg.url.replace(/\/$/, ''); }
  var RK = 'thinleyRefresh', EK = 'thinleyExp';
  function tok() { try { return sessionStorage.getItem(TK); } catch (e) { return null; } }
  function keep(j) {
    try {
      sessionStorage.setItem(TK, j.access_token);
      if (j.refresh_token) sessionStorage.setItem(RK, j.refresh_token);
      sessionStorage.setItem(EK, String(Date.now() + (Number(j.expires_in) || 3600) * 1000));
    } catch (e) {}
  }
  // Renews the login quietly when it is about to expire, so long editing sessions do not fail on save.
  function ensure() {
    var exp = 0, rt = null;
    try { exp = Number(sessionStorage.getItem(EK)) || 0; rt = sessionStorage.getItem(RK); } catch (e) {}
    if (!tok() || !exp || !rt || exp - Date.now() > 60000) return Promise.resolve();
    return fetch(base() + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: rt })
    }).then(function (r) { return r.json().then(function (j) { if (r.ok && j.access_token) keep(j); }); }).catch(function () {});
  }
  function hdr(auth, extra) {
    var h = { apikey: cfg.anonKey };
    if (auth && tok()) h.Authorization = 'Bearer ' + tok();
    else if (!/^sb_/.test(cfg.anonKey)) h.Authorization = 'Bearer ' + cfg.anonKey; // old-style anon keys only
    for (var k in extra) h[k] = extra[k];
    return h;
  }
  function check(r, publicRead) {
    if (r.ok) return r;
    return r.text().then(function (t) {
      var msg = '';
      try { var j = JSON.parse(t); msg = j.message || j.msg || j.error_description || j.hint || ''; } catch (e) { msg = String(t || '').slice(0, 200); }
      if (r.status === 401 || r.status === 403) {
        throw new Error(publicRead
          ? 'Could not read your website data (' + r.status + (msg ? ': ' + msg : '') + '). Check the key in config.js, then run fix-permissions.sql in Supabase.'
          : 'Not allowed (' + r.status + (msg ? ': ' + msg : '') + '). Please log in again.');
      }
      throw new Error(msg || 'Error ' + r.status);
    });
  }
  window.Cloud = {
    on: on,
    loggedIn: function () { return !!tok(); },
    login: function (email, pw) {
      return fetch(base() + '/auth/v1/token?grant_type=password', {
        method: 'POST', headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, password: pw })
      }).then(function (r) {
        return r.json().then(function (j) {
          if (!r.ok || !j.access_token) throw new Error(j.error_description || j.msg || 'Login failed');
          keep(j);
        });
      });
    },
    logout: function () { try { sessionStorage.removeItem(TK); sessionStorage.removeItem(RK); sessionStorage.removeItem(EK); } catch (e) {} },
    ensure: ensure,
    email: function () {
      try { return JSON.parse(atob(tok().split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).email || ''; } catch (e) { return ''; }
    },
    load: function () {
      return fetch(base() + '/rest/v1/site_content?id=eq.1&select=data', { headers: hdr(false) })
        .then(function (r) { return check(r, true); }).then(function (r) { return r.json(); })
        .then(function (rows) { return rows[0] ? rows[0].data : null; });
    },
    save: function (data) {
      return fetch(base() + '/rest/v1/site_content?id=eq.1', {
        method: 'PATCH', headers: hdr(true, { 'Content-Type': 'application/json', Prefer: 'return=representation' }),
        body: JSON.stringify({ data: data, updated_at: new Date().toISOString() })
      }).then(check).then(function (r) { return r.json(); })
        .then(function (rows) { if (!rows.length) throw new Error('Nothing was saved. Supabase did not accept the change for ' + (window.Cloud.email() || 'this login') + '. Run fix-save.sql in Supabase, then try again.'); });
    },
    counts: function () {
      return fetch(base() + '/rest/v1/download_counts?select=product_id,count', { headers: hdr(false) })
        .then(check).then(function (r) { return r.json(); })
        .then(function (rows) { var m = {}; rows.forEach(function (x) { m[x.product_id] = Number(x.count); }); return m; })
        .catch(function () { return {}; });
    },
    hit: function (id) {
      return fetch(base() + '/rest/v1/rpc/increment_download', {
        method: 'POST', headers: hdr(false, { 'Content-Type': 'application/json' }), body: JSON.stringify({ pid: id }), keepalive: true
      }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    },
    uploadFile: function (file) {
      var name = Date.now().toString(36) + '-' + file.name.replace(/[^A-Za-z0-9._-]+/g, '-');
      return fetch(base() + '/storage/v1/object/site-files/' + name, {
        method: 'POST', headers: hdr(true, { 'Content-Type': file.type || 'application/octet-stream' }), body: file
      }).then(check).then(function () { return { url: base() + '/storage/v1/object/public/site-files/' + name, name: file.name }; });
    },
    // ----- uploaded files (owner only; needs setup-library.sql) -----
    fileUrl: function (bucket, name) { return base() + '/storage/v1/object/public/' + bucket + '/' + encodeURIComponent(name); },
    listFiles: function (bucket) {
      return ensure().then(function () {
        return fetch(base() + '/storage/v1/object/list/' + bucket, {
          method: 'POST', headers: hdr(true, { 'Content-Type': 'application/json' }),
          body: JSON.stringify({ prefix: '', limit: 500, offset: 0, sortBy: { column: 'created_at', order: 'desc' } })
        });
      }).then(check).then(function (r) { return r.json(); })
        .then(function (rows) { return rows.filter(function (x) { return x.id && x.name && x.name.charAt(0) !== '.'; }); });
    },
    removeFile: function (bucket, name) {
      return ensure().then(function () {
        return fetch(base() + '/storage/v1/object/' + bucket + '/' + encodeURIComponent(name), { method: 'DELETE', headers: hdr(true) });
      }).then(check);
    },
    // ----- contributions sent by visitors (owner only) -----
    contribList: function () {
      return ensure().then(function () {
        return fetch(base() + '/rest/v1/contributions?select=*&order=created_at.desc&limit=100', { headers: hdr(true) });
      }).then(check).then(function (r) { return r.json(); });
    },
    contribUpdate: function (id, patch) {
      return fetch(base() + '/rest/v1/contributions?id=eq.' + encodeURIComponent(id), {
        method: 'PATCH', headers: hdr(true, { 'Content-Type': 'application/json' }), body: JSON.stringify(patch)
      }).then(check);
    },
    contribDelete: function (row) {
      var rm = row.file
        ? fetch(base() + '/storage/v1/object/contributions/' + encodeURIComponent(row.file), { method: 'DELETE', headers: hdr(true) }).catch(function () {})
        : Promise.resolve();
      return rm.then(function () {
        return fetch(base() + '/rest/v1/contributions?id=eq.' + encodeURIComponent(row.id), { method: 'DELETE', headers: hdr(true) });
      }).then(check);
    },
    contribLink: function (path) {
      return fetch(base() + '/storage/v1/object/sign/contributions/' + encodeURIComponent(path), {
        method: 'POST', headers: hdr(true, { 'Content-Type': 'application/json' }), body: JSON.stringify({ expiresIn: 600 })
      }).then(check).then(function (r) { return r.json(); })
        .then(function (j) { return base() + '/storage/v1' + j.signedURL; });
    },
    contribPublish: function (row) {
      var dest = Date.now().toString(36) + '-' + row.file.replace(/^[a-z0-9]+-[a-z0-9]{5}-/, '');
      return fetch(base() + '/storage/v1/object/copy', {
        method: 'POST', headers: hdr(true, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ bucketId: 'contributions', sourceKey: row.file, destinationBucket: 'site-files', destinationKey: dest })
      }).then(check).then(function () { return base() + '/storage/v1/object/public/site-files/' + dest; });
    },
    upload: function (blob, ext) {
      var name = 'img-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.' + ext;
      return fetch(base() + '/storage/v1/object/site-images/' + name, {
        method: 'POST', headers: hdr(true, { 'Content-Type': blob.type }), body: blob
      }).then(check).then(function () { return base() + '/storage/v1/object/public/site-images/' + name; });
    }
  };
})();
