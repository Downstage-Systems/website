// Shared by the Apps page and the app pages: entrances, video loops, and the email list.
document.documentElement.classList.add('js');
{
  // Old links such as /apps/#show-builder now have pages of their own.
  const moved = ['show-builder', 'supersource-builder', 'virtual-deck'];
  const go = () => { const id = location.hash.slice(1); if (document.querySelector('.lineup') && moved.includes(id)) location.replace('/' + id + '/'); };
  addEventListener('hashchange', go); go();

  let waiting = [...document.querySelectorAll('[data-rise]')];
  const rise = () => { waiting = waiting.filter(el => el.getBoundingClientRect().top < innerHeight * .92 ? (el.classList.add('in'), false) : true); };
  addEventListener('scroll', rise, { passive: true }); addEventListener('resize', rise); rise();

  // A loop downloads and plays only while it is near the screen. With reduced motion it waits for a press.
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const watch = new IntersectionObserver(list => list.forEach(({ target: v, isIntersecting }) => {
    if (!isIntersecting) { v.pause(); return; }
    if (v.dataset.poster) { v.poster = v.dataset.poster; delete v.dataset.poster; }
    const wait = v.querySelectorAll('source[data-src]');
    if (wait.length) { wait.forEach(s => { s.src = s.dataset.src; s.removeAttribute('data-src'); }); v.load(); }
    if (still) v.controls = true; else v.play().catch(() => {});
  }), { rootMargin: '200px' });
  document.querySelectorAll('video[data-loop]').forEach(v => watch.observe(v));

  // MailerLite embedded form, the same list as the home page.
  const form = document.getElementById('signup-form'), ok = document.getElementById('signup-ok');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    if (window.SITE_PREVIEW) { ok.textContent = 'This is a preview, so nothing was sent.'; return; }
    const body = new URLSearchParams({ 'fields[email]': document.getElementById('signup-email').value.trim(), 'ml-submit': '1', anticsrf: 'true' });
    ok.textContent = 'Adding you…';
    fetch('https://assets.mailerlite.com/jsonp/2501298/forms/192577505529431556/subscribe', { method: 'POST', mode: 'no-cors', body })
      .then(() => { form.reset(); ok.textContent = "You're on the list. See you at doors."; })
      .catch(() => { ok.textContent = "Something went wrong. Email hello@downstage.systems and we'll add you."; });
  });
}
