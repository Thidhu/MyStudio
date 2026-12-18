// Makes a preview picture from the first page of a PDF (uses pdf.js, loaded only when needed).
(function () {
  var BASES = ['https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/', 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/'], lib = null, cache = {};
  function script(base) {
    return new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = base + 'pdf.min.js';
      s.onload = function () {
        if (!window.pdfjsLib) return no(new Error('PDF reader did not start'));
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.js'; ok(window.pdfjsLib);
      };
      s.onerror = function () { s.remove(); no(new Error('could not download the PDF reader from ' + base.split('/')[2])); };
      document.head.appendChild(s);
    });
  }
  function load() {
    if (lib) return lib;
    if (window.pdfjsLib) return (lib = Promise.resolve(window.pdfjsLib));
    lib = BASES.reduce(function (p, base) { return p.catch(function () { return script(base); }); }, Promise.reject()).catch(function (e) { lib = null; throw e; });
    return lib;
  }
  // src is a File/Blob or a web link. Resolves to { blob, url } (a JPEG of page 1).
  function pdf(src, width) {
    var key = typeof src === 'string' ? src + '|' + width : null;
    if (key && cache[key]) return cache[key];
    var job = load().then(function (L) {
      var input = typeof src === 'string' ? Promise.resolve({ url: src }) : src.arrayBuffer().then(function (b) { return { data: b }; });
      return input.then(function (o) { return L.getDocument(o).promise; });
    }).then(function (doc) { return doc.getPage(1); }).then(function (page) {
      var v1 = page.getViewport({ scale: 1 }), v = page.getViewport({ scale: (width || 600) / v1.width });
      var c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height);
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      return page.render({ canvasContext: g, viewport: v }).promise.then(function () {
        return new Promise(function (ok) { c.toBlob(function (b) { ok({ blob: b, url: c.toDataURL('image/jpeg', 0.8) }); }, 'image/jpeg', 0.82); });
      });
    });
    if (key) { cache[key] = job; job.catch(function () { delete cache[key]; }); }
    return job;
  }
  // ---- previews for every other kind of file (fonts, images, documents, archives...) ----
  var fontCount = 0;
  function ext(n) { var m = String(n || '').split('?')[0].match(/\.([a-z0-9]{2,5})$/i); return m ? m[1].toLowerCase() : ''; }
  function baseName(n) { try { n = decodeURIComponent(String(n || '').split('?')[0].split('/').pop()); } catch (e) {} return n.replace(/\.[^.]+$/, ''); }
  function sheet(w) { var c = document.createElement('canvas'); c.width = w || 600; c.height = Math.round(c.width * 3 / 4); return c; }
  function finish(c) { return new Promise(function (ok) { c.toBlob(function (b) { ok({ blob: b, url: c.toDataURL('image/jpeg', 0.85) }); }, 'image/jpeg', 0.86); }); }
  function fit(g, text, size, maxW, family, weight) {
    do { g.font = (weight || '400') + ' ' + size + 'px ' + family; size -= 2; } while (g.measureText(text).width > maxW && size > 8);
  }
  function pill(g, text, x, y, k, color) {
    g.font = '700 ' + 18 * k + 'px Arial,sans-serif'; var w = g.measureText(text).width + 24 * k;
    g.fillStyle = color; g.beginPath(); g.arc(x + 14 * k, y + 14 * k, 14 * k, Math.PI / 2, Math.PI * 1.5); g.arc(x + w - 14 * k, y + 14 * k, 14 * k, -Math.PI / 2, Math.PI / 2); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, x + 12 * k, y + 15 * k);
  }
  var GROUPS = [
    [/^(ttf|otf|woff2?)$/, '#173f2c', '#4b9a6c'], [/^(zip|rar|7z|tar|gz)$/, '#a8681a', '#e8b04a'],
    [/^(docx?|txt|rtf|odt|pptx?|xlsx?|csv)$/, '#2b5fa8', '#5b93d6'], [/^(psd|ai|eps|indd|svg|fig|sketch)$/, '#6b3fa0', '#a77bd6'],
    [/^(mp3|wav|m4a|mp4|mov)$/, '#a83232', '#e57373']
  ];
  // A neat file-type picture: a page with the file type written on it.
  function tile(name, w) {
    var e = ext(name), c = sheet(w), g = c.getContext('2d'), W = c.width, H = c.height, k = W / 600, a = '#1f6f6b', b = '#52b5ad';
    GROUPS.forEach(function (x) { if (x[0].test(e)) { a = x[1]; b = x[2]; } });
    var bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, a); bg.addColorStop(1, b); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    var x = W * .32, y = H * .12, cw = W * .36, ch = H * .6, f = W * .09;
    g.save(); g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 24 * k; g.shadowOffsetY = 8 * k; g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + cw - f, y); g.lineTo(x + cw, y + f); g.lineTo(x + cw, y + ch); g.lineTo(x, y + ch); g.closePath(); g.fill(); g.restore();
    g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.moveTo(x + cw - f, y); g.lineTo(x + cw, y + f); g.lineTo(x + cw - f, y + f); g.closePath(); g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = a;
    var label = (e || 'file').toUpperCase(); fit(g, label, 58 * k, cw * .8, 'Arial,sans-serif', '800'); g.fillText(label, x + cw / 2, y + ch * .55);
    var cap = baseName(name); if (cap) { g.fillStyle = 'rgba(255,255,255,.95)'; fit(g, cap, 24 * k, W * .84, 'Arial,sans-serif', '600'); g.fillText(cap, W / 2, H * .87); }
    return finish(c);
  }
  // A font sample drawn with the font itself.
  function font(src, name, w) {
    return (typeof src === 'string' ? fetch(src).then(function (r) { if (!r.ok) throw new Error('font'); return r.arrayBuffer(); }) : src.arrayBuffer()).then(function (buf) {
      var fam = 'ThumbFont' + (++fontCount), ff = new FontFace(fam, buf);
      return ff.load().then(function () { document.fonts.add(ff); return { fam: '"' + fam + '"', face: ff }; });
    }).then(function (o) {
      var c = sheet(w), g = c.getContext('2d'), W = c.width, H = c.height, k = W / 600;
      var bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#f5f9f5'); bg.addColorStop(1, '#dcebdf'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#1f4a35';
      g.font = 190 * k + 'px ' + o.fam; g.fillText('Aa', W / 2, H * .5);
      fit(g, 'ABCDEFG abcdefg 0123', 34 * k, W * .86, o.fam); g.fillText('ABCDEFG abcdefg 0123', W / 2, H * .66);
      if (/dz|dzong|tib|bod|joyig|druk|uchen|umed|jomol/i.test(name)) { var s = 'བཀྲ་ཤིས་བདེ་ལེགས།'; fit(g, s, 38 * k, W * .8, o.fam); g.fillText(s, W / 2, H * .79); }
      g.fillStyle = '#55645b'; fit(g, baseName(name), 22 * k, W * .8, 'Arial,sans-serif', '600'); g.fillText(baseName(name), W / 2, H * .93);
      pill(g, (ext(name) || 'font').toUpperCase(), 16 * k, 16 * k, k, '#315c49');
      document.fonts.delete(o.face);
      return finish(c);
    });
  }
  function picture(src, w) {
    var url = typeof src === 'string' ? src : URL.createObjectURL(src);
    return new Promise(function (ok, no) {
      var i = new Image(); if (typeof src === 'string') i.crossOrigin = 'anonymous';
      i.onload = function () { ok(i); }; i.onerror = function () { no(new Error('image')); }; i.src = url;
    }).then(function (i) {
      var c = sheet(w), g = c.getContext('2d'), s = Math.max(c.width / i.width, c.height / i.height);
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(i, (c.width - i.width * s) / 2, (c.height - i.height * s) / 2, i.width * s, i.height * s);
      if (typeof src !== 'string') URL.revokeObjectURL(url);
      return finish(c);
    });
  }
  // Any file: gives { blob, url }, a picture that suits its type. Never fails; falls back to the file-type page.
  function any(src, name, width) {
    var e = ext(name || (typeof src === 'string' ? src : src && src.name)), nm = name || (src && src.name) || '', key = typeof src === 'string' ? src + '|' + width : null;
    if (key && cache[key]) return cache[key];
    var job = (e === 'pdf' ? pdf(src, width) : /^(png|jpe?g|gif|webp|avif|svg)$/.test(e) ? picture(src, width) : /^(ttf|otf|woff2?)$/.test(e) ? font(src, nm, width) : tile(nm, width))
      .catch(function () { return tile(nm, width); });
    if (key) cache[key] = job;
    return job;
  }
  window.Thumbs = { pdf: pdf, any: any, tile: tile, font: font };
})();