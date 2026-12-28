/* granuly-v2 (v1 + G1-01, G1-07): zeodeo-landing 1.0.7 script (zdl.1.0.7.js) adapted for the pellets prototype.
   Changes against the plugin: pack pills instead of colours (price follows the pack, photos do not change), one gallery,
   no room visualiser and no video guide (those blocks are text cards), the basket is a demo (no request to WooCommerce:
   the same toast, the header counter from the f7da066 demo), wishlist toggles locally, notes switch for Nadya. */
(function () {
  'use strict';
  function zdlFail(n, e) { if (window.console && console.error) console.error('[zeodeo-landing] block ' + n + ' failed:', e); }
  var root = document.getElementById('zdl');
  if (!root) return;
  var D = window.zdlData || {};
  var $ = function (s, r) { return (r || root).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || root).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- notes for Nadya: one switch hides every note and text card (class on body) ---------- */
  var ndBtn = $('[data-nd-toggle]'), ndPlace = null;
  try {
    if (ndBtn) ndBtn.addEventListener('click', function () {
      var off = !document.body.classList.contains('nd-off');
      document.body.classList.toggle('nd-off', off);
      ndBtn.setAttribute('aria-pressed', off ? 'true' : 'false');
      ndBtn.textContent = off ? 'Заметки' : 'Скрыть заметки';
      if (off) ndBtn.setAttribute('aria-label', 'Показать заметки'); else ndBtn.removeAttribute('aria-label');
      if (ndPlace) ndPlace();
    });
  } catch (e) { zdlFail(0, e); }

  /* ---------- deferred media (as in the plugin) ---------- */
  function wake(el) {
    if (el.hasAttribute('data-lz-bg')) { el.classList.add('bg-on'); el.removeAttribute('data-lz-bg'); return; }
    var ss = el.getAttribute('data-srcset'), src = el.getAttribute('data-src'), po = el.getAttribute('data-poster');
    if (ss) { el.srcset = ss; el.removeAttribute('data-srcset'); }
    if (src) { el.src = src; el.removeAttribute('data-src'); }
    if (po) { el.poster = po; el.removeAttribute('data-poster'); }
    el.removeAttribute('data-lz');
  }
  var lzEls = $$('[data-lz], [data-lz-bg]');
  function lzTarget(el) { return el.closest('[data-shorts-track]') || el; }
  var lzIo = null;
  try {
    if ('IntersectionObserver' in window) {
      lzIo = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          lzIo.unobserve(e.target);
          if (e.target.hasAttribute('data-shorts-track')) $$('[data-lz]', e.target).forEach(wake); else wake(e.target);
        });
      }, { rootMargin: '400px 0px' });
      var seenT = [];
      lzEls.forEach(function (el) { var t = lzTarget(el); if (seenT.indexOf(t) < 0) { seenT.push(t); lzIo.observe(t); } });
    } else lzEls.forEach(wake);
  } catch (e) { zdlFail(1, e); }
  function wakeAll() { $$('[data-lz], [data-lz-bg]').forEach(function (el) { if (lzIo) lzIo.unobserve(lzTarget(el)); wake(el); }); }
  try { window.addEventListener('beforeprint', wakeAll); } catch (e) { zdlFail(2, e); }
  function onFirstScroll() {
    if (window.scrollY < 200) return;
    window.removeEventListener('scroll', onFirstScroll);
    (window.requestIdleCallback || function (f) { return setTimeout(f, 200); })(wakeAll);
  }
  try { window.addEventListener('scroll', onFirstScroll, { passive: true }); } catch (e) { zdlFail(3, e); }

  /* ---------- one pack for the whole page ---------- */
  var PACKS = D.packs || [];
  var pack = 0;
  var PRODUCT = D.product || '';

  /* ---------- radio groups: arrow keys move and select, one Tab stop per group ---------- */
  function setRadios(btns, on) {
    btns.forEach(function (x) {
      var sel = x === on;
      x.classList.toggle('is-on', sel);
      x.setAttribute('aria-checked', sel ? 'true' : 'false');
      x.tabIndex = sel ? 0 : -1;
    });
  }
  function radioKeys(group, onPick) {
    group.addEventListener('keydown', function (e) {
      var items = $$('[role=radio]', group);
      var i = items.indexOf(document.activeElement);
      if (i < 0) return;
      var n = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % items.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + items.length) % items.length;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = items.length - 1;
      if (n === null) return;
      e.preventDefault();
      items[n].focus();
      onPick(items[n]);
    });
  }

  /* ---------- gallery: big photo, thumbs, dots, swipe; one set for every pack ---------- */
  var GAL = [
    { f: 'p1', w: 1200, s: 600, alt: PRODUCT },
    { f: 'p2', w: 1200, s: 600, alt: '1 pack of zeodeo zeolite pellets' },
    { f: 'p3', w: 1200, s: 600, alt: 'Dual-layer litter tray with zeolite pellets' },
    { f: 'life1', w: 1200, s: 600, alt: 'A woman with a cup of tea in the living room, the cat at her feet and the litter tray beside them' },
    { f: 'p4', w: 1200, s: 600, alt: 'Litter scoop' }
  ];
  var gMain = $('[data-gal-main]'), gImg = $('[data-gal-img]'), gN = $('[data-gal-n]');
  var thumbs = $$('[data-gal-thumbs] .thumb');
  var dots = $$('[data-gal-dots] .gal__dot');
  var gIdx = 0, gReq = 0, gFades = [];
  var GFADE_MS = reduce ? 0 : 200;
  function gSrc(i) { return 'img/gallery/' + GAL[i].f + '.webp'; }
  function gSet(i) { var g = GAL[i]; return 'img/gallery/600/' + g.f + '.webp ' + g.s + 'w, img/gallery/' + g.f + '.webp ' + g.w + 'w'; }
  /* swap only after the new picture is decoded, faded in over the shown one (TASTE-21: no white flash) */
  function showPhoto(i) {
    gIdx = (i + GAL.length) % GAL.length;
    var my = ++gReq, src = gSrc(gIdx), alt = GAL[gIdx].alt;
    thumbs.concat(dots).forEach(function (t) { var on = +(t.getAttribute('data-i') || t.getAttribute('data-dot')) === gIdx; t.classList.toggle('is-on', on); t.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    if (gN) gN.textContent = String(gIdx + 1);
    var set = gSet(gIdx);
    var top = new Image();
    top.className = 'gal__fade'; top.alt = ''; top.setAttribute('aria-hidden', 'true');
    top.sizes = gImg.sizes; top.srcset = set; top.src = src;
    var shown = function () {
      if (my !== gReq) { return; }
      gImg.parentNode.insertBefore(top, gImg.nextSibling);
      gFades.push(top);
      requestAnimationFrame(function () { requestAnimationFrame(function () { top.classList.add('is-in'); }); });
      setTimeout(function () {
        if (my !== gReq) return;
        gImg.srcset = set; gImg.src = src; gImg.alt = alt;
        var drop = function () { if (my !== gReq) return; gFades.forEach(function (f) { f.remove(); }); gFades = []; };
        (gImg.decode ? gImg.decode() : Promise.resolve()).then(drop, drop);
      }, GFADE_MS + 30);
    };
    (top.decode ? top.decode() : new Promise(function (r) { top.onload = top.onerror = r; })).then(shown, shown);
  }
  try {
    thumbs.forEach(function (t, n) {
      t.setAttribute('aria-label', 'Photo ' + (n + 1) + ' of ' + thumbs.length);
      t.addEventListener('click', function () { showPhoto(n); });
    });
    dots.forEach(function (d, n) { d.addEventListener('click', function () { showPhoto(n); }); });
  } catch (e) { zdlFail(4, e); }
  var thumbsBox = $('[data-gal-thumbs]');
  try {
    if (thumbsBox) thumbsBox.addEventListener('keydown', function (e) {
      var i = thumbs.indexOf(document.activeElement);
      if (i < 0) return;
      var n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
      if (n === null) return;
      e.preventDefault();
      n = (n + thumbs.length) % thumbs.length;
      thumbs[n].focus(); showPhoto(n);
    });
    if (gMain) {
      var sx = null, sy = 0;
      gMain.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
      gMain.addEventListener('touchend', function (e) {
        if (sx === null) return;
        var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        sx = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) showPhoto(gIdx + (dx < 0 ? 1 : -1));
      }, { passive: true });
    }
  } catch (e) { zdlFail(5, e); }
  var warmed = {};
  function warmPhoto(i) { var n = (i + GAL.length) % GAL.length, u = gSrc(n); if (!warmed[u]) { warmed[u] = 1; var im = new Image(); im.sizes = gImg.sizes; im.srcset = gSet(n); im.src = u; } }
  try {
    /* v3: the next photo is warmed on the first touch or hover of the gallery, not on idle after load
       (keeps the first load of the phone in the 400 KB budget) */
    if (gMain) ['pointerenter', 'pointerdown', 'touchstart'].forEach(function (ev) {
      gMain.addEventListener(ev, function () { warmPhoto(gIdx + 1); warmPhoto(gIdx - 1); }, { once: true, passive: true });
    });
    /* v4 (G3-03): also on the first scroll or tap anywhere, so a slow network has the next photo before the first swipe */
    ['scroll', 'pointerdown'].forEach(function (ev) {
      window.addEventListener(ev, function () { warmPhoto(gIdx + 1); }, { once: true, passive: true });
    });
  } catch (e) { zdlFail(10, e); }

  /* ---------- pack: the pills change the price in the first screen, in #ready and in the sticky bar ---------- */
  var packBtns = $$('[data-pack]');
  var packNames = $$('[data-pack-name]');
  function setPack(i) {
    pack = i;
    setRadios(packBtns, packBtns[i]);
    packNames.forEach(function (n) { n.textContent = PACKS[i] ? PACKS[i].name : ''; });
    showTotal(qty()); fixTotalWidth(); refreshBuy();
  }
  try {
    packBtns.forEach(function (b, i) { b.addEventListener('click', function () { setPack(i); showSum(); }); });
    if (packBtns[0]) radioKeys(packBtns[0].parentNode, function (b) { setPack(packBtns.indexOf(b)); });
  } catch (e) { zdlFail(7, e); }

  /* ---------- quantity: buttons or typed number, 1-99 ---------- */
  var qtyVal = $('[data-qty-val]');
  function qty() { return Math.max(1, Math.min(99, parseInt(qtyVal.value, 10) || 1)); }
  var F = D.fmt || { symbol: '£', decimals: 2, dec: '.', thou: ',', format: '%1$s%2$s' };
  var totalEl = $('[data-total]'), totalSticky = $('[data-total-sticky]');
  var foldEl = $('.pdp__fold-price'), readyEl = $('.ready__price'), readyPack = $('.ready__pack');
  function unitCents() { var c = PACKS[pack]; return c && c.cents > 0 ? c.cents : 0; }
  var sumEl = $('[data-sum]'), stickyPack = $('.stickybar__pack'), stickyProdPack = $('.stickybar__prod [data-pack-name]');
  function packsIn(p) { return p ? (parseInt(p.name, 10) || 1) : 1; }
  /* v3: on a short screen the line with the number of packs can sit under the bottom edge after a pill tap; bring it in */
  function showSum() {
    if (!sumEl) return;
    var b = sumEl.getBoundingClientRect(), gap = b.bottom + 12 - window.innerHeight;
    if (gap > 0 && b.top > 0) window.scrollBy({ top: gap, behavior: 'smooth' });
  }
  function money(c) {
    var d = +F.decimals || 0, neg = c < 0; c = Math.abs(c);
    var n = (c / 100).toFixed(d).split('.'), ip = n[0].replace(/\B(?=(\d{3})+(?!\d))/g, F.thou || '');
    var num = (neg ? '-' : '') + ip + (d ? (F.dec || '.') + n[1] : '');
    return String(F.format || '%1$s%2$s').replace('%1$s', F.symbol).replace('%2$s', num);
  }
  function showTotal(n) {
    var u = unitCents();
    if (!u) { return; }
    var t = money(u * n);
    var hT = t + (n > 1 ? '<span class="sr">, total for ' + n + ' × ' + PACKS[pack].name + '</span>' : '');
    if (totalEl && totalEl.innerHTML !== hT) totalEl.innerHTML = hT;
    if (totalSticky && totalSticky.textContent !== t) totalSticky.textContent = t;
    /* v3: how many packs go to the basket, and "3 × 2 Pack" in the phone sticky bar */
    var per = packsIn(PACKS[pack]), all = per * n, nm = PACKS[pack].name;
    var sumT = (n > 1 ? n + ' × ' + nm + ' = ' : '') + all + (all === 1 ? ' pack' : ' packs') + ' · ' + t;
    if (sumEl && sumEl.textContent !== sumT) sumEl.textContent = sumT;
    /* v4 (G3-01): the same "3 × 2 Pack" in the desktop sticky line next to the total */
    var lbl = n > 1 ? n + ' × ' + nm : nm;
    if (stickyPack) stickyPack.textContent = lbl;
    if (stickyProdPack) stickyProdPack.textContent = lbl;
    /* only on a real change, so a quantity tap does not touch the unit prices elsewhere on the page */
    if (foldEl && foldEl.textContent !== money(u)) foldEl.textContent = money(u);
    /* v7 (G6-02): #ready shows what the first screen and the sticky bar show: "2 × 2 Pack" and the total */
    if (readyEl && readyEl.textContent !== t) readyEl.textContent = t;
    if (readyPack && readyPack.textContent !== lbl) readyPack.textContent = lbl;
  }
  /* the price slot keeps the width of the largest total of the largest pack, so the row never moves */
  function fixTotalWidth() {
    if (!totalEl) return;
    var cur = totalEl.innerHTML; totalEl.style.minWidth = '';
    var maxC = 1; PACKS.forEach(function (p) { maxC = Math.max(maxC, p.cents); });
    totalEl.textContent = money(maxC * 99);
    var w = totalEl.getBoundingClientRect().width;
    totalEl.innerHTML = cur; totalEl.style.minWidth = Math.ceil(w) + 'px';
  }
  function commitQty(n) { qtyVal.value = String(Math.max(1, Math.min(99, Math.floor(n) || 1))); showTotal(+qtyVal.value); }
  try {
    $$('[data-qty]').forEach(function (b) {
      b.addEventListener('click', function () { commitQty(qty() + parseInt(b.getAttribute('data-qty'), 10)); });
    });
    qtyVal.addEventListener('input', function () { qtyVal.value = qtyVal.value.replace(/\D/g, '').slice(0, 2); if (qtyVal.value) showTotal(qty()); });
    /* v3: price per pack under each pill, from the product prices */
    var basePer = PACKS[0] && PACKS[0].cents > 0 ? Math.round(PACKS[0].cents / packsIn(PACKS[0])) : 0;
    packBtns.forEach(function (b, i) {
      var e = b.querySelector('.opt__per'), p = PACKS[i];
      if (e && p && p.cents > 0) {
        var per = Math.round(p.cents / packsIn(p));
        e.textContent = money(per) + ' per pack';
        /* v5: a price per pack below the single pack is coloured as a saving */
        e.classList.toggle('opt__per--save', basePer > 0 && per < basePer);
      }
    });
    fixTotalWidth();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fixTotalWidth);
    showTotal(1);
    window.addEventListener('resize', fixTotalWidth);
    qtyVal.addEventListener('blur', function () { commitQty(qty()); });
    qtyVal.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); commitQty(qty()); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); commitQty(qty() + 1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); commitQty(qty() - 1); }
    });
  } catch (e) { zdlFail(11, e); }

  /* ---------- basket (demo): no request leaves the page; same toast as the plugin, header counter as in f7da066 ---------- */
  var toast = $('[data-toast]'), toastTimer;
  var calcName = { small: '1 small cat', medium: '1 medium cat', two: '2 cats', three: '3 cats' };
  var T = D.i18n || {};
  var count = 0;
  var cart = $('[data-cart]'), cartN = $('[data-cart-count]');
  function itemName(b) {
    var k = b.getAttribute('data-add');
    if (k === 'box') return PRODUCT + ', ' + (PACKS[pack] ? PACKS[pack].name : '');
    if (k === 'supply') { var on = $('[data-calc].is-on'); return 'monthly supply: ' + b.getAttribute('data-pad-packs') + ' × pads, ' + b.getAttribute('data-pellet-packs') + ' × pellets (' + calcName[on ? on.getAttribute('data-calc') : 'medium'] + ')'; }
    return 'item';
  }
  function showToast(text, isErr) {
    toast.textContent = text;
    toast.classList.toggle('is-err', !!isErr);
    /* sit under the sticky site header, measured at the moment of showing */
    var hdr = document.querySelector('.site-header'), hb = 0;
    if (hdr) hb = Math.max(0, hdr.getBoundingClientRect().bottom);
    toast.style.top = hb > 0 ? Math.round(hb + 12) + 'px' : '';
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 5000);
  }
  function packOk() { var c = PACKS[pack]; return !!(c && c.ok); }
  function supplyOk() { return !!(D.supply && D.supply.ok); }
  function refreshBuy() {
    var ok = packOk();
    var st = $('[data-stock]'), stt = $('[data-stock-text]');
    if (st) st.classList.toggle('is-out', !ok);
    if (stt) stt.textContent = ok ? (T.inStock || 'In stock') : (T.outOfStock || 'Out of stock');
    $$('[data-add="box"]').forEach(function (b) { setBtn(b, ok, T.outOfStock || 'Out of stock'); });
    $$('[data-add="supply"]').forEach(function (b) { setBtn(b, supplyOk(), T.unavailable || 'Currently unavailable'); });
  }
  function setBtn(b, ok, offText) {
    if (b.classList.contains('is-added')) return;
    if (!b.hasAttribute('data-label')) b.setAttribute('data-label', ok ? b.innerHTML : (b.getAttribute('data-add') === 'supply' ? 'Add Monthly Supply to Basket' : 'Add to Basket'));
    var wasOk = !b.disabled;
    b.disabled = !ok;
    if (ok) b.removeAttribute('aria-disabled'); else b.setAttribute('aria-disabled', 'true');
    if (wasOk !== ok || !ok) b.innerHTML = ok ? b.getAttribute('data-label') : offText;
  }
  function bumpCart(n) {
    count += n;
    if (cartN) cartN.textContent = String(count);
    if (cart) {
      cart.setAttribute('aria-label', 'Basket, ' + count + (count === 1 ? ' item' : ' items'));
      cart.classList.remove('is-bump'); void cart.offsetWidth; cart.classList.add('is-bump');
    }
  }
  try {
    if (cart) cart.addEventListener('click', function () {
      showToast(count ? 'Basket: ' + count + (count === 1 ? ' item' : ' items') : 'Your basket is empty');
    });
  } catch (e) { zdlFail(9, e); }
  function linesFor(b) {
    var k = b.getAttribute('data-add');
    if (k === 'box') {
      /* v7 (G6-02): the #ready button puts the chosen quantity, as the first screen and the sticky bar do */
      var withQty = b.closest('[data-hero-buy]') || b.closest('[data-stickybar]') || b.closest('.ready__buy');
      return packOk() ? [{ n: withQty ? qty() : 1 }] : [];
    }
    if (k === 'supply' && supplyOk()) {
      return [
        { n: Math.max(1, parseInt(b.getAttribute('data-pad-packs'), 10) || 1) },
        { n: Math.max(1, parseInt(b.getAttribute('data-pellet-packs'), 10) || 1) }
      ];
    }
    return [];
  }
  var busy = false;
  try {
    $$('[data-add]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (busy || b.disabled) return;
        var lines = linesFor(b);
        if (!lines.length) { showToast(T.unavailable || 'Currently unavailable', true); return; }
        var withQty = b.closest('[data-hero-buy]') || b.closest('[data-stickybar]') || b.closest('.ready__buy');
        if (withQty) commitQty(lines[0].n);
        busy = true;
        var label = b.innerHTML;
        b.style.minWidth = b.offsetWidth + 'px';
        b.classList.add('is-added');
        b.disabled = true;
        b.innerHTML = T.adding || 'Adding…';
        var done = function () { b.innerHTML = label; b.classList.remove('is-added'); b.style.minWidth = ''; b.disabled = false; busy = false; refreshBuy(); };
        /* demo: the answer the plugin waits for from WooCommerce is simulated after a short pause */
        setTimeout(function () {
          var n = 0; lines.forEach(function (ln) { n += ln.n; });
          bumpCart(n);
          b.innerHTML = 'Added ✓';
          setTimeout(done, 1600);
          var q = lines[0].n;
          showToast('Added to basket: ' + (b.getAttribute('data-add') === 'box' && q > 1 ? q + ' × ' : '') + itemName(b));
        }, 350);
      });
    });
  } catch (e) { zdlFail(12, e); }

  /* ---------- wishlist (demo): toggles locally, labels as in the plugin ---------- */
  var wish = $('[data-wish]');
  try {
    if (wish) wish.addEventListener('click', function () {
      var on = wish.getAttribute('aria-pressed') !== 'true';
      wish.setAttribute('aria-pressed', on ? 'true' : 'false');
      var lab = $('[data-wish-label]', wish);
      if (lab) lab.innerHTML = '<span class="wish__pre">' + (on ? 'In your ' : 'Add to ') + '</span>Wishlist';
    });
    (function () {
      var u = encodeURIComponent(location.href.split('#')[0]);
      var t = encodeURIComponent(PRODUCT);
      var map = {
        fb: 'https://www.facebook.com/sharer/sharer.php?u=' + u,
        x: 'https://twitter.com/intent/tweet?url=' + u + '&text=' + t,
        pin: 'https://pinterest.com/pin/create/button/?url=' + u + '&description=' + t,
        wa: 'https://wa.me/?text=' + t + '%20' + u
      };
      $$('[data-share]').forEach(function (a) { a.href = map[a.getAttribute('data-share')]; });
    })();
  } catch (e) { zdlFail(13, e); }

  /* ---------- anatomy: a pin opens its note right next to it and marks the matching card (as in the plugin) ---------- */
  var anat = $('[data-anat]'), pop = $('#pin-pop');
  var pins = $$('[data-pin]');
  var NOTES = {};
  function noteFor(n) {
    if (NOTES[n]) return NOTES[n];
    var el = document.getElementById('part-' + n), t = '', s = '';
    if (el && el.tagName === 'LI') { t = $('h3', el).textContent; s = $('.legend__sub', el).textContent; }
    else if (el) { t = $('.anat-card__title', el).textContent.replace(/\s+/g, ' ').trim(); s = $('.anat-card__label', el).textContent + ', ' + $('.pill-big', el).textContent.replace(/\s+/g, ' ').trim().toLowerCase(); }
    return (NOTES[n] = { t: t, s: s });
  }
  var openPin = null;
  var phoneAnat = window.matchMedia('(max-width: 767px)');
  var HINT = 'Tap a number on the photo to see details';
  var panelT;
  function stepFor(n) {
    var el = document.getElementById('part-' + n);
    if (!el) return { t: '', l: '', d: '' };
    if (el.tagName === 'LI') return { t: $('h3', el).textContent, l: $('.legend__sub', el).textContent, d: $('p:not(.legend__sub)', el).textContent };
    return { t: $('.anat-card__title', el).textContent.replace(/\s+/g, ' ').trim(), l: $('.anat-card__label', el).textContent, d: $('.anat-card__text', el).textContent.replace(/\s+/g, ' ').trim() };
  }
  function panelHint() {
    clearTimeout(panelT);
    pop.hidden = false; pop.style.left = ''; pop.style.top = '';
    pop.classList.remove('is-changing'); pop.classList.add('is-empty');
    pop.textContent = HINT;
  }
  function panelShow(n) {
    var s = stepFor(n);
    var fill = function () {
      pop.classList.remove('is-empty');
      pop.innerHTML = '<span class="pp__hd"><span class="pp__n pp__n--' + n + '" aria-hidden="true">' + n + '</span><span><b class="pp__t"></b><span class="pp__l"></span></span></span><p class="pp__d"></p>';
      $('.pp__t', pop).textContent = s.t; $('.pp__l', pop).textContent = s.l; $('.pp__d', pop).textContent = s.d;
      pop.classList.remove('is-changing');
    };
    clearTimeout(panelT);
    if (reduce) { fill(); return; }
    pop.classList.add('is-changing');
    panelT = setTimeout(fill, 150);
  }
  function panelInView() {
    var r = pop.getBoundingClientRect(), bottom = window.innerHeight - 88;
    var d = Math.max(0, Math.min(r.bottom - bottom, r.top - 80));
    if (d > 0) window.scrollBy({ top: d, behavior: reduce ? 'auto' : 'smooth' });
  }
  function closePin() {
    if (!openPin) return;
    openPin.setAttribute('aria-expanded', 'false');
    openPin.classList.remove('is-on');
    $$('[data-part].is-on').forEach(function (x) { x.classList.remove('is-on'); });
    if (phoneAnat.matches) panelHint(); else { pop.hidden = true; pop.textContent = ''; pop.classList.remove('is-empty', 'is-changing'); }
    openPin = null;
  }
  function anatMode() {
    if (openPin) closePin();
    if (phoneAnat.matches) panelHint(); else { pop.hidden = true; pop.textContent = ''; pop.classList.remove('is-empty', 'is-changing'); }
  }
  try {
    if (pop) { anatMode(); if (phoneAnat.addEventListener) phoneAnat.addEventListener('change', anatMode); }
  } catch (e) { zdlFail(14, e); }
  var wide = window.matchMedia('(min-width: 768px)');
  var cardsOnly = window.matchMedia('(min-width: 961px)');
  function placePop(pin) {
    if (!wide.matches) { pop.style.left = ''; pop.style.top = ''; return; }
    var W = anat.clientWidth, H = anat.clientHeight;
    var r = pin.offsetWidth / 2;
    var px = pin.offsetLeft, py = pin.offsetTop;
    var pw = pop.offsetWidth, ph = pop.offsetHeight, gap = 8;
    var x = px + r + gap;
    if (x + pw > W - gap) x = px - r - gap - pw;
    x = Math.max(gap, Math.min(x, W - pw - gap));
    var y = py - ph / 2;
    y = Math.max(gap, Math.min(y, H - ph - gap));
    pop.style.left = x + 'px'; pop.style.top = y + 'px';
  }
  try {
    pins.forEach(function (p) {
      p.addEventListener('click', function (e) {
        e.stopPropagation();
        var n = p.getAttribute('data-pin');
        if (phoneAnat.matches) {
          if (openPin === p) return;
          if (openPin) { openPin.setAttribute('aria-expanded', 'false'); openPin.classList.remove('is-on'); }
          $$('[data-part].is-on').forEach(function (x) { x.classList.remove('is-on'); });
          p.setAttribute('aria-expanded', 'true');
          p.classList.add('is-on');
          var card = document.getElementById('part-' + n);
          if (card && card.tagName !== 'LI') card.classList.add('is-on');
          openPin = p;
          panelShow(n);
          panelInView();
          return;
        }
        if (openPin === p) { closePin(); return; }
        closePin();
        var d = noteFor(n);
        pop.innerHTML = '<span class="pin-pop__n">' + n + '</span><span><b></b><small></small></span>';
        $('b', pop).textContent = d.t; $('small', pop).textContent = d.s;
        var partEl = document.getElementById('part-' + n);
        if (cardsOnly.matches) {
          if (partEl) {
            var rr = partEl.getBoundingClientRect(), top = 72;
            if (rr.top < top || rr.bottom > window.innerHeight) window.scrollBy({ top: rr.top < top ? rr.top - top - 8 : rr.bottom - window.innerHeight + 16, behavior: reduce ? 'auto' : 'smooth' });
          }
        } else {
          pop.hidden = false;
          placePop(p);
        }
        p.setAttribute('aria-expanded', 'true');
        p.classList.add('is-on');
        var part = document.getElementById('part-' + n);
        if (part) part.classList.add('is-on');
        openPin = p;
      });
    });
    document.addEventListener('click', function (e) { if (openPin && !phoneAnat.matches && !pop.contains(e.target)) closePin(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openPin) { var p = openPin; closePin(); p.focus(); } });
    window.addEventListener('resize', function () { if (openPin) placePop(openPin); });
  } catch (e) { zdlFail(15, e); }
  function hot(n, on) {
    $$('[data-pin="' + n + '"], [data-part="' + n + '"]').forEach(function (x) { x.classList.toggle('is-hot', on); });
  }
  try {
    pins.forEach(function (p) {
      var n = p.getAttribute('data-pin');
      p.addEventListener('mouseenter', function () { hot(n, true); });
      p.addEventListener('mouseleave', function () { hot(n, false); });
      p.addEventListener('focus', function () { hot(n, true); });
      p.addEventListener('blur', function () { hot(n, false); });
    });
    $$('[data-part]').forEach(function (x) {
      var n = x.getAttribute('data-part');
      x.addEventListener('mouseenter', function () { hot(n, true); });
      x.addEventListener('mouseleave', function () { hot(n, false); });
    });

    /* ---------- problems, card 2: the video plays only while it is on screen, captions follow its time ---------- */
    $$('[data-pvideo]').forEach(function (box) {
      var v = $('video', box), btn = $('[data-vplay]', box);
      if (!v || !btn || typeof v.pause !== 'function') { box.classList.add('is-still'); return; }
      var tagEls = $$('[data-vtag]', box);
      /* v9: steps outside the video box follow its time too (data-vtag-of = the box id); a click on a step plays from it */
      if (box.id) tagEls = tagEls.concat($$('[data-vtag-of="' + box.id + '"]'));
      var tags = tagEls.map(function (t) { var r = t.getAttribute('data-vtag').split('-'); return { el: t, a: +r[0], b: +r[1] }; });
      if (reduce || !('IntersectionObserver' in window)) { box.classList.add('is-still'); return; }
      var userPaused = false, inView = false;
      function sync() {
        if (inView && !userPaused && !document.hidden) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
        btn.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
        btn.setAttribute('aria-label', userPaused ? 'Play video' : 'Pause video');
      }
      new IntersectionObserver(function (es) { inView = es[0].isIntersecting; sync(); }, { threshold: 0.4 }).observe(box);
      document.addEventListener('visibilitychange', sync);
      btn.addEventListener('click', function () { userPaused = !userPaused; sync(); });
      tags.forEach(function (x) {
        if (!x.el.hasAttribute('data-vtag-of')) return;
        x.el.addEventListener('click', function (ev) {
          if (ev.target.closest('a')) return;
          try { v.currentTime = x.a + 0.05; } catch (er) {}
          var r = box.getBoundingClientRect();
          if (r.top < 0 || r.bottom > window.innerHeight) box.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
          userPaused = false; sync();
        });
      });
      v.addEventListener('timeupdate', function () {
        var t = v.currentTime;
        tags.forEach(function (x) { x.el.classList.toggle('is-on', t >= x.a && t < x.b); });
      });
    });
  } catch (e) { zdlFail(16, e); }

  /* ---------- timeline: the cat rides the dashed line with the scroll (as in the plugin, 5 steps) ---------- */
  var tl = $('[data-tl]'), tlCat = $('[data-tl-cat]');
  try {
    if (tl && tlCat) {
      var marks = $$('.tl__mark', tl), steps = $$('.step', tl);
      var CAT_AT = 0.55, NEAR = 22, tlFrame = 0, last = '';
      var oneCol = window.matchMedia('(max-width: 960px)');
      var tlUpdate = function () {
        tlFrame = 0;
        var base = tl.getBoundingClientRect().top;
        var ys = marks.map(function (m) { var r = m.getBoundingClientRect(); return r.top - base + r.height / 2; });
        var want = window.innerHeight * CAT_AT - base;
        var end = ys[ys.length - 1];
        if (oneCol.matches) {
          var line = getComputedStyle(tl, '::before');
          var lineEnd = tl.clientHeight - (parseFloat(line.bottom) || 0);
          end = Math.max(end, lineEnd - tlCat.offsetHeight / 2);
        }
        var y = Math.max(ys[0], Math.min(end, want));
        tlCat.style.transform = 'translateY(' + (reduce ? ys[0] : y) + 'px)';
        var best = 0;
        ys.forEach(function (v, i) { if (Math.abs(v - y) < Math.abs(ys[best] - y)) best = i; });
        var catY = reduce ? ys[0] : y;
        var state = best + '|' + ys.map(function (v) { return v < y - NEAR ? 'd' : Math.abs(v - catY) < NEAR ? 'c' : '-'; }).join('');
        if (state === last) return;
        last = state;
        marks.forEach(function (m, i) {
          m.classList.toggle('is-done', ys[i] < y - NEAR && !(reduce && i === 0));
          m.classList.toggle('is-cat', reduce ? i === 0 : Math.abs(ys[i] - catY) < NEAR && !(ys[i] < y - NEAR));
        });
        steps.forEach(function (s, i) { s.classList.toggle('step--hl', i === best); });
      };
      var tlSchedule = function () { if (!tlFrame) tlFrame = requestAnimationFrame(tlUpdate); };
      tlUpdate();
      window.addEventListener('scroll', tlSchedule, { passive: true });
      window.addEventListener('resize', tlSchedule);
      if ('ResizeObserver' in window) new ResizeObserver(tlSchedule).observe(tl);
    }

    /* ---------- before / after ---------- */
    $$('[data-ba]').forEach(function (s) {
      var r = s.querySelector('.ba__range');
      var tb = s.querySelector('.ba__tag--before'), ta = s.querySelector('.ba__tag--after');
      function tags() {
        var w = s.clientWidth, x = w * r.value / 100, pad = 8;
        if (tb) tb.classList.toggle('is-off', x < tb.offsetLeft + tb.offsetWidth + pad);
        if (ta) ta.classList.toggle('is-off', x > ta.offsetLeft - pad);
      }
      r.addEventListener('input', function () { s.style.setProperty('--pos', r.value + '%'); tags(); });
      window.addEventListener('resize', tags);
      tags();
    });
  } catch (e) { zdlFail(17, e); }

  /* ---------- supply calculator (data as in the plugin) ---------- */
  var KITS = {
    small: { cats: 1, padPacks: 1, pelletPacks: 1 },
    medium: { cats: 1, padPacks: 1, pelletPacks: 1 },
    two: { cats: 2, padPacks: 1, pelletPacks: 1 },
    three: { cats: 3, padPacks: 2, pelletPacks: 2 }
  };
  var calcBtns = $$('[data-calc]');
  var calcCats = $$('[data-calc-cats] .calc__cat');
  function pickCalc(b) {
    setRadios(calcBtns, b);
    var key = b.getAttribute('data-calc'), k = KITS[key];
    var padPacks = k.padPacks, pelPacks = k.pelletPacks;
    $('[data-calc-pads]').textContent = 'x' + padPacks;
    $('[data-calc-pads-l]').textContent = 'Packs of Pads';
    $('[data-calc-pellets]').textContent = 'x' + pelPacks;
    $('[data-calc-pellets-l]').textContent = 'Packs of Pellets';
    var addBtn = $('[data-add="supply"]');
    if (addBtn) { addBtn.setAttribute('data-pad-packs', padPacks); addBtn.setAttribute('data-pellet-packs', pelPacks); }
    $$('[data-sticker]').forEach(function (st) { st.classList.toggle('is-on', st.getAttribute('data-sticker') === key); });
    calcCats.forEach(function (c, i) {
      c.classList.toggle('is-hidden', i >= k.cats);
      c.classList.toggle('is-small', key === 'small' && i === 0);
    });
  }
  try {
    calcBtns.forEach(function (b) { b.addEventListener('click', function () { pickCalc(b); }); });
    if (calcBtns[0]) radioKeys(calcBtns[0].parentNode, pickCalc);
  } catch (e) { zdlFail(18, e); }

  /* ---------- testimonials carousel ---------- */
  var track = $('[data-shorts-track]');
  var prev = $('[data-shorts="-1"]'), next = $('[data-shorts="1"]');
  function navState() {
    if (!track) return;
    prev.disabled = track.scrollLeft < 4;
    next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 4;
    if (track.parentNode) track.parentNode.classList.toggle('is-static', track.scrollWidth <= track.clientWidth + 1);
  }
  try {
    $$('[data-shorts]').forEach(function (b) {
      b.addEventListener('click', function () {
        var card = track.querySelector('.short');
        var step = card ? card.getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 16) : 200;
        track.scrollBy({ left: step * +b.getAttribute('data-shorts'), behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    if (track) { track.addEventListener('scroll', navState, { passive: true }); window.addEventListener('resize', navState); navState(); }
  } catch (e) { zdlFail(19, e); }
  var drag = null, dragMoved = false;
  try {
    if (track) {
      track.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        drag = { x: e.clientX, s: track.scrollLeft }; dragMoved = false;
      });
      window.addEventListener('pointermove', function (e) {
        if (!drag) return;
        var dx = e.clientX - drag.x;
        if (!dragMoved && Math.abs(dx) > 4) { dragMoved = true; track.classList.add('is-drag'); }
        if (dragMoved) track.scrollLeft = drag.s - dx;
      });
      window.addEventListener('pointerup', function () {
        if (!drag) return;
        drag = null;
        if (dragMoved) setTimeout(function () { track.classList.remove('is-drag'); dragMoved = false; }, 0);
      });
      track.addEventListener('wheel', function (e) {
        if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
        var max = track.scrollWidth - track.clientWidth;
        if ((e.deltaY > 0 && track.scrollLeft >= max - 2) || (e.deltaY < 0 && track.scrollLeft <= 2)) return;
        e.preventDefault();
        track.scrollLeft += e.deltaY;
      }, { passive: false });
    }
  } catch (e) { zdlFail(20, e); }

  /* ---------- video dialog (YouTube Shorts, as in the plugin): the player is removed on close ---------- */
  var dlg = $('[data-yt-dialog]'), frame = $('[data-yt-frame]');
  var vids = $$('[data-yt]'), vidAt = 0;
  var stepBtns = $$('[data-yt-step]');
  var swipeLayer = $('[data-yt-swipe]'), ytState = -1, ytAlive = false, YT_ORIGIN = 'https://www.youtube-nocookie.com';
  function ytSend(o) { var f = $('iframe', frame); if (f && f.contentWindow) f.contentWindow.postMessage(JSON.stringify(o), YT_ORIGIN); }
  try {
    window.addEventListener('message', function (e) {
      if (e.origin !== YT_ORIGIN) return;
      var f = $('iframe', frame);
      if (!f || e.source !== f.contentWindow) return;
      var d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (x) { return; }
      if (!d) return;
      ytAlive = true;
      if (d.event === 'onStateChange' && typeof d.info === 'number') ytState = d.info;
      else if (d.info && typeof d.info.playerState === 'number') ytState = d.info.playerState;
    });
  } catch (e) { zdlFail(21, e); }
  function playVid(i) {
    vidAt = i;
    var c = vids[i];
    ytState = -1; ytAlive = false;
    if (swipeLayer) swipeLayer.classList.remove('is-off');
    frame.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + c.getAttribute('data-yt') + '?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin) + '" title="Video review: ' + c.getAttribute('aria-label').replace('Play video: ', '') + '" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
    var f = $('iframe', frame);
    f.addEventListener('load', function () { ytSend({ event: 'listening', id: 'zd', channel: 'widget' }); });
    stepBtns.forEach(function (b) {
      var n = i + +b.getAttribute('data-yt-step');
      b.disabled = n < 0 || n >= vids.length;
    });
  }
  try {
    if (swipeLayer) {
      var lx = null, ly = 0;
      swipeLayer.addEventListener('touchstart', function (e) { lx = e.touches[0].clientX; ly = e.touches[0].clientY; }, { passive: true });
      swipeLayer.addEventListener('touchend', function (e) {
        if (lx === null) return;
        var dx = e.changedTouches[0].clientX - lx, dy = e.changedTouches[0].clientY - ly;
        lx = null;
        if (Math.abs(dx) > 10 || Math.abs(dy) > 10) return;
        if (!ytAlive) { swipeLayer.classList.add('is-off'); return; }
        ytSend({ event: 'command', func: ytState === 1 ? 'pauseVideo' : 'playVideo', args: [] });
      }, { passive: true });
      swipeLayer.addEventListener('touchcancel', function () { lx = null; }, { passive: true });
    }
    vids.forEach(function (c, i) {
      c.addEventListener('click', function () {
        if (dragMoved) return;
        if (!dlg || !dlg.showModal) { window.open('https://www.youtube.com/shorts/' + c.getAttribute('data-yt'), '_blank', 'noopener'); return; }
        playVid(i);
        dlg.showModal();
        document.documentElement.classList.add('zdl-locked');
      });
    });
  } catch (e) { zdlFail(22, e); }
  function stepVid(d) { var n = vidAt + d; if (n >= 0 && n < vids.length) playVid(n); }
  try {
    if (dlg) {
      dlg.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); stepVid(-1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); stepVid(1); }
      });
      var tx = null, ty = 0;
      dlg.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
      dlg.addEventListener('touchend', function (e) {
        if (tx === null) return;
        var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
        tx = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) stepVid(dx < 0 ? 1 : -1);
      }, { passive: true });
    }
    stepBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var n = vidAt + +b.getAttribute('data-yt-step');
        if (n >= 0 && n < vids.length) playVid(n);
      });
    });
  } catch (e) { zdlFail(23, e); }
  function closeDlg() { if (dlg.open) dlg.close(); }
  try {
    if (dlg) {
      $('[data-yt-close]').addEventListener('click', closeDlg);
      dlg.addEventListener('close', function () { frame.innerHTML = ''; document.documentElement.classList.remove('zdl-locked'); });
      dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDlg(); });
      document.addEventListener('visibilitychange', function () { if (document.hidden) closeDlg(); });
    }
  } catch (e) { zdlFail(24, e); }

  /* ---------- in-page links: open a FAQ answer when the link points at it ---------- */
  function openTarget(id, smooth) {
    var t = id && document.getElementById(id);
    if (!t || !root.contains(t)) return false;
    if (t.tagName === 'DETAILS') t.open = true;
    t.scrollIntoView({ behavior: smooth && !reduce ? 'smooth' : 'auto', block: 'start' });
    return true;
  }
  /* v7 (G6-01): "Choose your pack" lands on the pack pills with the price and Add to Basket in the same screen
     (the first screen markup stays as it is, so the link keeps href="#product" and works as an anchor without JS) */
  function toPack(smooth) {
    var pk = $('.pdp__pack'), btn = $('[data-hero-buy] [data-main-buy]');
    if (!pk || !btn) return false;
    var hdr = $('.site-header'), hh = hdr ? hdr.getBoundingClientRect().height : 0, y0 = window.pageYOffset;
    var r1 = pk.getBoundingClientRect(), r2 = btn.getBoundingClientRect();
    if (!r1.height || !r2.height) return false;
    var hi = r1.top + y0 - hh - 16, lo = Math.max(r1.bottom, r2.bottom) + y0 - window.innerHeight + 16;
    /* the pills, the total and the button together, with equal room above and below; on a too short screen the pills first */
    var y = Math.max(0, Math.round(lo <= hi ? (lo + hi) / 2 : hi));
    window.scrollTo({ top: y, behavior: smooth && !reduce ? 'smooth' : 'auto' });
    var on = $('.pdp__pack [data-pack][aria-checked="true"]');
    if (on && on.focus) { try { on.focus({ preventScroll: true }); } catch (er) {} }
    return true;
  }
  try {
    root.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      if (a.hasAttribute('data-to-pack') && toPack(true)) { e.preventDefault(); return; }
      var id = a.getAttribute('href').slice(1);
      if (!openTarget(id, true)) return;
      e.preventDefault();
      if (history.pushState) history.pushState(null, '', '#' + id);
    });
    if (location.hash) openTarget(location.hash.slice(1), false);
  } catch (e) { zdlFail(26, e); }

  /* ---------- the price next to the packs shows only while the buy row is below the fold (plugin V2-07) ---------- */
  var pdp = $('#product'), buyRow = $('[data-hero-buy]');
  try {
    if (pdp && buyRow && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        var e = es[0];
        pdp.classList.toggle('is-buy-below', e.intersectionRatio < 1 && e.boundingClientRect.top > 0);
      }, { threshold: [0, 1] }).observe(buyRow);
    }
  } catch (e) { zdlFail(27, e); }

  /* ---------- sticky buy bar: no buy button on screen and (G1-01) the first-screen buy row is up past the header ---------- */
  var bar = $('[data-stickybar]'), heroBuy = $('[data-hero-buy]');
  try {
    if (bar && heroBuy && 'IntersectionObserver' in window) {
      var seen = new Map(), barOn = null, barFrame = 0;
      /* the row is display:contents on phones: measure its parts */
      var siteHdr = $('.site-header'), heroParts = [$('.pdp__pack')].concat($$('[data-hero-buy] > *')).filter(Boolean);
      var heroPast = function () {
        var lim = siteHdr ? Math.max(0, siteHdr.getBoundingClientRect().bottom) : 0, low = -Infinity;
        heroParts.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.height) low = Math.max(low, r.bottom); });
        return low <= lim;
      };
      var barBody = function (on) {
        var b = document.body;
        if (!b) return;
        b.classList.toggle('zdl-bar-on', !!on);
        if (on) {
          var cs = getComputedStyle(bar);
          b.style.setProperty('--zdl-bar-h', Math.ceil((parseFloat(cs.bottom) || 0) + bar.offsetHeight) + 'px');
        } else b.style.removeProperty('--zdl-bar-h');
      };
      var upd = function () {
        var any = false;
        seen.forEach(function (v) { if (v) any = true; });
        var on = seen.size > 0 && !any && heroPast();
        if (on === barOn) return;
        barOn = on;
        bar.classList.toggle('is-on', on);
        bar.setAttribute('aria-hidden', on ? 'false' : 'true');
        if (on) bar.removeAttribute('inert'); else bar.setAttribute('inert', '');
        barBody(on);
      };
      var barSchedule = function () { if (!barFrame) barFrame = requestAnimationFrame(function () { barFrame = 0; upd(); }); };
      window.addEventListener('scroll', barSchedule, { passive: true });
      window.addEventListener('resize', function () { if (bar.classList.contains('is-on')) barBody(true); barSchedule(); });
      window.addEventListener('pagehide', function () { barBody(false); barOn = null; });
      window.addEventListener('pageshow', function () { barSchedule(); });
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { seen.set(e.target, e.isIntersecting); }); upd(); });
      $$('[data-main-buy]').forEach(function (b) { io.observe(b); });
    }
  } catch (e) { zdlFail(28, e); }

  /* ---------- back to top (as in the plugin) ---------- */
  var toTop = $('[data-totop]');
  try {
    if (toTop) {
      var buyBtns = $$('[data-add]').filter(function (b) { return !b.closest('[data-stickybar]'); }), ttFrame = 0;
      var safeProbe = document.createElement('div');
      safeProbe.setAttribute('aria-hidden', 'true');
      safeProbe.style.cssText = 'position:fixed;left:0;bottom:0;width:0;height:env(safe-area-inset-bottom);visibility:hidden;pointer-events:none';
      root.appendChild(safeProbe);
      var hit = function (a, b) { return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; };
      var ttUpdate = function () {
        ttFrame = 0;
        var on = window.scrollY > window.innerHeight, lift = 0;
        if (on) {
          var me = toTop.getBoundingClientRect();
          var cs = getComputedStyle(root);
          var bottom = (parseFloat(cs.getPropertyValue('--totop-gap')) || 16) + safeProbe.offsetHeight + (bar && bar.classList.contains('is-on') ? parseFloat(cs.getPropertyValue('--bar-h')) || 0 : 0);
          var box = { left: me.left - 8, right: me.right + 8, top: window.innerHeight - bottom - me.height - 8, bottom: window.innerHeight - bottom + 8 };
          buyBtns.forEach(function (b) {
            if (b.closest('[inert]')) return;
            var r = b.getBoundingClientRect();
            if (r.width && hit(r, box)) lift = Math.max(lift, box.bottom - r.top);
          });
          lift = Math.min(lift, Math.max(0, box.top - 80));
        }
        toTop.style.setProperty('--totop-lift', lift ? -Math.ceil(lift) + 'px' : '0px');
        toTop.classList.toggle('is-on', on);
        toTop.tabIndex = on ? 0 : -1;
      };
      var ttSchedule = function () { if (!ttFrame) ttFrame = requestAnimationFrame(ttUpdate); };
      window.addEventListener('scroll', ttSchedule, { passive: true });
      window.addEventListener('resize', ttSchedule);
      if (bar) new MutationObserver(ttSchedule).observe(bar, { attributes: true, attributeFilter: ['class'] });
      ttUpdate();
      toTop.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      });
    }
    refreshBuy();
  } catch (e) { zdlFail(30, e); }

  /* ---------- G1-07: folded notes button, bottom left above the bar; if a buy control, the bar or the arrow is
     in the way, under the header; if both are taken, hidden ---------- */
  var ndBar = $('.nd-bar');
  try {
    if (ndBar && ndBtn) {
      var ndHdr = $('.site-header'), ndFrame = 0;
      var ndObs = $$('[data-add], [data-pack], [data-qty], [data-qty-val], [data-stickybar], [data-totop]');
      var ndFree = function (b) {
        return !ndObs.some(function (o) {
          if (o === bar || o === toTop ? !o.classList.contains('is-on') : o.closest('[inert]')) return false;
          var r = o.getBoundingClientRect();
          return r.width && r.height && r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top;
        });
      };
      ndPlace = function () {
        ndFrame = 0;
        if (typeof barSchedule === 'function') barSchedule();
        if (!document.body.classList.contains('nd-off')) { ndBar.classList.remove('is-top', 'is-away'); return; }
        var w = ndBtn.offsetWidth, h = ndBtn.offsetHeight, x = parseFloat(getComputedStyle(ndBar).left) || 12;
        var barH = bar && bar.classList.contains('is-on') ? parseFloat(getComputedStyle(document.body).getPropertyValue('--zdl-bar-h')) || 0 : 0;
        var top = (ndHdr ? Math.max(0, ndHdr.getBoundingClientRect().bottom) : 0) + 12;
        var box = function (y) { return { left: x - 8, right: x + w + 8, top: y - 8, bottom: y + h + 8 }; };
        var place = ndFree(box(innerHeight - barH - 12 - h)) ? 'low' : ndFree(box(top)) ? 'high' : 'away';
        ndBar.style.setProperty('--nd-top', top + 'px');
        ndBar.classList.toggle('is-top', place === 'high');
        ndBar.classList.toggle('is-away', place === 'away');
        ndBtn.tabIndex = place === 'away' ? -1 : 0;
      };
      var ndSchedule = function () { if (!ndFrame) ndFrame = requestAnimationFrame(ndPlace); };
      window.addEventListener('scroll', ndSchedule, { passive: true });
      window.addEventListener('resize', ndSchedule);
      if (bar) new MutationObserver(ndSchedule).observe(bar, { attributes: true, attributeFilter: ['class'] });
      if (toTop) new MutationObserver(ndSchedule).observe(toTop, { attributes: true, attributeFilter: ['class', 'style'] });
    }
  } catch (e) { zdlFail(31, e); }
})();
