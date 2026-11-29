/* =========================================================
   Peace & Love — shared scripts
   1. Mobile menu toggle
   2. Psychedelic moving-shapes background (pages with <canvas id="psy">)
   ========================================================= */
(function () {
  /* ---------- 1. Menu ---------- */
  var toggle = document.querySelector('.menu .toggle');
  var nav = document.querySelector('.menu nav');
  if (toggle && nav) {
    nav.setAttribute('data-open', 'false');
    toggle.addEventListener('click', function () {
      var open = nav.getAttribute('data-open') !== 'true';
      nav.setAttribute('data-open', String(open));
      toggle.setAttribute('aria-expanded', String(open));
    });
  }

  /* ---------- 2. Psychedelic background ---------- */
  var canvas = document.getElementById('psy');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var css = getComputedStyle(document.documentElement);
  function v(name) { return css.getPropertyValue(name).trim(); }
  var INK = v('--ink') || '#2a1036';
  var PAPER = v('--paper') || '#fff6e3';
  var PALETTE = ['--pink', '--orange', '--yellow', '--lime', '--turquoise', '--blue', '--violet'].map(v);
  var BASE1 = getComputedStyle(document.body).getPropertyValue('--base-1').trim() || PALETTE[1];
  var BASE2 = getComputedStyle(document.body).getPropertyValue('--base-2').trim() || PALETTE[2];
  var TYPES = ['flower', 'ring', 'star', 'blob', 'squiggle', 'heart', 'mushroom', 'peace', 'spiral', 'flower', 'blob', 'ring'];

  var w, h, dpr, shapes = [], t = 0, last = 0, raf = null;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var playing = !reduce;
  try { var saved = localStorage.getItem('pl-motion'); if (saved === 'off') playing = false; if (saved === 'on') playing = true; } catch (e) {}

  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function makeShape(i) {
    var cols = PALETTE.slice().sort(function () { return Math.random() - .5; });
    return {
      type: TYPES[i % TYPES.length],
      x: rnd(0, w), y: rnd(0, h),
      vx: rnd(-28, 28), vy: rnd(-22, 22),
      r: rnd(28, Math.min(95, Math.max(40, w / 12))),
      rot: rnd(0, Math.PI * 2), vr: rnd(-.6, .6),
      phase: rnd(0, 10), n: 5 + ((Math.random() * 4) | 0),
      c: cols
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var want = Math.max(10, Math.min(28, Math.round(w * h / 42000)));
    while (shapes.length < want) shapes.push(makeShape(shapes.length));
    shapes.length = want;
    if (!playing) draw();
  }

  /* --- shape painters: every shape gets a thick ink outline, 70s sticker style --- */
  function outline(lw) { ctx.lineWidth = lw || 3; ctx.strokeStyle = INK; ctx.stroke(); }

  function flower(s) {
    for (var i = 0; i < s.n + 1; i++) {
      var a = i / (s.n + 1) * Math.PI * 2;
      ctx.save(); ctx.rotate(a);
      ctx.beginPath(); ctx.ellipse(s.r * .55, 0, s.r * .45, s.r * .24, 0, 0, Math.PI * 2);
      ctx.fillStyle = s.c[0]; ctx.fill(); outline();
      ctx.restore();
    }
    ctx.beginPath(); ctx.arc(0, 0, s.r * .3, 0, Math.PI * 2); ctx.fillStyle = s.c[1]; ctx.fill(); outline();
  }
  function ring(s) {
    for (var i = 4; i > 0; i--) {
      ctx.beginPath(); ctx.arc(0, 0, s.r * i / 4 * (1 + .06 * Math.sin(t * 2 + i + s.phase)), 0, Math.PI * 2);
      ctx.fillStyle = s.c[i % 3]; ctx.fill(); outline();
    }
  }
  function star(s) {
    var n = s.n + 1;
    ctx.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var rr = i % 2 ? s.r * .45 : s.r, a = i / (n * 2) * Math.PI * 2;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fillStyle = s.c[0]; ctx.fill(); outline();
    ctx.beginPath(); ctx.arc(0, 0, s.r * .2, 0, Math.PI * 2); ctx.fillStyle = s.c[1]; ctx.fill(); outline();
  }
  function blob(s) {
    ctx.beginPath();
    for (var i = 0; i <= 40; i++) {
      var a = i / 40 * Math.PI * 2;
      var rr = s.r * (1 + .16 * Math.sin(3 * a + t * 1.4 + s.phase) + .1 * Math.sin(5 * a - t * 1.1));
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fillStyle = s.c[0]; ctx.fill(); outline();
    ctx.beginPath(); ctx.arc(-s.r * .2, -s.r * .1, s.r * .28, 0, Math.PI * 2); ctx.fillStyle = s.c[1]; ctx.fill(); outline();
  }
  function squiggle(s) {
    ctx.beginPath();
    for (var x = -s.r * 1.3; x <= s.r * 1.3; x += 4) ctx.lineTo(x, Math.sin(x / s.r * 5 + t * 3 + s.phase) * s.r * .22);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineWidth = 16; ctx.strokeStyle = INK; ctx.stroke();
    ctx.lineWidth = 10; ctx.strokeStyle = s.c[0]; ctx.stroke();
  }
  function heart(s) {
    var r = s.r;
    ctx.beginPath();
    ctx.moveTo(0, r * .9);
    ctx.bezierCurveTo(-r * 1.2, 0, -r * .9, -r * .95, 0, -r * .4);
    ctx.bezierCurveTo(r * .9, -r * .95, r * 1.2, 0, 0, r * .9);
    ctx.fillStyle = s.c[0]; ctx.fill(); outline();
  }
  function mushroom(s) {
    var r = s.r;
    ctx.beginPath(); ctx.moveTo(-r * .25, 0); ctx.lineTo(-r * .3, r * .9); ctx.quadraticCurveTo(0, r, r * .3, r * .9); ctx.lineTo(r * .25, 0); ctx.closePath();
    ctx.fillStyle = PAPER; ctx.fill(); outline();
    ctx.beginPath(); ctx.moveTo(-r, r * .05); ctx.quadraticCurveTo(-r, -r * .85, 0, -r * .85); ctx.quadraticCurveTo(r, -r * .85, r, r * .05); ctx.closePath();
    ctx.fillStyle = s.c[0]; ctx.fill(); outline();
    [[-.5, -.3, .14], [.05, -.55, .12], [.5, -.25, .15], [-.1, -.15, .1]].forEach(function (d) {
      ctx.beginPath(); ctx.arc(d[0] * r, d[1] * r, d[2] * r, 0, Math.PI * 2); ctx.fillStyle = PAPER; ctx.fill(); outline(2);
    });
  }
  function peace(s) {
    var r = s.r;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = s.c[0]; ctx.fill(); outline();
    ctx.beginPath(); ctx.arc(0, 0, r * .72, 0, Math.PI * 2); ctx.fillStyle = s.c[1]; ctx.fill(); outline();
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -r * .72); ctx.lineTo(0, r * .72);
    ctx.moveTo(0, 0); ctx.lineTo(-r * .51, r * .51); ctx.moveTo(0, 0); ctx.lineTo(r * .51, r * .51);
    ctx.lineWidth = r * .16; ctx.strokeStyle = s.c[0]; ctx.stroke();
  }
  function spiral(s) {
    ctx.beginPath();
    for (var a = 0; a < Math.PI * 7; a += .12) { var rr = s.r * a / (Math.PI * 7); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.lineCap = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.stroke();
    ctx.lineWidth = 6; ctx.strokeStyle = s.c[0]; ctx.stroke();
  }
  var PAINT = { flower: flower, ring: ring, star: star, blob: blob, squiggle: squiggle, heart: heart, mushroom: mushroom, peace: peace, spiral: spiral };

  function background() {
    ctx.fillStyle = BASE1; ctx.fillRect(0, 0, w, h);
    var cx = w * .5, cy = h * .42, R = Math.hypot(w, h), n = 22, rot = t * .05;
    ctx.fillStyle = BASE2;
    for (var i = 0; i < n; i += 2) {
      var a1 = rot + i / n * Math.PI * 2, a2 = rot + (i + 1) / n * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R);
      ctx.lineTo(cx + Math.cos(a2) * R, cy + Math.sin(a2) * R);
      ctx.closePath(); ctx.fill();
    }
  }

  function draw() {
    background();
    for (var i = 0; i < shapes.length; i++) {
      var s = shapes[i];
      ctx.save();
      ctx.translate(s.x, s.y); ctx.rotate(s.rot);
      var k = 1 + .08 * Math.sin(t * 1.6 + s.phase); ctx.scale(k, k);
      PAINT[s.type](s);
      ctx.restore();
    }
  }

  function step(dt) {
    t += dt;
    for (var i = 0; i < shapes.length; i++) {
      var s = shapes[i], m = s.r * 1.4;
      s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.vr * dt;
      if (s.x < -m) s.x = w + m; if (s.x > w + m) s.x = -m;
      if (s.y < -m) s.y = h + m; if (s.y > h + m) s.y = -m;
    }
  }

  function loop(now) {
    var dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    step(dt); draw();
    raf = requestAnimationFrame(loop);
  }

  function setPlaying(p) {
    playing = p;
    if (btn) btn.textContent = p ? 'Pause motion' : 'Play motion';
    if (btn) btn.setAttribute('aria-pressed', String(!p));
    cancelAnimationFrame(raf); last = 0;
    if (p) raf = requestAnimationFrame(loop); else draw();
  }

  var btn = document.createElement('button');
  btn.className = 'motion-toggle'; btn.type = 'button';
  document.body.appendChild(btn);
  btn.addEventListener('click', function () {
    setPlaying(!playing);
    try { localStorage.setItem('pl-motion', playing ? 'on' : 'off'); } catch (e) {}
  });

  resize();
  window.addEventListener('resize', resize);
  setPlaying(playing);
})();
