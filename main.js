const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- split headings into letters ---------- */
$$('.split').forEach(el => {
  el.innerHTML = [...el.textContent].map((c, i) =>
    `<span class="char" style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
});

/* ---------- loader ---------- */
const countEl = $('#count'), loadBar = $('#loadBar');
let shown = 0, pageReady = false;
addEventListener('load', () => (pageReady = true));
setTimeout(() => (pageReady = true), 6000); // never hang on a slow asset
(function tick() {
  shown = Math.min(pageReady ? 100 : 90, shown + (pageReady ? 3 : 1.2));
  countEl.textContent = String(Math.floor(shown)).padStart(3, '0');
  loadBar.style.transform = `scaleX(${shown / 100})`;
  if (shown < 100) return requestAnimationFrame(tick);
  setTimeout(() => {
    document.body.classList.add('is-loaded');
    document.body.classList.remove('is-loading');
    setTimeout(() => { $('.hero__title').classList.add('in'); $('.hero__serif').classList.add('in'); heroStage.kick(); }, 500);
  }, 250);
})();

/* ---------- scroll reveals ---------- */
const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: 0.2 });
$$('.big, .reveal:not(.hero__serif), .contact, .abyss__title, .slash').forEach(el => io.observe(el));

/* ---------- fog sprites ---------- */
const rnd = () => Math.random() - .5;
// lumpy cloud sprite, built once per colour
function cloud(rgb, alpha) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  for (let i = 0; i < 18; i++) {
    const a = Math.random() * 6.28, d = Math.random() * 40, r = 8 + Math.random() * 22;
    const x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d * .6;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${alpha})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }
  return c;
}
// glinting spark: [colour stop 0, 0.35, 1]
function ember(c0, c1, c2) {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, c0); gr.addColorStop(.35, c1); gr.addColorStop(1, c2);
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  return c;
}

/* ---------- mask stage: inside its section the mask IS the cursor ----------
   follows the pointer, stays on screen, morphs to rage at the LEFT/BOTTOM edge
   (frames from a morph video sprite sheet) and trails fog + sparks. */
function maskStage({ section, mask, fog, smoke, spark, core = [1, 1], bottomPad = 0, frames = 30, cols = 6, rows = 5 }) {
  const morphEl = $('.morph', mask), fx = fog.getContext('2d'), puffs = [];
  const m = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0 };
  const st = { burst: 0, update, kick, get frame() { return frameShown; } };
  let touched = false, homeSet = false, morph = 0, frameShown = -1, forceRage = false, fogAcc = 0, fogDirty = false, quake = 0;
  function kick() { quake = 1; st.burst += 40; }
  // shake whenever the section comes (back) fully into view, once the loader is gone
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && document.body.classList.contains('is-loaded')) kick();
  }, { threshold: .7 }).observe(section);

  // once the pointer has moved, the mask stays wherever it was last (no recentring)
  // touch screens: no cursor, so the mask follows a finger dragging it (grabbed by its .grip)
  let dragging = false, downAt = null;
  mask.addEventListener('pointerdown', e => {
    downAt = [e.clientX, e.clientY];
    if (finePointer) return;
    dragging = true;
    try { e.target.setPointerCapture(e.pointerId); } catch {} // keep the finger's moves even if it slides off the mask
  });
  const endDrag = () => (dragging = false);
  mask.addEventListener('pointerup', endDrag); mask.addEventListener('pointercancel', endDrag);
  section.addEventListener('pointermove', e => {
    if (!finePointer && !dragging) return;
    const r = section.getBoundingClientRect();
    touched = true; m.tx = e.clientX - r.left; m.ty = e.clientY - r.top;
  });
  // a tap (not the end of a drag) toggles calm / rage
  mask.addEventListener('click', e => {
    if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8) return;
    forceRage = !forceRage;
  });
  // 1x resolution on purpose: soft fog needs no retina detail and this keeps it cheap
  const sizeFog = () => { fog.width = section.offsetWidth; fog.height = section.offsetHeight; };
  sizeFog(); addEventListener('resize', sizeFog);

  function showFrame(i) {
    if (i === frameShown) return;
    if (frameShown >= 0) st.burst += Math.abs(i - frameShown) * 4; // kick on every change
    frameShown = i;
    morphEl.style.backgroundPosition = `${(i % cols) / (cols - 1) * 100}% ${Math.floor(i / cols) / (rows - 1) * 100}%`;
  }
  function spawnFog(x, y, vx, vy, size) {
    const k = Math.random(), s = smoke.find(o => k < o.upTo); // smoke = [{img, add, upTo}] by cumulative chance
    puffs.push({ // drifts away from the direction of travel
      x: x + rnd() * size * .5, y: y + rnd() * size * .7,
      vx: -vx * (.08 + Math.random() * .14) + rnd() * .6, vy: -vy * (.08 + Math.random() * .14) + rnd() * .6 - .25,
      r: size * (.16 + Math.random() * .2), grow: .3 + Math.random() * .6, rot: Math.random() * 6.28, vr: rnd() * .02,
      life: 0, max: 55 + Math.random() * 45, img: s.img, add: s.add, spark: false,
    });
    if (Math.random() < .8) puffs.push({ // shiny spark flung out of the fog
      x: x + rnd() * size * .4, y: y + rnd() * size * .5,
      vx: -vx * .3 + rnd() * 2.4, vy: -vy * .3 + rnd() * 2.4 - .4,
      r: 2 + Math.random() * 4, grow: -.03, rot: 0, vr: 0,
      life: 0, max: 25 + Math.random() * 35, img: spark.img, add: spark.add, spark: true,
    });
    if (puffs.length > 120) puffs.splice(0, puffs.length - 120);
  }
  function drawFog(step) { // step = frames at 60 Hz since last draw
    if (!puffs.length && !fogDirty) return; // idle: nothing to clear or draw
    fx.setTransform(1, 0, 0, 1, 0, 0); fx.clearRect(0, 0, fog.width, fog.height);
    fogDirty = puffs.length > 0;
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      if ((p.life += step) > p.max || p.r < .5) { puffs.splice(i, 1); continue; }
      const drag = Math.pow(.985, step);
      p.x += p.vx * step; p.y += p.vy * step; p.vx *= drag; p.vy *= drag; p.r += p.grow * step; p.rot += p.vr * step;
      const a = Math.sin(Math.PI * p.life / p.max);
      fx.globalAlpha = p.spark ? a * (.5 + Math.random() * .5) : a * .85; // sparks flicker
      fx.globalCompositeOperation = p.add ? 'lighter' : 'source-over'; // additive = glowing
      const c = Math.cos(p.rot), s = Math.sin(p.rot);
      fx.setTransform(c, s, -s, c, p.x, p.y);
      fx.drawImage(p.img, -p.r, -p.r, p.r * 2, p.r * 2);
    }
    fx.setTransform(1, 0, 0, 1, 0, 0); fx.globalAlpha = 1; fx.globalCompositeOperation = 'source-over';
  }

  function update(dt, t) {
    const r = section.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return; // off screen: skip all work
    const W = r.width, H = r.height, hx = W / 2, hy = H / 2; // home = centre (gentle sway until the pointer arrives)
    if (!homeSet) { m.x = hx; m.y = hy; homeSet = true; }
    const w = mask.offsetWidth, hh = mask.offsetHeight, cw = w * core[0], ch = hh * core[1];
    // keep the visible mask (its core, not the whole frame) on screen
    const minX = cw / 2, maxX = W - cw / 2, minY = ch / 2, maxY = H - bottomPad - ch / 2;
    const tx = clamp(touched ? m.tx : hx + Math.sin(t * .8) * 18, minX, maxX);
    const ty = clamp(touched ? m.ty : hy + Math.cos(t * 1.1) * 12, minY, maxY);
    const k = ease(.25, dt), nx = lerp(m.x, tx, k), ny = lerp(m.y, ty, k);
    const per60 = 1 / Math.max(dt * 60, .1); // velocity in px per 60 Hz frame
    m.vx = (nx - m.x) * per60; m.vy = (ny - m.y) * per60; m.x = nx; m.y = ny;
    const speed = Math.hypot(m.vx, m.vy);
    // px to the LEFT or BOTTOM edge only: rage as it touches those (top and right stay calm)
    const gap = Math.min(m.x - minX, maxY - m.y);
    morph = lerp(morph, forceRage ? 1 : clamp((70 - gap) / 64), ease(.1, dt));
    showFrame(Math.round(morph * (frames - 1)));
    if (reduced) { mask.style.transform = `translate(${hx - w / 2}px, ${hy - hh / 2}px)`; return; }
    const ang = Math.atan2(m.vy, m.vx) * 180 / Math.PI;
    const s = Math.min(speed * .01, .35); // stretch along the direction of travel
    // face-change kick: a quick scale pulse + shake (transform only, GPU-cheap)
    st.burst *= Math.pow(.9, dt * 60);
    const pulse = Math.min(st.burst * .0015, .12), shake = st.burst > 2 ? Math.sin(t * 60) * st.burst * .04 : 0;
    // "seen" shake: violent jitter that dies out over ~1s when the section comes fully into view
    quake *= Math.pow(.94, dt * 60);
    const qa = quake > .02 ? quake : 0, jx = rnd() * 28 * qa, jy = rnd() * 18 * qa, jr = rnd() * 10 * qa;
    mask.style.transform =
      `translate(${m.x - w / 2 + jx}px, ${m.y - hh / 2 + jy}px) rotate(${m.vx * .5 + shake + jr}deg) ` +
      `rotate(${ang}deg) scale(${(1 + s) * (1 + pulse)}, ${(1 - s * .5) * (1 + pulse)}) rotate(${-ang}deg)`;
    // fog: more puffs the faster it moves, plus a gust whenever the face changes
    fogAcc += (speed * .2 + (st.burst > 25 ? .5 : 0) + qa * 1.5) * dt * 60;
    while (fogAcc >= 1) { fogAcc--; spawnFog(m.x - m.vx * 3, m.y - m.vy * 3 + ch * .1, m.vx, m.vy, cw); }
    drawFog(dt * 60);
  }
  return st;
}

// red hero: contrast fog = ink-black smoke + molten gold (the mask's eye colour)
const heroStage = maskStage({
  section: $('.hero'), mask: $('#heroMask'), fog: $('#fog'), bottomPad: 40, // stop above the tilted marquee
  smoke: [{ img: cloud('10,3,5', .24), add: false, upTo: .45 }, { img: cloud('242,179,61', .13), add: true, upTo: .8 }, { img: cloud('255,214,130', .1), add: true, upTo: 1 }],
  spark: { img: ember('rgba(255,244,200,1)', 'rgba(242,179,61,.85)', 'rgba(200,120,20,0)'), add: true },
});
// blue page: blue smudge = deep navy smoke + glowing electric blue + cyan haze, icy sparks
const blueStage = maskStage({
  section: $('#beyond'), mask: $('#blueMask'), fog: $('#blueFog'), core: [.36, .96], bottomPad: 40, // stop above its marquee
  smoke: [{ img: cloud('3,8,40', .26), add: false, upTo: .4 }, { img: cloud('40,90,255', .17), add: true, upTo: .75 }, { img: cloud('90,200,255', .13), add: true, upTo: 1 }],
  spark: { img: ember('rgba(235,248,255,1)', 'rgba(90,190,255,.85)', 'rgba(20,60,200,0)'), add: true },
});

/* ---------- marquees: alternate directions, speed up with scroll ---------- */
const tracks = $$('.marquee__track').map((el, i) => {
  el.innerHTML += el.innerHTML; // two copies so the loop is seamless
  return { el, dir: i % 2 ? 1 : -1 };
});
let mqOffset = 0, lastScroll = scrollY, scrollVel = 0;

/* ---------- nav: glass bar + red->blue scroll progress ---------- */
const nav = $('.nav'), progress = $('#progress');

/* ---------- history: mask preview that follows the cursor over the rows ---------- */
const peek = $('#peek'), pk = { x: 0, y: 0, tx: 0, ty: 0 };
$$('.row').forEach(row => {
  row.addEventListener('pointerenter', e => {
    peek.src = row.dataset.peek;
    if (!peek.classList.contains('on')) { pk.x = e.clientX; pk.y = e.clientY; } // appear under the cursor, not fly in
    peek.classList.add('on');
  });
  row.addEventListener('pointerleave', () => peek.classList.remove('on'));
  row.addEventListener('pointermove', e => { pk.tx = e.clientX; pk.ty = e.clientY; });
});

/* ---------- stats: count up once when seen ---------- */
const countIO = new IntersectionObserver(entries => entries.forEach(e => {
  if (!e.isIntersecting) return;
  countIO.unobserve(e.target);
  const el = e.target, end = +el.dataset.count, t0 = performance.now(), dur = 1600;
  (function step(now) {
    const p = Math.min((now - t0) / dur, 1);
    el.textContent = Math.round(end * (1 - Math.pow(2, -10 * p))); // ease-out-expo
    if (p < 1) requestAnimationFrame(step); else el.textContent = end;
  })(t0);
}), { threshold: .6 });
$$('[data-count]').forEach(el => countIO.observe(el));

/* ---------- magnetic buttons: lean toward the cursor ---------- */
$$('[data-magnet]').forEach(el => {
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px, ${(e.clientY - r.top - r.height / 2) * .35}px)`;
  });
  el.addEventListener('pointerleave', () => (el.style.transform = ''));
});

/* ---------- card tilt ---------- */
$$('.card').forEach(card => {
  const art = $('.card__art', card);
  card.addEventListener('pointermove', e => {
    const r = art.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    art.style.transform = `rotateY(${(px - .5) * 14}deg) rotateX(${(.5 - py) * 14}deg)`;
    art.style.setProperty('--mx', px * 100 + '%'); art.style.setProperty('--my', py * 100 + '%');
  });
  card.addEventListener('pointerleave', () => (art.style.transform = ''));
});

/* ---------- clock ---------- */
const clock = $('#clock');
const setClock = () => (clock.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' LOCAL');
setClock(); setInterval(setClock, 30000);

/* ---------- main loop ---------- */
let t = 0, lastNow = performance.now();
// frame-rate independent easing: same feel on 60 Hz and 144 Hz screens
const ease = (k, dt) => 1 - Math.pow(1 - k, dt * 60);
function frame(now) {
  const dt = Math.min((now - lastNow) / 1000, .05); lastNow = now;
  t += dt;

  heroStage.update(dt, t);
  blueStage.update(dt, t);

  // marquee (speeds up with scroll)
  scrollVel = lerp(scrollVel, scrollY - lastScroll, .1); lastScroll = scrollY;
  // nav + progress
  nav.classList.toggle('is-scrolled', scrollY > 40);
  progress.style.transform = `scaleX(${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)})`;
  // floating preview: lags behind the cursor and tilts with its speed
  if (peek.classList.contains('on')) {
    const k = ease(.18, dt), px = pk.x, nx = lerp(pk.x, pk.tx, k);
    pk.x = nx; pk.y = lerp(pk.y, pk.ty, k);
    peek.style.transform = `translate(${pk.x - 90}px, ${pk.y - 100}px) rotate(${clamp((nx - px) * .8, -20, 20)}deg) scale(1)`;
  }

  mqOffset += (1.2 + Math.abs(scrollVel) * .4) * dt * 60;
  for (const tk of tracks) {
    const half = tk.el.scrollWidth / 2, pos = mqOffset % half;
    tk.el.style.transform = `translateX(${tk.dir < 0 ? -pos : pos - half}px)`;
  }

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
