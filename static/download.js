// The free apps' download buttons ask for a name and an email first, then start
// the download. The two go to the same MailerLite list as the signup forms.
// Asked once per browser. If sending fails, or scripts are off, the download still works.
(function () {
  const KEY = 'downstage-download-asked';
  const LIST = 'https://assets.mailerlite.com/jsonp/2501298/forms/192577505529431556/subscribe';
  const NAMES = { 'show-builder': 'Show Builder', 'supersource-builder': 'SuperSource Builder', 'virtual-deck': 'Virtual Deck' };
  const asked = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
  let box, url = '';

  function make() {
    box = document.createElement('dialog');
    box.className = 'dl-box';
    box.setAttribute('aria-labelledby', 'dl-h');
    box.innerHTML = `<form novalidate>
      <button type="button" class="dl-x" aria-label="Close">&times;</button>
      <img class="dl-icon" alt="" width="72" height="72">
      <h2 id="dl-h"></h2>
      <p class="dl-sub">Tell us who you are and your download starts.</p>
      <label>First name<input name="name" type="text" autocomplete="given-name" maxlength="80" required></label>
      <label>Email<input name="email" type="email" autocomplete="email" inputmode="email" required></label>
      <p class="dl-err" role="alert"></p>
      <button type="submit" class="pill">Download for Mac</button>
      <p class="dl-note">Free. We'll email you about updates and new apps, and you can unsubscribe any time. <a href="/privacy/">Privacy</a></p>
    </form>
    <div class="dl-done" hidden>
      <button type="button" class="dl-x" aria-label="Close">&times;</button>
      <img class="dl-icon" alt="" width="72" height="72">
      <h2 tabindex="-1">Your download is starting.</h2>
      <p class="dl-sub">Open the disk image and drag the app to Applications.</p>
      <p class="dl-note">Nothing happening? <a class="dl-again">Download it here</a>.</p>
    </div>`;
    document.body.appendChild(box);
    box.querySelectorAll('.dl-x').forEach(b => b.addEventListener('click', () => box.close()));
    box.addEventListener('click', e => { if (e.target === box) box.close(); });
    box.querySelector('form').addEventListener('submit', send);
  }

  function open(link) {
    if (!box) make();
    url = link.href;
    const app = Object.keys(NAMES).find(k => url.includes('/' + k + '/'));
    box.querySelector('#dl-h').textContent = 'Get ' + (NAMES[app] || 'the app');
    box.querySelectorAll('.dl-icon').forEach(i => { i.src = '/static/apps/icon-' + app + '.png?v=2'; });
    box.querySelector('.dl-again').href = url;
    box.querySelector('form').hidden = false;
    box.querySelector('.dl-done').hidden = true;
    box.querySelector('.dl-err').textContent = '';
    box.showModal();
    box.querySelector('input').focus();
  }

  function send(e) {
    e.preventDefault();
    const f = e.target, err = box.querySelector('.dl-err');
    const name = f.elements.name, email = f.elements.email;
    name.value = name.value.trim(); email.value = email.value.trim();
    if (!name.value) { err.textContent = 'Add your first name.'; name.focus(); return; }
    if (!email.checkValidity()) { err.textContent = 'Check your email address.'; email.focus(); return; }
    if (!window.SITE_PREVIEW) {
      const body = new URLSearchParams({ 'fields[name]': name.value, 'fields[email]': email.value, 'ml-submit': '1', anticsrf: 'true' });
      fetch(LIST, { method: 'POST', mode: 'no-cors', keepalive: true, body }).catch(() => {});
      try { localStorage.setItem(KEY, '1'); } catch (x) {}
    }
    f.reset(); f.hidden = true;
    const done = box.querySelector('.dl-done');
    done.hidden = false; done.querySelector('h2').focus();
    location.href = url;
  }

  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href$=".dmg"]');
    if (!a || a.classList.contains('dl-again') || asked() || !window.HTMLDialogElement) return;
    e.preventDefault();
    open(a);
  });
})();
