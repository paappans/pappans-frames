/* ==========================================================================
   FORMS — inline validation, accessible errors, animated success state

   No backend is connected yet. To send enquiries:
     1. Point the <form action="…"> at Formspree (https://formspree.io/f/ID)
        or enable Netlify Forms (see the comment above each form in the HTML).
     2. Set USE_REMOTE = true below. The form is then POSTed with fetch and
        the same success animation is shown when the service accepts it.
   ========================================================================== */
(function () {
  'use strict';

  var USE_REMOTE = false; // ← set to true once the form action points to Formspree / Netlify

  var doc = document;

  var MESSAGES = {
    valueMissing: 'Please fill in this field.',
    typeMismatch: 'Please enter a valid email address.',
    patternMismatch: 'Please enter a valid phone number, e.g. +91 98765 43210.',
    tooShort: 'Please tell us a little more (at least 20 characters).',
    pastDate: 'Please choose a date in the future.',
    selectMissing: 'Please choose an option.',
  };

  // yyyy-mm-dd for today (local time)
  function today() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function errorFor(input) {
    var v = input.validity;
    if (v.valueMissing) return input.tagName === 'SELECT' ? MESSAGES.selectMissing : MESSAGES.valueMissing;
    if (v.typeMismatch) return MESSAGES.typeMismatch;
    if (v.patternMismatch) return MESSAGES.patternMismatch;
    if (v.tooShort) return MESSAGES.tooShort;
    if (input.type === 'email' && input.value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value.trim())) {
      return MESSAGES.typeMismatch;
    }
    if (input.hasAttribute('data-future-date') && input.value && input.value < today()) return MESSAGES.pastDate;
    if (v.rangeUnderflow) return MESSAGES.pastDate;
    return '';
  }

  function showError(input, message) {
    var field = input.closest('.field');
    var out = doc.getElementById(input.id + '-error');
    if (!field) return;
    field.classList.toggle('is-invalid', !!message);
    field.classList.toggle('is-valid', !message && !!input.value);
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    if (out) out.textContent = message;
  }

  function validate(input) {
    var msg = errorFor(input);
    showError(input, msg);
    return !msg;
  }

  doc.querySelectorAll('form[data-validate]').forEach(function (form) {
    var panel = form.closest('[data-form-panel]');
    var status = form.querySelector('[data-form-status]');
    var success = panel && panel.querySelector('[data-form-success]');
    var submitBtn = form.querySelector('[type="submit"]');
    var fields = Array.prototype.slice.call(form.querySelectorAll('.field__input'));

    // JS takes over validation (native validation still works without JS)
    form.setAttribute('novalidate', '');

    fields.forEach(function (input) {
      if (input.hasAttribute('data-future-date')) input.setAttribute('min', today());

      // Validate after the first blur, then live while correcting
      input.addEventListener('blur', function () {
        if (input.value || input.dataset.touched) validate(input);
        input.dataset.touched = '1';
      });
      input.addEventListener('input', function () {
        if (input.closest('.field').classList.contains('is-invalid')) validate(input);
      });
      input.addEventListener('change', function () {
        if (input.tagName === 'SELECT' || input.type === 'date') validate(input);
      });
    });

    // Pre-select a service from ?service=film (e.g. a link from Instagram)
    var service = new URLSearchParams(location.search).get('service');
    var serviceSelect = form.querySelector('select[name="service"]');
    if (service && serviceSelect && serviceSelect.querySelector('option[value="' + service + '"]')) {
      serviceSelect.value = service;
    }

    // Service cards (Services section) jump to the form with that service selected
    if (serviceSelect) {
      doc.querySelectorAll('[data-service]').forEach(function (link) {
        link.addEventListener('click', function () {
          var value = link.getAttribute('data-service');
          if (serviceSelect.querySelector('option[value="' + value + '"]')) {
            serviceSelect.value = value;
            validate(serviceSelect);
          }
        });
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (status) status.textContent = '';

      var firstInvalid = null;
      fields.forEach(function (input) {
        if (!validate(input) && !firstInvalid) firstInvalid = input;
      });

      if (firstInvalid) {
        if (status) status.textContent = 'Please check the highlighted fields.';
        firstInvalid.focus();
        return;
      }

      // Sending state
      var original = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending…';

      var done = function () {
        submitBtn.disabled = false;
        submitBtn.innerHTML = original;
        form.reset();
        fields.forEach(function (i) {
          var f = i.closest('.field');
          f.classList.remove('is-valid', 'is-invalid');
          delete i.dataset.touched;
        });
        if (panel) panel.classList.add('is-sent');
        if (success) success.focus();
      };

      var fail = function () {
        submitBtn.disabled = false;
        submitBtn.innerHTML = original;
        if (status) status.textContent = 'Sorry, something went wrong. Please try again or message us on WhatsApp.';
      };

      if (USE_REMOTE && form.action && form.getAttribute('action') !== '#') {
        fetch(form.action, {
          method: 'POST',
          body: new FormData(form),
          headers: { Accept: 'application/json' },
        })
          .then(function (res) {
            if (res.ok) done();
            else fail();
          })
          .catch(fail);
      } else {
        // Demo mode: simulate a short network delay
        setTimeout(done, 900);
      }
    });

    // "Send another enquiry"
    var reset = panel && panel.querySelector('[data-form-reset]');
    if (reset) {
      reset.addEventListener('click', function () {
        panel.classList.remove('is-sent');
        var first = form.querySelector('.field__input');
        if (first) first.focus();
      });
    }
  });
})();
