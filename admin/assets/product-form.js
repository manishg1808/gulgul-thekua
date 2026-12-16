(function () {
  'use strict';

  var KEY = 'gulgul_admin_data_v1';
  var IMAGE_PRESETS = [
    { label: 'Gur Thekua 200g Pouch', url: '../assest/Gur Thekua Images/Gur Thekua Images/Gur Thekua - 200GM - Pouch/01.png' },
    { label: 'Crunchy Desi Ghee 400g Jar', url: '../assest/Crunchy Thekua Images/Crunchy Thekua Images/Crunchy Thekua Jar  - 400GM/01.png' },
    { label: 'Crunchy Jar Angle 2', url: '../assest/Crunchy Thekua Images/Crunchy Thekua Images/Crunchy Thekua Jar  - 400GM/03.png' },
    { label: '2-Flavour Combo 400g', url: '../assest/Combos Pack/Combos Pack/JAR 400GM.png' },
    { label: '3-Flavour Combo 800g', url: '../assest/Combos Pack/Combos Pack/JAR 800GM.png' },
    { label: 'Sample Pack 200g Pouch', url: '../assest/Crunchy Thekua Images/Crunchy Thekua Images/Crunchy Thekua Pouch 200Gm/01.png' },
    { label: 'Sooji Coconut 400g Jar', url: '../assest/Gur Thekua Images/Gur Thekua Images/Gur Thekua - 400GM - Jar/01.png' },
    { label: 'Sooji Coconut Nutrition Back', url: '../assest/Gur Thekua Images/Gur Thekua Images/Gur Thekua - 400GM - Jar/02.png' },
    { label: 'Travel Duo Pouch Combo', url: '../assest/Combos Pack/Combos Pack/POUCH 200GM.png' }
  ];

  function safeParse(k, fb) { try { var r = JSON.parse(localStorage.getItem(k)); return r || fb; } catch (_) { return fb; } }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  function loadData() {
    var base = clone(window.GulgulAdmin);
    var saved = safeParse(KEY, null);
    if (saved && Array.isArray(saved.products)) return Object.assign(base, saved);
    return base;
  }

  function toast(msg) {
    var el = document.querySelector('[data-toast]');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    setTimeout(function () { el.classList.remove('is-visible'); }, 2200);
  }

  function slugify(s) {
    return String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function compressImage(file, cb) {
    var reader = new FileReader();
    reader.onload = function (ev) {
      var img = new Image();
      img.onload = function () {
        var max = 820;
        var w = img.width, h = img.height;
        if (w > max || h > max) {
          if (w >= h) { h = Math.round((h * max) / w); w = max; }
          else { w = Math.round((w * max) / h); h = max; }
        }
        var canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        var mime = (file.type === 'image/png') ? 'image/webp' : 'image/jpeg';
        cb(canvas.toDataURL(mime, 0.84));
      };
      img.onerror = function () { cb(ev.target.result); };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function init() {
    var root = document.querySelector('[data-pf-root]');
    var titleEl = document.querySelector('[data-pf-title]');
    if (!root) return;

    var menuBtn = document.querySelector('[data-menu]');
    if (menuBtn) menuBtn.onclick = function () { document.querySelector('[data-sidebar]').classList.toggle('is-open'); };

    var data = loadData();
    var cats = (data.categories || []).map(function (c) { return typeof c === 'string' ? c : c.name; });
    var editId = new URLSearchParams(window.location.search).get('id');
    var existing = editId ? (data.products || []).find(function (p) { return String(p.id) === String(editId); }) : null;

    var p = existing || {
      name: '',
      slug: '',
      sku: 'GT-' + Math.floor(100 + Math.random() * 899),
      category: cats[0] || 'Atta Thekua',
      badge: 'UP TO 25% OFF',
      rating: '5.0',
      reviews: 18,
      price: 299,
      mrp: 349,
      stock: 20,
      status: 'Published',
      showOnHome: true,
      image: IMAGE_PRESETS[0].url,
      images: [IMAGE_PRESETS[0].url, IMAGE_PRESETS[6].url, IMAGE_PRESETS[3].url],
      variants: [
        { label: '200g Pouch', price: 269, mrp: 329 },
        { label: '400g Jar', price: 449, mrp: 569 }
      ],
      shortDesc: '',
      desc: 'Hand-pressed in traditional carved sanjhi moulds by Mithila homemakers. Every batch is prepared fresh only after your order arrives, then sealed airtight for a 90-day crisp shelf life.',
      ingredients: 'Whole Wheat Flour (Aata), Pure Cow Desi Ghee, Organic Jaggery (Gur), Grated Coconut (Khopra), Cardamom, Fennel Seeds.',
      shipping: 'Prepared fresh within 24 hours of order. Free standard shipping across India (3–5 business days). Store in an airtight container.',
      metaTitle: '',
      metaKeywords: '',
      metaDesc: ''
    };

    var variants = (p.variants && p.variants.length)
      ? clone(p.variants)
      : [{ label: p.weight || '400g Jar', price: p.price || 299, mrp: p.mrp || p.price || 349 }];
    var gallery = (p.images && p.images.length) ? clone(p.images) : [p.image];
    while (gallery.length < 3) gallery.push('');

    if (existing) titleEl.textContent = 'Edit: ' + existing.name;

    root.innerHTML =
      '<div class="page-head"><div><span class="admin-kicker">' + (existing ? 'EDIT PRODUCT' : 'NEW CATALOGUE ITEM') + '</span><h2>' + (existing ? existing.name : 'Add New Product') + '</h2><p>Configure complete frontend product details, pack variants, gallery photos, homepage placement, and SEO Meta tags.</p></div>' +
      (existing && existing.slug ? '<a class="secondary-btn" style="text-decoration:none" target="_blank" href="../product.html?slug=' + existing.slug + '"><i class="ri-external-link-line"></i> Preview Product Page</a>' : '') +
      '</div>' +
      '<form class="pf-layout" data-pf-form>' +
        '<div class="pf-main">' +
          '<section class="panel pf-card">' +
            '<h3>Basic Product Information</h3>' +
            '<div class="modal-form">' +
              '<label>Product Name *<input name="name" required value="' + (p.name || '') + '" placeholder="e.g. Sooji Coconut Thekua with Desi Ghee" data-pf-name></label>' +
              '<div class="modal-row3">' +
                '<label>URL Slug *<input name="slug" required value="' + (p.slug || '') + '" placeholder="sooji-coconut-thekua" data-pf-slug></label>' +
                '<label>SKU Code<input name="sku" value="' + (p.sku || '') + '" placeholder="GT-SOJ-400"></label>' +
                '<label>Category<select name="category">' + cats.map(function (c) { return '<option' + (p.category === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></label>' +
              '</div>' +
              '<div class="modal-row3">' +
                '<label>Offer Badge<input name="badge" value="' + (p.badge || '') + '" placeholder="e.g. UP TO 25% OFF"></label>' +
                '<label>Rating (1.0 - 5.0)<input name="rating" value="' + (p.rating || '5.0') + '" placeholder="5.0"></label>' +
                '<label>Review Count<input type="number" name="reviews" min="0" value="' + (p.reviews || 18) + '"></label>' +
              '</div>' +
              '<label>Short Tagline (Shown under price)<textarea name="shortDesc" rows="2" placeholder="Crisp golden Mithila thekua slow-fried in pure cow desi ghee...">' + (p.shortDesc || '') + '</textarea></label>' +
            '</div>' +
          '</section>' +

          '<section class="panel pf-card">' +
            '<div class="panel-head" style="margin-bottom:12px"><div><span class="admin-kicker">PACK SIZES &amp; PRICING</span><h3>Variants &amp; Stock</h3></div><button type="button" class="secondary-btn" data-add-var><i class="ri-add-line"></i> Add Pack Variant</button></div>' +
            '<div class="var-list" data-var-list></div>' +
            '<div class="modal-form" style="margin-top:14px">' +
              '<label>Available Stock Quantity *<input type="number" name="stock" min="0" required value="' + (p.stock || 0) + '"></label>' +
            '</div>' +
          '</section>' +

          '<section class="panel pf-card">' +
            '<div class="panel-head" style="margin-bottom:12px"><div><span class="admin-kicker">PRODUCT DETAILS TABS</span><h3>Description, Ingredients &amp; Shipping</h3></div></div>' +
            '<div class="modal-form">' +
              '<label>Description Tab Content<textarea name="desc" rows="3" placeholder="Hand-pressed in traditional carved sanjhi moulds...">' + (p.desc || '') + '</textarea></label>' +
              '<label>Ingredients Tab Content<textarea name="ingredients" rows="2" placeholder="Whole Wheat Flour, Pure Cow Desi Ghee, Organic Jaggery...">' + (p.ingredients || '') + '</textarea></label>' +
              '<label>Shipping &amp; Shelf Life Tab<textarea name="shipping" rows="2" placeholder="Prepared fresh within 24 hours. Free standard shipping...">' + (p.shipping || '') + '</textarea></label>' +
            '</div>' +
          '</section>' +

          '<section class="panel pf-card">' +
            '<div class="panel-head" style="margin-bottom:12px"><div><span class="admin-kicker">SEARCH ENGINE OPTIMIZATION</span><h3>SEO &amp; Meta Tags</h3></div></div>' +
            '<div class="modal-form">' +
              '<label>Meta Title <small class="char-cnt" data-cnt-title>' + String(p.metaTitle || '').length + '/60 chars</small><input name="metaTitle" maxlength="70" value="' + (p.metaTitle || '') + '" placeholder="e.g. Buy Sooji Coconut Thekua Online | Gulgul Thekua" data-pf-mtitle></label>' +
              '<label>Meta Keywords (comma-separated)<input name="metaKeywords" value="' + (p.metaKeywords || '') + '" placeholder="e.g. thekua, desi ghee thekua, bihari snacks, chhath prasad" data-pf-mkeys></label>' +
              '<div class="kw-pills" data-kw-pills></div>' +
              '<label>Meta Description <small class="char-cnt" data-cnt-desc>' + String(p.metaDesc || '').length + '/160 chars</small><textarea name="metaDesc" maxlength="180" rows="2" placeholder="Order authentic Mithila handmade thekua fried in pure A2 cow ghee..." data-pf-mdesc>' + (p.metaDesc || '') + '</textarea></label>' +
              '<div class="seo-preview">' +
                '<span class="admin-kicker" style="margin-bottom:4px;display:block">GOOGLE SEARCH PREVIEW</span>' +
                '<strong data-seo-t>' + (p.metaTitle || p.name || 'Product Title | Gulgul Thekua') + '</strong>' +
                '<small data-seo-u>https://gulgulthekua.com/product/' + (p.slug || 'product-slug') + '</small>' +
                '<p data-seo-d>' + (p.metaDesc || p.shortDesc || 'Authentic handmade Mithila thekua crafted fresh after every order.') + '</p>' +
              '</div>' +
            '</div>' +
          '</section>' +
        '</div>' +

        '<aside class="pf-side">' +
          '<section class="panel pf-card">' +
            '<h3>Publish &amp; Homepage</h3>' +
            '<div class="modal-form">' +
              '<label class="toggle-row">' +
                '<div><b>Show on Homepage</b><small>Display this product inside the Homepage shop section</small></div>' +
                '<input type="checkbox" name="showOnHome"' + (p.showOnHome !== false ? ' checked' : '') + '>' +
              '</label>' +
              '<label>Visibility Status<select name="status">' + ['Published', 'Draft', 'Low stock', 'Out of stock'].map(function (s) { return '<option' + (p.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label>' +
              '<button type="submit" class="primary" style="width:100%"><i class="ri-save-3-line"></i> ' + (existing ? 'Update Product' : 'Publish Product') + '</button>' +
              '<a href="index.html#products" class="secondary-btn" style="justify-content:center;text-decoration:none">Cancel</a>' +
            '</div>' +
          '</section>' +

          '<section class="panel pf-card">' +
            '<h3>Product Gallery (Up to 3)</h3>' +
            '<div class="pf-imgbox"><img src="' + (gallery[0] || p.image) + '" alt="" data-pf-preview></div>' +
            '<label class="pf-dropzone" data-pf-drop>' +
              '<i class="ri-upload-cloud-2-line"></i>' +
              '<b>Upload Product Images</b>' +
              '<small>Click to browse or drag &amp; drop PNG / JPG / WEBP (max 3)</small>' +
              '<input type="file" accept="image/*" multiple data-pf-upload hidden>' +
            '</label>' +
            '<div class="pf-thumbs" data-pf-thumbs></div>' +
            '<div class="modal-form" style="margin-top:12px">' +
              '<label>Or Choose Gallery Preset<select data-pf-preset>' + IMAGE_PRESETS.map(function (img) { return '<option value="' + img.url + '"' + ((gallery[0] || p.image) === img.url ? ' selected' : '') + '>' + img.label + '</option>'; }).join('') + '</select></label>' +
              '<label>Image 1 (Main) *<input name="img1" required value="' + (gallery[0] || p.image) + '" data-pf-imgurl></label>' +
              '<label>Image 2 (Gallery)<input name="img2" value="' + (gallery[1] || '') + '" placeholder="Optional 2nd photo path or upload above" data-pf-img2></label>' +
              '<label>Image 3 (Gallery)<input name="img3" value="' + (gallery[2] || '') + '" placeholder="Optional 3rd photo path or upload above" data-pf-img3></label>' +
            '</div>' +
          '</section>' +
        '</aside>' +
      '</form>';

    var form = root.querySelector('[data-pf-form]');
    var varListEl = form.querySelector('[data-var-list]');
    var nameIn = form.querySelector('[data-pf-name]');
    var slugIn = form.querySelector('[data-pf-slug]');
    var mtIn = form.querySelector('[data-pf-mtitle]');
    var mkIn = form.querySelector('[data-pf-mkeys]');
    var mdIn = form.querySelector('[data-pf-mdesc]');
    var imgUrl = form.querySelector('[data-pf-imgurl]');
    var img2In = form.querySelector('[data-pf-img2]');
    var img3In = form.querySelector('[data-pf-img3]');
    var imgPre = form.querySelector('[data-pf-preview]');
    var imgSel = form.querySelector('[data-pf-preset]');
    var thumbsEl = form.querySelector('[data-pf-thumbs]');
    var dropEl = form.querySelector('[data-pf-drop]');
    var uploadIn = form.querySelector('[data-pf-upload]');

    function slotInputs() { return [imgUrl, img2In, img3In]; }

    function renderThumbs() {
      var slots = slotInputs();
      thumbsEl.innerHTML = slots.map(function (inp, idx) {
        var val = (inp && inp.value || '').trim();
        return '<div class="pf-thumb">' +
          (val ? '<img src="' + val + '" data-thumb-pick="' + idx + '" alt="Slot ' + (idx + 1) + '">' : '<span class="pf-thumb__empty">Slot ' + (idx + 1) + '</span>') +
          '<div class="pf-thumb__bar">' +
            '<label title="Upload to Slot ' + (idx + 1) + '"><i class="ri-upload-2-line"></i><input type="file" accept="image/*" data-slot-file="' + idx + '" hidden></label>' +
            (val ? '<button type="button" data-slot-clear="' + idx + '" title="Remove"><i class="ri-close-line"></i></button>' : '') +
          '</div>' +
        '</div>';
      }).join('');
      if (imgUrl && imgUrl.value) imgPre.src = imgUrl.value;
    }

    function assignFiles(files, startSlot) {
      var slots = slotInputs();
      var list = Array.prototype.slice.call(files || []).slice(0, 3);
      var idx = typeof startSlot === 'number' ? startSlot : 0;
      list.forEach(function (file) {
        if (!file.type || file.type.indexOf('image/') !== 0) return;
        // If no startSlot specified, fill first empty slot or overwrite cyclically
        var targetSlot = idx;
        if (typeof startSlot !== 'number') {
          var emptyIdx = slots.findIndex(function (s) { return !(s && s.value.trim()); });
          targetSlot = emptyIdx >= 0 ? emptyIdx : (idx % 3);
        }
        (function (sIdx) {
          compressImage(file, function (dataUrl) {
            if (slots[sIdx]) slots[sIdx].value = dataUrl;
            imgPre.src = dataUrl;
            renderThumbs();
            toast('Image uploaded to Slot ' + (sIdx + 1));
          });
        }(targetSlot));
        idx++;
      });
    }

    uploadIn.addEventListener('change', function () {
      if (uploadIn.files && uploadIn.files.length) assignFiles(uploadIn.files);
      uploadIn.value = '';
    });

    ['dragenter', 'dragover'].forEach(function (ev) {
      dropEl.addEventListener(ev, function (e) { e.preventDefault(); dropEl.classList.add('is-over'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      dropEl.addEventListener(ev, function (e) { e.preventDefault(); dropEl.classList.remove('is-over'); });
    });
    dropEl.addEventListener('drop', function (e) {
      if (e.dataTransfer && e.dataTransfer.files) assignFiles(e.dataTransfer.files);
    });

    thumbsEl.addEventListener('change', function (e) {
      var sf = e.target.closest('[data-slot-file]');
      if (sf && sf.files && sf.files[0]) assignFiles([sf.files[0]], Number(sf.dataset.slotFile));
    });
    thumbsEl.addEventListener('click', function (e) {
      var pick = e.target.closest('[data-thumb-pick]');
      if (pick) { imgPre.src = pick.getAttribute('src'); return; }
      var clr = e.target.closest('[data-slot-clear]');
      if (clr) {
        var s = slotInputs()[Number(clr.dataset.slotClear)];
        if (s) s.value = '';
        renderThumbs();
      }
    });

    imgSel.addEventListener('change', function () { imgUrl.value = imgSel.value; renderThumbs(); });
    [imgUrl, img2In, img3In].forEach(function (el) { el.addEventListener('input', renderThumbs); });

    renderThumbs();

    function renderVariants() {
      varListEl.innerHTML = variants.map(function (v, idx) {
        return '<div class="var-row">' +
          '<input type="text" placeholder="Pack Size (e.g. 400g Jar)" value="' + v.label + '" data-v-lbl="' + idx + '" required>' +
          '<input type="number" placeholder="Price ₹" value="' + v.price + '" min="1" data-v-price="' + idx + '" required>' +
          '<input type="number" placeholder="MRP ₹" value="' + v.mrp + '" min="1" data-v-mrp="' + idx + '" required>' +
          (variants.length > 1 ? '<button type="button" class="icon-btn danger-button" data-v-del="' + idx + '" title="Remove Variant"><i class="ri-delete-bin-line"></i></button>' : '<span></span>') +
        '</div>';
      }).join('');
    }

    varListEl.addEventListener('input', function (e) {
      if (e.target.hasAttribute('data-v-lbl')) variants[Number(e.target.dataset.vLbl)].label = e.target.value;
      if (e.target.hasAttribute('data-v-price')) variants[Number(e.target.dataset.vPrice)].price = Number(e.target.value || 0);
      if (e.target.hasAttribute('data-v-mrp')) variants[Number(e.target.dataset.vMrp)].mrp = Number(e.target.value || 0);
    });
    varListEl.addEventListener('click', function (e) {
      var d = e.target.closest('[data-v-del]');
      if (d && variants.length > 1) { variants.splice(Number(d.dataset.vDel), 1); renderVariants(); }
    });
    form.querySelector('[data-add-var]').addEventListener('click', function () {
      variants.push({ label: '800g Pack', price: 599, mrp: 749 });
      renderVariants();
    });

    function renderKeywords() {
      var list = String(mkIn.value || '').split(',').map(function (k) { return k.trim(); }).filter(Boolean);
      form.querySelector('[data-kw-pills]').innerHTML = list.map(function (k) { return '<span class="kw-pill">' + k + '</span>'; }).join('');
    }

    function updateSeo() {
      form.querySelector('[data-cnt-title]').textContent = mtIn.value.length + '/60 chars';
      form.querySelector('[data-cnt-desc]').textContent = mdIn.value.length + '/160 chars';
      form.querySelector('[data-seo-t]').textContent = mtIn.value || nameIn.value || 'Product Title | Gulgul Thekua';
      form.querySelector('[data-seo-u]').textContent = 'https://gulgulthekua.com/product/' + (slugIn.value || 'product-slug');
      form.querySelector('[data-seo-d]').textContent = mdIn.value || form.querySelector('[name="shortDesc"]').value || 'Authentic handmade Mithila thekua crafted fresh after every order.';
    }

    nameIn.addEventListener('input', function () {
      if (!existing || !slugIn.dataset.touched) slugIn.value = slugify(nameIn.value);
      updateSeo();
    });
    slugIn.addEventListener('input', function () { slugIn.dataset.touched = '1'; updateSeo(); });
    mtIn.addEventListener('input', updateSeo);
    mdIn.addEventListener('input', updateSeo);
    mkIn.addEventListener('input', renderKeywords);

    renderVariants();
    renderKeywords();
    updateSeo();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new FormData(form);
      var imgs = [fd.get('img1'), fd.get('img2'), fd.get('img3')].map(function (u) { return String(u || '').trim(); }).filter(Boolean);
      var firstVar = variants[0] || { label: '400g Jar', price: 299, mrp: 349 };
      var item = {
        id: existing ? existing.id : Date.now(),
        name: String(fd.get('name') || '').trim(),
        slug: String(fd.get('slug') || slugify(fd.get('name'))).trim(),
        sku: String(fd.get('sku') || '').trim(),
        category: String(fd.get('category')),
        badge: String(fd.get('badge') || '').trim() || 'FRESH',
        rating: String(fd.get('rating') || '5.0').trim(),
        reviews: Number(fd.get('reviews') || 18),
        price: Number(firstVar.price || 299),
        mrp: Number(firstVar.mrp || firstVar.price || 349),
        weight: firstVar.label,
        variants: clone(variants),
        stock: Number(fd.get('stock') || 0),
        status: String(fd.get('status') || 'Published'),
        showOnHome: !!fd.get('showOnHome'),
        image: imgs[0] || IMAGE_PRESETS[0].url,
        images: imgs.length ? imgs : [IMAGE_PRESETS[0].url],
        shortDesc: String(fd.get('shortDesc') || '').trim(),
        desc: String(fd.get('desc') || '').trim(),
        ingredients: String(fd.get('ingredients') || '').trim(),
        shipping: String(fd.get('shipping') || '').trim(),
        metaTitle: String(fd.get('metaTitle') || '').trim(),
        metaKeywords: String(fd.get('metaKeywords') || '').trim(),
        metaDesc: String(fd.get('metaDesc') || '').trim()
      };

      if (existing) {
        data.products = data.products.map(function (x) { return String(x.id) === String(existing.id) ? item : x; });
      } else {
        data.products.unshift(item);
      }
      localStorage.setItem(KEY, JSON.stringify(data));
      toast(existing ? 'Product updated!' : 'New product published!');
      setTimeout(function () { window.location.href = 'index.html#products'; }, 450);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
