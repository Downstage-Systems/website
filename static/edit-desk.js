// Edit Desk's page: the desk's three looks, and the sample talk before and after.
{
  const press = (group, b) => group.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));

  const looks = document.getElementById('looks');
  if (looks) looks.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    press(looks, b);
    document.getElementById('desk').dataset.look = b.dataset.look;
    document.querySelectorAll('#desk img').forEach(i => i.classList.toggle('on', i.dataset.look === b.dataset.look));
  });

  // Tap the coffee on the desk, as in the app: each tap is a sip with a curl of steam, and the fifth leaves a note.
  const cup = document.getElementById('cup'), note = document.getElementById('cup-note');
  if (cup) {
    let sips = 0, timer;
    cup.addEventListener('click', () => {
      cup.classList.remove('sip'); void cup.offsetWidth; cup.classList.add('sip');
      if (++sips < 5) return;
      sips = 0;
      note.textContent = 'Coffee break. Back in 5.';
      note.classList.add('on');
      clearTimeout(timer); timer = setTimeout(() => { note.classList.remove('on'); note.textContent = ''; }, 4000);
    });
  }

  // The sample talk's own sound: its level about every third of a second. 0:10 to 0:59 is kept, less the gap from 0:28 to 0:42.
  const wave = document.getElementById('wave'), trimmer = document.getElementById('trimmer');
  if (wave) {
    const level = [8,7,8,8,8,8,7,9,8,8,7,8,8,8,7,8,8,8,8,8,8,8,9,8,8,7,8,8,9,8,8,8,282,568,250,490,476,325,452,419,498,256,548,498,544,455,269,281,450,452,169,420,547,466,418,449,471,442,252,518,478,526,443,480,446,12,423,527,459,452,563,495,478,372,480,443,546,528,450,188,8,7,8,7,9,10,7,7,8,8,8,9,8,8,8,7,8,9,8,8,8,8,7,9,8,8,7,9,10,7,7,8,8,8,9,8,8,8,7,8,9,8,7,8,8,7,254,261,238,528,438,441,412,8,353,226,359,411,670,417,415,176,457,135,529,460,463,345,406,99,394,520,371,142,215,512,613,399,16,8,38,97,105,99,96,104,98,94,90,72,55,47,34,19,9,8,8,7,8,7,9,10,7,7,8,8,8,9,8,8,8,7,8,9,8,8,8,8,7,7], step = 67.4 / level.length, top = Math.max(...level);
    wave.innerHTML = level.map((v, i) => {
      const t = i * step, cls = t < 10 || t > 59 ? 'out' : t >= 28 && t < 42 ? 'cut' : '';
      return `<i class="${cls}" style="--h:${(v / top).toFixed(3)}"></i>`;
    }).join('');
    trimmer.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const after = b.dataset.after === '1';
      press(trimmer, b);
      trimmer.classList.toggle('after', after);
      trimmer.querySelectorAll('[data-v]').forEach(s => { s.textContent = s.dataset.v.split('|')[after ? 1 : 0]; });
    });
  }

  // Loops play only while they are on screen. With reduced motion they wait for a tap instead.
  const loops = [...document.querySelectorAll('video.loop')];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    loops.forEach(v => { v.controls = true; v.querySelectorAll('source').forEach(s => { s.src = s.dataset.src; }); });
  } else {
    const seen = new IntersectionObserver(list => list.forEach(e => {
      const v = e.target;
      if (!e.isIntersecting) { v.pause(); return; }
      if (!v.dataset.on) { v.dataset.on = '1'; v.querySelectorAll('source').forEach(s => { s.src = s.dataset.src; }); v.load(); }
      const p = v.play(); if (p) p.catch(() => {});
    }), { threshold: 0.25 });
    loops.forEach(v => seen.observe(v));
  }

  // The site's own email list, the same fields as the form on the home page.
  const form = document.getElementById('signup-form');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const ok = document.getElementById('signup-ok'), email = document.getElementById('signup-email').value.trim();
    if (window.EDIT_DESK_PREVIEW) { ok.textContent = 'This is a preview, so nothing was sent.'; return; }
    const body = new URLSearchParams({ 'fields[email]': email, 'ml-submit': '1', anticsrf: 'true' });
    ok.textContent = 'Adding you…';
    fetch('https://assets.mailerlite.com/jsonp/2501298/forms/192577505529431556/subscribe', { method: 'POST', mode: 'no-cors', body })
      .then(() => { form.reset(); ok.textContent = 'You\'re on the list.'; })
      .catch(() => { ok.textContent = 'Something went wrong. Email hello@downstage.systems and we\'ll add you.'; });
  });
}
