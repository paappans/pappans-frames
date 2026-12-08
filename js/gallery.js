/* ==========================================================================
   GALLERY — category filters, "show more", animated masonry layout, lightbox
   Without JS: CSS-column masonry showing every photo; each links to the
   full-size image.
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var grid = doc.querySelector('[data-masonry]');
  if (!grid) return;

  var PF = window.PF || {};
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var items = Array.prototype.slice.call(grid.querySelectorAll('.masonry__item'));
  var buttons = Array.prototype.slice.call(doc.querySelectorAll('[data-filter]'));
  var filterLinks = Array.prototype.slice.call(doc.querySelectorAll('[data-filter-link]'));
  var moreBtn = doc.querySelector('[data-gallery-more]');
  var status = doc.querySelector('[data-gallery-status]');
  var empty = doc.querySelector('[data-gallery-empty]');
  var activeFilter = 'all';

  // How many photos to show at first / per "Show more" click
  function pageSize() {
    return window.matchMedia('(min-width: 768px)').matches ? 12 : 8;
  }
  var limit = pageSize();

  /* ------------------------------------------------------------------------
     Masonry — absolute positioning via transforms (animatable re-layout)
     ------------------------------------------------------------------------ */
  function columnsFor(width) {
    if (window.matchMedia('(min-width: 1200px)').matches) return 4;
    if (window.matchMedia('(min-width: 768px)').matches) return 3;
    return 2;
  }

  function layout() {
    var width = grid.clientWidth;
    var cols = columnsFor(width);
    var gap = window.matchMedia('(min-width: 768px)').matches ? 16 : 12;
    var colW = (width - gap * (cols - 1)) / cols;
    var heights = [];
    for (var c = 0; c < cols; c++) heights.push(0);

    items.forEach(function (item) {
      var img = item.querySelector('img');
      var ratio = (parseFloat(img.getAttribute('height')) || 1) / (parseFloat(img.getAttribute('width')) || 1);
      var h = Math.round(colW * ratio);
      item.style.width = colW + 'px';
      if (item.classList.contains('is-hidden')) return; // keep last position while fading out
      var col = heights.indexOf(Math.min.apply(Math, heights));
      var x = col * (colW + gap);
      var y = heights[col];
      item.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y + 'px,0)';
      heights[col] += h + gap;
    });

    grid.style.height = Math.max(0, Math.max.apply(Math, heights) - gap) + 'px';
  }

  // First layout without transitions so items don't fly in from 0,0
  grid.classList.add('is-masonry');
  items.forEach(function (i) { i.style.transition = 'none'; });
  refresh(false); // applies the initial "show more" limit, then lays out
  void grid.offsetHeight;
  items.forEach(function (i) { i.style.transition = ''; });

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(layout, 120);
  });

  /* ------------------------------------------------------------------------
     Filters + "Show more"
     An item is shown when it matches the active filter AND is within the
     current limit. Lightbox browsing covers every match, shown or not.
     ------------------------------------------------------------------------ */
  function matches(item) {
    var cats = (item.getAttribute('data-category') || '').split(/\s+/);
    return activeFilter === 'all' || cats.indexOf(activeFilter) !== -1;
  }

  function refresh(announce) {
    var matched = 0;
    var shown = 0;
    items.forEach(function (item) {
      var isMatch = matches(item);
      var show = isMatch && matched < limit;
      if (isMatch) matched++;
      item.classList.toggle('is-hidden', !show);
      if (show) {
        shown++;
        item.removeAttribute('tabindex');
        item.removeAttribute('aria-hidden');
      } else {
        item.setAttribute('tabindex', '-1');
        item.setAttribute('aria-hidden', 'true');
      }
    });
    layout();
    if (empty) empty.hidden = matched > 0;
    if (moreBtn) {
      moreBtn.hidden = shown >= matched;
      moreBtn.textContent = 'Show more photographs (' + (matched - shown) + ')';
    }
    if (status && announce) {
      var label = activeFilter === 'all' ? 'all categories' : activeFilter.replace('-', ' ');
      status.textContent = 'Showing ' + shown + ' of ' + matched + ' photographs from ' + label + '.';
    }
  }

  function applyFilter(key) {
    activeFilter = key;
    limit = pageSize();
    buttons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-filter') === key));
    });
    filterLinks.forEach(function (l) {
      if (l.classList.contains('chip')) l.classList.toggle('is-active', l.getAttribute('data-filter-link') === key);
    });
    refresh(true);
  }

  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      applyFilter(b.getAttribute('data-filter'));
    });
  });

  // Featured chips & story cards elsewhere on the page pre-filter the gallery
  // (the link's #portfolio href then scrolls there via main.js)
  filterLinks.forEach(function (l) {
    l.addEventListener('click', function () {
      applyFilter(l.getAttribute('data-filter-link'));
    });
  });

  if (moreBtn) {
    moreBtn.addEventListener('click', function () {
      var firstNew = null;
      var before = items.filter(function (i) { return !i.classList.contains('is-hidden'); }).length;
      limit += pageSize();
      refresh(true);
      // Move focus to the first newly revealed photo for keyboard users
      var visible = items.filter(function (i) { return !i.classList.contains('is-hidden'); });
      firstNew = visible[before];
      if (firstNew) firstNew.focus({ preventScroll: true });
    });
  }

  // Optional deep link: index.html?filter=weddings#portfolio
  var initial = new URLSearchParams(location.search).get('filter');
  if (initial && buttons.some(function (b) { return b.getAttribute('data-filter') === initial; })) {
    applyFilter(initial);
  }

  /* ------------------------------------------------------------------------
     Lightbox — prev/next, keyboard (← → Esc), swipe, counter, fade/zoom
     ------------------------------------------------------------------------ */
  var icon = function (d) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>';
  };

  var box = doc.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Photo viewer');
  box.setAttribute('inert', '');
  box.innerHTML =
    '<div class="lightbox__bar">' +
    '  <span class="lightbox__count" aria-live="polite"></span>' +
    '  <button class="icon-btn lightbox__close" type="button" aria-label="Close photo viewer">' + icon('<path d="M6 6l12 12M18 6 6 18"/>') + '</button>' +
    '</div>' +
    '<div class="lightbox__stage">' +
    '  <button class="icon-btn lightbox__prev" type="button" aria-label="Previous photo">' + icon('<path d="M20 12H4M10 6l-6 6 6 6"/>') + '</button>' +
    '  <img class="lightbox__img" alt="">' +
    '  <button class="icon-btn lightbox__next" type="button" aria-label="Next photo">' + icon('<path d="M4 12h16M14 6l6 6-6 6"/>') + '</button>' +
    '</div>' +
    '<p class="lightbox__caption"></p>';
  doc.body.appendChild(box);

  var lbImg = box.querySelector('.lightbox__img');
  var lbCount = box.querySelector('.lightbox__count');
  var lbCaption = box.querySelector('.lightbox__caption');
  var btnClose = box.querySelector('.lightbox__close');
  var btnPrev = box.querySelector('.lightbox__prev');
  var btnNext = box.querySelector('.lightbox__next');
  var stage = box.querySelector('.lightbox__stage');

  var list = [];
  var current = 0;
  var opener = null;
  var preloadCache = {};

  // Every photo in the current filter (including ones not yet revealed)
  function visibleItems() {
    return items.filter(matches);
  }

  function srcOf(item) {
    // full-size WebP (href); data-full can point elsewhere if ever needed
    return item.getAttribute('data-full') || item.getAttribute('href');
  }

  function preload(i) {
    var item = list[(i + list.length) % list.length];
    if (!item) return;
    var src = srcOf(item);
    if (preloadCache[src]) return;
    var im = new Image();
    im.src = src;
    preloadCache[src] = im;
  }

  function show(i) {
    current = (i + list.length) % list.length;
    var item = list[current];
    var thumb = item.querySelector('img');
    lbImg.classList.remove('is-loaded');
    var swap = function () {
      lbImg.onload = function () {
        lbImg.classList.add('is-loaded');
      };
      lbImg.onerror = function () {
        // Image missing: still show the caption/counter rather than a blank stage
        lbImg.classList.add('is-loaded');
      };
      lbImg.src = srcOf(item);
      lbImg.alt = thumb ? thumb.alt : '';
      if (lbImg.complete && lbImg.naturalWidth) lbImg.classList.add('is-loaded');
    };
    // short fade between photos (instant with reduced motion)
    if (reduceMotion) swap();
    else setTimeout(swap, 180);
    lbCount.textContent = String(current + 1).padStart(2, '0') + ' / ' + String(list.length).padStart(2, '0');
    lbCaption.textContent = item.getAttribute('data-caption') || '';
    preload(current + 1);
    preload(current - 1);
  }

  function open(item) {
    list = visibleItems();
    opener = item;
    box.removeAttribute('inert');
    box.classList.add('is-open');
    if (PF.lockScroll) PF.lockScroll();
    else doc.body.classList.add('is-locked');
    show(list.indexOf(item));
    setTimeout(function () { btnClose.focus(); }, 50);
  }

  function close() {
    box.classList.remove('is-open');
    box.setAttribute('inert', '');
    if (PF.unlockScroll) PF.unlockScroll();
    else doc.body.classList.remove('is-locked');
    if (opener) opener.focus({ preventScroll: true });
  }

  grid.addEventListener('click', function (e) {
    var item = e.target.closest('.masonry__item');
    if (!item || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    open(item);
  });

  btnClose.addEventListener('click', close);
  btnPrev.addEventListener('click', function () { show(current - 1); });
  btnNext.addEventListener('click', function () { show(current + 1); });

  // Click on the dark backdrop (not the image/buttons) closes
  stage.addEventListener('click', function (e) {
    if (e.target === stage) close();
  });

  doc.addEventListener('keydown', function (e) {
    if (!box.classList.contains('is-open')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(current - 1);
    else if (e.key === 'ArrowRight') show(current + 1);
    else if (e.key === 'Tab') {
      // focus trap inside the dialog
      var f = [btnClose, btnPrev, btnNext];
      var idx = f.indexOf(doc.activeElement);
      e.preventDefault();
      var nextIdx = e.shiftKey ? (idx <= 0 ? f.length - 1 : idx - 1) : (idx + 1) % f.length;
      f[nextIdx].focus();
    }
  });

  // Swipe (touch / pen)
  var startX = null, startY = null;
  stage.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse') return;
    startX = e.clientX;
    startY = e.clientY;
  });
  stage.addEventListener('pointerup', function (e) {
    if (startX === null) return;
    var dx = e.clientX - startX;
    var dy = e.clientY - startY;
    startX = startY = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      show(dx < 0 ? current + 1 : current - 1);
    }
  });
  stage.addEventListener('pointercancel', function () { startX = startY = null; });
})();
