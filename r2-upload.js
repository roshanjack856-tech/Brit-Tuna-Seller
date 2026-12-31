/* r2-upload.js  (seller repo)  - compress image in browser, upload to Cloudflare R2 via Supabase Edge Function.
   Use:  BTR2.upload(fileInput.files[0]).then(url => { ...save url as product image... }) */
(function () {
  'use strict';
  var FN = 'dynamic-task'; /* Supabase Edge Function name */
  var MAX_SIDE = 1200, TARGET = 250 * 1024;

  function load(file) {
    if (window.createImageBitmap) return createImageBitmap(file);
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(file), i = new Image();
      i.onload = function () { URL.revokeObjectURL(u); ok(i); };
      i.onerror = no; i.src = u;
    });
  }
  function toBlob(c, type, q) {
    return new Promise(function (ok) { c.toBlob(ok, type, q); });
  }

  async function compress(file) {
    var img = await load(file);
    var w = img.width, h = img.height, s = Math.min(1, MAX_SIDE / Math.max(w, h));
    var c = document.createElement('canvas');
    c.width = Math.round(w * s); c.height = Math.round(h * s);
    var x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0, c.width, c.height);
    var type = 'image/webp', b = await toBlob(c, type, 0.82);
    if (!b || b.type !== 'image/webp') { type = 'image/jpeg'; b = await toBlob(c, type, 0.82); }
    var q = 0.82;
    while (b.size > TARGET && q > 0.4) { q -= 0.1; b = await toBlob(c, type, q); }
    return b;
  }

  async function upload(file) {
    if (!file || !/^image\//.test(file.type)) throw new Error('Please choose an image');
    var sb = window.supabaseClient;
    if (!sb) throw new Error('Supabase not ready');
    var blob = await compress(file);
    var fd = new FormData();
    fd.append('file', new File([blob], 'p.' + (blob.type === 'image/webp' ? 'webp' : 'jpg'), { type: blob.type }));
    var r = await sb.functions.invoke(FN, { body: fd });
    if (r.error) throw new Error(r.error.message || 'Upload failed');
    if (!r.data || !r.data.url) throw new Error((r.data && r.data.error) || 'Upload failed');
    return r.data.url;
  }

  window.BTR2 = { upload: upload, compress: compress };
})();
