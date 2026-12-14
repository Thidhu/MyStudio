(function () {
  var cfg = window.SUPABASE || {}, TK = 'thinleyToken';
  var on = !!(cfg.url && cfg.anonKey);
  function base() { return cfg.url.replace(/\/$/, ''); }
  function tok() { try { return sessionStorage.getItem(TK); } catch (e) { return null; } }
  function hdr(auth, extra) {
    var h = { apikey: cfg.anonKey };
    if (auth && tok()) h.Authorization = 'Bearer ' + tok();
    else if (!/^sb_/.test(cfg.anonKey)) h.Authorization = 'Bearer ' + cfg.anonKey; // old-style anon keys only
    for (var k in extra) h[k] = extra[k];
    return h;
  }
  function check(r) {
    if (r.ok) return r;
    return r.text().then(function (t) {
      throw new Error(r.status === 401 || r.status === 403 ? 'Not allowed. Please log in again.' : (t || 'Error ' + r.status));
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
          sessionStorage.setItem(TK, j.access_token);
        });
      });
    },
    logout: function () { try { sessionStorage.removeItem(TK); } catch (e) {} },
    load: function () {
      return fetch(base() + '/rest/v1/site_content?id=eq.1&select=data', { headers: hdr(false) })
        .then(check).then(function (r) { return r.json(); })
        .then(function (rows) { return rows[0] ? rows[0].data : null; });
    },
    save: function (data) {
      return fetch(base() + '/rest/v1/site_content?id=eq.1', {
        method: 'PATCH', headers: hdr(true, { 'Content-Type': 'application/json', Prefer: 'return=representation' }),
        body: JSON.stringify({ data: data, updated_at: new Date().toISOString() })
      }).then(check).then(function (r) { return r.json(); })
        .then(function (rows) { if (!rows.length) throw new Error('Nothing was saved. Check that setup.sql ran and you used the same email.'); });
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
    upload: function (blob, ext) {
      var name = 'img-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.' + ext;
      return fetch(base() + '/storage/v1/object/site-images/' + name, {
        method: 'POST', headers: hdr(true, { 'Content-Type': blob.type }), body: blob
      }).then(check).then(function () { return base() + '/storage/v1/object/public/site-images/' + name; });
    }
  };
})();
