// AutoOp's page: the stage at the top, the style lines and the email form. The drawing itself is in autoop-stage.js.
{
  const S = AutoOpStage, $ = id => document.getElementById(id), A = '#FF5C47', B = '#5BAAFF';
  const fit = c => { const k = Math.min(2, devicePixelRatio || 1), w = Math.round(Math.min(c.clientWidth * k, 2000)), h = Math.round(w * 9 / 16); if (w && c.width !== w) { c.width = w; c.height = h; } return c.getContext('2d'); };
  const stage = $('stage'), places = [...document.querySelectorAll('canvas[data-place]')];

  if (!stage) { const still = () => places.forEach(c => S.place(fit(c), c.dataset.place)); addEventListener('resize', still); (document.fonts ? document.fonts.ready : Promise.resolve()).then(still); }
  if (stage) {
    const walk = S.scene('talk'), x = walk.people[0].x, a = S.shot('talk', 'waist'), b = S.shot('talk', 'toe'), play = $('play');
    let on = !matchMedia('(prefers-reduced-motion: reduce)').matches, seen = true, at = 520, last = 0, stale = true;
    const show = () => { play.classList.toggle('off', !on); play.setAttribute('aria-label', on ? 'Pause the picture' : 'Play the picture'); };
    play.addEventListener('click', () => { on = !on; show(); }); show();
    new IntersectionObserver(l => { seen = l[0].isIntersecting; }).observe(stage);
    const frame = ms => {
      requestAnimationFrame(frame);
      const dt = Math.min(.1, (ms - last) / 1000 || 0); last = ms;
      if (!seen || !(on || stale)) return;
      if (on) at = (at + dt * S.FPS) % walk.n;
      const i = Math.floor(at); S.spot(fit(stage), x[i], [['B', B, b(i)], ['A', A, a(i)]]); stale = false;
    };
    const still = () => { stale = true; places.forEach(c => S.place(fit(c), c.dataset.place)); };
    addEventListener('resize', still);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { still(); requestAnimationFrame(frame); });
  }

  // The style lines: the same walk, followed by each style
  const line = (f, from, to, lo, hi) => { let d = ''; for (let k = 0; k <= 240; k++) { const i = Math.round(from + (to - from) * k / 240); d += (k ? 'L' : 'M') + (k / 240 * 1000).toFixed(1) + ' ' + ((f(i) - lo) / (hi - lo) * 100).toFixed(2); } return d; };
  document.querySelectorAll('.crew article').forEach(el => {
    const p = S.scene('walk').people[0], cam = S.shot('walk', 'waist', el.dataset.op), up = v => 2010 - v;
    el.querySelector('svg').innerHTML = `<path class="who" d="${line(i => up(p.x[i]), 75, 740, 1075, 1345)}"/><path d="${line(i => up(cam(i).cx), 75, 740, 1075, 1345)}"/>`;
  });

  // The site's own email list, the same fields as the form on the home page.
  const form = $('signup-form');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const ok = $('signup-ok'), email = $('signup-email').value.trim();
    if (window.AUTOOP_PREVIEW) { ok.textContent = 'This is a preview, so nothing was sent.'; return; }
    const body = new URLSearchParams({ 'fields[email]': email, 'ml-submit': '1', anticsrf: 'true' });
    ok.textContent = 'Adding you…';
    fetch('https://assets.mailerlite.com/jsonp/2501298/forms/192577505529431556/subscribe', { method: 'POST', mode: 'no-cors', body })
      .then(() => { form.reset(); ok.textContent = 'You\'re on the list.'; })
      .catch(() => { ok.textContent = 'Something went wrong. Email hello@downstage.systems and we\'ll add you.'; });
  });

  // The demo videos: silent loops that play only while on screen, with a taller cut for phones where there is one.
  const small = matchMedia('(max-width: 734px)'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.clip').forEach(fig => {
    const v = fig.querySelector('video'), b = fig.querySelector('.play');
    let want = !calm, seen = false;
    const src = () => { const s = (small.matches && v.dataset.tall) || v.dataset.wide; v.poster = s + '.jpg'; v.src = s + '.mp4'; go(); };
    const go = () => { if (want && seen) v.play().catch(e => { if (e.name === 'NotAllowedError') { want = false; mark(); } }); else v.pause(); };
    const mark = () => { b.classList.toggle('off', !want); b.setAttribute('aria-label', want ? 'Pause the video' : 'Play the video'); };
    v.muted = true;
    b.addEventListener('click', () => { want = !want; mark(); go(); });
    small.addEventListener('change', src);
    new IntersectionObserver(l => { seen = l[l.length - 1].isIntersecting; go(); }).observe(fig);
    mark(); src();
  });
}
