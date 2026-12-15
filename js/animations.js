/* ==========================================================================
   ANIMATIONS — preloader, text splitting, scroll reveals,
   parallax, hero slideshow, counters, process line, pinned horizontal gallery
   Everything degrades gracefully: without this file, content is fully visible.
   ========================================================================== */
(function () {
  'use strict';

  window.PF_ANIM = true; // tells the inline <head> failsafe that we're running

  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var noAnim = root.classList.contains('no-anim') || reduceMotion;

  function markReady() {
    root.classList.add('is-ready');
  }

  /* ------------------------------------------------------------------------
     Preloader (first visit per browser session)
     ------------------------------------------------------------------------ */
  var preloader = doc.querySelector('.preloader');

  try {
    sessionStorage.setItem('pf-visited', '1');
  } catch (e) {}

  if (root.classList.contains('show-preloader') && preloader && !noAnim) {
    // Logo mark wipes in for ~0.9s, then a 0.55s curtain wipe: total < 1.5s
    setTimeout(function () {
      preloader.classList.add('is-leaving');
      markReady();
      setTimeout(function () {
        root.classList.remove('show-preloader');
      }, 600);
    }, 950);
  } else {
    root.classList.remove('show-preloader');
    markReady();
  }

  /* ------------------------------------------------------------------------
     Hero slideshow — slow crossfade + Ken Burns (CSS); dots are buttons
     ------------------------------------------------------------------------ */
  doc.querySelectorAll('[data-hero-slider]').forEach(function (slider) {
    var slides = slider.querySelectorAll('[data-hero-slide]');
    var dots = slider.querySelectorAll('[data-hero-dot]');
    var index = 0;
    var timer = null;
    var INTERVAL = 6500;
    slider.style.setProperty('--hero-interval', INTERVAL / 1000 + 's');

    function show(i) {
      index = (i + slides.length) % slides.length;
      slides.forEach(function (s, n) {
        var on = n === index;
        s.classList.toggle('is-active', on);
        if (on) s.removeAttribute('aria-hidden');
        else s.setAttribute('aria-hidden', 'true');
      });
      dots.forEach(function (d, n) {
        // restart the progress bar animation
        d.classList.remove('is-active');
        if (n === index) {
          void d.offsetWidth;
          d.classList.add('is-active');
          d.setAttribute('aria-current', 'true');
        } else {
          d.removeAttribute('aria-current');
        }
      });
    }

    function play() {
      clearInterval(timer);
      if (reduceMotion) return;
      timer = setInterval(function () {
        show(index + 1);
      }, INTERVAL);
    }

    dots.forEach(function (d, n) {
      d.addEventListener('click', function () {
        show(n);
        play();
      });
    });

    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) clearInterval(timer);
      else play();
    });

    if (slides.length > 1) play();
  });

  /* ------------------------------------------------------------------------
     Counters — count up when visible (final values are in the HTML)
     ------------------------------------------------------------------------ */
  function animateCount(el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    var duration = 1800;
    var start = null;
    function frame(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString('en-IN');
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // From here on: motion-only enhancements
  if (noAnim) return;

  /* ------------------------------------------------------------------------
     Text splitting — wrap each rendered line of [data-split] headings so they
     can be revealed line by line. Re-splits on resize. Keeps <em> styling.
     ------------------------------------------------------------------------ */
  function splitLines(el) {
    if (!el.hasAttribute('data-split-source')) {
      el.setAttribute('data-split-source', el.innerHTML);
      el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    } else {
      el.innerHTML = el.getAttribute('data-split-source');
    }

    // 1) Wrap every word in a span, remembering inline ancestors (e.g. <em>)
    var words = [];
    (function walk(node, ancestors) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var parts = child.textContent.split(/(\s+)/);
          var frag = doc.createDocumentFragment();
          parts.forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(doc.createTextNode(' '));
            } else {
              var span = doc.createElement('span');
              span.textContent = part;
              span.style.display = 'inline-block';
              words.push({ el: span, ancestors: ancestors });
              frag.appendChild(span);
            }
          });
          child.parentNode.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') {
          walk(child, ancestors.concat(child));
        }
      });
    })(el, []);

    // 2) Group words into lines by their rendered top position
    var lines = [];
    var lastTop = null;
    words.forEach(function (w) {
      var top = Math.round(w.el.getBoundingClientRect().top);
      if (lastTop === null || Math.abs(top - lastTop) > 4) {
        lines.push([]);
        lastTop = top;
      }
      lines[lines.length - 1].push(w);
    });

    // 3) Rebuild: line mask > inner > words (re-wrapped in cloned ancestors)
    var out = doc.createDocumentFragment();
    lines.forEach(function (line, li) {
      var mask = doc.createElement('span');
      mask.className = 'split-line';
      mask.setAttribute('aria-hidden', 'true');
      var inner = doc.createElement('span');
      inner.className = 'split-line__inner';
      inner.style.setProperty('--line', li);
      line.forEach(function (w, wi) {
        var node = doc.createTextNode(w.el.textContent);
        for (var a = w.ancestors.length - 1; a >= 0; a--) {
          var clone = w.ancestors[a].cloneNode(false);
          clone.appendChild(node);
          node = clone;
        }
        inner.appendChild(node);
        if (wi < line.length - 1) inner.appendChild(doc.createTextNode(' '));
      });
      mask.appendChild(inner);
      out.appendChild(mask);
    });
    el.innerHTML = '';
    el.appendChild(out);
    el.classList.add('is-split');
  }

  var splitEls = Array.prototype.slice.call(doc.querySelectorAll('[data-split]'));

  function splitAll() {
    splitEls.forEach(splitLines);
  }

  // Wait for web fonts so line breaks are measured correctly (max 1.2s)
  var fontsReady = doc.fonts && doc.fonts.ready ? doc.fonts.ready : Promise.resolve();
  Promise.race([
    fontsReady,
    new Promise(function (r) { setTimeout(r, 1200); }),
  ]).then(function () {
    splitAll();
    observeReveals();
  });

  var lastWidth = window.innerWidth;
  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (window.innerWidth !== lastWidth) {
        lastWidth = window.innerWidth;
        splitAll();
      }
    }, 200);
  });

  /* ------------------------------------------------------------------------
     Scroll reveals (fade/rise, clip-path masks, split lines, counters)
     ------------------------------------------------------------------------ */
  function reveal(el) {
    if (el.classList.contains('is-visible')) return;
    el.classList.add('is-visible');
    if (el.hasAttribute('data-count')) animateCount(el);
    // Once the reveal has played, hand transitions back to the component
    var d = parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 0;
    setTimeout(function () {
      el.classList.add('is-revealed');
    }, 2600 + d * 1000);
  }

  function observeReveals() {
    var targets = doc.querySelectorAll('[data-reveal], [data-split], [data-count]');
    var masks = doc.querySelectorAll('[data-reveal-mask]');
    if (!('IntersectionObserver' in window)) {
      targets.forEach(reveal);
      masks.forEach(reveal);
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          reveal(entry.target);
          io.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
    );
    targets.forEach(function (t) {
      if (t.hasAttribute('data-count')) t.textContent = '0';
      io.observe(t);
    });

    // Masked images are fully clipped while hidden, which Chromium treats as
    // "not intersecting" — so observe each mask's (unclipped) parent instead.
    var groups = new Map();
    masks.forEach(function (m) {
      var parent = m.parentElement;
      if (!groups.has(parent)) groups.set(parent, []);
      groups.get(parent).push(m);
    });
    var mio = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          groups.get(entry.target).forEach(reveal);
          mio.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0 }
    );
    groups.forEach(function (_, parent) { mio.observe(parent); });
  }

  /* ------------------------------------------------------------------------
     Parallax — [data-parallax="0.1"] drifts with scroll (transform only),
     clamped to the slack the CSS gives it (layers are ~12% taller).
     ------------------------------------------------------------------------ */
  var parallaxEls = Array.prototype.slice.call(doc.querySelectorAll('[data-parallax]'));
  var activeParallax = new Set();

  if (parallaxEls.length && 'IntersectionObserver' in window) {
    var pio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) activeParallax.add(e.target);
        else activeParallax.delete(e.target);
      });
    }, { rootMargin: '10% 0px' });
    parallaxEls.forEach(function (el) { pio.observe(el); });
  }

  function updateParallax() {
    var vh = window.innerHeight;
    activeParallax.forEach(function (el) {
      var speed = parseFloat(el.getAttribute('data-parallax')) || 0.1;
      var frame = el.parentElement;
      var fr = frame.getBoundingClientRect();
      var slack = (el.offsetHeight - frame.offsetHeight) / 2;
      var center = fr.top + fr.height / 2 - vh / 2;
      var y = -center * speed;
      if (slack > 0) y = Math.max(-slack, Math.min(slack, y));
      el.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
    });
  }

  /* ------------------------------------------------------------------------
     Process line — draws as the section scrolls through the viewport
     ------------------------------------------------------------------------ */
  var processEl = doc.querySelector('[data-process]');
  var processLine = processEl && processEl.querySelector('.process__line');
  if (processLine) processLine.style.setProperty('--progress', 0);

  function updateProcess() {
    if (!processLine) return;
    var r = processEl.getBoundingClientRect();
    var vh = window.innerHeight;
    var p = (vh * 0.85 - r.top) / (r.height + vh * 0.25);
    p = Math.max(0, Math.min(1, p));
    processLine.style.setProperty('--progress', p.toFixed(3));
  }

  /* ------------------------------------------------------------------------
     Horizontal gallery — pinned + sideways on desktop; native swipe on mobile
     ------------------------------------------------------------------------ */
  var hSection = doc.querySelector('[data-hgallery]');
  var hTrack = hSection && hSection.querySelector('[data-hgallery-track]');
  var desktopMQ = window.matchMedia('(min-width: 1024px)');
  var hDistance = 0;

  function setupHGallery() {
    if (!hSection || !hTrack) return;
    if (desktopMQ.matches) {
      hSection.classList.add('is-pinned');
      hTrack.removeAttribute('tabindex');
      hTrack.scrollLeft = 0;
      hDistance = Math.max(0, hTrack.scrollWidth - window.innerWidth);
      hSection.style.height = window.innerHeight + hDistance + 'px';
    } else {
      hSection.classList.remove('is-pinned');
      hTrack.setAttribute('tabindex', '0');
      hSection.style.height = '';
      hTrack.style.transform = '';
      hDistance = 0;
    }
    updateHGallery();
  }

  function updateHGallery() {
    if (!hSection || !hDistance) return;
    var r = hSection.getBoundingClientRect();
    var total = hSection.offsetHeight - window.innerHeight;
    var p = total > 0 ? Math.max(0, Math.min(1, -r.top / total)) : 0;
    hTrack.style.transform = 'translate3d(' + (-p * hDistance).toFixed(1) + 'px,0,0)';
  }

  if (hSection) {
    setupHGallery();
    desktopMQ.addEventListener('change', setupHGallery);
    window.addEventListener('resize', function () {
      clearTimeout(hSection._t);
      hSection._t = setTimeout(setupHGallery, 150);
    });
    window.addEventListener('load', setupHGallery);
  }

  /* ------------------------------------------------------------------------
     One rAF-throttled scroll loop for all scroll-linked effects
     ------------------------------------------------------------------------ */
  var queued = false;
  function onScroll() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      updateParallax();
      updateProcess();
      updateHGallery();
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();
