// AutoOp's page: a drawn stage, drawn people, and cameras that follow them.
// Everything here is drawn by this file. No recordings are used.
const AutoOpStage = (() => {
  const W = 1920, H = 1080, FPS = 60, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);
  const mod = (i, n) => ((i % n) + n) % n;

  /* ---- movement: a loop described by where someone is at a few moments ---- */
  const track = (keys, T) => {
    const n = Math.round(T * FPS), out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / FPS; let k = 0;
      while (k < keys.length - 2 && keys[k + 1][0] <= t) k++;
      const [t0, a] = keys[k], [t1, b] = keys[k + 1];
      out[i] = lerp(a, b, ease(clamp((t - t0) / (t1 - t0), 0, 1)));
    }
    return out;
  };
  const gauss = (a, sec) => {
    const s = sec * FPS, r = Math.ceil(s * 2.6), n = a.length, k = []; let sum = 0;
    if (s < .5) return a;
    for (let j = -r; j <= r; j++) { const w = Math.exp(-j * j / (2 * s * s)); k.push(w); sum += w; }
    return Float32Array.from(a, (_, i) => { let v = 0; for (let j = -r; j <= r; j++) v += a[mod(i + j, n)] * k[j + r]; return v / sum; });
  };

  // How each operator runs the camera. wait: seconds late (minus = sees it coming). pull and damp: how hard and how calmly they chase.
  const OPS = {
    pro:      { wait: -.72, pull: 2.5, damp: .82, roam: .05, soft: .3, room: 1 },
    espresso: { wait: -.2, pull: 5.2, damp: .13, roam: 0, soft: 0, room: 1 },
    sam:      { wait: .6, pull: 1.25, damp: 1, roam: .1, soft: .35, room: 1.3 },
    first:    { wait: .3, pull: 2.7, damp: .2, roam: .05, soft: 0, room: 1 },
  };
  const camera = (x, op, width) => {
    const n = x.length, o = OPS[op], out = new Float32Array(n), late = Math.round(o.wait * FPS), roam = o.roam * width;
    let hold = x[0], c = x[0], v = 0;
    for (let i = -2 * n; i < n; i++) {           // two laps first, so the loop joins up
      const want = x[mod(i - late, n)];
      hold = clamp(hold, want - roam, want + roam);
      v += (o.pull * o.pull * (hold - c) - 2 * o.damp * o.pull * v) / FPS;
      c += v / FPS;
      if (i >= 0) out[i] = c;
    }
    const s = gauss(out, o.soft), keep = width * .34;  // never lets them out of the shot
    return gauss(Float32Array.from(s, (v, i) => clamp(v, x[i] - keep, x[i] + keep)), .06);
  };

  /* ---- people: the figure from AutoOp's icon, a head and a body. Arms appear only when they go up. ---- */
  const LOOKS = { speaker: ['#F3F2EE', '#A9ABB3'], guest: ['#9CCBFF', '#5F8FC4'], singer: ['#F3F2EE', '#A9ABB3'], maker: ['#2F3237', '#4A4E56'] };
  function person(g, who, s) {
    const [top, legs] = LOOKS[who], u = s.tall / 100, w = clamp(Math.abs(s.v) / 130, 0, 1), dir = s.f >= 0 ? 1 : -1;
    const bob = w * Math.sin(s.dist / (s.tall * .37) * TAU) * .5, r = 10.7;
    g.save(); g.translate(s.x, s.y); g.scale(u, -u);
    g.save(); g.scale(1, .14); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 24); gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.fill(); g.restore();
    g.transform(1, 0, dir * w * .035, 1, 0, bob);     // leans a little into a walk
    for (const [side, up] of [[1, s.up], [-1, s.up2 || 0]]) if (up > .02) {
      const a = [side * 9.6, 70], h = [side * lerp(9.6, 17, up), lerp(60, 108, up)];
      g.strokeStyle = top; g.lineWidth = 6.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(side * lerp(9.6, 20, up), lerp(65, 84, up), ...h); g.stroke();
    }
    g.fillStyle = legs; g.beginPath(); g.roundRect(-13.3, 0, 26.6, 60, r); g.fill();
    g.fillStyle = top; g.beginPath(); g.roundRect(-13.3, 47, 26.6, 33, [0, 0, r, r]); g.fill();
    g.beginPath(); g.ellipse(0, 91.1, 7.3, 8.9, 0, 0, TAU); g.fill();
    g.restore();
  }

  /* ---- places ---- */
  const grad = (g, x0, y0, x1, y1, ...c) => { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q; };
  const glow = (g, x, y, r, c, sy = 1) => { g.save(); g.translate(x, y); g.scale(1, sy); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); };
  const beam = (g, x, y, tx, ty, w, c) => { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = grad(g, x, y, tx, ty, c, 'rgba(0,0,0,0)'); g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 5, y); g.lineTo(tx + w, ty); g.lineTo(tx - w, ty); g.fill(); g.restore(); };
  const crowd = (g, base, col) => {
    g.fillStyle = col;
    for (let i = 0; i < 34; i++) { const x = i * 58 + (i * 37 % 23) - 10, y = base + (i * 53 % 29), r = 21 + (i * 31 % 7); g.beginPath(); g.ellipse(x, y, r * .82, r, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x, y + r * 2.25, r * 1.75, r * 1.5, 0, 0, TAU); g.fill(); }
    g.fillRect(0, base + 66, W, H);
  };
  const truss = g => {
    g.strokeStyle = '#2B2F38'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 62); g.lineTo(W, 62); g.moveTo(0, 104); g.lineTo(W, 104); g.stroke(); g.lineWidth = 3; g.beginPath();
    for (let x = 0; x < W; x += 42) { g.moveTo(x, 104); g.lineTo(x + 21, 62); g.lineTo(x + 42, 104); } g.stroke();
  };
  const lamp = (g, x, c) => { g.fillStyle = '#15171C'; g.beginPath(); g.roundRect(x - 13, 100, 26, 34, 6); g.fill(); g.fillStyle = c; g.beginPath(); g.ellipse(x, 135, 10, 5, 0, 0, TAU); g.fill(); };
  const drape = (g, a, b, hi, lo) => { for (let x = a; x < b; x += 32) { g.fillStyle = grad(g, x, 0, x + 32, 0, lo, hi, lo); g.fillRect(x, 104, 32.5, 700); } g.fillStyle = grad(g, 0, 104, 0, 800, 'rgba(0,0,0,.75)', 'rgba(0,0,0,.1)', 'rgba(0,0,0,.45)'); g.fillRect(a, 104, b - a, 700); };

  const PLACES = {
    keynote(g) {
      g.fillStyle = '#0B0C12'; g.fillRect(0, 0, W, H);
      drape(g, 0, W, '#2B3350', '#141829');
      // the set: folded panels either side of the screen
      const tri = (x, y, s, i, m) => { const c = ['#E4735A', '#C2503F', '#8B3440', '#F09A6A', '#A63E40'][i % 5], d = ['#7A2B3A', '#D9654E', '#EDA777', '#9C3A40', '#C9573F'][i % 5]; g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y); g.lineTo(m ? x : x + s, y + s); g.fill(); g.fillStyle = d; g.beginPath(); g.moveTo(m ? x + s : x, y); g.lineTo(x + s, y + s); g.lineTo(x, y + s); g.fill(); };
      for (let c = 0; c < 4; c++) for (let r = 0; r < 5 - c; r++) { tri(424 - c * 104, 690 - r * 104, 104, c * 3 + r * 2, (c + r) % 2); tri(1392 + c * 104, 690 - r * 104, 104, c * 2 + r * 3 + 1, (c + r) % 2); }
      g.fillStyle = grad(g, 0, 270, 0, 800, 'rgba(8,8,16,.5)', 'rgba(8,8,16,.12)'); g.fillRect(100, 270, 428, 530); g.fillRect(1392, 270, 428, 530);
      // the screen
      g.fillStyle = '#05060A'; g.fillRect(548, 226, 824, 476);
      g.fillStyle = grad(g, 560, 238, 1360, 690, '#1C2A57', '#5A3F7D', '#E8795B', '#FFC27A'); g.fillRect(560, 238, 800, 452);
      g.save(); g.beginPath(); g.rect(560, 238, 800, 452); g.clip();
      g.fillStyle = '#FFE3B0'; g.beginPath(); g.arc(1120, 560, 118, 0, TAU); g.fill();
      ['rgba(76,49,107,.9)', 'rgba(47,38,86,.95)', '#1B2149'].forEach((c, k) => { g.fillStyle = c; g.beginPath(); g.moveTo(560, 690); for (let x = 560; x <= 1360; x += 20) g.lineTo(x, 556 + k * 42 + Math.sin(x / (92 - k * 14) + k * 2) * 26 + Math.sin(x / 41 + k) * 8); g.lineTo(1360, 690); g.fill(); });
      g.fillStyle = '#FFF4E2'; g.font = '600 62px Inter, system-ui, sans-serif'; g.textAlign = 'left'; g.fillText('The long view', 604, 340); g.fillStyle = 'rgba(255,244,226,.75)'; g.font = '400 25px Inter, system-ui, sans-serif'; g.fillText('Opening session', 607, 384);
      g.restore();
      g.fillStyle = '#20242F'; g.fillRect(548, 702, 824, 98);
      // the deck
      g.fillStyle = grad(g, 0, 760, 0, 850, '#2A2E3A', '#14161E'); g.fillRect(0, 786, W, 54); g.fillStyle = '#0A0B10'; g.fillRect(0, 838, W, 80); g.fillStyle = '#F0644E'; g.fillRect(0, 836, W, 3);
      glow(g, 960, 800, 620, 'rgba(255,190,140,.28)', .1);
      truss(g); [260, 560, 860, 1060, 1360, 1660].forEach((x, i) => { lamp(g, x, '#FFE9C8'); beam(g, x, 138, 480 + i * 192, 812, 120, 'rgba(255,220,170,.13)'); });
      glow(g, 960, 480, 900, 'rgba(255,170,120,.12)', .6);
    },
    band(g) {
      g.fillStyle = '#07060D'; g.fillRect(0, 0, W, H); drape(g, 0, W, '#251A3C', '#0D0918');
      glow(g, 960, 560, 900, 'rgba(214,60,140,.42)', .7); glow(g, 420, 520, 520, 'rgba(50,130,230,.4)'); glow(g, 1500, 520, 520, 'rgba(70,90,240,.42)');
      for (const x of [270, 372, 1452, 1554]) for (const y of [560, 682]) { g.fillStyle = '#0D0D12'; g.beginPath(); g.roundRect(x, y, 98, 118, 6); g.fill(); g.strokeStyle = '#34343f'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#1D1D26'; g.beginPath(); g.arc(x + 49, y + 68, 36, 0, TAU); g.fill(); g.fillStyle = '#0c0c10'; g.beginPath(); g.arc(x + 49, y + 68, 13, 0, TAU); g.fill(); g.fillStyle = '#C9A85C'; g.fillRect(x + 8, y + 9, 82, 9); }
      // drums on a riser
      g.fillStyle = '#191624'; g.fillRect(740, 712, 440, 90); g.fillStyle = '#E0457B'; g.fillRect(740, 710, 440, 4);
      const drum = (x, y, r, k = 1) => { g.fillStyle = '#7D1F38'; g.beginPath(); g.ellipse(x, y, r, r * k, 0, 0, TAU); g.fill(); g.fillStyle = '#EADFD2'; g.beginPath(); g.ellipse(x, y, r * .86, r * k * .86, 0, 0, TAU); g.fill(); };
      g.strokeStyle = '#8d8f9b'; g.lineWidth = 4; g.beginPath(); for (const [x, y] of [[812, 520], [1108, 520], [776, 596], [1150, 590]]) { g.moveTo(x, y); g.lineTo(x, 710); } g.stroke();
      drum(886, 594, 36, .62); drum(1034, 594, 36, .62); g.fillStyle = '#7D1F38'; g.fillRect(806, 616, 74, 46); drum(843, 618, 37, .3); g.fillRect(1052, 624, 84, 62); drum(1094, 626, 42, .3); drum(960, 652, 60);
      g.fillStyle = '#7D1F38'; g.font = '600 18px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('Night Bus', 960, 658);
      g.fillStyle = '#D9B45E'; for (const [x, y, r, a] of [[812, 520, 54, -.12], [1108, 520, 54, .12], [776, 596, 38, .04], [1150, 590, 44, .1]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, r, 7, 0, 0, TAU); g.fill(); g.restore(); }
      g.fillStyle = grad(g, 0, 786, 0, 850, '#2C2340', '#100C1A'); g.fillRect(0, 798, W, 44); g.fillStyle = '#07060C'; g.fillRect(0, 840, W, 80);
      truss(g); [[180, '110,170,255'], [420, '255,90,160'], [700, '150,110,255'], [960, '255,150,190'], [1220, '110,170,255'], [1500, '255,90,160'], [1740, '150,110,255']].forEach(([x, c], i) => { lamp(g, x, `rgb(${c})`); beam(g, x, 138, 960 + (x - 960) * .35, 830, 130, `rgba(${c},.3)`); beam(g, x, 138, x + (i % 2 ? 190 : -190), 620, 60, `rgba(${c},.2)`); });
    },
    bench(g) {
      g.fillStyle = grad(g, 0, 0, W, 0, '#E9DFCB', '#D9CBB0'); g.fillRect(0, 0, W, H);
      g.fillStyle = '#BFD9DE'; g.fillRect(120, 150, 370, 420); g.fillStyle = '#8FB6A3'; g.beginPath(); g.moveTo(120, 570); for (let x = 120; x <= 490; x += 10) g.lineTo(x, 430 + Math.sin(x / 38) * 26 + Math.sin(x / 13) * 6); g.lineTo(490, 570); g.fill();
      g.strokeStyle = '#FBF7EE'; g.lineWidth = 16; g.strokeRect(120, 150, 370, 420); g.lineWidth = 9; g.beginPath(); g.moveTo(305, 150); g.lineTo(305, 570); g.moveTo(120, 350); g.lineTo(490, 350); g.stroke();
      g.fillStyle = '#C79F6B'; g.beginPath(); g.roundRect(600, 170, 760, 380, 10); g.fill(); g.fillStyle = 'rgba(80,50,20,.32)'; for (let x = 622; x < 1350; x += 28) for (let y = 192; y < 540; y += 28) { g.beginPath(); g.arc(x, y, 2.6, 0, TAU); g.fill(); }
      const tool = (x, y, h, w, c) => { g.fillStyle = 'rgba(60,35,10,.25)'; g.fillRect(x + 7, y + 7, w, h); g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, 5); g.fill(); };
      for (const [x, c] of [[660, '#D6452F'], [706, '#2F4858'], [752, '#E2A93B']]) { tool(x, 226, 62, 20, c); tool(x + 7, 288, 70, 6, '#6E7378'); }
      tool(842, 226, 22, 92, '#4C5157'); tool(879, 226, 158, 17, '#8A5A34'); g.strokeStyle = '#6E7378'; g.lineWidth = 13; g.beginPath(); g.arc(1030, 262, 24, 2.2, 6.8); g.stroke(); tool(1024, 286, 120, 13, '#6E7378');
      g.fillStyle = '#B9BEC2'; g.beginPath(); g.moveTo(1120, 240); g.lineTo(1320, 262); g.lineTo(1320, 300); g.lineTo(1120, 290); g.fill(); tool(1080, 230, 66, 50, '#8A5A34');
      g.fillStyle = '#8A5A34'; g.fillRect(1460, 300, 340, 16); g.fillRect(1460, 470, 340, 16);
      [[1480, 86, 46, '#2F4858'], [1536, 104, 40, '#D6452F'], [1586, 74, 54, '#E9E2D2'], [1652, 96, 44, '#6B8F71'], [1706, 66, 66, '#E2A93B']].forEach(([x, h, w, c]) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, 300 - h, w, h, 5); g.fill(); });
      g.fillStyle = '#4F7F5B'; for (let i = 0; i < 9; i++) { g.save(); g.translate(1540, 420); g.rotate(-1.5 + i * .37); g.beginPath(); g.ellipse(0, -34, 9, 36, 0, 0, TAU); g.fill(); g.restore(); } g.fillStyle = '#C8613F'; g.beginPath(); g.moveTo(1508, 412); g.lineTo(1572, 412); g.lineTo(1562, 470); g.lineTo(1518, 470); g.fill();
      g.fillStyle = '#A98860'; g.fillRect(0, 880, W, 200); glow(g, 420, 520, 760, 'rgba(255,250,225,.4)');
    },
    benchFront(g) {
      g.fillStyle = '#B98450'; g.fillRect(210, 652, 1500, 34); g.fillStyle = '#D7A369'; g.fillRect(210, 646, 1500, 14); g.fillStyle = '#8F6237'; g.fillRect(250, 686, 1420, 250); g.fillStyle = 'rgba(50,26,8,.28)'; for (let x = 250; x < 1670; x += 284) g.fillRect(x, 686, 6, 250); g.fillRect(250, 686, 1420, 16);
      g.fillStyle = '#EAD9B8'; g.fillRect(520, 626, 170, 20); g.fillRect(540, 606, 170, 20); g.fillStyle = '#C9B086'; g.fillRect(520, 643, 170, 3); g.fillRect(540, 623, 170, 3);
      g.fillStyle = '#2F4858'; g.beginPath(); g.roundRect(1240, 590, 86, 56, 8); g.fill(); g.fillStyle = '#E2A93B'; g.fillRect(1262, 576, 42, 16); g.strokeStyle = '#4C5157'; g.lineWidth = 11; g.beginPath(); g.moveTo(1420, 646); g.lineTo(1420, 612); g.lineTo(1480, 612); g.stroke();
      g.fillStyle = '#F4EFE5'; g.beginPath(); g.roundRect(900, 616, 36, 30, 4); g.fill();
      g.fillStyle = '#7C5531'; g.fillRect(0, 936, W, 144); g.fillStyle = grad(g, 0, 936, 0, 1080, 'rgba(0,0,0,.1)', 'rgba(0,0,0,.45)'); g.fillRect(0, 936, W, 144);
    },
  };

  /* ---- shots ---- */
  // where the bottom of the picture falls on the body, in percent of their height
  const SIZES = { chest: 69, waist: 51, knees: 27, toe: -5 };
  const HEAD = .09;
  const SCENES = {
    talk: { T: 26, place: 'keynote', floor: 806, tall: 304, crowd: '#050508', people: [
      { who: 'speaker', x: [[0, 640], [2.5, 640], [6.4, 1080], [9.4, 1080], [10.2, 1040], [12.6, 1040], [16.8, 1370], [19.4, 1370], [24.6, 640], [26, 640]], up: [[0, 0], [10.9, 0], [11.5, 1], [12.5, 1], [13.2, 0], [26, 0]] }] },
    hands: { T: 9, place: 'keynote', floor: 806, tall: 304, crowd: '#050508', people: [
      { who: 'guest', x: [[0, 930], [9, 930]], up: [[0, 0], [2.2, 0], [2.9, 1], [5, 1], [5.8, 0], [9, 0]], both: true }] },
    handoff: { T: 25, place: 'keynote', floor: 806, tall: 304, crowd: '#050508', cut: [[0, 0], [4.4, 0], [7.4, 1], [16.6, 1], [19.6, 0], [25, 0]], people: [
      { who: 'speaker', x: [[0, 860], [5.4, 860], [10.4, -270], [12.6, -270], [18, 860], [25, 860]] },
      { who: 'guest', x: [[0, 2190], [.6, 2190], [6, 1120], [18.4, 1120], [23.6, 2190], [25, 2190]] }] },
    band: { T: 18, place: 'band', floor: 812, tall: 300, crowd: '#030206', people: [
      { who: 'singer', x: [[0, 700], [2, 700], [5.4, 1090], [8.4, 1090], [11, 1290], [13, 1290], [17, 700], [18, 700]], up: [[0, 0], [6.4, 0], [6.9, 1], [8, 1], [8.5, 0], [18, 0]] }] },
    bench: { T: 16, place: 'bench', front: 'benchFront', floor: 940, tall: 520, people: [
      { who: 'maker', x: [[0, 640], [3.4, 640], [6, 1010], [9.4, 1010], [11.4, 1270], [13.4, 1270], [15.9, 640], [16, 640]] }] },
  };
  const ready = {};
  function scene(name) {
    if (ready[name]) return ready[name];
    const S = SCENES[name], n = Math.round(S.T * FPS), s = { ...S, name, n };
    s.people = S.people.map(p => {
      const x = gauss(track(p.x, S.T), .12), up = gauss(track(p.up || [[0, 0], [S.T, 0]], S.T), .08), v = new Float32Array(n), dist = new Float32Array(n), want = new Float32Array(n);
      let d = 0;
      for (let i = 0; i < n; i++) { v[i] = (x[mod(i + 1, n)] - x[mod(i - 1, n)]) * FPS / 2; if (Math.abs(v[i]) > 1200) v[i] = 0; d += Math.abs(v[i]) / FPS; dist[i] = d; const m = clamp(v[i] / 60, -1, 1); want[i] = Math.abs(m) > .15 ? m * .95 : clamp((960 - x[i]) / 900, -.4, .4) + Math.sin(i / FPS * .9) * .16; }
      return { ...p, x, up, v, dist, f: gauss(want, .22) };
    });
    // who the camera is on: one person, or the change from one to the next
    const cut = S.cut && gauss(track(S.cut, S.T), .3), P = s.people;
    s.aim = cut ? Float32Array.from(cut, (c, i) => lerp(clamp(P[0].x[i], 420, 1500), clamp(P[1].x[i], 700, 1500), c)) : P[0].x;
    s.open = cut ? gauss(Float32Array.from(cut, c => 4 * c * (1 - c)), .5) : null;
    s.reach = gauss(P[0].up, .42);
    return ready[name] = s;
  }
  const paths = {};
  // A camera for a scene: where its picture is at every moment.
  function shot(name, size, op = 'pro') {
    const key = [name, size, op].join(); if (paths[key]) return paths[key];
    const s = scene(name), h0 = (100 - SIZES[size]) / 100 * s.tall / (1 - HEAD) * OPS[op].room, w0 = h0 * 16 / 9;
    const x = s.cut ? gauss(s.aim, .7) : camera(s.aim, op, w0), top = s.floor - s.tall;
    return paths[key] = i => {
      const tall = Math.max(h0, s.tall * .43);          // tilts for a raised hand, and widens only if the face would be cut
      const k = 1 + (s.open ? s.open[i] * .5 : 0), h = lerp(h0, tall, s.reach[i]) * k, w = h * 16 / 9;
      const head = top - h * HEAD * (OPS[op].room > 1 ? 1.8 : 1), hand = top - s.tall * .19;
      const y = lerp(head, Math.min(head, hand - h * .03), s.reach[i]);
      return { x: clamp(x[i] - w / 2, 0, W - w), y: clamp(y, 0, H - h), w, h, cx: x[i] };
    };
  }
  function draw(g, name, i, view, marks) {
    const s = scene(name), k = g.canvas.width / view.w, t = i / FPS;
    g.setTransform(k, 0, 0, k, -view.x * k, -view.y * k); g.globalAlpha = 1;
    PLACES[s.place](g);
    const put = [];
    for (const p of [...s.people].reverse()) {
      if (p.x[i] < -200 || p.x[i] > W + 200) continue;
      put.push(p);
      person(g, p.who, { x: p.x[i], y: s.floor, v: p.v[i], f: clamp(p.f[i], -1, 1), dist: p.dist[i], up: p.up[i], up2: p.both ? p.up[i] : 0, t, tall: s.tall, gest: 1 });
    }
    if (s.front) PLACES[s.front](g);
    if (s.crowd) crowd(g, 905, s.crowd);
    if (!marks) return;
    const px = view.w / g.canvas.clientWidth;      // one screen point, in stage units
    if (marks.boxes) { g.strokeStyle = '#fff'; g.lineWidth = 1.6 * px; for (const p of put) { const x = p.x[i], q = 46, y0 = s.floor - s.tall - 6, y1 = s.front ? 646 : s.floor + 6, e = 14; g.beginPath(); for (const [a, b, c, d] of [[-1, y0, 1, 1], [1, y0, -1, 1], [-1, y1, 1, -1], [1, y1, -1, -1]]) { g.moveTo(x + a * q + c * e, b); g.lineTo(x + a * q, b); g.lineTo(x + a * q, b + d * e); } g.stroke(); } }
    for (const [tag, col, v] of marks.frames) {
      g.strokeStyle = col; g.lineWidth = 2.4 * px; g.strokeRect(v.x, v.y, v.w, v.h);
      if (!tag) continue;
      const q = 17 * px; g.fillStyle = col; g.beginPath(); g.roundRect(v.x, v.y - q - 3 * px, q, q, 4 * px); g.fill(); g.fillStyle = '#17120F'; g.font = `600 ${11.5 * px}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.fillText(tag, v.x + q / 2, v.y - 7 * px);
    }
  }
  return { W, H, FPS, scene, shot, draw, SIZES, OPS };
})();
