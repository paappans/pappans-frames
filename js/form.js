/* ==========================================================================
   FORMS — validation + sending, with every message shown as a popup toast
   (no inline messages; invalid fields just get a red outline).

   Enquiries are POSTed with fetch to the form's action: Web3Forms,
   https://api.web3forms.com/submit. The hidden "access_key" field in
   index.html decides which inbox receives the email.
   Set USE_REMOTE = false to demo the form without sending anything.
   ========================================================================== */
(function () {
  'use strict';

  var USE_REMOTE = true;
  var TIMEOUT_MS = 15000;

  var doc = document;

  /* ------------------------------------------------------------------------
     Toast — small popup message, bottom-centre, auto-hides.
     PF.toast('Message', 'success' | 'error')
     ------------------------------------------------------------------------ */
  var toastWrap = null;
  function toast(message, type) {
    if (!toastWrap) {
      toastWrap = doc.createElement('div');
      toastWrap.className = 'toast-region';
      doc.body.appendChild(toastWrap);
    }
    // One message at a time: a new toast replaces the old one
    Array.prototype.forEach.call(toastWrap.children, function (old) { old.remove(); });

    var isError = type === 'error';
    var el = doc.createElement('div');
    el.className = 'toast toast--' + (isError ? 'error' : 'success');
    // errors interrupt screen readers; success is announced politely
    el.setAttribute('role', isError ? 'alert' : 'status');
    el.innerHTML =
      '<span class="toast__icon" aria-hidden="true">' +
      (isError
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16 9.8"/></svg>') +
      '</span><p class="toast__text"></p>' +
      '<button class="toast__close" type="button" aria-label="Dismiss message">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
    el.querySelector('.toast__text').textContent = message;
    toastWrap.appendChild(el);

    var timer;
    var hide = function () {
      clearTimeout(timer);
      el.classList.remove('is-visible');
      setTimeout(function () { el.remove(); }, 400);
    };
    el.querySelector('.toast__close').addEventListener('click', hide);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { el.classList.add('is-visible'); });
    });
    timer = setTimeout(hide, isError ? 7000 : 6000);
  }
  window.PF = window.PF || {};
  window.PF.toast = toast;

  /* ------------------------------------------------------------------------
     Validation
     ------------------------------------------------------------------------ */
  // Field name for messages, from its label ("Your name *" → "your name")
  function fieldName(input) {
    var label = doc.querySelector('label[for="' + input.id + '"]');
    var text = label ? label.textContent.replace(/\*|\(optional\)/g, '').trim() : 'this field';
    return text.charAt(0).toLowerCase() + text.slice(1);
  }

  function errorFor(input) {
    var v = input.validity;
    var value = input.value.trim();
    if (v.valueMissing || (input.required && !value)) return 'Please enter ' + fieldName(input) + '.';
    if (input.type === 'email' && (v.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value))) {
      return 'Please enter a valid email address.';
    }
    if (v.patternMismatch) return 'Please enter a valid phone number, e.g. +91 81568 98478.';
    if (v.tooShort) return 'Please tell us a little more.';
    return '';
  }

  // Marks the field red/green; the message itself goes in a toast
  function validate(input) {
    var msg = errorFor(input);
    var field = input.closest('.field');
    if (field) {
      field.classList.toggle('is-invalid', !!msg);
      field.classList.toggle('is-valid', !msg && !!input.value);
    }
    if (msg) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    return msg;
  }

  doc.querySelectorAll('form[data-validate]').forEach(function (form) {
    var submitBtn = form.querySelector('[type="submit"]');
    var fields = Array.prototype.slice.call(form.querySelectorAll('.field__input'));

    // JS takes over validation (native validation still works without JS)
    form.setAttribute('novalidate', '');

    fields.forEach(function (input) {
      // After the first blur, keep the outline in sync while correcting
      input.addEventListener('blur', function () {
        if (input.value || input.dataset.touched) validate(input);
        input.dataset.touched = '1';
      });
      input.addEventListener('input', function () {
        if (input.closest('.field').classList.contains('is-invalid')) validate(input);
      });
    });

    var sending = false;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;

      var firstInvalid = null;
      var firstMsg = '';
      fields.forEach(function (input) {
        var msg = validate(input);
        if (msg && !firstInvalid) { firstInvalid = input; firstMsg = msg; }
      });

      if (firstInvalid) {
        toast(firstMsg, 'error');
        firstInvalid.focus();
        return;
      }

      // Honeypot filled → a bot; pretend it worked, send nothing
      var honey = form.querySelector('[name="botcheck"]');
      if (honey && honey.checked) { form.reset(); return; }

      // Access key not pasted in yet: say so instead of failing with a vague error
      var key = form.querySelector('[name="access_key"]');
      if (USE_REMOTE && key && /^YOUR_/.test(key.value)) {
        if (window.console) console.warn('Enquiry form: add the Web3Forms access key in index.html');
        toast('This form isn’t connected yet. Please message us on WhatsApp or email paappansframes@gmail.com.', 'error');
        return;
      }

      // Sending state
      sending = true;
      var original = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending…';

      var finish = function () {
        sending = false;
        submitBtn.disabled = false;
        submitBtn.innerHTML = original;
      };

      var done = function () {
        finish();
        form.reset();
        fields.forEach(function (i) {
          i.closest('.field').classList.remove('is-valid', 'is-invalid');
          i.removeAttribute('aria-invalid');
          delete i.dataset.touched;
        });
        toast('Thank you! Your enquiry has been sent — we’ll reply within 24 hours.', 'success');
      };

      var fail = function (detail) {
        finish();
        if (detail && window.console) console.warn('Enquiry form:', detail);
        toast('Sorry, your enquiry couldn’t be sent right now. Please try again in a moment or message us on WhatsApp.', 'error');
      };

      if (!USE_REMOTE || !form.action || form.getAttribute('action') === '#') {
        setTimeout(done, 900); // demo mode
        return;
      }

      var controller = 'AbortController' in window ? new AbortController() : null;
      var timer = setTimeout(function () { if (controller) controller.abort(); }, TIMEOUT_MS);

      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
        signal: controller ? controller.signal : undefined,
      })
        .then(function (res) {
          return res.json().catch(function () { return null; }).then(function (data) {
            clearTimeout(timer);
            // Web3Forms replies { success: true | false, message }
            if (res.ok && data && String(data.success) === 'true') {
              done();
            } else {
              fail((data && data.message) || 'HTTP ' + res.status);
            }
          });
        })
        .catch(function (err) {
          clearTimeout(timer);
          fail(err && err.name === 'AbortError' ? 'timed out' : 'network error: the form service may be unreachable');
        });
    });
  });
})();
