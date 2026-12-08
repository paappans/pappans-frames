/* ==========================================================================
   MAIN — smooth scroll, in-page navigation + scroll-spy, header behaviour,
   mobile menu, custom cursor, magnetic buttons, slider, card track,
   accordion, newsletter
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var body = doc.body;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Small shared API used by animations.js / gallery.js
  var PF = (window.PF = window.PF || {});
  PF.reduceMotion = reduceMotion;

  /* ------------------------------------------------------------------------
     Smooth scrolling (Lenis, optional — loaded from CDN)
     ------------------------------------------------------------------------ */
  PF.lenis = null;
  if (!reduceMotion && typeof window.Lenis === 'function') {
    try {
      PF.lenis = new window.Lenis({ duration: 1.15, smoothWheel: true });
      var lenisRaf = function (time) {
        PF.lenis.raf(time);
        requestAnimationFrame(lenisRaf);
      };
      requestAnimationFrame(lenisRaf);
    } catch (e) {
      PF.lenis = null;
    }
  }

  var lockCount = 0;
  PF.lockScroll = function () {
    lockCount++;
    body.classList.add('is-locked');
    if (PF.lenis) PF.lenis.stop();
  };
  PF.unlockScroll = function () {
    lockCount = Math.max(0, lockCount - 1);
    if (lockCount) return;
    body.classList.remove('is-locked');
    if (PF.lenis) PF.lenis.start();
  };

  PF.scrollTo = function (target) {
    var headerH = parseInt(getComputedStyle(root).getPropertyValue('--header-h'), 10) || 80;
    if (PF.lenis) {
      PF.lenis.scrollTo(target, { offset: -headerH });
    } else {
      var y = target.getBoundingClientRect().top + window.pageYOffset - headerH;
      window.scrollTo({ top: y, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  };

  /* ------------------------------------------------------------------------
     Scroll-spy — highlight the menu item for the section in view.
     Sections opt in with [data-spy] and an id matching a menu href.
     ------------------------------------------------------------------------ */
  var spyLinks = doc.querySelectorAll('.nav-link, .mobile-menu__link');
  var spySections = doc.querySelectorAll('[data-spy][id]');

  function setCurrent(id) {
    spyLinks.forEach(function (link) {
      if (id && link.getAttribute('href') === '#' + id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  if (spySections.length && 'IntersectionObserver' in window) {
    var inView = new Map();
    var spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          inView.set(e.target.id, e.isIntersecting);
        });
        // The last section (in page order) crossing the middle band wins
        var current = null;
        spySections.forEach(function (sec) {
          if (inView.get(sec.id)) current = sec.id;
        });
        setCurrent(current);
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    spySections.forEach(function (sec) { spy.observe(sec); });
  }

  /* ------------------------------------------------------------------------
     Header: solid after scrolling, hides on scroll down, shows on scroll up
     ------------------------------------------------------------------------ */
  var header = doc.querySelector('[data-header]');
  var lastY = window.pageYOffset;
  var ticking = false;

  function updateHeader() {
    var y = window.pageYOffset;
    if (!header) return;
    header.classList.toggle('is-solid', y > 40);
    var menuOpen = root.classList.contains('menu-open');
    if (!menuOpen && y > 240 && y > lastY + 4) {
      header.classList.add('is-hidden');
    } else if (y < lastY - 4 || y <= 240) {
      header.classList.remove('is-hidden');
    }
    lastY = y;
    ticking = false;
  }

  window.addEventListener(
    'scroll',
    function () {
      if (!ticking) {
        requestAnimationFrame(updateHeader);
        ticking = true;
      }
    },
    { passive: true }
  );
  updateHeader();

  // Keep header visible while keyboard users tab inside it
  if (header) {
    header.addEventListener('focusin', function () {
      header.classList.remove('is-hidden');
    });
  }

  /* ------------------------------------------------------------------------
     Mobile menu (full-screen overlay, focus trap, Esc to close)
     ------------------------------------------------------------------------ */
  var menu = doc.querySelector('[data-menu]');
  var toggle = doc.querySelector('[data-menu-toggle]');
  var toggleLabel = doc.querySelector('[data-menu-label]');
  var mainEl = doc.getElementById('main');
  var footerEl = doc.querySelector('.site-footer');

  function setMenu(open) {
    if (!menu || !toggle) return;
    root.classList.toggle('menu-open', open);
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (toggleLabel) toggleLabel.textContent = open ? 'Close menu' : 'Open menu';
    if (open) {
      menu.removeAttribute('inert');
      [mainEl, footerEl].forEach(function (el) {
        if (el) el.setAttribute('inert', '');
      });
      PF.lockScroll();
      header.classList.remove('is-hidden');
      var first = menu.querySelector('a');
      if (first) setTimeout(function () { first.focus(); }, 80);
    } else {
      menu.setAttribute('inert', '');
      [mainEl, footerEl].forEach(function (el) {
        if (el) el.removeAttribute('inert');
      });
      PF.unlockScroll();
    }
  }

  if (menu && toggle) {
    toggle.addEventListener('click', function () {
      setMenu(!menu.classList.contains('is-open'));
    });

    doc.addEventListener('keydown', function (e) {
      if (!menu.classList.contains('is-open')) return;
      if (e.key === 'Escape') {
        setMenu(false);
        toggle.focus();
      }
      // Trap focus between the toggle and the menu
      if (e.key === 'Tab') {
        var focusables = [toggle].concat(Array.prototype.slice.call(menu.querySelectorAll('a, button')));
        var firstEl = focusables[0];
        var lastEl = focusables[focusables.length - 1];
        if (e.shiftKey && doc.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && doc.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    });

    // Close when resizing up to desktop
    window.matchMedia('(min-width: 1024px)').addEventListener('change', function (mq) {
      if (mq.matches && menu.classList.contains('is-open')) setMenu(false);
    });
  }

  /* ------------------------------------------------------------------------
     In-page anchors — smooth scroll (with or without Lenis), close the mobile
     menu, keep the URL hash in sync, and move focus for keyboard users.
     ------------------------------------------------------------------------ */
  doc.addEventListener('click', function (e) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var link = e.target.closest('a[href^="#"]');
    if (!link) return;
    var id = link.getAttribute('href').slice(1);
    if (!id) return;
    var target = doc.getElementById(id);
    if (!target) return;
    e.preventDefault();
    if (menu && menu.classList.contains('is-open')) setMenu(false);
    if (id === 'top') {
      if (PF.lenis) PF.lenis.scrollTo(0);
      else window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    } else {
      PF.scrollTo(target);
    }
    try {
      history.replaceState(null, '', id === 'top' ? location.pathname + location.search : '#' + id);
    } catch (err) {
      /* some browsers block this on file:// */
    }
    // Move keyboard focus into the section without jumping the scroll position
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });

  // Opening the page with a #hash: re-align once layout (pinned gallery etc.) settles
  if (location.hash.length > 1) {
    window.addEventListener('load', function () {
      var target = doc.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (!target) return;
      setTimeout(function () {
        if (PF.lenis) PF.lenis.scrollTo(target, { offset: -80, immediate: true });
        else target.scrollIntoView();
      }, 150);
    });
  }

  // Back/forward cache: never restore the page with the menu open
  window.addEventListener('pageshow', function (e) {
    if (e.persisted && menu && menu.classList.contains('is-open')) setMenu(false);
  });

  /* ------------------------------------------------------------------------
     Custom cursor (desktop / fine pointer only)
     ------------------------------------------------------------------------ */
  var cursor = doc.querySelector('.cursor');
  if (cursor && finePointer && !reduceMotion) {
    root.classList.add('has-cursor');
    var dot = cursor.querySelector('.cursor__dot');
    var ring = cursor.querySelector('.cursor__ring');
    var mx = -100, my = -100, rx = -100, ry = -100;
    var visible = false;

    cursor.classList.add('is-hidden');

    doc.addEventListener('mousemove', function (e) {
      mx = e.clientX;
      my = e.clientY;
      if (!visible) {
        visible = true;
        rx = mx;
        ry = my;
        cursor.classList.remove('is-hidden');
      }
    }, { passive: true });

    doc.addEventListener('mouseleave', function () {
      visible = false;
      cursor.classList.add('is-hidden');
    });

    doc.addEventListener('mouseover', function (e) {
      var t = e.target;
      var view = t.closest('[data-cursor="view"]');
      var link = t.closest('a, button, [role="button"], input, select, textarea, label');
      cursor.classList.toggle('is-view', !!view);
      cursor.classList.toggle('is-link', !view && !!link);
    });

    (function loop() {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
      requestAnimationFrame(loop);
    })();
  }

  /* ------------------------------------------------------------------------
     Magnetic buttons
     ------------------------------------------------------------------------ */
  if (finePointer && !reduceMotion) {
    doc.querySelectorAll('[data-magnetic]').forEach(function (el) {
      var strength = 0.28;
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - (r.left + r.width / 2)) * strength;
        var y = (e.clientY - (r.top + r.height / 2)) * strength;
        el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      });
      el.addEventListener('mouseleave', function () {
        el.style.transform = '';
      });
    });
  }

  /* ------------------------------------------------------------------------
     Testimonial slider — fade, autoplay (pauses on hover/focus), arrows, dots
     ------------------------------------------------------------------------ */
  doc.querySelectorAll('[data-slider]').forEach(function (slider) {
    var slides = slider.querySelectorAll('[data-slide]');
    var imgs = slider.querySelectorAll('[data-slide-img]');
    var dots = slider.querySelectorAll('[data-slider-dot]');
    var viewport = slider.querySelector('[data-slider-viewport]');
    var index = 0;
    var timer = null;
    var paused = false;
    var DELAY = 7000;

    function go(i, fromUser) {
      index = (i + slides.length) % slides.length;
      slides.forEach(function (s, n) {
        var active = n === index;
        s.classList.toggle('is-active', active);
        if (active) s.removeAttribute('aria-hidden');
        else s.setAttribute('aria-hidden', 'true');
      });
      imgs.forEach(function (im, n) {
        im.classList.toggle('is-active', n === index);
      });
      dots.forEach(function (d, n) {
        if (n === index) d.setAttribute('aria-current', 'true');
        else d.removeAttribute('aria-current');
      });
      if (fromUser && viewport) viewport.setAttribute('aria-live', 'polite');
      restart();
    }

    function restart() {
      clearInterval(timer);
      if (reduceMotion || paused) return;
      timer = setInterval(function () {
        go(index + 1);
      }, DELAY);
    }

    var prev = slider.querySelector('[data-slider-prev]');
    var next = slider.querySelector('[data-slider-next]');
    if (prev) prev.addEventListener('click', function () { go(index - 1, true); });
    if (next) next.addEventListener('click', function () { go(index + 1, true); });
    dots.forEach(function (d, n) {
      d.addEventListener('click', function () { go(n, true); });
    });

    slider.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') go(index - 1, true);
      if (e.key === 'ArrowRight') go(index + 1, true);
    });

    function pause() { paused = true; clearInterval(timer); }
    function resume() { paused = false; restart(); }
    slider.addEventListener('mouseenter', pause);
    slider.addEventListener('mouseleave', resume);
    slider.addEventListener('focusin', pause);
    slider.addEventListener('focusout', function (e) {
      if (!slider.contains(e.relatedTarget)) resume();
    });
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) clearInterval(timer);
      else restart();
    });

    restart();
  });

  /* ------------------------------------------------------------------------
     Card track (services) — arrows scroll the row, disabled at the ends
     ------------------------------------------------------------------------ */
  doc.querySelectorAll('[data-track]').forEach(function (track) {
    var section = track.closest('section') || doc;
    var prev = section.querySelector('[data-track-prev]');
    var next = section.querySelector('[data-track-next]');

    function step() {
      var card = track.firstElementChild;
      if (!card) return track.clientWidth;
      var gap = parseFloat(getComputedStyle(track).columnGap) || 16;
      return card.getBoundingClientRect().width + gap;
    }

    function update() {
      var max = track.scrollWidth - track.clientWidth - 2;
      var scrollable = max > 0;
      if (prev) prev.disabled = !scrollable || track.scrollLeft <= 2;
      if (next) next.disabled = !scrollable || track.scrollLeft >= max;
    }

    if (prev) prev.addEventListener('click', function () {
      track.scrollBy({ left: -step(), behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    if (next) next.addEventListener('click', function () {
      track.scrollBy({ left: step(), behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  });

  /* ------------------------------------------------------------------------
     Accordion (FAQ) — height animates in CSS via grid-template-rows
     ------------------------------------------------------------------------ */
  doc.querySelectorAll('[data-accordion]').forEach(function (acc) {
    var triggers = Array.prototype.slice.call(acc.querySelectorAll('.accordion__trigger'));
    triggers.forEach(function (btn, i) {
      btn.addEventListener('click', function () {
        var item = btn.closest('.accordion__item');
        var open = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!open));
        item.classList.toggle('is-open', !open);
      });
      btn.addEventListener('keydown', function (e) {
        var to = null;
        if (e.key === 'ArrowDown') to = triggers[(i + 1) % triggers.length];
        if (e.key === 'ArrowUp') to = triggers[(i - 1 + triggers.length) % triggers.length];
        if (e.key === 'Home') to = triggers[0];
        if (e.key === 'End') to = triggers[triggers.length - 1];
        if (to) {
          e.preventDefault();
          to.focus();
        }
      });
    });
  });

  /* ------------------------------------------------------------------------
     Newsletter (front-end only — connect to Mailchimp/Brevo etc. later)
     ------------------------------------------------------------------------ */
  doc.querySelectorAll('[data-newsletter]').forEach(function (form) {
    var msg = form.parentElement.querySelector('[data-newsletter-msg]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = form.querySelector('input[type="email"]');
      var ok = input && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value.trim());
      if (!ok) {
        if (msg) msg.textContent = 'Please enter a valid email address.';
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }
      input.removeAttribute('aria-invalid');
      input.value = '';
      if (msg) msg.textContent = 'Thank you — you’re on the list.';
    });
  });

  /* ------------------------------------------------------------------------
     Footer year
     ------------------------------------------------------------------------ */
  doc.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
