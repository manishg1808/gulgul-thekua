(function () {
  'use strict';

  var KEY = 'gulgul_admin_data_v1';
  var STORE_ORDERS_KEY = 'gulgul_orders_v1';
  var STORE_USERS_KEY = 'gulgul_users_v1';
  var STORE_ACTIVE_USER_KEY = 'gulgul_user_v1';
  var STORE_ADDR_KEY = 'gulgul_addr_v1';
  var STORE_CART_KEY = 'gulgul_cart_v1';
  var STORE_WISH_KEY = 'gulgul_wish_v1';

  var ORDER_STATUSES = ['Pending', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
  var BATCH_STAGES = ['Prep & Dough', 'Frying in A2 Ghee', 'Cooling & Sealing', 'Quality Check', 'Ready to Dispatch'];
  var CAT_ICONS = ['ri-plant-line', 'ri-sun-line', 'ri-archive-2-line', 'ri-gift-line', 'ri-award-line', 'ri-luggage-cart-line', 'ri-store-2-line'];
  var CAT_IMG_DEFAULT = '../assest/Gur Thekua Images/Gur Thekua Images/Gur Thekua - 400GM - Jar/01.png';
  var CAT_IMG_PRESETS = [
    { label: 'Gur Thekua Jar', url: '../assest/Gur Thekua Images/Gur Thekua Images/Gur Thekua - 400GM - Jar/01.png' },
    { label: 'Gur Thekua Pouch', url: '../assest/Gur Thekua Images/Gur Thekua Images/Gur Thekua - 200GM - Pouch/01.png' },
    { label: 'Crunchy Desi Ghee Jar', url: '../assest/Crunchy Thekua Images/Crunchy Thekua Images/Crunchy Thekua Jar  - 400GM/01.png' },
    { label: 'Combo 800g Pack', url: '../assest/Combos Pack/Combos Pack/JAR 800GM.png' },
    { label: 'Combo 400g Pack', url: '../assest/Combos Pack/Combos Pack/JAR 400GM.png' },
    { label: 'Travel Duo Pouch', url: '../assest/Combos Pack/Combos Pack/POUCH 200GM.png' }
  ];
  var HOME_SECTIONS = [
    { key: 'hero', label: 'Hero Banner', desc: 'Top hero showcase with water ripple motion' },
    { key: 'categories', label: 'Shop By Category Grid', desc: 'Interactive category cards grid under Hero' },
    { key: 'story', label: 'How Our Thekua Is Made', desc: 'Sticky 3D brass dabba & story section' },
    { key: 'trending', label: 'Curated Collections', desc: 'Trending categories showcase grid' },
    { key: 'shop', label: 'Most Selling Products', desc: '8-card horizontal sticky product shop' },
    { key: 'about', label: 'About Gulgul Thekua', desc: 'Brand story & Mithila heritage section' },
    { key: 'handpick', label: 'Owner’s Handpick Items', desc: 'Editorial dark spotlight + 6-card Bento grid' },
    { key: 'madhubani', label: 'Madhubani Art Showcase', desc: 'Parallax folk-art heritage banner' },
    { key: 'leadership', label: 'Our Leadership Team', desc: 'Founder & Co-Founder interactive carousel' },
    { key: 'cta', label: 'Compact Order CTA', desc: 'Order Fresh Batch / Bulk Gifting banner' },
    { key: 'footer', label: 'Footer & Contact', desc: 'Site footer, links, FSSAI & contact info' }
  ];

  var content = document.querySelector('[data-content]');
  var title = document.querySelector('[data-page-title]');
  var modalWrap = document.querySelector('[data-modal-wrap]');
  var notifyPop = document.querySelector('[data-notify-pop]');

  var activeView = 'dashboard';
  var viewModes = { products: 'grid', categories: 'grid' };
  var filters = { prodSearch: '', prodCat: '', prodHome: '', orderSearch: '', orderStatus: '', catSearch: '', custSearch: '' };
  var pager = {
    products: { page: 1, perPage: 6 },
    orders: { page: 1, perPage: 5 },
    categories: { page: 1, perPage: 4 },
    customers: { page: 1, perPage: 5 },
    batches: { page: 1, perPage: 4 },
    reviews: { page: 1, perPage: 4 }
  };

  var data = load();

  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function safeParse(k, fb) { try { var r = JSON.parse(localStorage.getItem(k)); return r || fb; } catch (_) { return fb; } }
  function slugify(s) { return String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

  function normalizeCategories(cats) {
    return (cats || []).map(function (c, i) {
      if (typeof c === 'string') {
        return { id: i + 1, name: c, slug: slugify(c), icon: CAT_ICONS[i % CAT_ICONS.length], image: CAT_IMG_PRESETS[i % CAT_IMG_PRESETS.length].url, desc: '', status: 'Active', showOnHome: true, metaTitle: c + ' | Gulgul Thekua', metaKeywords: c.toLowerCase() + ', thekua' };
      }
      return Object.assign({ id: c.id || (i + 1), icon: 'ri-price-tag-3-line', image: CAT_IMG_PRESETS[i % CAT_IMG_PRESETS.length].url, desc: '', status: 'Active', showOnHome: true, slug: slugify(c.name) }, c);
    });
  }

  function compressCatImage(file, cb) {
    var reader = new FileReader();
    reader.onload = function (ev) {
      var img = new Image();
      img.onload = function () {
        var max = 560, w = img.width, h = img.height;
        if (w > max || h > max) {
          if (w >= h) { h = Math.round((h * max) / w); w = max; }
          else { w = Math.round((w * max) / h); h = max; }
        }
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        cb(c.toDataURL(file.type === 'image/png' ? 'image/webp' : 'image/jpeg', 0.84));
      };
      img.onerror = function () { cb(ev.target.result); };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function load() {
    var base = clone(window.GulgulAdmin);
    var saved = safeParse(KEY, null);
    var merged = (saved && Array.isArray(saved.products)) ? Object.assign(base, saved) : base;
    merged.categories = normalizeCategories(merged.categories);
    return merged;
  }

  function save() {
    localStorage.setItem(KEY, JSON.stringify(data));
    syncBadges();
  }

  function catNames() { return data.categories.map(function (c) { return c.name; }); }
  function money(n) { return '₹' + Number(n || 0).toLocaleString('en-IN'); }

  function toast(msg) {
    var el = document.querySelector('[data-toast]');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('is-visible'); }, 2400);
  }

  function statusBadge(s) {
    var cls = String(s || 'Pending').toLowerCase().replace(/\s+/g, '-');
    return '<span class="status status--' + cls + '">' + s + '</span>';
  }

  function paginate(list, key) {
    var st = pager[key] || { page: 1, perPage: 6 };
    var total = list.length;
    var pages = Math.max(1, Math.ceil(total / st.perPage));
    if (st.page > pages) st.page = pages;
    if (st.page < 1) st.page = 1;
    var start = (st.page - 1) * st.perPage;
    var slice = list.slice(start, start + st.perPage);
    return { items: slice, total: total, page: st.page, pages: pages, perPage: st.perPage, start: total ? start + 1 : 0, end: Math.min(total, start + slice.length) };
  }

  function pagerHtml(key, pg) {
    var nums = '';
    for (var i = 1; i <= pg.pages; i++) {
      nums += '<button type="button" class="pager__num' + (i === pg.page ? ' is-active' : '') + '" data-pg-go="' + key + ':' + i + '">' + i + '</button>';
    }
    return '<div class="pager">' +
      '<div class="pager__info">Showing <b>' + pg.start + '&ndash;' + pg.end + '</b> of <b>' + pg.total + '</b></div>' +
      '<div class="pager__ctrls">' +
        '<select class="pager__size" data-pg-size="' + key + '" aria-label="Items per page">' +
          [4, 6, 8, 12].map(function (n) { return '<option value="' + n + '"' + (pg.perPage === n ? ' selected' : '') + '>' + n + ' / page</option>'; }).join('') +
        '</select>' +
        '<button type="button" class="pager__btn" data-pg-go="' + key + ':' + (pg.page - 1) + '"' + (pg.page <= 1 ? ' disabled' : '') + '>&larr; Prev</button>' +
        nums +
        '<button type="button" class="pager__btn" data-pg-go="' + key + ':' + (pg.page + 1) + '"' + (pg.page >= pg.pages ? ' disabled' : '') + '>Next &rarr;</button>' +
      '</div>' +
    '</div>';
  }

  function viewSwitchHtml(key) {
    var mode = viewModes[key] || 'grid';
    return '<div class="view-toggle" role="group" aria-label="Layout toggle">' +
      '<button type="button" class="' + (mode === 'grid' ? 'is-active' : '') + '" data-layout="' + key + ':grid" title="Grid View"><i class="ri-grid-fill"></i><span>Grid</span></button>' +
      '<button type="button" class="' + (mode === 'list' ? 'is-active' : '') + '" data-layout="' + key + ':list" title="List View"><i class="ri-list-check-2"></i><span>List</span></button>' +
    '</div>';
  }

  function allOrders() {
    var live = safeParse(STORE_ORDERS_KEY, []);
    var mappedLive = live.map(function (o) {
      return { id: o.id, customer: o.customer || 'Storefront Customer', items: o.items || 'Fresh Thekua Order', total: Number(o.total || 0), status: o.status || 'Pending', payment: o.payment || 'Online', date: o.date || 'Today', isLive: true };
    });
    var ids = {}, merged = [];
    mappedLive.concat(data.orders || []).forEach(function (o) { if (!ids[o.id]) { ids[o.id] = true; merged.push(o); } });
    return merged;
  }

  function allCustomers() {
    var reg = safeParse(STORE_USERS_KEY, []);
    var active = safeParse(STORE_ACTIVE_USER_KEY, null);
    var addr = safeParse(STORE_ADDR_KEY, null);
    var liveOrders = safeParse(STORE_ORDERS_KEY, []);
    var liveCart = safeParse(STORE_CART_KEY, []);
    var liveWish = safeParse(STORE_WISH_KEY, []);
    var merged = (data.customers || []).slice();

    function matchActive(u) {
      if (!active) return false;
      return (active.email && u.email && active.email.toLowerCase() === u.email.toLowerCase()) ||
             (active.phone && u.phone && active.phone === u.phone) ||
             (active.name && u.name && active.name === u.name);
    }

    function statsFor(u) {
      var list = liveOrders.filter(function (o) {
        return (u.email && o.email && o.email.toLowerCase() === u.email.toLowerCase()) ||
               (u.phone && o.phone && o.phone === u.phone) ||
               (u.name && o.customer && o.customer.toLowerCase() === u.name.toLowerCase());
      });
      return {
        list: list,
        count: list.length,
        spent: list.reduce(function (s, o) { return s + Number(o.total || 0); }, 0)
      };
    }

    reg.forEach(function (u) {
      var st = statsFor(u);
      var isOn = matchActive(u);
      var addrStr = u.address || (isOn && addr ? [addr.house, addr.area, addr.city, addr.state, addr.pincode].filter(Boolean).join(', ') : '');
      var idx = merged.findIndex(function (c) { return u.email && c.email && c.email.toLowerCase() === u.email.toLowerCase(); });
      var rec = {
        name: u.name || 'Customer',
        email: u.email || u.contact || '',
        phone: u.phone || '—',
        orders: st.count,
        spent: st.spent,
        address: addrStr,
        lastLogin: u.lastLogin || '',
        isRegistered: true,
        isOnline: isOn,
        liveCart: isOn ? liveCart : [],
        liveWish: isOn ? liveWish : [],
        liveOrders: st.list
      };
      if (idx >= 0) merged[idx] = Object.assign(merged[idx], rec);
      else merged.unshift(rec);
    });

    if (active && !merged.some(function (c) { return c.isOnline; })) {
      var stA = statsFor(active);
      merged.unshift({
        name: active.name || 'Logged-in User',
        email: active.email || active.contact || '',
        phone: active.phone || (addr && addr.phone) || '—',
        orders: stA.count,
        spent: stA.spent,
        address: addr ? [addr.house, addr.area, addr.city, addr.state, addr.pincode].filter(Boolean).join(', ') : '',
        lastLogin: active.lastLogin || 'Active now',
        isRegistered: true,
        isOnline: true,
        liveCart: liveCart,
        liveWish: liveWish,
        liveOrders: stA.list
      });
    }
    return merged;
  }

  function syncBadges() {
    var low = data.products.filter(function (p) { return p.stock < 10; }).length;
    var pending = allOrders().filter(function (o) { return o.status === 'Pending' || o.status === 'Processing'; }).length;
    var pendRev = (data.reviews || []).filter(function (r) { return r.status === 'Pending'; }).length;
    var lowEl = document.querySelector('[data-badge-low]');
    var ordEl = document.querySelector('[data-badge-orders]');
    var revEl = document.querySelector('[data-badge-reviews]');
    var nEl = document.querySelector('[data-notify-count]');
    if (lowEl) { lowEl.textContent = String(low); lowEl.hidden = low === 0; }
    if (ordEl) { ordEl.textContent = String(pending); ordEl.hidden = pending === 0; }
    if (revEl) { revEl.textContent = String(pendRev); revEl.hidden = pendRev === 0; }
    if (nEl) { nEl.textContent = String(low + pending + pendRev); nEl.hidden = (low + pending + pendRev) === 0; }
  }

  function openModal(html) {
    modalWrap.innerHTML = '<div class="admin-modal" role="dialog" aria-modal="true">' + html + '</div>';
    modalWrap.hidden = false;
  }
  function closeModal() { modalWrap.hidden = true; modalWrap.innerHTML = ''; }

  function dashboard() {
    title.textContent = 'Good morning, team.';
    var orders = allOrders();
    var rev = orders.reduce(function (s, o) { return o.status !== 'Cancelled' ? s + Number(o.total || 0) : s; }, 0);
    var pending = orders.filter(function (o) { return o.status === 'Pending' || o.status === 'Processing'; }).length;
    var lowList = data.products.filter(function (p) { return p.stock < 10; });
    var onlineCust = allCustomers().find(function (c) { return c.isOnline; });

    return '<section class="welcome"><div><span class="admin-kicker">STORE OVERVIEW</span><h2>Fresh batches, <em>beautifully managed.</em></h2><p>Manage inventory, SEO catalogue, live orders, and categories from one place.</p></div><div class="quick-actions"><button class="secondary-btn" data-action="export-orders"><i class="ri-download-2-line"></i> Export Orders</button><button class="secondary-btn" data-view-link="batches"><i class="ri-fire-line"></i> Batches</button><a class="primary" style="text-decoration:none;display:inline-flex;align-items:center;gap:6px" href="product-form.html"><i class="ri-add-line"></i> Add product</a></div></section>' +
      (onlineCust ? '<div class="live-user-banner"><div><span class="live-tag">ONLINE ON STOREFRONT</span> <b>' + onlineCust.name + '</b> (' + (onlineCust.email || onlineCust.phone) + ') &bull; Cart: <b>' + onlineCust.liveCart.length + '</b> &bull; Wishlist: <b>' + onlineCust.liveWish.length + '</b></div><button type="button" class="mini-btn" data-view-link="customers">View User Data &rarr;</button></div>' : '') +
      '<div class="kpis">' +
        '<article><span>Total order revenue</span><strong>' + money(rev) + '</strong><small class="up">' + orders.length + ' total orders tracked</small></article>' +
        '<article><span>Orders to fulfil</span><strong>' + pending + '</strong><small>Pending &amp; processing batches</small></article>' +
        '<article><span>Active products</span><strong>' + data.products.length + '</strong><small class="' + (lowList.length ? 'danger-copy' : 'up') + '">' + lowList.length + ' low-stock alerts</small></article>' +
        '<article><span>Categories</span><strong>' + data.categories.length + '</strong><small class="up">SEO &amp; storefront active</small></article>' +
      '</div>' +
      '<div class="dashboard-grid">' +
        '<section class="panel"><div class="panel-head"><div><span class="admin-kicker">LATEST ACTIVITY</span><h3>Recent orders</h3></div><button class="text-button" data-view-link="orders">Manage all →</button></div>' + orderTable(orders.slice(0, 5)) + '</section>' +
        '<section class="panel"><div class="panel-head"><div><span class="admin-kicker">INVENTORY</span><h3>Stock watch</h3></div><button class="text-button" data-view-link="products">Catalogue →</button></div>' +
          '<div class="stock-list">' +
            data.products.slice().sort(function (a, b) { return a.stock - b.stock; }).slice(0, 5).map(function (p) {
              return '<div class="stock-row"><div><span>' + p.name + '</span><small>' + p.category + '</small></div><div class="stock-row__r"><b class="' + (p.stock < 10 ? 'danger' : '') + '">' + p.stock + ' left</b><button class="mini-btn" data-restock="' + p.id + '">+10</button></div></div>';
            }).join('') +
          '</div>' +
        '</section>' +
      '</div>';
  }

  function orderTable(list) {
    if (!list.length) return '<p class="empty-note">No orders match the current filter.</p>';
    return '<div class="table-wrap"><table><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
      list.map(function (o) {
        return '<tr>' +
          '<td><b>' + o.id + (o.isLive ? ' <span class="live-tag">LIVE</span>' : '') + '</b><small>' + o.date + ' &bull; ' + (o.payment || 'Online') + '</small></td>' +
          '<td>' + o.customer + '</td>' +
          '<td class="wrap-cell">' + o.items + '</td>' +
          '<td><b>' + money(o.total) + '</b></td>' +
          '<td><select class="status-select" data-order-status="' + o.id + '">' + ORDER_STATUSES.map(function (st) { return '<option value="' + st + '"' + (o.status === st ? ' selected' : '') + '>' + st + '</option>'; }).join('') + '</select></td>' +
          '<td><button class="mini-btn" data-view-order="' + o.id + '"><i class="ri-eye-line"></i> Invoice</button></td>' +
        '</tr>';
      }).join('') + '</tbody></table></div>';
  }

  function productsView() {
    title.textContent = 'Products';
    var filtered = data.products.filter(function (p) {
      var mq = !filters.prodSearch || (p.name + ' ' + (p.sku || '') + ' ' + (p.metaKeywords || '')).toLowerCase().indexOf(filters.prodSearch) >= 0;
      var mc = !filters.prodCat || p.category === filters.prodCat;
      var mh = !filters.prodHome || (filters.prodHome === 'home' ? p.showOnHome !== false : p.showOnHome === false);
      return mq && mc && mh;
    });
    var pg = paginate(filtered, 'products');
    var mode = viewModes.products || 'grid';

    var bodyHtml = !pg.items.length
      ? '<section class="panel"><p class="empty-note">No products matched your search.</p></section>'
      : (mode === 'grid'
        ? '<div class="product-grid">' + pg.items.map(function (p) {
            var st = p.stock <= 0 ? 'Out of stock' : (p.stock < 10 ? 'Low stock' : (p.status || 'Published'));
            var onHome = p.showOnHome !== false;
            return '<article class="product-card">' +
              '<img src="' + p.image + '" alt="">' +
              '<div><div class="card-top"><span class="admin-kicker">' + p.category + '</span><div class="pill-group">' +
                '<button type="button" class="home-pill ' + (onHome ? 'is-on' : 'is-off') + '" data-toggle-home="' + p.id + '" title="Toggle Homepage visibility"><i class="' + (onHome ? 'ri-home-heart-fill' : 'ri-eye-off-line') + '"></i> ' + (onHome ? 'Home ✓' : 'Hidden') + '</button>' +
                (p.metaTitle ? '<span class="seo-pill" title="SEO Meta configured">SEO ✓</span>' : '') +
              '</div></div>' +
              '<h3>' + p.name + '</h3>' +
              '<strong>' + money(p.price) + (p.mrp && p.mrp > p.price ? ' <del class="mrp-del">' + money(p.mrp) + '</del>' : '') + '</strong>' +
              '<p>' + statusBadge(st) + ' <span class="stock-copy">' + p.stock + ' in stock &bull; ' + ((p.variants || []).length || 1) + ' packs</span></p>' +
              '<div class="card-actions">' +
                '<button class="icon-btn" data-restock="' + p.id + '" title="Add +10 Stock"><i class="ri-add-box-line"></i> +10</button>' +
                '<a class="icon-btn" href="product-form.html?id=' + p.id + '" title="Edit Product"><i class="ri-pencil-line"></i> Edit</a>' +
                '<button class="icon-btn" data-dup-prod="' + p.id + '" title="Duplicate"><i class="ri-file-copy-line"></i></button>' +
                '<button class="icon-btn danger-button" data-delete="' + p.id + '" title="Delete"><i class="ri-delete-bin-line"></i></button>' +
              '</div></div></article>';
          }).join('') + '</div>'
        : '<section class="panel"><div class="table-wrap"><table><thead><tr><th>Product</th><th>SKU / Variants</th><th>Category</th><th>Price</th><th>Stock</th><th>Homepage</th><th>SEO</th><th>Actions</th></tr></thead><tbody>' +
          pg.items.map(function (p) {
            var st = p.stock <= 0 ? 'Out of stock' : (p.stock < 10 ? 'Low stock' : (p.status || 'Published'));
            var onHome = p.showOnHome !== false;
            return '<tr>' +
              '<td><div class="tbl-prod"><img src="' + p.image + '" alt=""><div><b>' + p.name + '</b><small>' + statusBadge(st) + '</small></div></div></td>' +
              '<td><b>' + (p.sku || 'GT-001') + '</b><small>' + ((p.variants || []).length || 1) + ' pack option(s)</small></td>' +
              '<td>' + p.category + '</td>' +
              '<td><b>' + money(p.price) + '</b></td>' +
              '<td><b>' + p.stock + '</b> <button class="mini-btn" data-restock="' + p.id + '">+10</button></td>' +
              '<td><button type="button" class="home-pill ' + (onHome ? 'is-on' : 'is-off') + '" data-toggle-home="' + p.id + '"><i class="' + (onHome ? 'ri-home-heart-fill' : 'ri-eye-off-line') + '"></i> ' + (onHome ? 'Shown' : 'Hidden') + '</button></td>' +
              '<td>' + (p.metaTitle ? '<span class="seo-pill">Ready ✓</span>' : '<small>Pending</small>') + '</td>' +
              '<td><div class="card-actions" style="margin:0"><a class="icon-btn" href="product-form.html?id=' + p.id + '" title="Edit"><i class="ri-pencil-line"></i> Edit</a><button class="icon-btn" data-dup-prod="' + p.id + '" title="Duplicate"><i class="ri-file-copy-line"></i></button><button class="icon-btn danger-button" data-delete="' + p.id + '" title="Delete"><i class="ri-delete-bin-line"></i></button></div></td>' +
            '</tr>';
          }).join('') + '</tbody></table></div></section>');

    return '<div class="page-head"><div><span class="admin-kicker">CATALOGUE</span><h2>Products (' + data.products.length + ')</h2><p>Toggle which products appear on Homepage, configure variants/SEO Meta, or open the full Product Editor.</p></div><a class="primary" style="text-decoration:none;display:inline-flex;align-items:center;gap:6px" href="product-form.html"><i class="ri-add-line"></i> Add product</a></div>' +
      '<div class="toolbar toolbar--spread">' +
        '<div class="toolbar__left"><input type="search" placeholder="Search name, SKU, meta keyword..." value="' + filters.prodSearch + '" data-product-search><select data-category-filter><option value="">All categories</option>' + catNames().map(function (c) { return '<option' + (filters.prodCat === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select><select data-home-filter><option value="">All placements</option><option value="home"' + (filters.prodHome === 'home' ? ' selected' : '') + '>Shown on Homepage</option><option value="hidden"' + (filters.prodHome === 'hidden' ? ' selected' : '') + '>Hidden from Homepage</option></select></div>' +
        viewSwitchHtml('products') +
      '</div>' +
      bodyHtml +
      pagerHtml('products', pg);
  }

  function categoriesView() {
    title.textContent = 'Categories';
    var filtered = data.categories.filter(function (c) {
      return !filters.catSearch || (c.name + ' ' + (c.slug || '') + ' ' + (c.metaKeywords || '')).toLowerCase().indexOf(filters.catSearch) >= 0;
    });
    var pg = paginate(filtered, 'categories');
    var mode = viewModes.categories || 'grid';

    var bodyHtml = !pg.items.length
      ? '<section class="panel"><p class="empty-note">No categories matched.</p></section>'
      : (mode === 'grid'
        ? '<div class="cat-grid">' + pg.items.map(function (c) {
            var count = data.products.filter(function (p) { return p.category === c.name; }).length;
            var onHome = c.showOnHome !== false;
            return '<article class="cat-card">' +
              '<div class="cat-card__top">' +
                '<div class="cat-card__media">' +
                  '<img class="cat-card__thumb" src="' + (c.image || CAT_IMG_DEFAULT) + '" alt="' + c.name + '">' +
                  '<span class="cat-ico"><i class="' + (c.icon || 'ri-price-tag-3-line') + '"></i></span>' +
                '</div>' +
                '<div class="pill-group">' +
                  '<button type="button" class="home-pill ' + (onHome ? 'is-on' : 'is-off') + '" data-toggle-cathome="' + c.id + '" title="Toggle Homepage"><i class="' + (onHome ? 'ri-home-heart-fill' : 'ri-eye-off-line') + '"></i> ' + (onHome ? 'Home ✓' : 'Hidden') + '</button>' +
                  statusBadge(c.status === 'Active' ? 'Published' : 'Draft').replace('Published', c.status).replace('Draft', c.status) +
                '</div>' +
              '</div>' +
              '<h3>' + c.name + '</h3>' +
              '<p class="cat-slug">/' + c.slug + ' &bull; <b>' + count + ' products</b></p>' +
              (c.desc ? '<p class="cat-meta">' + c.desc + '</p>' : '') +
              '<p class="cat-meta"><b>Meta:</b> ' + (c.metaKeywords || 'Not set') + '</p>' +
              '<div class="card-actions"><button class="icon-btn" data-edit-cat="' + c.id + '"><i class="ri-pencil-line"></i> Edit</button><button class="icon-btn danger-button" data-del-cat="' + c.id + '"><i class="ri-delete-bin-line"></i> Delete</button></div>' +
            '</article>';
          }).join('') + '</div>'
        : '<section class="panel"><div class="table-wrap"><table><thead><tr><th>Category</th><th>Slug</th><th>Products</th><th>Homepage</th><th>Meta Title &amp; Keywords</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
          pg.items.map(function (c) {
            var count = data.products.filter(function (p) { return p.category === c.name; }).length;
            var onHome = c.showOnHome !== false;
            return '<tr>' +
              '<td><div class="tbl-cat"><img src="' + (c.image || CAT_IMG_DEFAULT) + '" alt=""><b>' + c.name + '</b></div></td>' +
              '<td><code>/' + c.slug + '</code></td>' +
              '<td><b>' + count + '</b> items</td>' +
              '<td><button type="button" class="home-pill ' + (onHome ? 'is-on' : 'is-off') + '" data-toggle-cathome="' + c.id + '"><i class="' + (onHome ? 'ri-home-heart-fill' : 'ri-eye-off-line') + '"></i> ' + (onHome ? 'Shown' : 'Hidden') + '</button></td>' +
              '<td class="wrap-cell"><b>' + (c.metaTitle || c.name) + '</b><small>' + (c.metaKeywords || '—') + '</small></td>' +
              '<td>' + statusBadge(c.status === 'Active' ? 'Published' : 'Draft').replace('Published', c.status).replace('Draft', c.status) + '</td>' +
              '<td><div class="card-actions" style="margin:0"><button class="icon-btn" data-edit-cat="' + c.id + '" title="Edit Category"><i class="ri-pencil-line"></i> Edit</button><button class="icon-btn danger-button" data-del-cat="' + c.id + '" title="Delete Category"><i class="ri-delete-bin-line"></i></button></div></td>' +
            '</tr>';
          }).join('') + '</tbody></table></div></section>');

    return '<div class="page-head"><div><span class="admin-kicker">CATALOGUE STRUCTURE</span><h2>Categories (' + data.categories.length + ')</h2><p>Upload category images, edit SEO metadata, and switch between Grid &amp; List views.</p></div><button class="primary" data-action="add-category"><i class="ri-add-line"></i> Add category</button></div>' +
      '<div class="toolbar toolbar--spread">' +
        '<div class="toolbar__left"><input type="search" placeholder="Search categories or keywords..." value="' + filters.catSearch + '" data-cat-search></div>' +
        viewSwitchHtml('categories') +
      '</div>' +
      bodyHtml +
      pagerHtml('categories', pg);
  }

  function ordersView() {
    title.textContent = 'Orders';
    var filtered = allOrders().filter(function (o) {
      var ms = !filters.orderStatus || o.status === filters.orderStatus;
      var mq = !filters.orderSearch || (o.id + ' ' + o.customer + ' ' + o.items).toLowerCase().indexOf(filters.orderSearch) >= 0;
      return ms && mq;
    });
    var pg = paginate(filtered, 'orders');
    return '<div class="page-head"><div><span class="admin-kicker">FULFILMENT</span><h2>Orders (' + filtered.length + ')</h2><p>Update batch status live, print GST invoices, or export CSV.</p></div><div class="quick-actions"><button class="secondary-btn" data-action="export-orders"><i class="ri-download-2-line"></i> Export CSV</button><button class="primary" data-action="add-order">+ Manual order</button></div></div>' +
      '<div class="toolbar"><input type="search" placeholder="Search order ID, customer, or item..." value="' + filters.orderSearch + '" data-order-search><select data-order-filter><option value="">All statuses</option>' + ORDER_STATUSES.map(function (s) { return '<option' + (filters.orderStatus === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>' +
      '<section class="panel">' + orderTable(pg.items) + '</section>' +
      pagerHtml('orders', pg);
  }

  function batchesView() {
    title.textContent = 'Kitchen Batches';
    var pg = paginate(data.batches || [], 'batches');
    return '<div class="page-head"><div><span class="admin-kicker">PRODUCTION FLOOR</span><h2>Fresh Kitchen Batches</h2><p>Track daily handmade roasting, cooling, and dispatch readiness.</p></div><button class="primary" data-action="add-batch">+ Schedule batch</button></div>' +
      '<div class="batch-grid">' +
      pg.items.map(function (b) {
        var idx = data.batches.indexOf(b);
        return '<article class="batch-card">' +
          '<div><span class="admin-kicker">' + b.id + ' &bull; ' + b.eta + '</span><h3>' + b.item + '</h3><p>Output: <b>' + b.qty + '</b> &bull; Lead: ' + b.chef + '</p></div>' +
          '<div class="card-actions" style="margin:0;align-items:center">' + statusBadge(b.stage === 'Ready to Dispatch' ? 'Published' : 'Processing').replace('Published', b.stage).replace('Processing', b.stage) +
          (b.stage !== 'Ready to Dispatch' ? '<button class="icon-btn" data-advance-batch="' + idx + '">Next Stage &rarr;</button>' : '') +
          '<button class="icon-btn danger-button" data-del-batch="' + idx + '"><i class="ri-delete-bin-line"></i></button></div>' +
        '</article>';
      }).join('') + '</div>' +
      pagerHtml('batches', pg);
  }

  function reviewsView() {
    title.textContent = 'Customer Reviews';
    var pg = paginate(data.reviews || [], 'reviews');
    return '<div class="page-head"><div><span class="admin-kicker">TRUST &amp; FEEDBACK</span><h2>Reviews Moderation (' + (data.reviews || []).length + ')</h2><p>Approve customer reviews and post official kitchen replies.</p></div></div>' +
      '<div class="review-list">' +
      pg.items.map(function (r) {
        var idx = data.reviews.indexOf(r);
        var stars = '★'.repeat(r.rating || 5) + '☆'.repeat(Math.max(0, 5 - (r.rating || 5)));
        return '<article class="review-card">' +
          '<div style="flex:1;min-width:260px"><span class="review-stars">' + stars + '</span> <b>' + r.customer + '</b> <small style="color:var(--muted)">on ' + r.product + '</small>' +
          '<p>&ldquo;' + r.text + '&rdquo;</p>' +
          (r.reply ? '<p class="review-reply"><b>Admin Reply:</b> ' + r.reply + '</p>' : '') +
          '</div>' +
          '<div class="card-actions" style="margin:0">' + statusBadge(r.status === 'Approved' ? 'Published' : 'Pending').replace('Published', r.status).replace('Pending', r.status) +
          '<button class="icon-btn" data-toggle-review="' + idx + '">' + (r.status === 'Approved' ? 'Hide' : 'Approve ✓') + '</button>' +
          '<button class="icon-btn" data-reply-review="' + idx + '"><i class="ri-reply-line"></i> Reply</button>' +
          '<button class="icon-btn danger-button" data-del-review="' + idx + '"><i class="ri-delete-bin-line"></i></button></div>' +
        '</article>';
      }).join('') + '</div>' +
      pagerHtml('reviews', pg);
  }

  function customersView() {
    title.textContent = 'Customers';
    var allC = allCustomers();
    var onlineCust = allC.find(function (c) { return c.isOnline; });
    var filtered = allC.filter(function (c) {
      return !filters.custSearch || (c.name + ' ' + c.email + ' ' + (c.phone || '')).toLowerCase().indexOf(filters.custSearch) >= 0;
    });
    var pg = paginate(filtered, 'customers');
    return '<div class="page-head"><div><span class="admin-kicker">RELATIONSHIPS</span><h2>Customers (' + filtered.length + ')</h2><p>Registered &amp; currently logged-in storefront users with live Cart, Wishlist, Address &amp; Order sync.</p></div><button class="primary" data-action="add-customer">+ Add customer</button></div>' +
      (onlineCust ? '<div class="live-user-banner"><div><span class="live-tag">ACTIVE FRONTEND LOGIN</span> <b>' + onlineCust.name + '</b> &bull; ' + (onlineCust.email || onlineCust.phone) + (onlineCust.address ? ' &bull; ' + onlineCust.address : '') + ' &bull; Cart: <b>' + onlineCust.liveCart.length + '</b> &bull; Wishlist: <b>' + onlineCust.liveWish.length + '</b></div><button type="button" class="mini-btn" data-view-cust="' + allC.indexOf(onlineCust) + '">Inspect Live Activity</button></div>' : '') +
      '<div class="toolbar"><input type="search" placeholder="Search customer name, phone or email..." value="' + filters.custSearch + '" data-cust-search></div>' +
      '<section class="panel"><div class="table-wrap"><table><thead><tr><th>Customer</th><th>Phone</th><th>Orders</th><th>Total spent</th><th>Status</th><th>Profile</th></tr></thead><tbody>' +
      pg.items.map(function (c) {
        var idx = allC.indexOf(c);
        var stBadge = c.isOnline
          ? '<span class="status status--published">ONLINE ✓</span>'
          : (c.isRegistered ? statusBadge('Published').replace('Published', 'Registered') : statusBadge('Delivered').replace('Delivered', 'Repeat'));
        return '<tr><td><b>' + c.name + '</b><small>' + c.email + (c.lastLogin ? ' &bull; Last: ' + c.lastLogin : '') + '</small></td><td>' + (c.phone || '—') + '</td><td>' + c.orders + '</td><td>' + money(c.spent) + '</td><td>' + stBadge + '</td><td><button class="mini-btn" data-view-cust="' + idx + '"><i class="ri-user-line"></i> View Data</button></td></tr>';
      }).join('') + '</tbody></table></div></section>' +
      pagerHtml('customers', pg);
  }

  function contentView() {
    title.textContent = 'Brand Studio';
    var ct = data.content || {};
    return '<div class="page-head"><div><span class="admin-kicker">BRAND STUDIO</span><h2>Storefront Content</h2><p>Update announcement bar messages, hero headline, and active seasonal campaign.</p></div></div>' +
      '<form class="content-editor panel" data-content-form>' +
        '<label>Homepage announcement<input name="announcement" value="' + (ct.announcement || '') + '"></label>' +
        '<label>Hero headline<textarea name="heroHeadline">' + (ct.heroHeadline || '') + '</textarea></label>' +
        '<label>Seasonal campaign<select name="campaign">' + ['Everyday Mithila', 'Chhath Puja Special', 'Festive Gifting'].map(function (op) { return '<option' + (ct.campaign === op ? ' selected' : '') + '>' + op + '</option>'; }).join('') + '</select></label>' +
        '<button type="submit" class="primary">Save content</button>' +
      '</form>';
  }

  function analyticsView() {
    title.textContent = 'Analytics';
    var orders = allOrders();
    var totalRev = orders.reduce(function (s, o) { return s + Number(o.total || 0); }, 0);
    var avg = orders.length ? Math.round(totalRev / orders.length) : 0;
    var catCounts = data.categories.map(function (c) { return { name: c.name, count: data.products.filter(function (p) { return p.category === c.name; }).length }; });
    var payMap = {};
    orders.forEach(function (o) { var pm = o.payment || 'Online'; payMap[pm] = (payMap[pm] || 0) + 1; });
    var payHtml = Object.keys(payMap).map(function (k, idx) { return '<div><b>0' + (idx + 1) + '</b><span>' + k + '</span><strong>' + payMap[k] + ' orders</strong></div>'; }).join('');
    return '<div class="page-head"><div><span class="admin-kicker">PERFORMANCE</span><h2>Store Analytics</h2><p>Revenue breakdown, order velocity, and payment mix.</p></div></div>' +
      '<div class="metric-strip"><div><b>' + money(totalRev) + '</b><span>Gross Revenue</span></div><div><b>' + money(avg) + '</b><span>Average Order Value</span></div><div><b>' + (data.batches || []).length + ' Active</b><span>Kitchen Batches</span></div></div>' +
      '<div class="analytics-grid"><section class="panel chart-panel"><div class="panel-head"><div><span class="admin-kicker">LAST 7 DAYS</span><h3>Orders overview</h3></div><span class="chart-total">' + orders.length + ' orders tracked</span></div><div class="bars">' + [42, 58, 46, 72, 61, 86, 94].map(function (n, i) { return '<i style="height:' + n + '%"><span>' + ['M', 'T', 'W', 'T', 'F', 'S', 'S'][i] + '</span></i>'; }).join('') + '</div></section><section class="panel"><span class="admin-kicker">CATALOGUE &amp; PAYMENTS</span><h3>Category &amp; Payment Mix</h3><div class="rank-list">' + catCounts.map(function (c, i) { return '<div><b>0' + (i + 1) + '</b><span>' + c.name + '</span><strong>' + c.count + ' items</strong></div>'; }).join('') + '</div><div class="rank-list" style="margin-top:18px;border-top:1px solid var(--line);padding-top:12px">' + payHtml + '</div></section></div>';
  }

  function settingsView() {
    title.textContent = 'Settings';
    var st = data.settings || {};
    var hs = st.homeSections || {};
    return '<div class="page-head"><div><span class="admin-kicker">WORKSPACE &amp; LAYOUT</span><h2>Store Settings &amp; Homepage Sections</h2><p>Turn Homepage sections ON or OFF live, edit store details, or export backups.</p></div><a class="secondary-btn" style="text-decoration:none" target="_blank" href="../index.html"><i class="ri-external-link-line"></i> Preview Homepage</a></div>' +
      '<div class="settings-grid">' +
        '<form class="panel settings" data-settings-form>' +
          '<h3 style="margin:0 0 8px;font:600 1.25rem Playfair Display,serif">General Details &amp; Backup</h3>' +
          '<label>Store name<input name="storeName" value="' + (st.storeName || 'Gulgul Thekua') + '"></label>' +
          '<label>Order notification email<input name="email" type="email" value="' + (st.email || 'orders@gulgulthekua.com') + '"></label>' +
          '<label>Support WhatsApp / Phone<input name="phone" value="' + (st.phone || '+91 6202329580') + '"></label>' +
          '<div class="card-actions" style="margin-top:6px;flex-wrap:wrap"><button type="submit" class="primary">Save changes</button><button type="button" class="secondary-btn" data-action="export-backup"><i class="ri-download-line"></i> JSON Backup</button><label class="secondary-btn" style="cursor:pointer"><i class="ri-upload-line"></i> Restore JSON<input type="file" accept=".json" data-action="import-backup" hidden></label><button type="button" class="reset-button" data-action="reset">Reset demo data</button></div>' +
        '</form>' +
        '<section class="panel">' +
          '<div class="panel-head"><div><span class="admin-kicker">HOMEPAGE VISIBILITY</span><h3>Homepage Sections (ON / OFF)</h3></div><button type="button" class="mini-btn" data-action="enable-all-sec">Turn All ON</button></div>' +
          '<div class="sec-toggles">' +
            HOME_SECTIONS.map(function (sec) {
              var on = hs[sec.key] !== false;
              return '<div class="sec-toggle-row">' +
                '<div><b>' + sec.label + '</b><small>' + sec.desc + '</small></div>' +
                '<div class="sec-switch-wrap">' +
                  '<span class="sec-state ' + (on ? 'is-on' : 'is-off') + '">' + (on ? 'ON' : 'OFF') + '</span>' +
                  '<label class="admin-switch"><input type="checkbox" data-sec-toggle="' + sec.key + '"' + (on ? ' checked' : '') + '><span class="admin-slider"></span></label>' +
                '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>' +
      '</div>';
  }

  function render(name, skipHash) {
    activeView = name || activeView;
    if (!skipHash && window.location.hash !== '#' + activeView) {
      try { history.replaceState(null, '', window.location.pathname + '#' + activeView); } catch (_) {}
    }
    document.querySelectorAll('[data-view]').forEach(function (b) { b.classList.toggle('is-active', b.dataset.view === activeView); });
    if (activeView === 'dashboard') content.innerHTML = dashboard();
    else if (activeView === 'products') content.innerHTML = productsView();
    else if (activeView === 'orders') content.innerHTML = ordersView();
    else if (activeView === 'batches') content.innerHTML = batchesView();
    else if (activeView === 'reviews') content.innerHTML = reviewsView();
    else if (activeView === 'customers') content.innerHTML = customersView();
    else if (activeView === 'categories') content.innerHTML = categoriesView();
    else if (activeView === 'content') content.innerHTML = contentView();
    else if (activeView === 'analytics') content.innerHTML = analyticsView();
    else if (activeView === 'settings') content.innerHTML = settingsView();
    syncBadges();
  }

  function openCategoryModal(cat) {
    var isEdit = !!cat;
    var c = cat || { name: '', slug: '', icon: CAT_ICONS[0], image: CAT_IMG_DEFAULT, desc: '', status: 'Active', showOnHome: true, metaTitle: '', metaKeywords: '' };
    var imgSrc = c.image || CAT_IMG_DEFAULT;
    openModal(
      '<div class="modal-head"><h3>' + (isEdit ? 'Edit Category' : 'Add New Category') + '</h3><button type="button" class="modal-x" data-close-modal>&times;</button></div>' +
      '<form class="modal-form" data-cat-form data-cat-id="' + (isEdit ? c.id : '') + '">' +
        '<div class="cat-upload-row">' +
          '<img class="cat-upload-preview" src="' + imgSrc + '" alt="" data-cat-preview>' +
          '<div class="cat-upload-ctrls">' +
            '<label class="pf-dropzone" style="margin:0;padding:12px" data-cat-drop>' +
              '<i class="ri-image-add-line"></i>' +
              '<b>Upload Category Image</b>' +
              '<small>Click to browse PNG / JPG / WEBP</small>' +
              '<input type="file" accept="image/*" data-cat-upload hidden>' +
            '</label>' +
            '<select data-cat-preset style="margin-top:8px">' + CAT_IMG_PRESETS.map(function (im) { return '<option value="' + im.url + '"' + (imgSrc === im.url ? ' selected' : '') + '>Preset: ' + im.label + '</option>'; }).join('') + '</select>' +
          '</div>' +
        '</div>' +
        '<label>Image Path / Data URL<input name="image" value="' + imgSrc + '" data-cat-imgurl></label>' +
        '<div class="modal-row2">' +
          '<label>Category Name *<input name="name" required value="' + c.name + '" placeholder="e.g. Festive Gift Boxes"></label>' +
          '<label>URL Slug *<input name="slug" required value="' + c.slug + '" placeholder="festive-gift-boxes"></label>' +
        '</div>' +
        '<label>Short Description<input name="desc" value="' + (c.desc || '') + '" placeholder="Traditional festival batch pressed in sanjhi moulds."></label>' +
        '<div class="modal-row2">' +
          '<label>Icon<select name="icon">' + CAT_ICONS.map(function (ic) { return '<option value="' + ic + '"' + (c.icon === ic ? ' selected' : '') + '>' + ic.replace('ri-', '') + '</option>'; }).join('') + '</select></label>' +
          '<label>Status<select name="status">' + ['Active', 'Draft'].map(function (s) { return '<option' + (c.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label>' +
        '</div>' +
        '<label class="toggle-row"><div><b>Show on Homepage</b><small>Display inside Trending Categories</small></div><input type="checkbox" name="showOnHome"' + (c.showOnHome !== false ? ' checked' : '') + '></label>' +
        '<label>Meta Title (SEO)<input name="metaTitle" value="' + (c.metaTitle || '') + '" placeholder="e.g. Buy Festive Gift Boxes | Gulgul Thekua"></label>' +
        '<label>Meta Keywords<input name="metaKeywords" value="' + (c.metaKeywords || '') + '" placeholder="festive box, thekua gift, chhath hamper"></label>' +
        '<div class="modal-foot"><button type="button" class="secondary-btn" data-close-modal>Cancel</button><button type="submit" class="primary">' + (isEdit ? 'Update Category' : 'Add Category') + '</button></div>' +
      '</form>'
    );
  }

  function exportOrdersCsv() {
    var rows = [['Order ID', 'Customer', 'Items', 'Total', 'Payment', 'Status', 'Date']];
    allOrders().forEach(function (o) { rows.push([o.id, o.customer, String(o.items).replace(/,/g, ';'), o.total, o.payment || 'Online', o.status, o.date]); });
    var csv = rows.map(function (r) { return r.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = 'gulgul-orders-' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
    toast('Orders exported as CSV');
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-close-modal]') || e.target === modalWrap) { closeModal(); return; }

    var nav = e.target.closest('[data-view]');
    if (nav) { render(nav.dataset.view); document.querySelector('[data-sidebar]').classList.remove('is-open'); return; }

    var vl = e.target.closest('[data-view-link]');
    if (vl) { render(vl.dataset.viewLink); notifyPop.hidden = true; return; }

    if (e.target.closest('[data-menu]')) { document.querySelector('[data-sidebar]').classList.toggle('is-open'); return; }

    var lay = e.target.closest('[data-layout]');
    if (lay) {
      var parts = lay.dataset.layout.split(':');
      viewModes[parts[0]] = parts[1];
      render(parts[0]);
      return;
    }

    var pgGo = e.target.closest('[data-pg-go]');
    if (pgGo && !pgGo.disabled) {
      var pp = pgGo.dataset.pgGo.split(':');
      pager[pp[0]].page = parseInt(pp[1], 10) || 1;
      render(activeView);
      return;
    }

    if (e.target.closest('[data-action="notifications"]')) {
      var low = data.products.filter(function (p) { return p.stock < 10; });
      var pend = allOrders().filter(function (o) { return o.status === 'Pending' || o.status === 'Processing'; });
      notifyPop.innerHTML =
        '<div class="notify-head"><strong>Notifications</strong><button type="button" data-close-notify>&times;</button></div>' +
        (!low.length && !pend.length ? '<p class="empty-note">All caught up!</p>' :
          low.map(function (p) { return '<button type="button" class="notify-item" data-view-link="products"><i class="ri-error-warning-line"></i><span><b>Low Stock:</b> ' + p.name + ' (' + p.stock + ' left)</span></button>'; }).join('') +
          pend.map(function (o) { return '<button type="button" class="notify-item" data-view-link="orders"><i class="ri-shopping-bag-line"></i><span><b>Order ' + o.id + ':</b> ' + o.customer + ' (' + o.status + ')</span></button>'; }).join(''));
      notifyPop.hidden = !notifyPop.hidden;
      return;
    }
    if (e.target.closest('[data-close-notify]') || (!e.target.closest('.admin-notify-wrap') && !notifyPop.hidden)) {
      notifyPop.hidden = true;
    }

    if (e.target.closest('[data-action="export-orders"]')) { exportOrdersCsv(); return; }

    var thBtn = e.target.closest('[data-toggle-home]');
    if (thBtn) {
      var hp = data.products.find(function (p) { return String(p.id) === thBtn.dataset.toggleHome; });
      if (hp) {
        hp.showOnHome = hp.showOnHome === false;
        save(); render('products');
        toast(hp.name + (hp.showOnHome ? ' will show on Homepage' : ' hidden from Homepage'));
      }
      return;
    }

    var tchBtn = e.target.closest('[data-toggle-cathome]');
    if (tchBtn) {
      var hc = data.categories.find(function (c) { return String(c.id) === tchBtn.dataset.toggleCathome; });
      if (hc) {
        hc.showOnHome = hc.showOnHome === false;
        save(); render('categories');
        toast(hc.name + (hc.showOnHome ? ' shown on Homepage' : ' hidden from Homepage'));
      }
      return;
    }

    var restockBtn = e.target.closest('[data-restock]');
    if (restockBtn) {
      var rp = data.products.find(function (p) { return String(p.id) === restockBtn.dataset.restock; });
      if (rp) {
        rp.stock = Number(rp.stock || 0) + 10;
        if (rp.stock >= 10 && rp.status === 'Low stock') rp.status = 'Published';
        save(); render(activeView); toast('+10 units added to ' + rp.name);
      }
      return;
    }

    var dupBtn = e.target.closest('[data-dup-prod]');
    if (dupBtn) {
      var orig = data.products.find(function (p) { return String(p.id) === dupBtn.dataset.dupProd; });
      if (orig) {
        var copy = clone(orig);
        copy.id = Date.now();
        copy.name = orig.name + ' (Copy)';
        copy.slug = (orig.slug || slugify(orig.name)) + '-copy';
        data.products.unshift(copy);
        save(); render('products'); toast('Product duplicated');
      }
      return;
    }

    var delBtn = e.target.closest('[data-delete]');
    if (delBtn) {
      if (confirm('Delete this product from catalogue?')) {
        data.products = data.products.filter(function (p) { return String(p.id) !== delBtn.dataset.delete; });
        save(); render('products'); toast('Product removed');
      }
      return;
    }

    if (e.target.closest('[data-action="add-category"]')) { openCategoryModal(null); return; }
    var editCat = e.target.closest('[data-edit-cat]');
    if (editCat) {
      var catObj = data.categories.find(function (c) { return String(c.id) === editCat.dataset.editCat; });
      if (catObj) openCategoryModal(catObj);
      return;
    }
    var delCat = e.target.closest('[data-del-cat]');
    if (delCat) {
      data.categories = data.categories.filter(function (c) { return String(c.id) !== delCat.dataset.delCat; });
      save(); render('categories'); toast('Category removed');
      return;
    }

    var voBtn = e.target.closest('[data-view-order]');
    if (voBtn) {
      var ord = allOrders().find(function (o) { return o.id === voBtn.dataset.viewOrder; });
      if (ord) {
        var gst = Math.round(ord.total * 0.05);
        var waMsg = encodeURIComponent('Namaste ' + ord.customer + '! Your Gulgul Thekua Order ' + ord.id + ' (' + ord.items + ') is currently: ' + ord.status + '. Total: Rs.' + ord.total);
        openModal(
          '<div class="modal-head"><h3>Invoice &amp; Order ' + ord.id + '</h3><button type="button" class="modal-x" data-close-modal>&times;</button></div>' +
          '<div class="invoice-box"><h4>Gulgul Thekua &bull; FSSAI 10426999000045</h4><div class="order-detail-box"><p><b>Customer:</b> ' + ord.customer + '</p><p><b>Order Date:</b> ' + ord.date + '</p><p><b>Payment Mode:</b> ' + (ord.payment || 'Online') + '</p><p><b>Items:</b> ' + ord.items + '</p><p><b>Taxable Value:</b> ' + money(ord.total - gst) + ' &bull; <b>GST (5% incl.):</b> ' + money(gst) + '</p><p><b>Grand Total:</b> ' + money(ord.total) + ' &bull; ' + statusBadge(ord.status) + '</p></div></div>' +
          '<div class="modal-foot"><a class="secondary-btn" style="text-decoration:none" target="_blank" href="https://wa.me/916202329580?text=' + waMsg + '"><i class="ri-whatsapp-line"></i> WhatsApp Update</a><button type="button" class="secondary-btn" onclick="window.print()"><i class="ri-printer-line"></i> Print Invoice</button><button type="button" class="primary" data-close-modal>Done</button></div>'
        );
      }
      return;
    }

    if (e.target.closest('[data-action="add-order"]')) {
      openModal('<div class="modal-head"><h3>Create Manual / Phone Order</h3><button type="button" class="modal-x" data-close-modal>&times;</button></div><form class="modal-form" data-order-form><label>Customer Name<input name="customer" required placeholder="e.g. Suresh Yadav"></label><label>Items Ordered<input name="items" required placeholder="e.g. Crunchy Desi Ghee 400g x2"></label><div class="modal-row2"><label>Total Amount (₹)<input type="number" name="total" min="1" required value="598"></label><label>Payment Method<select name="payment"><option>UPI</option><option>COD</option><option>Cash</option><option>Card</option></select></label></div><div class="modal-foot"><button type="button" class="secondary-btn" data-close-modal>Cancel</button><button type="submit" class="primary">Create Order</button></div></form>');
      return;
    }

    if (e.target.closest('[data-action="add-batch"]')) {
      openModal('<div class="modal-head"><h3>Schedule Fresh Kitchen Batch</h3><button type="button" class="modal-x" data-close-modal>&times;</button></div><form class="modal-form" data-batch-form><label>Product / Variety<input name="item" required placeholder="e.g. Sooji Coconut Thekua (400g Jar)"></label><div class="modal-row2"><label>Batch Quantity<input name="qty" required placeholder="e.g. 30 Jars"></label><label>Kitchen Lead<input name="chef" required placeholder="e.g. Sunita Devi"></label></div><label>Expected Completion<input name="eta" required value="Today, 5:00 PM"></label><div class="modal-foot"><button type="button" class="secondary-btn" data-close-modal>Cancel</button><button type="submit" class="primary">Start Batch</button></div></form>');
      return;
    }

    var advB = e.target.closest('[data-advance-batch]');
    if (advB) {
      var b = data.batches[parseInt(advB.dataset.advanceBatch, 10)];
      if (b) { b.stage = BATCH_STAGES[Math.min(BATCH_STAGES.length - 1, BATCH_STAGES.indexOf(b.stage) + 1)]; if (b.stage === 'Ready to Dispatch') b.eta = 'Ready Now'; save(); render('batches'); toast('Batch moved to: ' + b.stage); }
      return;
    }
    var delB = e.target.closest('[data-del-batch]');
    if (delB) { data.batches.splice(parseInt(delB.dataset.delBatch, 10), 1); save(); render('batches'); toast('Batch removed'); return; }

    var tRev = e.target.closest('[data-toggle-review]');
    if (tRev) { var rv = data.reviews[parseInt(tRev.dataset.toggleReview, 10)]; if (rv) { rv.status = rv.status === 'Approved' ? 'Pending' : 'Approved'; save(); render('reviews'); toast('Review ' + rv.status); } return; }

    var rRev = e.target.closest('[data-reply-review]');
    if (rRev) {
      var ri2 = parseInt(rRev.dataset.replyReview, 10), rv2 = data.reviews[ri2];
      if (rv2) openModal('<div class="modal-head"><h3>Reply to ' + rv2.customer + '</h3><button type="button" class="modal-x" data-close-modal>&times;</button></div><form class="modal-form" data-review-reply="' + ri2 + '"><label>Customer Comment<textarea readonly style="background:#fbf7ee;min-height:64px;padding:10px">' + rv2.text + '</textarea></label><label>Official Kitchen Reply<textarea name="reply" required style="min-height:84px;padding:10px">' + (rv2.reply || '') + '</textarea></label><div class="modal-foot"><button type="button" class="secondary-btn" data-close-modal>Cancel</button><button type="submit" class="primary">Post Reply</button></div></form>');
      return;
    }
    var dRev = e.target.closest('[data-del-review]');
    if (dRev) { data.reviews.splice(parseInt(dRev.dataset.delReview, 10), 1); save(); render('reviews'); toast('Review deleted'); return; }

    var vcBtn = e.target.closest('[data-view-cust]');
    if (vcBtn) {
      var cust = allCustomers()[parseInt(vcBtn.dataset.viewCust, 10)];
      if (cust) {
        var cartHtml = (cust.liveCart && cust.liveCart.length)
          ? cust.liveCart.map(function (it) { return '<li>' + it.name + ' &times; ' + (it.qty || 1) + ' (₹' + it.price + ')</li>'; }).join('')
          : '<li>Cart empty</li>';
        var wishHtml = (cust.liveWish && cust.liveWish.length)
          ? cust.liveWish.map(function (it) { return '<li>' + it.name + ' (₹' + it.price + ')</li>'; }).join('')
          : '<li>No wishlist items</li>';
        openModal(
          '<div class="modal-head"><h3>Customer Data &amp; Live Activity</h3><button type="button" class="modal-x" data-close-modal>&times;</button></div>' +
          '<div class="order-detail-box">' +
            '<p><b>Name:</b> ' + cust.name + (cust.isOnline ? ' <span class="live-tag">LOGGED IN NOW</span>' : '') + '</p>' +
            '<p><b>Email:</b> ' + (cust.email || '—') + ' &bull; <b>Phone:</b> ' + (cust.phone || '—') + '</p>' +
            '<p><b>Saved Address:</b> ' + (cust.address || 'Not saved yet') + '</p>' +
            (cust.lastLogin ? '<p><b>Last Login:</b> ' + cust.lastLogin + '</p>' : '') +
            '<p><b>Total Orders:</b> ' + cust.orders + ' &bull; <b>Lifetime Spend:</b> ' + money(cust.spent) + '</p>' +
            (cust.isOnline ? '<div class="cust-live-cols"><div><b>Active Cart</b><ul>' + cartHtml + '</ul></div><div><b>Saved Wishlist</b><ul>' + wishHtml + '</ul></div></div>' : '') +
          '</div>' +
          '<div class="modal-foot"><a class="secondary-btn" style="text-decoration:none" href="mailto:' + cust.email + '"><i class="ri-mail-line"></i> Email</a><button type="button" class="primary" data-close-modal>Close</button></div>'
        );
      }
      return;
    }
    if (e.target.closest('[data-action="add-customer"]')) {
      openModal('<div class="modal-head"><h3>Add Customer</h3><button type="button" class="modal-x" data-close-modal>&times;</button></div><form class="modal-form" data-cust-form><label>Full Name<input name="name" required placeholder="e.g. Priya Singh"></label><label>Email<input type="email" name="email" required placeholder="priya@example.com"></label><label>Phone<input type="tel" name="phone" required placeholder="+91 98765 43210"></label><div class="modal-foot"><button type="button" class="secondary-btn" data-close-modal>Cancel</button><button type="submit" class="primary">Save Customer</button></div></form>');
      return;
    }

    if (e.target.closest('[data-action="export-backup"]')) {
      var dl = document.createElement('a');
      dl.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      dl.download = 'gulgul-admin-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      dl.click(); toast('Full JSON backup downloaded');
      return;
    }
    if (e.target.closest('[data-action="enable-all-sec"]')) {
      data.settings = data.settings || {};
      data.settings.homeSections = {};
      HOME_SECTIONS.forEach(function (s) { data.settings.homeSections[s.key] = true; });
      save(); render('settings'); toast('All Homepage sections turned ON');
      return;
    }

    if (e.target.closest('[data-action="reset"]')) {
      if (confirm('Reset all demo admin data to defaults?')) { localStorage.removeItem(KEY); data = load(); render(activeView); toast('Demo data restored'); }
    }
  });

  document.addEventListener('change', function (e) {
    var pgSize = e.target.closest('[data-pg-size]');
    if (pgSize) { pager[pgSize.dataset.pgSize].perPage = parseInt(pgSize.value, 10) || 6; pager[pgSize.dataset.pgSize].page = 1; render(activeView); return; }

    var stSel = e.target.closest('[data-order-status]');
    if (stSel) {
      var oid = stSel.dataset.orderStatus, nextSt = stSel.value;
      var demoOrd = data.orders.find(function (o) { return o.id === oid; });
      if (demoOrd) { demoOrd.status = nextSt; save(); }
      var live = safeParse(STORE_ORDERS_KEY, []);
      var lo = live.find(function (o) { return o.id === oid; });
      if (lo) { lo.status = nextSt; localStorage.setItem(STORE_ORDERS_KEY, JSON.stringify(live)); }
      syncBadges(); toast('Order ' + oid + ' marked ' + nextSt);
      return;
    }

    var secTog = e.target.closest('[data-sec-toggle]');
    if (secTog) {
      var sk = secTog.dataset.secToggle;
      data.settings = data.settings || {};
      data.settings.homeSections = data.settings.homeSections || {};
      data.settings.homeSections[sk] = !!secTog.checked;
      save();
      render('settings');
      var secObj = HOME_SECTIONS.find(function (x) { return x.key === sk; });
      toast((secObj ? secObj.label : sk) + ' turned ' + (secTog.checked ? 'ON' : 'OFF'));
      return;
    }

    var catUp = e.target.closest('[data-cat-upload]');
    if (catUp && catUp.files && catUp.files[0]) {
      compressCatImage(catUp.files[0], function (dataUrl) {
        var pre = document.querySelector('[data-cat-preview]');
        var inp = document.querySelector('[data-cat-imgurl]');
        if (pre) pre.src = dataUrl;
        if (inp) inp.value = dataUrl;
        toast('Category image uploaded');
      });
      return;
    }

    var catPreset = e.target.closest('[data-cat-preset]');
    if (catPreset) {
      var pre2 = document.querySelector('[data-cat-preview]');
      var inp2 = document.querySelector('[data-cat-imgurl]');
      if (pre2) pre2.src = catPreset.value;
      if (inp2) inp2.value = catPreset.value;
      return;
    }

    var cf = e.target.closest('[data-category-filter]');
    if (cf) { filters.prodCat = cf.value; pager.products.page = 1; render('products'); return; }

    var hf = e.target.closest('[data-home-filter]');
    if (hf) { filters.prodHome = hf.value; pager.products.page = 1; render('products'); return; }

    var of = e.target.closest('[data-order-filter]');
    if (of) { filters.orderStatus = of.value; pager.orders.page = 1; render('orders'); return; }

    var imp = e.target.closest('[data-action="import-backup"]');
    if (imp && imp.files && imp.files[0]) {
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var parsed = JSON.parse(fr.result);
          if (parsed && Array.isArray(parsed.products)) { data = Object.assign(clone(window.GulgulAdmin), parsed); data.categories = normalizeCategories(data.categories); save(); render('settings'); toast('Backup restored cleanly!'); }
        } catch (_) { toast('Invalid backup JSON file'); }
      };
      fr.readAsText(imp.files[0]);
    }
  });

  document.addEventListener('input', function (e) {
    var ps = e.target.closest('[data-product-search]');
    if (ps) { filters.prodSearch = ps.value.trim().toLowerCase(); pager.products.page = 1; render('products'); var el = document.querySelector('[data-product-search]'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } return; }

    var cats = e.target.closest('[data-cat-search]');
    if (cats) { filters.catSearch = cats.value.trim().toLowerCase(); pager.categories.page = 1; render('categories'); var el2 = document.querySelector('[data-cat-search]'); if (el2) { el2.focus(); el2.setSelectionRange(el2.value.length, el2.value.length); } return; }

    var os = e.target.closest('[data-order-search]');
    if (os) { filters.orderSearch = os.value.trim().toLowerCase(); pager.orders.page = 1; render('orders'); var el3 = document.querySelector('[data-order-search]'); if (el3) { el3.focus(); el3.setSelectionRange(el3.value.length, el3.value.length); } return; }

    var cs = e.target.closest('[data-cust-search]');
    if (cs) { filters.custSearch = cs.value.trim().toLowerCase(); pager.customers.page = 1; render('customers'); var el4 = document.querySelector('[data-cust-search]'); if (el4) { el4.focus(); el4.setSelectionRange(el4.value.length, el4.value.length); } return; }

    var catUrl = e.target.closest('[data-cat-imgurl]');
    if (catUrl) {
      var pre3 = document.querySelector('[data-cat-preview]');
      if (pre3 && catUrl.value.trim()) pre3.src = catUrl.value.trim();
      return;
    }

    var gs = e.target.closest('[data-global-search]');
    if (gs) {
      var gq = gs.value.trim().toLowerCase();
      if (!gq) { render(activeView); return; }
      title.textContent = 'Search: "' + gs.value.trim() + '"';
      var mOrd = allOrders().filter(function (o) { return (o.id + ' ' + o.customer + ' ' + o.items).toLowerCase().indexOf(gq) >= 0; });
      var mProd = data.products.filter(function (p) { return (p.name + ' ' + p.category + ' ' + (p.metaKeywords || '')).toLowerCase().indexOf(gq) >= 0; });
      content.innerHTML =
        '<div class="page-head"><div><span class="admin-kicker">GLOBAL QUICK FIND</span><h2>Results for &ldquo;' + gs.value.trim() + '&rdquo;</h2><p>' + mOrd.length + ' orders &bull; ' + mProd.length + ' products matched.</p></div></div>' +
        (mOrd.length ? '<section class="panel" style="margin-bottom:18px"><h3>Matching Orders</h3>' + mOrd.map(function (o) { return '<div class="stock-row"><span><b>' + o.id + '</b> &bull; ' + o.customer + ' (' + o.items + ')</span><button class="mini-btn" data-view-order="' + o.id + '">Invoice</button></div>'; }).join('') + '</section>' : '') +
        (mProd.length ? '<section class="panel" style="margin-bottom:18px"><h3>Matching Products</h3>' + mProd.map(function (p) { return '<div class="stock-row"><span><b>' + p.name + '</b> (' + p.category + ')</span><a class="mini-btn" style="text-decoration:none" href="product-form.html?id=' + p.id + '">Edit</a></div>'; }).join('') + '</section>' : '') +
        (!mOrd.length && !mProd.length ? '<section class="panel"><p class="empty-note">Nothing matched your query.</p></section>' : '');
    }
  });

  document.addEventListener('submit', function (e) {
    var catf = e.target.closest('[data-cat-form]');
    if (catf) {
      e.preventDefault();
      var fd = new FormData(catf);
      var cid = catf.dataset.catId;
      var newName = String(fd.get('name')).trim();
      var payload = { id: cid ? Number(cid) : Date.now(), name: newName, slug: String(fd.get('slug') || slugify(newName)).trim(), icon: String(fd.get('icon')), image: String(fd.get('image') || CAT_IMG_DEFAULT).trim(), desc: String(fd.get('desc') || '').trim(), status: String(fd.get('status')), showOnHome: !!fd.get('showOnHome'), metaTitle: String(fd.get('metaTitle') || '').trim(), metaKeywords: String(fd.get('metaKeywords') || '').trim() };
      if (cid) {
        var old = data.categories.find(function (c) { return String(c.id) === cid; });
        if (old && old.name !== newName) {
          data.products.forEach(function (p) { if (p.category === old.name) p.category = newName; });
        }
        data.categories = data.categories.map(function (c) { return String(c.id) === cid ? payload : c; });
        toast('Category updated');
      } else {
        data.categories.push(payload);
        toast('Category added');
      }
      save(); closeModal(); render('categories');
      return;
    }

    var cuf = e.target.closest('[data-cust-form]');
    if (cuf) {
      e.preventDefault();
      var cufd = new FormData(cuf);
      data.customers.unshift({ name: String(cufd.get('name')).trim(), email: String(cufd.get('email')).trim(), phone: String(cufd.get('phone')).trim(), orders: 0, spent: 0 });
      save(); closeModal(); render('customers'); toast('Customer added');
      return;
    }

    var ctf = e.target.closest('[data-content-form]');
    if (ctf) {
      e.preventDefault();
      var ctfd = new FormData(ctf);
      data.content = { announcement: String(ctfd.get('announcement')), heroHeadline: String(ctfd.get('heroHeadline')), campaign: String(ctfd.get('campaign')) };
      save(); toast('Storefront content saved');
      return;
    }

    var sf = e.target.closest('[data-settings-form]');
    if (sf) {
      e.preventDefault();
      var sfd = new FormData(sf);
      var prevSections = (data.settings && data.settings.homeSections) || {};
      data.settings = { storeName: String(sfd.get('storeName')), email: String(sfd.get('email')), phone: String(sfd.get('phone')), homeSections: prevSections };
      save(); toast('Settings saved');
      return;
    }

    var oform = e.target.closest('[data-order-form]');
    if (oform) {
      e.preventDefault();
      var ofd = new FormData(oform);
      var newId = '#GG-' + Math.floor(1050 + Math.random() * 8900);
      data.orders.unshift({ id: newId, customer: String(ofd.get('customer')).trim(), items: String(ofd.get('items')).trim(), total: Number(ofd.get('total') || 299), payment: String(ofd.get('payment')), status: 'Pending', date: 'Just now' });
      save(); closeModal(); render('orders'); toast('Manual order ' + newId + ' created');
      return;
    }

    var bform = e.target.closest('[data-batch-form]');
    if (bform) {
      e.preventDefault();
      var bfd = new FormData(bform);
      data.batches = data.batches || [];
      data.batches.unshift({ id: 'B-' + Math.floor(205 + Math.random() * 700), item: String(bfd.get('item')).trim(), qty: String(bfd.get('qty')).trim(), chef: String(bfd.get('chef')).trim(), stage: 'Prep & Dough', eta: String(bfd.get('eta')).trim() });
      save(); closeModal(); render('batches'); toast('Kitchen batch scheduled');
      return;
    }

    var rr = e.target.closest('[data-review-reply]');
    if (rr) {
      e.preventDefault();
      var idx = parseInt(rr.dataset.reviewReply, 10);
      if (data.reviews[idx]) { data.reviews[idx].reply = String(new FormData(rr).get('reply')).trim(); data.reviews[idx].status = 'Approved'; save(); closeModal(); render('reviews'); toast('Reply posted & review approved'); }
    }
  });

  window.addEventListener('storage', function () { render(activeView, true); });

  var initHash = window.location.hash.replace('#', '');
  var validViews = ['dashboard', 'products', 'orders', 'batches', 'reviews', 'customers', 'categories', 'content', 'analytics', 'settings'];
  render(validViews.indexOf(initHash) >= 0 ? initHash : 'dashboard', true);
}());
