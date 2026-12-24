// Phone menu and the contact form. The page works without this file: links open and the email address is shown.
(function () {
  var menu = document.querySelector('.menu');
  if (menu) {
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) menu.open = false; });
    document.addEventListener('click', function (e) { if (!menu.contains(e.target)) menu.open = false; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
  }

  var form = document.getElementById('contact-form');
  if (!form) return;
  var status = document.getElementById('c-status'), button = form.querySelector('button'), topic = form.elements.topic;
  function choose(t) { if (t && [].some.call(topic.options, function (o) { return o.value === t; })) topic.value = t; }
  // craylo.app/?topic=izde#contact, used by the landing pages of the apps.
  choose(new URLSearchParams(location.search).get('topic'));
  document.querySelectorAll('[data-topic]').forEach(function (a) { a.addEventListener('click', function () { choose(a.dataset.topic); }); });

  function say(text, ok, mail) {
    status.hidden = false; status.className = 'form-status' + (ok ? ' ok' : ''); status.textContent = text;
    if (!mail) return;
    var f = form.elements, a = document.createElement('a');
    a.href = 'mailto:support@craylo.app?subject=' + encodeURIComponent('Craylo: ' + topic.options[topic.selectedIndex].text) +
      '&body=' + encodeURIComponent(f.message.value + '\n\n' + [f.name.value, f.company.value, f.phone.value].filter(Boolean).join('\n'));
    a.textContent = 'send it by email';
    status.append(' Your text is still here. You can ', a, ' instead.');
  }
  form.addEventListener('input', function (e) { e.target.removeAttribute('aria-invalid'); });
  function wrong(name, text) { var el = form.elements[name]; say(text); el.setAttribute('aria-invalid', 'true'); el.focus(); }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements;
    if (!f.name.value.trim()) return wrong('name', 'Enter your name.');
    if (!f.email.value.trim() || !f.email.validity.valid) return wrong('email', 'Enter a valid email address, so we can answer you.');
    if (!f.message.value.trim()) return wrong('message', 'Write a short message.');
    var body = {}; new FormData(form).forEach(function (v, k) { body[k] = v; });
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 20000);
    button.disabled = true; button.textContent = 'Sending…'; status.hidden = true;
    fetch('https://connect.craylo.app/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: stop.signal })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.ok && d.sent) { form.reset(); return say('Thank you. We got your message and will answer by email.', true); }
        if (r.status === 400 && d.field && f[d.field]) return wrong(d.field, d.error);
        say(r.status === 429 && d.error ? d.error : 'Your message could not be sent from here.', false, true);
      }); })
      .catch(function () { say('Your message could not be sent from here.', false, true); })
      .finally(function () { clearTimeout(timer); button.disabled = false; button.textContent = 'Send message'; });
  });
})();
