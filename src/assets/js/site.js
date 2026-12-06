/* site.js — header state, menu behaviour and form submission for EddyChang.com. */
(function () {
  // Charcoal header once the visitor scrolls past the top of a hero page
  var header = document.getElementById('ec-header');
  if (header) {
    var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 30); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // Close open menus when a link is chosen or the click lands outside them
  document.addEventListener('click', function (e) {
    var within = e.target.closest('.ec-nav details');
    document.querySelectorAll('.ec-nav details[open]').forEach(function (d) {
      if (d !== within || e.target.closest('a')) d.open = false;
    });
  });

  // Forms: POST JSON to the Apps Script endpoint set in site.config.json.
  // With no endpoint configured, hand the details to the visitor's email app instead.
  var PHONE = '780-266-3552', EMAIL = 'echang@royallepage.ca';
  document.querySelectorAll('form[data-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.hasAttribute('data-off')) return; // forms paused: the page says to call or email
      if (form.elements.website && form.elements.website.value) return; // honeypot filled: a bot

      var status = form.querySelector('.form-status');
      var button = form.querySelector('button[type=submit]');
      var data = {};
      new FormData(form).forEach(function (v, k) { if (k !== 'website') data[k] = String(v).trim(); });
      data.form = form.dataset.form;
      data.page = location.href;

      var endpoint = form.dataset.endpoint;
      if (!endpoint) {
        var lines = Object.keys(data)
          .filter(function (k) { return k !== 'page' && k !== 'form' && data[k]; })
          .map(function (k) { return k.replace(/_/g, ' ') + ': ' + data[k]; });
        location.href = 'mailto:' + EMAIL
          + '?subject=' + encodeURIComponent(data.form + ' request from eddychang.com')
          + '&body=' + encodeURIComponent(lines.join('\n'));
        return;
      }

      var label = button.innerHTML;
      button.disabled = true;
      button.textContent = 'Sending…';
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // simple request: no CORS preflight
        body: JSON.stringify(data)
      })
        .then(function (r) { return r.json().catch(function () { return { ok: r.ok }; }); })
        .then(function (j) {
          if (!j.ok) throw new Error(j.error || 'failed');
          status.className = 'form-status show ok';
          status.textContent = form.dataset.success || 'Thanks — your message is on its way. I’ll be in touch shortly.';
          form.reset();
        })
        .catch(function () {
          status.className = 'form-status show err';
          status.innerHTML = 'Sorry, that didn’t go through. Please call <a href="tel:7802663552">' + PHONE
            + '</a> or email <a href="mailto:' + EMAIL + '">' + EMAIL + '</a>.';
        })
        .then(function () {
          button.disabled = false;
          button.innerHTML = label;
        });
    });
  });
})();
