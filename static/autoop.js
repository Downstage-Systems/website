// AutoOp's page: runs the drawn demo, the small loops and the email form. The drawing itself is in autoop-stage.js.
{
  const S = AutoOpStage, $ = id => document.getElementById(id), A = '#FF5C47', B = '#5BAAFF', ALL = { x: 0, y: 0, w: S.W, h: S.H };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let running = !calm;

  // Each canvas is drawn only while it is on screen, at the size it is shown.
  const seen = new Set();
  const watch = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { seen.add(e.target); e.target.stale = true; } else seen.delete(e.target); }), { rootMargin: '80px' });
  const fit = c => { const k = Math.min(2, devicePixelRatio || 1), w = Math.round(Math.min(c.clientWidth * k, 1500)), h = Math.round(w * 9 / 16); if (c.width !== w && w) { c.width = w; c.height = h; } return c.getContext('2d'); };

  // The demo
  const demo = $('demo'), set = { size: 'waist', op: 'pro' }, N = S.scene('talk').n, other = { chest: 'knees', waist: 'toe', knees: 'chest', toe: 'waist' };
  const SAY = {
    pro: 'Sees the move coming, glides over and lands softly.',
    espresso: 'On every move instantly, and usually a little past it.',
    sam: 'Gets there eventually, with lots of room so there is less to do.',
    first: 'Notices late, rushes to catch up and sails right past.',
  };
  const NAMES = { chest: 'Chest up', waist: 'Waist up', knees: 'Knees up', toe: 'Head to toe' };
  let at = 150, shotA, shotB, demoStale = true;
  const curve = (f, from, to, lo, hi) => { let d = ''; for (let k = 0; k <= 240; k++) { const i = Math.min(to - 1, Math.round(from + (to - from) * k / 240)); d += (k ? 'L' : 'M') + (k / 240 * 1000).toFixed(1) + ' ' + ((f(i) - lo) / (hi - lo) * 100).toFixed(2); } return d; };
  function choose() {
    if (!demo) return;
    shotA = S.shot('talk', set.size, set.op); shotB = S.shot('talk', other[set.size], set.op);
    const s = S.scene('talk'), p = s.people[0], up = v => 2010 - v;   // stage left at the bottom of the graph
    $('who').setAttribute('d', curve(i => up(p.x[i]), 0, N, 560, 1450));
    $('ca').setAttribute('d', curve(i => up(shotA(i).cx), 0, N, 560, 1450)); $('cb').setAttribute('d', curve(i => up(shotB(i).cx), 0, N, 560, 1450));
    $('name-a').textContent = NAMES[set.size]; $('name-b').textContent = NAMES[other[set.size]]; $('say-op').textContent = SAY[set.op];
    demo.querySelectorAll('.opts button').forEach(b => b.setAttribute('aria-pressed', String(set[b.dataset.k] === b.dataset.v)));
    demoStale = true;
  }
  const clock = i => { const t = i / S.FPS; return `0:${String(Math.floor(t)).padStart(2, '0')}`; };
  function drawDemo() {
    const i = Math.floor(at) % N, a = shotA(i), b = shotB(i);
    for (const [id, v, m] of [['cv-a', a], ['cv-b', b], ['cv-w', ALL, { boxes: true, frames: [['B', B, b], ['A', A, a]] }]]) { const c = $(id); if (seen.has(c)) S.draw(fit(c), 'talk', i, v, m); }
    $('head').style.left = i / N * 100 + '%'; const seek = $('seek'); if (document.activeElement !== seek || running) seek.value = i; seek.setAttribute('aria-valuetext', clock(i) + ' of ' + clock(N));
  }
  const play = $('play');
  const showPlay = () => { if (!play) return; play.classList.toggle('off', !running); play.setAttribute('aria-label', running ? 'Pause the pictures' : 'Play the pictures'); };
  if (demo) {
    demo.addEventListener('click', e => { const b = e.target.closest('.opts button'); if (b) { set[b.dataset.k] = b.dataset.v; choose(); } });
    $('seek').max = N - 1; $('seek').addEventListener('input', e => { at = +e.target.value; demoStale = true; });
    let was; $('seek').addEventListener('pointerdown', () => { was = running; running = false; }); for (const ev of ['pointerup', 'pointercancel']) $('seek').addEventListener(ev, () => { if (was) running = true; was = false; });
    play.addEventListener('click', () => { running = !running; showPlay(); });
    // the shaded parts of the line are where they walk
    const v = S.scene('talk').people[0].v; let r = '', from = -1;
    for (let i = 0; i <= N; i++) { const go = i < N && Math.abs(v[i]) > 14; if (go && from < 0) from = i; if (!go && from >= 0) { r += `<rect x="${from / N * 1000}" y="0" width="${(i - from) / N * 1000}" height="100"/>`; from = -1; } }
    $('walks').innerHTML = r; choose(); showPlay();
  }

  // The crew's lines: the same walk, four ways
  document.querySelectorAll('.crew article').forEach(el => {
    const p = S.scene('talk').people[0], cam = S.shot('talk', 'waist', el.dataset.op), from = 90, to = 740, up = v => 2010 - v;
    el.querySelector('svg').innerHTML = `<path class="who" d="${curve(i => up(p.x[i]), from, to, 790, 1500)}"/><path d="${curve(i => up(cam(i).cx), from, to, 790, 1500)}"/>`;
    el.querySelector('button').addEventListener('click', () => { set.op = el.dataset.op; choose(); at = 110; running = true; showPlay(); demo.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); });
  });

  // Small loops: <canvas data-scene data-size>, or data-wide to see the whole recording with the camera's frame on it
  const loops = [...document.querySelectorAll('canvas[data-scene]')];
  document.querySelectorAll('.ao canvas').forEach(c => watch.observe(c));
  let now = 0, last = 0, tick = 0;
  function frame(ms) {
    requestAnimationFrame(frame);
    const dt = Math.min(.1, (ms - last) / 1000 || 0); last = ms;
    if (running) { now += dt; at = (at + dt * S.FPS) % N; }
    tick++;
    const stale = [...seen].some(c => c.stale);
    if (demo && (running || demoStale || stale) && ['cv-a', 'cv-b', 'cv-w'].some(id => seen.has($(id)))) { drawDemo(); demoStale = false; }
    loops.forEach((c, k) => {
      if (!seen.has(c) || !(c.stale || (running && (tick + k) % 2 === 0))) return;
      const d = c.dataset, s = S.scene(d.scene), i = Math.floor(now * S.FPS + (+d.at || 0) * S.FPS) % s.n, v = S.shot(d.scene, d.size)(i);
      if (d.wide != null) S.draw(fit(c), d.scene, i, d.from ? S.shot(d.scene, d.from)(i) : ALL, { boxes: !d.from, frames: [['A', A, v]] });
      else S.draw(fit(c), d.scene, i, v);
    });
    seen.forEach(c => { c.stale = false; });
  }
  if (loops.length || demo) { addEventListener('resize', () => { seen.forEach(c => { c.stale = true; }); }); (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(frame)); }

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
}
