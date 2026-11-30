/*
 * Siqaiah (سقاية) demo store — single-page app, no build step, no dependencies.
 * Routing uses the URL hash so the demo works when index.html is opened straight from disk.
 * Cart, orders and settings are kept in this browser's localStorage only.
 */
(function () {
  'use strict';

  var D = window.SIQ_DATA;
  var TXT = window.SIQ_TEXT;
  var STORE_KEY = 'siqaiah-demo-v1';

  /* ---------- state ---------- */
  var defaults = { lang: 'ar', zone: 'salamah', cart: [], orders: [], waitlist: [] };
  var state = load();
  var pdp = null;          // product-page selections
  var co = null;           // checkout form values
  var heroIndex = 0;

  function load() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return clone(defaults);
      var s = JSON.parse(raw);
      return {
        lang: s.lang === 'en' ? 'en' : 'ar',
        zone: typeof s.zone === 'string' ? s.zone : defaults.zone,
        cart: Array.isArray(s.cart) ? s.cart : [],
        orders: Array.isArray(s.orders) ? s.orders : [],
        waitlist: Array.isArray(s.waitlist) ? s.waitlist : []
      };
    } catch (e) {
      return clone(defaults);
    }
  }
  function save() {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* storage blocked: demo keeps working in memory */ }
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---------- helpers ---------- */
  function T() { return TXT[state.lang]; }
  function t(key, vars) {
    var s = T()[key] || key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.replace('{' + k + '}', vars[k]); });
    return s;
  }
  function L(obj) { return obj ? (obj[state.lang] || obj.ar) : ''; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) { return (Math.round(n * 100) / 100).toFixed(2); }
  function cur() { return L(D.currency); }
  function priceHtml(n, extra) { return '<span class="price">' + money(n) + ' <span class="cur">' + cur() + (extra ? ' ' + extra : '') + '</span></span>'; }
  function product(id) { for (var i = 0; i < D.products.length; i++) if (D.products[i].id === id) return D.products[i]; return null; }
  function zone(id) { for (var i = 0; i < D.zones.length; i++) if (D.zones[i].id === id) return D.zones[i]; return null; }
  function brandName(p) { return L(D.brands[p.brand]); }
  function tint(p) { return (D.brands[p.brand] || {}).tint || '#CFEFF3'; }

  var ICONS = {
    cart: '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/><circle cx="10" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    truck: '<path d="M1 6h13v10H1zM14 10h4l3 3v3h-7"/><circle cx="5" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    stairs: '<path d="M3 21h4v-4h4v-4h4V9h4V5h2"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
    mosque: '<path d="M4 21V11a8 8 0 0 1 16 0v10M2 21h20M12 1.5v2M9 21v-5a3 3 0 0 1 6 0v5"/>',
    repeat: '<path d="M20 12a8 8 0 1 1-3-6.2M20 4v5h-5"/>',
    tag: '<path d="M20 12l-8 8-9-9V4h7z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    box: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M3 11h18M9 4h6v3H9z"/>',
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    back: '<path d="M9 6l6 6-6 6"/>',
    fwd: '<path d="M15 6l-6 6 6 6"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>'
  };
  function icon(name, cls) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + '</svg>';
  }
  function carton(color, label) {
    return '<svg viewBox="0 0 96 84" ' + (label ? 'role="img" aria-label="' + esc(label) + '"' : 'aria-hidden="true"') + '>' +
      '<rect x="6" y="22" width="84" height="58" rx="6" fill="' + color + '"/>' +
      '<rect x="6" y="22" width="84" height="12" fill="#0A2540" fill-opacity="0.12"/>' +
      '<path d="M22 18c0-4 2-6 3-8h6c1 2 3 4 3 8v4H22zM42 18c0-4 2-6 3-8h6c1 2 3 4 3 8v4H42zM62 18c0-4 2-6 3-8h6c1 2 3 4 3 8v4H62z" fill="#FFFFFF" stroke="#0A2540" stroke-opacity="0.25"/>' +
      '<rect x="18" y="44" width="60" height="22" rx="4" fill="#FFFFFF" fill-opacity="0.9"/></svg>';
  }
  var DROP = '<svg class="drop-bg" viewBox="0 0 512 512" aria-hidden="true"><path d="M256 34 C232 104 98 196 98 318 A158 158 0 0 0 414 318 C414 196 280 104 256 34 Z" fill="#7ADDE6" fill-opacity="0.18"/></svg>';

  /* ---------- cart maths ---------- */
  function lineKey(id, mode) { return id + '|' + mode; }
  function isSub(line) { var p = product(line.id); return line.mode === 'sub' || (p && p.subscription); }
  function unitPrice(line) {
    var p = product(line.id);
    if (!p) return 0;
    return line.mode === 'sub' && !p.subscription ? Math.round(p.price * 0.95 * 100) / 100 : p.price;
  }
  function lineTotal(line) { return unitPrice(line) * line.qty; }
  function lineCartons(line) { var p = product(line.id); return p ? (line.qty + (line.free || 0)) * p.cartons : 0; }
  function cartLines() { return state.cart.filter(function (l) { return product(l.id); }); }
  function totals(lines) {
    lines = lines || cartLines();
    var subtotal = 0, cartons = 0;
    lines.forEach(function (l) { subtotal += lineTotal(l); cartons += lineCartons(l); });
    var fee = cartons === 0 || cartons >= D.delivery.freeFromCartons ? 0 : D.delivery.fee;
    var total = subtotal + fee;
    return { subtotal: subtotal, cartons: cartons, fee: fee, total: total, vat: total * D.vatRate / (1 + D.vatRate) };
  }
  function cartCount() { return cartLines().reduce(function (n, l) { return n + l.qty + (l.free || 0); }, 0); }
  function addToCart(id, qty, free, mode) {
    var key = lineKey(id, mode || 'once');
    var line = null;
    state.cart.forEach(function (l) { if (lineKey(l.id, l.mode) === key) line = l; });
    if (line) { line.qty += qty; line.free = (line.free || 0) + (free || 0); }
    else state.cart.push({ id: id, qty: qty, free: free || 0, mode: mode || 'once' });
    save();
    renderChrome();
    toast(t('added'));
  }

  /* ---------- time & slots (Riyadh time) ---------- */
  function riyadhNow() {
    var parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hour12: false }).formatToParts(new Date());
    var get = function (type) { for (var i = 0; i < parts.length; i++) if (parts[i].type === type) return parts[i].value; return '0'; };
    return { y: +get('year'), m: +get('month'), d: +get('day'), h: +get('hour') % 24 };
  }
  function dateFor(offset) {
    var n = riyadhNow();
    var dt = new Date(Date.UTC(n.y, n.m - 1, n.d + offset, 12));
    return dt;
  }
  function fmtDate(dt) {
    var loc = state.lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB';
    return new Intl.DateTimeFormat(loc, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(dt);
  }
  function slotOptions() {
    var now = riyadhNow();
    var days = now.h < D.delivery.sameDayCutoffHour ? [0, 1] : [1, 2];
    var out = [];
    days.forEach(function (off) {
      D.slots.forEach(function (s) {
        if (off === 0 && s.startHour < Math.max(16, now.h + 2)) return;
        var dayKey = off === 0 ? 'today' : (off === 1 ? 'tomorrow' : 'dayAfter');
        out.push({ key: off + '-' + s.id, offset: off, slot: s, dayLabel: t(dayKey) });
      });
    });
    return out.slice(0, 6);
  }

  /* ---------- router ---------- */
  function parseHash() {
    var h = window.location.hash.replace(/^#/, '') || '/';
    var q = '';
    var qi = h.indexOf('?');
    if (qi >= 0) { q = decodeURIComponent(h.slice(qi + 1).replace(/^q=/, '')); h = h.slice(0, qi); }
    var parts = h.split('/').filter(Boolean);
    return { parts: parts, q: q };
  }
  function go(path) { window.location.hash = '#' + path; }

  function render() {
    var r = parseHash();
    var p = r.parts;
    var html;
    var page = p[0] || '';
    if (page === '') html = viewHome();
    else if (page === 'c') html = viewCategory(p[1] || 'all', r.q);
    else if (page === 'p') html = viewProduct(decodeURIComponent(p[1] || ''));
    else if (page === 'cart') html = viewCart();
    else if (page === 'checkout') html = viewCheckout();
    else if (page === 'order') html = viewOrder(decodeURIComponent(p[1] || ''));
    else if (page === 'orders') html = viewOrders();
    else if (page === 'ops') html = viewOps();
    else html = viewNotFound();
    if (html === null) return; // view redirected
    renderChrome(page);
    var app = document.getElementById('app');
    app.innerHTML = html;
    afterRender(page);
  }

  function afterRender(page) {
    if (page === '') {
      var track = document.querySelector('.hero-track');
      if (track) {
        track.addEventListener('scroll', function () {
          var i = Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
          if (i !== heroIndex) { heroIndex = i; markDots(); }
        }, { passive: true });
      }
    }
  }

  /* ---------- chrome: header, bottom nav, demo strip ---------- */
  function renderChrome(page) {
    if (page === undefined) page = (parseHash().parts[0] || '');
    var x = T();
    document.documentElement.lang = x.lang;
    document.documentElement.dir = x.dir;
    document.getElementById('demo-strip').textContent = x.demoNote;
    var count = cartCount();
    var badge = count ? '<span class="badge-count">' + count + '</span>' : '';
    var nav = [
      { href: '#/', key: 'home', icon: 'home', page: '' },
      { href: '#/c/all', key: 'categories', icon: 'grid', page: 'c' },
      { href: '#/cart', key: 'cart', icon: 'cart', page: 'cart', badge: true },
      { href: '#/orders', key: 'account', icon: 'list', page: 'orders' }
    ];
    document.getElementById('header').innerHTML =
      '<div class="header-inner">' +
        '<a class="logo" href="#/" aria-label="' + esc(state.lang === 'ar' ? 'سقاية، الرئيسية' : 'Siqaiah home') + '"><img src="assets/logo-horizontal.svg" alt="سقاية Siqaiah" width="128" height="48"></a>' +
        '<nav class="top-nav" aria-label="' + esc(x.categories) + '">' +
          nav.map(function (n) { return '<a href="' + n.href + '" class="' + (page === n.page ? 'active' : '') + '">' + esc(x[n.key]) + '</a>'; }).join('') +
          '<a href="#/ops" class="' + (page === 'ops' ? 'active' : '') + '">' + esc(x.ops) + '</a>' +
        '</nav>' +
        '<form class="header-search search" data-search role="search"><label class="visually-hidden" for="q-desk">' + esc(x.searchLabel) + '</label>' + icon('search') + '<input id="q-desk" name="q" type="search" placeholder="' + esc(x.search) + '"></form>' +
        '<div class="header-actions">' +
          '<button class="lang-btn" data-action="lang" type="button" lang="' + (state.lang === 'ar' ? 'en' : 'ar') + '">' + esc(x.switchTo) + '</button>' +
          '<a class="icon-btn dark" href="#/cart" aria-label="' + esc(x.cart + (count ? ', ' + count : '')) + '">' + icon('cart') + badge + '</a>' +
        '</div>' +
      '</div>';
    document.getElementById('bottom-nav').innerHTML = nav.map(function (n) {
      return '<a href="' + n.href + '" class="' + (page === n.page ? 'active' : '') + '"' + (page === n.page ? ' aria-current="page"' : '') + '>' + icon(n.icon) + (n.badge ? badge : '') + esc(x[n.key]) + '</a>';
    }).join('');
    document.title = (state.lang === 'ar' ? 'سقاية' : 'Siqaiah') + ' | ' + (state.lang === 'ar' ? 'متجر تجريبي' : 'Demo store');
  }

  /* ---------- shared bits ---------- */
  function zoneLabel(z) { return L(z) + '، ' + L(D.cities[z.city]); }
  function locationButton() {
    var z = zone(state.zone) || D.zones[0];
    return '<button class="loc-btn" type="button" data-action="zones">' + icon('pin') +
      '<span class="loc-text"><span class="loc-label">' + esc(t('deliverTo')) + '</span><span class="loc-value">' + esc(state.lang === 'ar' ? 'حي ' + zoneLabel(z) : zoneLabel(z).replace('، ', ', ')) + '</span></span>' +
      '<span class="loc-change">' + esc(t('change')) + '</span></button>';
  }
  function notCoveredAlert(z) {
    var joined = state.waitlist.indexOf(z.id) >= 0;
    return '<div class="alert alert-warn" role="status"><b>' + esc(t('notCovered')) + '</b> — ' + esc(t('notCoveredText', { when: L(z.opens) })) +
      (joined ? '<div style="margin-top:8px">' + esc(t('waitlisted')) + '</div>' : '<div style="margin-top:8px"><button class="btn btn-navy" type="button" data-action="waitlist" data-zone="' + z.id + '">' + esc(t('joinWaitlist')) + '</button></div>') + '</div>';
  }
  function searchBox(id, value) {
    return '<form class="search mobile-search" data-search role="search"><label class="visually-hidden" for="' + id + '">' + esc(t('searchLabel')) + '</label>' + icon('search') + '<input id="' + id + '" name="q" type="search" value="' + esc(value || '') + '" placeholder="' + esc(t('search')) + '"></form>';
  }
  function productCard(p) {
    var badge = p.badge ? '<span class="tag pill pill-gold">' + esc(L(p.badge)) + '</span>' : '';
    return '<article class="card">' +
      '<a class="thumb" href="#/p/' + encodeURIComponent(p.id) + '" tabindex="-1" aria-hidden="true">' + carton(tint(p)) + badge + '</a>' +
      '<h3><a href="#/p/' + encodeURIComponent(p.id) + '">' + esc(L(p.name)) + '</a></h3>' +
      '<span class="pack">' + esc(L(p.pack)) + '</span>' +
      '<div class="row">' + priceHtml(p.price, p.subscription ? t('perMonth') : '') +
        '<button class="add-btn" type="button" data-action="quick-add" data-id="' + p.id + '" aria-label="' + esc(t('addToCart') + ': ' + L(p.name)) + '">' + icon('plus') + '</button>' +
      '</div></article>';
  }
  function categoryChips(active) {
    var items = [{ id: 'all', ar: 'الكل', en: 'All', icon: 'grid' }].concat(D.categories);
    return '<nav class="cats" aria-label="' + esc(t('categories')) + '" style="grid-template-columns:repeat(' + items.length + ', minmax(0, 1fr))">' + items.map(function (c) {
      return '<a class="cat' + (active === c.id ? ' on' : '') + '" href="#/c/' + c.id + '"' + (active === c.id ? ' aria-current="page"' : '') + '>' + icon(c.icon) + esc(L(c)) + '</a>';
    }).join('') + '</nav>';
  }

  /* ---------- views ---------- */
  function viewHome() {
    var z = zone(state.zone) || D.zones[0];
    var best = D.products.filter(function (p) { return p.best; });
    var offers = D.products.filter(function (p) { return p.cat === 'offers' || p.mosquePack; });
    var live = D.zones.filter(function (q) { return q.live; }).map(L).join(' · ');
    var slides = [
      { cls: 'slide-navy', pill: 'pill-gold', badge: 'heroLaunchBadge', title: 'heroLaunchTitle', text: 'heroLaunchText', cta: 'heroLaunchCta', btn: 'btn-aqua', href: '#/p/OFR-MAN-20P5', price: 260 },
      { cls: 'slide-teal', pill: 'pill-white', badge: 'heroMosqueBadge', title: 'heroMosqueTitle', text: 'heroMosqueText', cta: 'heroMosqueCta', btn: 'btn-navy', href: '#/p/SQY-MAN-10', price: 110 },
      { cls: 'slide-mist', pill: 'pill-navy', badge: 'heroSubBadge', title: 'heroSubTitle', text: 'heroSubText', cta: 'heroSubCta', btn: 'btn-primary', href: '#/p/SUB-NOV-6', price: 124.5 }
    ];
    return '' +
      locationButton() +
      (z.live ? '' : notCoveredAlert(z)) +
      searchBox('q-home') +
      '<section class="hero" aria-roledescription="carousel" aria-label="' + esc(t('heroLaunchBadge')) + '">' +
        '<div class="hero-track">' + slides.map(function (s, i) {
          return '<div class="slide ' + s.cls + '" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' / ' + slides.length + '">' + DROP +
            '<span class="pill ' + s.pill + '">' + esc(t(s.badge)) + '</span>' +
            '<h2>' + esc(t(s.title)) + '</h2><p>' + esc(t(s.text)) + '</p>' +
            '<div class="cta-row"><a class="btn ' + s.btn + '" href="' + s.href + '">' + esc(t(s.cta)) + '</a><b style="font-size:20px">' + money(s.price) + ' ' + esc(cur()) + '</b></div></div>';
        }).join('') + '</div>' +
        '<div class="dots">' + slides.map(function (s, i) {
          return '<button type="button" data-action="hero" data-i="' + i + '" aria-label="' + (i + 1) + '"' + (i === heroIndex ? ' class="on" aria-current="true"' : '') + '></button>';
        }).join('') + '</div>' +
      '</section>' +
      categoryChips('') +
      '<section><div class="section-head"><h2>' + esc(t('bestSellers')) + '</h2><a href="#/c/all">' + esc(t('seeAll')) + '</a></div>' +
        '<div class="grid" style="margin-top:12px">' + best.map(productCard).join('') + '</div></section>' +
      '<section><div class="section-head"><h2>' + esc(L({ ar: 'العروض وسقيا المساجد', en: 'Offers and mosque Siqaya' })) + '</h2><a href="#/c/offers">' + esc(t('seeAll')) + '</a></div>' +
        '<div class="grid" style="margin-top:12px">' + offers.map(productCard).join('') + '</div></section>' +
      '<div class="home-split">' +
        '<section class="promo mist">' + icon('mosque', 'big') + '<div style="display:flex;flex-direction:column;gap:6px;flex:1"><h2>' + esc(t('heroMosqueTitle')) + '</h2><p>' + esc(t('heroMosqueText')) + '</p><div class="cta-row" style="display:flex;gap:10px;align-items:center"><a class="btn btn-navy" href="#/p/SQY-MAN-10">' + esc(t('heroMosqueCta')) + '</a><b>110.00 ' + esc(cur()) + '</b></div></div></section>' +
        '<section class="panel"><span class="pill pill-mist">' + esc(L({ ar: 'وفّر 5%', en: 'Save 5%' })) + '</span><h2 style="font-size:18px;font-weight:800">' + esc(L({ ar: 'اشتراك العائلة الشهري', en: 'Monthly family subscription' })) + '</h2><p class="small" style="margin:0;color:var(--ink-2)">' + esc(L({ ar: '6 كراتين نوفا 330 مل تصلك كل شهر في موعدك الثابت. أوقفه أو عدّله متى شئت.', en: '6 cartons of Nova 330 ml every month at your usual time. Pause or change it any time.' })) + '</p><div style="display:flex;justify-content:space-between;align-items:center;gap:10px">' + priceHtml(124.5, t('perMonth')) + '<a class="btn btn-primary" href="#/p/SUB-NOV-6">' + esc(t('heroSubCta')) + '</a></div></section>' +
      '</div>' +
      '<section class="trust" aria-label="' + esc(L({ ar: 'مزايا', en: 'Why Siqaiah' })) + '">' +
        '<div>' + icon('truck') + esc(t('trustSameDay')) + '</div><div>' + icon('stairs') + esc(t('trustFloors')) + '</div><div>' + icon('card') + esc(t('trustPay')) + '</div></section>' +
      '<p class="coverage">' + esc(t('coverageNow')) + ' <b>' + esc(live) + '</b><br>' + esc(t('coverageSoon')) + '</p>' +
      footer();
  }

  function footer() {
    return '<p class="small muted" style="text-align:center;margin:0"><a href="#/ops">' + esc(t('opsTitle')) + '</a> · <button type="button" class="link-btn" data-action="reset" style="color:var(--muted)">' + esc(t('resetDemo')) + '</button></p>';
  }

  function viewCategory(cat, q) {
    var list = D.products.filter(function (p) {
      if (cat !== 'all' && p.cat !== cat && !(cat === 'offers' && p.mosquePack)) return false;
      if (!q) return true;
      var hay = (p.name.ar + ' ' + p.name.en + ' ' + D.brands[p.brand].ar + ' ' + D.brands[p.brand].en + ' ' + p.pack.ar + ' ' + p.pack.en).toLowerCase();
      return hay.indexOf(q.toLowerCase()) >= 0;
    });
    var c = null;
    D.categories.forEach(function (x) { if (x.id === cat) c = x; });
    var title = c ? L(c) : t('allProducts');
    return '<h1 style="font-size:22px;font-weight:800">' + esc(title) + (q ? ' <span class="muted small">“' + esc(q) + '”</span>' : '') + '</h1>' +
      searchBox('q-cat', q) +
      categoryChips(cat) +
      (list.length ? '<div class="grid">' + list.map(productCard).join('') + '</div>' :
        '<div class="panel" style="text-align:center"><p style="margin:0">' + esc(L({ ar: 'لا توجد نتائج', en: 'No results' })) + '</p><a class="btn btn-ghost" href="#/c/all">' + esc(t('allProducts')) + '</a></div>') +
      footer();
  }

  function tiersFor(p) {
    return [
      { qty: 1, free: 0, title: t('oneCarton'), note: t('noteFee') },
      { qty: 5, free: 0, title: t('fiveCartons'), note: t('noteFree') },
      { qty: 10, free: 1, title: t('tenPlusOne'), note: t('noteBest') }
    ];
  }
  function viewProduct(id) {
    var p = product(id);
    if (!p) return viewNotFound();
    if (!pdp || pdp.id !== id) pdp = { id: id, tier: p.noTiers ? -1 : 1, qty: 1, mode: 'once' };
    var canSub = !p.noTiers && p.cat === 'c330';
    var mult = pdp.mode === 'sub' ? 0.95 : 1;
    var unit = Math.round(p.price * mult * 100) / 100;
    var body = '';
    var total;
    if (p.noTiers) {
      total = p.price * pdp.qty;
      body += '<div class="panel" style="flex-direction:row;align-items:center;justify-content:space-between"><b>' + esc(L({ ar: 'الكمية', en: 'Quantity' })) + '</b>' +
        '<div class="stepper"><button type="button" data-action="pdp-qty" data-d="-1" aria-label="' + esc(t('decrease')) + '">' + icon('minus') + '</button><output aria-live="polite">' + pdp.qty + '</output><button type="button" data-action="pdp-qty" data-d="1" aria-label="' + esc(t('increase')) + '">' + icon('plus') + '</button></div></div>';
    } else {
      var tiers = tiersFor(p);
      var tsel = tiers[pdp.tier];
      total = unit * tsel.qty;
      body += '<div role="radiogroup" aria-label="' + esc(t('chooseQty')) + '" style="display:flex;flex-direction:column;gap:10px"><b style="font-size:16px">' + esc(t('chooseQty')) + '</b>' +
        tiers.map(function (x, i) {
          return '<button type="button" class="option" role="radio" aria-checked="' + (i === pdp.tier) + '" data-action="pdp-tier" data-i="' + i + '"><span class="radio"></span><span class="opt-text"><span class="opt-title">' + esc(x.title) + '</span><span class="opt-note">' + esc(x.note) + '</span></span><span class="opt-price">' + money(unit * x.qty) + ' ' + esc(cur()) + '</span></button>';
        }).join('') + '</div>';
      if (canSub) {
        body += '<div class="segmented" role="group" aria-label="' + esc(L({ ar: 'نوع الشراء', en: 'Purchase type' })) + '">' +
          '<button type="button" data-action="pdp-mode" data-mode="once" aria-pressed="' + (pdp.mode === 'once') + '">' + esc(t('buyOnce')) + '</button>' +
          '<button type="button" data-action="pdp-mode" data-mode="sub" aria-pressed="' + (pdp.mode === 'sub') + '">' + esc(t('subscribe')) + '</button></div>';
      }
    }
    var fee = (p.noTiers ? p.cartons * pdp.qty : tiersFor(p)[pdp.tier].qty + tiersFor(p)[pdp.tier].free) >= D.delivery.freeFromCartons ? 0 : D.delivery.fee;
    return '<button type="button" class="link-btn" data-action="back" style="display:inline-flex;align-items:center;gap:4px;color:var(--teal-deep);font-size:14px;align-self:flex-start">' + icon('back', 'flip') + esc(t('back')) + '</button>' +
      '<div class="pdp">' +
        '<div class="pdp-media">' + carton(tint(p), L(p.name)) + '</div>' +
        '<div style="display:flex;flex-direction:column;gap:16px">' +
          '<div style="display:flex;flex-direction:column;gap:6px">' +
            (p.badge ? '<span class="pill pill-gold">' + esc(L(p.badge)) + '</span>' : '') +
            '<h1 class="pdp-title">' + esc(L(p.name)) + '</h1>' +
            '<span class="muted">' + esc(brandName(p)) + ' · ' + esc(L(p.pack)) + '</span>' +
            '<span class="pdp-price">' + money(p.price) + ' ' + esc(cur()) + ' <span class="small muted" style="font-weight:500">' + esc(p.subscription ? t('perMonth') + ' · ' + t('inclVat') : t('inclVat')) + '</span></span>' +
          '</div>' + body +
          '<section class="panel">' +
            '<div class="info-line">' + icon('truck') + '<span>' + esc(t('deliveryToday')) + '</span></div>' +
            '<div class="info-line">' + icon('tag') + '<span>' + esc(t('deliveryFreeRule')) + '</span></div>' +
            '<div class="info-line">' + icon('stairs') + '<span>' + esc(t('deliveryFloors')) + '</span></div>' +
          '</section>' +
          (p.subscription ? '' : '<a class="gift-link" href="#/cart" data-action="gift-hint"><span><b>' + esc(t('giftMosque')) + '</b><small>' + esc(t('giftMosqueText')) + '</small></span>' + icon('fwd', 'flip') + '</a>') +
          '<p class="small muted" style="margin:0">' + esc(t('priceBasis')) + ': ' + esc(p.priceBasis) + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="sticky-bar"><div class="sum"><span class="small muted">' + esc(t('total')) + (fee ? ' + ' + money(fee) + ' ' + esc(t('delivery')) : '') + '</span><b>' + money(total) + ' ' + esc(cur()) + '</b></div>' +
        '<button type="button" class="btn btn-primary" data-action="pdp-add">' + esc(t('addToCart')) + '</button></div>';
  }

  function viewCart() {
    var lines = cartLines();
    if (!lines.length) {
      return '<h1 style="font-size:22px;font-weight:800">' + esc(t('cart')) + '</h1>' +
        '<div class="panel" style="text-align:center;align-items:center;padding:32px 16px">' + '<div style="width:64px;height:64px;color:var(--teal-deep)">' + icon('cart') + '</div>' +
        '<h2 style="font-size:18px">' + esc(t('emptyCart')) + '</h2><p class="muted" style="margin:0">' + esc(t('emptyCartText')) + '</p><a class="btn btn-primary" href="#/">' + esc(t('shopNow')) + '</a></div>';
    }
    var tt = totals(lines);
    var need = Math.max(0, D.delivery.freeFromCartons - tt.cartons);
    return '<h1 style="font-size:22px;font-weight:800">' + esc(t('cart')) + '</h1>' +
      '<div class="two-col">' +
        '<section class="panel" style="padding:4px 14px">' + lines.map(function (l) {
          var p = product(l.id);
          var key = lineKey(l.id, l.mode);
          var meta = money(unitPrice(l)) + ' ' + cur() + ' × ' + l.qty + (l.free ? ' + ' + l.free + ' ' + L({ ar: 'مجانًا', en: 'free' }) : '') + (isSub(l) ? ' · ' + t('monthly') : '');
          return '<div class="line"><div class="thumb-s">' + carton(tint(p)) + '</div>' +
            '<div class="meta"><b>' + esc(L(p.name)) + '</b><span>' + esc(meta) + '</span><span>' + lineCartons(l) + ' ' + esc(t('cartons')) + '</span></div>' +
            '<div class="end"><b>' + money(lineTotal(l)) + '</b>' +
              '<div class="stepper"><button type="button" data-action="line-qty" data-key="' + esc(key) + '" data-d="-1" aria-label="' + esc(t('decrease') + ': ' + L(p.name)) + '">' + icon('minus') + '</button><output>' + l.qty + '</output><button type="button" data-action="line-qty" data-key="' + esc(key) + '" data-d="1" aria-label="' + esc(t('increase') + ': ' + L(p.name)) + '">' + icon('plus') + '</button></div>' +
              '<button type="button" class="link-btn" data-action="line-remove" data-key="' + esc(key) + '">' + esc(t('remove')) + '</button>' +
            '</div></div>';
        }).join('') + '</section>' +
        '<aside class="panel summary">' + summaryRows(tt) +
          (need ? '<div class="small" style="font-weight:700;color:var(--teal-deep)">' + esc(t('addMoreForFree', { n: need })) + '</div><div class="progress" aria-hidden="true"><span style="width:' + Math.round(tt.cartons / D.delivery.freeFromCartons * 100) + '%"></span></div>' : '') +
          '<a class="btn btn-primary btn-block" href="#/checkout">' + esc(t('checkout')) + ' · ' + money(tt.total) + ' ' + esc(cur()) + '</a>' +
        '</aside>' +
      '</div>';
  }
  function summaryRows(tt) {
    return '<div class="summary-row"><span>' + esc(t('subtotal')) + ' (' + tt.cartons + ' ' + esc(t('cartons')) + ')</span><span>' + money(tt.subtotal) + ' ' + esc(cur()) + '</span></div>' +
      '<div class="summary-row"><span>' + esc(t('delivery')) + '</span><span' + (tt.fee ? '' : ' style="color:var(--teal-deep);font-weight:800"') + '>' + (tt.fee ? money(tt.fee) + ' ' + esc(cur()) : esc(t('free'))) + '</span></div>' +
      '<div class="summary-row small muted"><span>' + esc(t('vatIncluded')) + '</span><span>' + money(tt.vat) + ' ' + esc(cur()) + '</span></div>' +
      '<div class="summary-row total"><span>' + esc(t('total')) + '</span><span>' + money(tt.total) + ' ' + esc(cur()) + '</span></div>';
  }

  function ensureCheckout() {
    if (!co) co = { recipient: 'home', zone: state.zone, building: '', floor: '', elevator: true, mosque: '', phone: '', slot: '', pay: 'mada', errors: {} };
    if (!zone(co.zone)) co.zone = state.zone;
  }
  function viewCheckout() {
    var lines = cartLines();
    if (!lines.length) { go('/cart'); return null; }
    ensureCheckout();
    var z = zone(co.zone);
    var tt = totals(lines);
    var e = co.errors || {};
    var slots = slotOptions();
    if (!slots.some(function (s) { return s.key === co.slot; })) co.slot = '';
    var cityGroups = Object.keys(D.cities).map(function (c) {
      return '<optgroup label="' + esc(L(D.cities[c])) + '">' + D.zones.filter(function (q) { return q.city === c; }).map(function (q) {
        return '<option value="' + q.id + '"' + (q.id === co.zone ? ' selected' : '') + '>' + esc(L(q)) + (q.live ? '' : ' — ' + esc(t('comingSoon'))) + '</option>';
      }).join('') + '</optgroup>';
    }).join('');
    function field(id, label, input, err) {
      return '<div class="field' + (err ? ' invalid' : '') + '"><label for="' + id + '">' + esc(label) + '</label>' + input + (err ? '<span class="err" id="' + id + '-err">' + esc(err) + '</span>' : '') + '</div>';
    }
    function inp(id, name, val, extra) {
      return '<input id="' + id + '" data-field="' + name + '" value="' + esc(val) + '"' + (e[name] ? ' aria-invalid="true" aria-describedby="' + id + '-err"' : '') + ' ' + (extra || '') + '>';
    }
    var addr = co.recipient === 'home'
      ? '<div class="fields-2">' + field('f-bldg', t('building'), inp('f-bldg', 'building', co.building, 'autocomplete="address-line1" inputmode="numeric"'), e.building) + field('f-floor', t('floor'), inp('f-floor', 'floor', co.floor, 'inputmode="numeric"'), e.floor) + '</div>' +
        '<label class="check"><input type="checkbox" data-field="elevator"' + (co.elevator ? ' checked' : '') + '>' + esc(t('elevator')) + '</label>'
      : field('f-mosque', t('mosqueName'), inp('f-mosque', 'mosque', co.mosque, 'autocomplete="off"'), e.mosque) + '<p class="small muted" style="margin:0">' + esc(t('mosqueHint')) + '</p>';
    return '<h1 style="font-size:22px;font-weight:800">' + esc(t('checkout')) + '</h1>' +
      (Object.keys(e).length ? '<div class="alert alert-warn" role="alert">' + esc(t('fixErrors')) + '</div>' : '') +
      '<div class="two-col">' +
        '<div style="display:flex;flex-direction:column;gap:16px">' +
          '<section class="panel"><h2 style="font-size:16px;font-weight:800">' + esc(t('whereTo')) + '</h2>' +
            '<div class="segmented" role="group" aria-label="' + esc(t('whereTo')) + '"><button type="button" data-action="recipient" data-v="home" aria-pressed="' + (co.recipient === 'home') + '">' + esc(t('myHome')) + '</button><button type="button" data-action="recipient" data-v="mosque" aria-pressed="' + (co.recipient === 'mosque') + '">' + esc(t('aMosque')) + '</button></div>' +
            field('f-zone', t('district'), '<select id="f-zone" data-field="zone">' + cityGroups + '</select>') +
            (z && !z.live ? notCoveredAlert(z) : '') +
            addr +
            field('f-phone', t('phone'), inp('f-phone', 'phone', co.phone, 'type="tel" inputmode="tel" autocomplete="tel" placeholder="' + esc(t('phoneHint')) + '" dir="ltr"'), e.phone) +
          '</section>' +
          '<section class="panel"><h2 style="font-size:16px;font-weight:800" id="slot-h">' + esc(t('slot')) + '</h2>' +
            (e.slot ? '<span class="err" style="color:var(--bad);font-size:12px;font-weight:700">' + esc(e.slot) + '</span>' : '') +
            '<div class="slots" role="radiogroup" aria-labelledby="slot-h">' + slots.map(function (s) {
              return '<button type="button" class="slot" role="radio" aria-checked="' + (s.key === co.slot) + '" data-action="slot" data-key="' + s.key + '"><b>' + esc(s.dayLabel) + '</b><span>' + esc(L(s.slot)) + '</span></button>';
            }).join('') + '</div></section>' +
          '<section class="panel"><h2 style="font-size:16px;font-weight:800">' + esc(t('payment')) + '</h2>' +
            ['mada', 'applePay', 'card'].map(function (m) {
              return '<label class="pay"><input type="radio" name="pay" value="' + m + '" data-field="pay"' + (co.pay === m ? ' checked' : '') + '>' + esc(t(m)) + '</label>';
            }).join('') + '</section>' +
        '</div>' +
        '<aside class="panel summary"><h2 style="font-size:16px;font-weight:800">' + esc(t('cart')) + '</h2>' +
          lines.map(function (l) {
            var p = product(l.id);
            return '<div class="summary-row small"><span>' + esc(L(p.name)) + ' × ' + l.qty + (l.free ? ' (+' + l.free + ')' : '') + '</span><span>' + money(lineTotal(l)) + '</span></div>';
          }).join('') +
          summaryRows(tt) +
          '<button type="button" class="btn btn-primary btn-block" data-action="place-order"' + (z && z.live ? '' : ' disabled') + '>' + esc(t('placeOrder')) + ' · ' + money(tt.total) + ' ' + esc(cur()) + '</button>' +
          '<p class="small muted" style="margin:0">' + esc(t('demoNote')) + '</p>' +
        '</aside>' +
      '</div>';
  }

  function validate() {
    var e = {};
    if (co.recipient === 'home') {
      if (!co.building.trim()) e.building = t('required');
      if (!co.floor.trim()) e.floor = t('required');
    } else if (!co.mosque.trim()) e.mosque = t('required');
    if (!/^05\d{8}$/.test(co.phone.replace(/\s+/g, ''))) e.phone = t('phoneInvalid');
    if (!co.slot) e.slot = t('required');
    return e;
  }
  function placeOrder() {
    ensureCheckout();
    var z = zone(co.zone);
    if (!z || !z.live) return;
    co.errors = validate();
    if (Object.keys(co.errors).length) {
      render();
      var first = document.querySelector('[aria-invalid="true"]') || document.querySelector('.slots');
      if (first) first.focus();
      return;
    }
    var lines = cartLines();
    var tt = totals(lines);
    var sel = null;
    slotOptions().forEach(function (s) { if (s.key === co.slot) sel = s; });
    var n = riyadhNow();
    var no = 'SQ-' + String(n.y).slice(2) + ('0' + n.m).slice(-2) + ('0' + n.d).slice(-2) + '-' + String(Math.floor(1000 + Math.random() * 9000));
    var order = {
      no: no,
      createdAt: new Date().toISOString(),
      zone: z.id,
      recipient: co.recipient,
      building: co.building, floor: co.floor, elevator: co.elevator, mosque: co.mosque, phone: co.phone,
      slotId: sel.slot.id, slotOffset: sel.offset, slotDate: dateFor(sel.offset).toISOString(),
      pay: co.pay,
      lines: lines.map(function (l) { return { id: l.id, qty: l.qty, free: l.free || 0, mode: l.mode, unit: unitPrice(l), total: lineTotal(l), cartons: lineCartons(l) }; }),
      subtotal: tt.subtotal, fee: tt.fee, total: tt.total, cartons: tt.cartons,
      status: 'new'
    };
    state.orders.unshift(order);
    state.cart = [];
    save();
    co = null;
    go('/order/' + encodeURIComponent(no));
  }

  function slotText(o) {
    var s = null;
    D.slots.forEach(function (x) { if (x.id === o.slotId) s = x; });
    return fmtDate(new Date(o.slotDate)) + ' · ' + (s ? L(s) : '');
  }
  function recipientText(o) {
    var z = zone(o.zone);
    var where = z ? zoneLabel(z) : o.zone;
    return o.recipient === 'mosque' ? L({ ar: 'مسجد: ', en: 'Mosque: ' }) + o.mosque + ' — ' + where
      : L({ ar: 'مبنى ', en: 'Building ' }) + o.building + L({ ar: '، الدور ', en: ', floor ' }) + o.floor + ' — ' + where;
  }
  function findOrder(no) { for (var i = 0; i < state.orders.length; i++) if (state.orders[i].no === no) return state.orders[i]; return null; }

  function viewOrder(no) {
    var o = findOrder(no);
    if (!o) return viewNotFound();
    return '<section class="panel confirm" style="gap:14px;padding:28px 16px"><div class="tick">' + icon('check') + '</div>' +
      '<h1 style="font-family:var(--display);font-size:28px">' + esc(t('orderPlaced')) + '</h1>' +
      '<dl class="kv"><dt>' + esc(t('orderNo')) + '</dt><dd dir="ltr" style="text-align:start">' + esc(o.no) + '</dd>' +
        '<dt>' + esc(t('eta')) + '</dt><dd>' + esc(slotText(o)) + '</dd>' +
        '<dt>' + esc(t('recipient')) + '</dt><dd>' + esc(recipientText(o)) + '</dd>' +
        '<dt>' + esc(t('cartons')) + '</dt><dd>' + o.cartons + '</dd>' +
        '<dt>' + esc(t('total')) + '</dt><dd>' + money(o.total) + ' ' + esc(cur()) + '</dd></dl>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><a class="btn btn-primary" href="#/">' + esc(t('backHome')) + '</a><a class="btn btn-ghost" href="#/orders">' + esc(t('viewOrders')) + '</a></div></section>';
  }

  function statusLabel(s) { return t(s === 'out' ? 'stOut' : s === 'done' ? 'stDone' : 'stNew'); }
  function viewOrders() {
    if (!state.orders.length) {
      return '<h1 style="font-size:22px;font-weight:800">' + esc(t('account')) + '</h1><div class="panel" style="text-align:center;align-items:center"><p style="margin:0">' + esc(t('noOrders')) + '</p><a class="btn btn-primary" href="#/">' + esc(t('shopNow')) + '</a></div>';
    }
    return '<h1 style="font-size:22px;font-weight:800">' + esc(t('account')) + '</h1>' +
      state.orders.map(function (o) {
        return '<article class="panel"><div class="summary-row"><b dir="ltr">' + esc(o.no) + '</b><span class="pill pill-mist">' + esc(statusLabel(o.status)) + '</span></div>' +
          '<span class="small muted">' + esc(slotText(o)) + '</span><span class="small">' + esc(recipientText(o)) + '</span>' +
          '<div class="summary-row"><span>' + o.cartons + ' ' + esc(t('cartons')) + '</span><b>' + money(o.total) + ' ' + esc(cur()) + '</b></div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-ghost" href="#/order/' + encodeURIComponent(o.no) + '">' + esc(L({ ar: 'التفاصيل', en: 'Details' })) + '</a><button type="button" class="btn btn-primary" data-action="reorder" data-no="' + esc(o.no) + '">' + esc(t('reorder')) + '</button></div></article>';
      }).join('');
  }

  function viewOps() {
    var os = state.orders;
    var revenue = os.reduce(function (s, o) { return s + o.total; }, 0);
    var cartons = os.reduce(function (s, o) { return s + o.cartons; }, 0);
    var aov = os.length ? revenue / os.length : 0;
    function kpi(label, value) { return '<div class="kpi"><span>' + esc(label) + '</span><b>' + value + '</b></div>'; }
    function bars(title, items) {
      var max = Math.max.apply(null, items.map(function (i) { return i.v; }).concat([1]));
      return '<section class="panel"><h2 style="font-size:16px;font-weight:800">' + esc(title) + '</h2><div class="bars">' + items.map(function (i) {
        return '<div class="bar-row"><span>' + esc(i.k) + '</span><div class="track"><span style="width:' + Math.round(i.v / max * 100) + '%"></span></div><b>' + i.v + '</b></div>';
      }).join('') + '</div></section>';
    }
    var byZone = D.zones.filter(function (z) { return z.live; }).map(function (z) { return { k: L(z), v: os.filter(function (o) { return o.zone === z.id; }).length }; });
    var bySlot = D.slots.map(function (s) { return { k: L(s), v: os.filter(function (o) { return o.slotId === s.id; }).length }; });
    return '<h1 style="font-size:22px;font-weight:800">' + esc(t('opsTitle')) + '</h1>' +
      '<div class="kpis">' + kpi(t('opsOrders'), os.length) + kpi(t('opsCartons'), cartons) + kpi(t('opsRevenue'), Math.round(revenue).toLocaleString('en-US') + ' ' + esc(cur())) + kpi(t('opsAov'), money(aov) + ' ' + esc(cur())) + '</div>' +
      (os.length ? '<div class="home-split">' + bars(t('byDistrict'), byZone) + bars(t('bySlot'), bySlot) + '</div>' +
        '<div class="table-wrap"><table><thead><tr><th>' + esc(t('orderNo')) + '</th><th>' + esc(t('district')) + '</th><th>' + esc(t('eta')) + '</th><th>' + esc(t('recipient')) + '</th><th>' + esc(t('cartons')) + '</th><th>' + esc(t('total')) + '</th><th>' + esc(t('status')) + '</th></tr></thead><tbody>' +
        os.map(function (o) {
          var z = zone(o.zone);
          return '<tr><td dir="ltr">' + esc(o.no) + '</td><td>' + esc(z ? L(z) : o.zone) + '</td><td>' + esc(slotText(o)) + '</td><td>' + esc(o.recipient === 'mosque' ? L({ ar: 'مسجد', en: 'Mosque' }) : L({ ar: 'منزل', en: 'Home' })) + '</td><td>' + o.cartons + '</td><td>' + money(o.total) + '</td>' +
            '<td><label class="visually-hidden" for="st-' + esc(o.no) + '">' + esc(t('status')) + '</label><select id="st-' + esc(o.no) + '" data-status="' + esc(o.no) + '">' + ['new', 'out', 'done'].map(function (s) { return '<option value="' + s + '"' + (o.status === s ? ' selected' : '') + '>' + esc(statusLabel(s)) + '</option>'; }).join('') + '</select></td></tr>';
        }).join('') + '</tbody></table></div>'
        : '<div class="panel" style="text-align:center"><p style="margin:0">' + esc(t('opsEmpty')) + '</p></div>') +
      '<div><button type="button" class="btn btn-ghost" data-action="reset">' + esc(t('resetDemo')) + '</button></div>';
  }

  function viewNotFound() {
    return '<div class="panel" style="text-align:center;align-items:center"><h1 style="font-size:20px">' + esc(t('notFound')) + '</h1><a class="btn btn-primary" href="#/">' + esc(t('home2')) + '</a></div>';
  }

  /* ---------- sheet: district picker ---------- */
  function openZones() {
    var root = document.getElementById('sheet-root');
    var html = '<div class="sheet-backdrop" data-action="close-sheet"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="zones-h">' +
      '<div class="sheet-head"><h2 id="zones-h">' + esc(t('chooseDistrict')) + '</h2><button type="button" class="icon-btn" data-action="close-sheet" aria-label="' + esc(t('closeSheet')) + '">' + icon('close') + '</button></div>' +
      Object.keys(D.cities).map(function (c) {
        return '<div class="city-title">' + esc(L(D.cities[c])) + '</div>' + D.zones.filter(function (z) { return z.city === c; }).map(function (z) {
          return '<button type="button" class="zone" role="radio" aria-checked="' + (z.id === state.zone) + '" data-action="pick-zone" data-zone="' + z.id + '"><span>' + esc(L(z)) + '</span><small class="' + (z.live ? 'live' : 'soon') + '">' + esc(z.live ? t('openNow') : L(z.opens)) + '</small></button>';
        }).join('');
      }).join('') + '</div></div>';
    root.innerHTML = html;
    var first = root.querySelector('[aria-checked="true"]') || root.querySelector('.zone');
    if (first) first.focus();
  }
  function closeSheet() { document.getElementById('sheet-root').innerHTML = ''; }

  /* ---------- toast ---------- */
  var toastTimer = null;
  function toast(msg) {
    var root = document.getElementById('toast-root');
    root.innerHTML = '<div class="toast">' + esc(msg) + '</div>';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { root.innerHTML = ''; }, 1800);
  }

  function markDots() {
    var dots = document.querySelectorAll('.dots button');
    for (var i = 0; i < dots.length; i++) {
      dots[i].classList.toggle('on', i === heroIndex);
      if (i === heroIndex) dots[i].setAttribute('aria-current', 'true'); else dots[i].removeAttribute('aria-current');
    }
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-action]');
    if (!el) return;
    var a = el.getAttribute('data-action');
    if (a === 'close-sheet') {
      if (el.classList.contains('sheet-backdrop') && ev.target !== el) return; // click inside the sheet
      closeSheet(); return;
    }
    if (a === 'back') { if (window.history.length > 1) window.history.back(); else go('/'); return; }
    if (a === 'lang') { state.lang = state.lang === 'ar' ? 'en' : 'ar'; save(); render(); return; }
    if (a === 'zones') { openZones(); return; }
    if (a === 'pick-zone') {
      state.zone = el.getAttribute('data-zone'); save();
      if (co) co.zone = state.zone;
      closeSheet(); render(); return;
    }
    if (a === 'waitlist') {
      var zid = el.getAttribute('data-zone');
      if (state.waitlist.indexOf(zid) < 0) state.waitlist.push(zid);
      save(); render(); toast(t('waitlisted')); return;
    }
    if (a === 'quick-add') { addToCart(el.getAttribute('data-id'), 1, 0, 'once'); return; }
    if (a === 'hero') {
      heroIndex = +el.getAttribute('data-i');
      var track = document.querySelector('.hero-track');
      if (track) track.scrollTo({ left: (state.lang === 'ar' ? -1 : 1) * heroIndex * track.clientWidth });
      markDots(); return;
    }
    if (a === 'pdp-tier') { pdp.tier = +el.getAttribute('data-i'); render(); return; }
    if (a === 'pdp-mode') { pdp.mode = el.getAttribute('data-mode'); render(); return; }
    if (a === 'pdp-qty') { pdp.qty = Math.max(1, Math.min(50, pdp.qty + (+el.getAttribute('data-d')))); render(); return; }
    if (a === 'pdp-add') {
      var p = product(pdp.id);
      if (p.noTiers) addToCart(p.id, pdp.qty, 0, p.subscription ? 'sub' : 'once');
      else { var tr = tiersFor(p)[pdp.tier]; addToCart(p.id, tr.qty, tr.free, pdp.mode); }
      render(); return;
    }
    if (a === 'gift-hint') { ensureCheckout(); co.recipient = 'mosque'; return; }
    if (a === 'line-qty' || a === 'line-remove') {
      var key = el.getAttribute('data-key');
      state.cart = state.cart.filter(function (l) {
        if (lineKey(l.id, l.mode) !== key) return true;
        if (a === 'line-remove') return false;
        l.qty += +el.getAttribute('data-d');
        if (l.qty <= 0) return false;
        if (l.free && l.qty < 10) l.free = 0; // the "+1 free" needs 10 paid cartons
        return true;
      });
      save(); render(); return;
    }
    if (a === 'recipient') { ensureCheckout(); co.recipient = el.getAttribute('data-v'); co.errors = {}; render(); return; }
    if (a === 'slot') { ensureCheckout(); co.slot = el.getAttribute('data-key'); if (co.errors) delete co.errors.slot; render(); var b = document.querySelector('[data-key="' + co.slot + '"]'); if (b) b.focus(); return; }
    if (a === 'place-order') { placeOrder(); return; }
    if (a === 'reorder') {
      var o = findOrder(el.getAttribute('data-no'));
      if (o) { o.lines.forEach(function (l) { if (product(l.id)) addToCart(l.id, l.qty, l.free, l.mode); }); go('/cart'); }
      return;
    }
    if (a === 'reset') {
      if (window.confirm(t('resetConfirm'))) { var lang = state.lang; state = clone(defaults); state.lang = lang; save(); co = null; pdp = null; go('/'); render(); }
      return;
    }
  });

  document.addEventListener('input', function (ev) {
    var f = ev.target.getAttribute && ev.target.getAttribute('data-field');
    if (!f || !co) return;
    if (f === 'building' || f === 'floor' || f === 'mosque' || f === 'phone') {
      co[f] = ev.target.value;
      if (co.errors && co.errors[f]) {
        // clear this field's error once the person edits it
        delete co.errors[f];
        var wrap = ev.target.closest('.field');
        if (wrap) { wrap.classList.remove('invalid'); var er = wrap.querySelector('.err'); if (er) er.remove(); }
        ev.target.removeAttribute('aria-invalid');
      }
    }
  });
  document.addEventListener('change', function (ev) {
    var el = ev.target;
    if (el.hasAttribute && el.hasAttribute('data-status')) {
      var o = findOrder(el.getAttribute('data-status'));
      if (o) { o.status = el.value; save(); }
      return;
    }
    var f = el.getAttribute && el.getAttribute('data-field');
    if (!f || !co) return;
    if (f === 'zone') { co.zone = el.value; state.zone = el.value; save(); render(); }
    else if (f === 'elevator') co.elevator = el.checked;
    else if (f === 'pay') co.pay = el.value;
  });
  document.addEventListener('submit', function (ev) {
    var form = ev.target;
    if (!form.hasAttribute('data-search')) return;
    ev.preventDefault();
    var q = (form.querySelector('input').value || '').trim();
    go('/c/all' + (q ? '?q=' + encodeURIComponent(q) : ''));
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && document.getElementById('sheet-root').innerHTML) closeSheet();
  });

  window.addEventListener('hashchange', function () {
    var page = parseHash().parts[0] || '';
    if (page !== 'p') pdp = null;
    render();
    window.scrollTo(0, 0);
  });

  render();
})();
