/* RexBazaar seller – colour options editor (shared by add-product.html and products.html) */
(function () {
  'use strict';

  var MAX = 8;
  var cssDone = false;

  function css() {
    if (cssDone) return;
    cssDone = true;
    var s = document.createElement('style');
    s.textContent =
      '.bc-box{border:1px solid #e4e0d7;border-radius:16px;padding:18px;background:#faf9f6}' +
      '.bc-box h3{margin:0 0 4px;font-size:18px}' +
      '.bc-row{display:grid;grid-template-columns:64px 1fr 54px auto;gap:10px;align-items:center;margin-top:12px;padding:10px;border:1px solid #e4e0d7;border-radius:12px;background:#fff}' +
      '.bc-thumb{width:64px;height:64px;border-radius:10px;border:1.5px dashed #b9b3a4;display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:pointer;background:#f4f2ec;font-size:11px;text-align:center;color:#6b665a;line-height:1.2}' +
      '.bc-thumb img{width:100%;height:100%;object-fit:cover;display:block}' +
      '.bc-name{width:100%;box-sizing:border-box}' +
      '.bc-hex{width:54px;height:40px;padding:2px;border:1px solid #ccc;border-radius:8px;background:#fff;cursor:pointer}' +
      '.bc-del{border:0;background:#f1dede;color:#a32020;width:34px;height:34px;border-radius:50%;font-size:20px;cursor:pointer;line-height:1}' +
      '.bc-file{display:none}' +
      '@media(max-width:600px){.bc-row{grid-template-columns:64px 1fr 44px auto;gap:8px}.bc-hex{width:44px}}';
    document.head.appendChild(s);
  }

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function normalise(list) {
    if (typeof list === 'string') { try { list = JSON.parse(list); } catch (e) { list = []; } }
    if (!Array.isArray(list)) return [];
    return list.filter(function (c) { return c && c.name; }).map(function (c) {
      return { name: String(c.name), hex: c.hex || '#cccccc', image_url: c.image_url || '' };
    });
  }

  function mount(container, initial) {
    css();
    var rows = [];
    container.innerHTML =
      '<div class="bc-box">' +
      '<h3>Colour options</h3>' +
      '<p class="muted" style="margin:0;">Add each colour you sell, with one photo of that colour. Customers pick a colour and the photo changes.</p>' +
      '<div class="bc-list"></div>' +
      '<button type="button" class="btn btn-outline bc-add" style="margin-top:12px;">+ Add colour</button>' +
      '</div>';
    var list = container.querySelector('.bc-list');
    var addBtn = container.querySelector('.bc-add');

    function addRow(data) {
      if (rows.length >= MAX) return;
      data = data || {};
      var row = { file: null, image_url: data.image_url || '', el: document.createElement('div') };
      row.el.className = 'bc-row';
      row.el.innerHTML =
        '<label class="bc-thumb" title="Add photo">' +
          (row.image_url ? '<img alt="" src="' + esc(row.image_url) + '">' : 'Add<br>photo') +
          '<input type="file" class="bc-file" accept="image/*">' +
        '</label>' +
        '<input type="text" class="bc-name" maxlength="30" placeholder="Colour name (e.g. Pink)" value="' + esc(data.name || '') + '">' +
        '<input type="color" class="bc-hex" value="' + esc(data.hex || '#e91e63') + '" title="Colour">' +
        '<button type="button" class="bc-del" aria-label="Remove colour">&times;</button>';
      var fileInput = row.el.querySelector('.bc-file');
      var thumb = row.el.querySelector('.bc-thumb');
      fileInput.addEventListener('change', function () {
        var f = fileInput.files && fileInput.files[0];
        if (!f) return;
        row.file = f;
        var url = URL.createObjectURL(f);
        thumb.innerHTML = '<img alt="" src="' + url + '">';
        thumb.appendChild(fileInput);
      });
      row.el.querySelector('.bc-del').addEventListener('click', function () {
        rows = rows.filter(function (r) { return r !== row; });
        row.el.remove();
        addBtn.style.display = '';
      });
      rows.push(row);
      list.appendChild(row.el);
      if (rows.length >= MAX) addBtn.style.display = 'none';
    }

    addBtn.addEventListener('click', function () { addRow({}); });
    normalise(initial).forEach(addRow);

    return {
      reset: function () {
        rows = []; list.innerHTML = ''; addBtn.style.display = '';
      },
      load: function (colors) {
        rows = []; list.innerHTML = ''; addBtn.style.display = '';
        normalise(colors).forEach(addRow);
      },
      count: function () {
        return rows.filter(function (r) { return r.el.querySelector('.bc-name').value.trim(); }).length;
      },
      /* Uploads new colour photos and returns the colours array */
      collect: async function () {
        var out = [];
        for (var i = 0; i < rows.length; i++) {
          var r = rows[i];
          var name = r.el.querySelector('.bc-name').value.trim();
          if (!name) continue;
          var url = r.image_url;
          if (r.file) {
            if (!window.BTR2 || typeof window.BTR2.upload !== 'function') {
              throw new Error('Image uploader is not loaded. Refresh the page and try again.');
            }
            url = await window.BTR2.upload(r.file);
            r.image_url = url; r.file = null;
          }
          out.push({ name: name, hex: r.el.querySelector('.bc-hex').value, image_url: url || '' });
        }
        return out;
      }
    };
  }

  window.BTColors = { mount: mount };
})();
