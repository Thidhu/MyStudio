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
  window.Thumbs = { pdf: pdf };
})();
