(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');

/* ---- open or closed, on Philippine time ---- */
function status(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', weekday: 'short', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(now).map(x => [x.type, x.value]));
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), t = +p.hour + p.minute / 60, nye = p.year === '2026' && p.month === '12' && p.day === '31';
  const from = nye ? 10 : day ? 10 : 1 + 12, to = nye ? 19 : 22, h = n => (n > 12 ? n - 12 + 'pm' : n + (n === 12 ? 'pm' : 'am'));
  const next = (day + 1) % 7 ? 10 : 13;
  return { day, nye, text: t < from ? `Opens today at ${h(from)}.` : t < to ? `Open now until ${h(to)}.` : `Closed for tonight. Opens tomorrow at ${h(next)}.` };
}
function paintStatus() {
  const s = status(), past = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date()) > '2026-12-31'; $('.hours tr[data-nye]').hidden = past;
  $$('[data-status]').forEach(e => { e.textContent = e.tagName === 'CAPTION' ? s.text.replace(/\.$/, '') : s.text; });
  $$('.hours tr').forEach(r => r.classList.toggle('today', s.nye ? 'nye' in r.dataset : r.dataset.d === (s.day ? '1-6' : '0')));
}
paintStatus(); setInterval(paintStatus, 60000);

/* ---- one waxy stroke, shared by the chalk and the crayons ---- */
function waxy(c, a, b, color, size, grain) {
  const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / (size * .14)));
  c.fillStyle = color;
  for (let i = 0; i <= n; i++) {
    const x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n;
    for (let k = 0; k < grain; k++) {
      const r = Math.sqrt(Math.random()) * size / 2, t = Math.random() * 6.283, s = size * (.07 + Math.random() * .15);
      c.globalAlpha = .25 + Math.random() * .5; c.fillRect(x + Math.cos(t) * r, y + Math.sin(t) * r, s, s);
    }
  }
  c.globalAlpha = 1;
}
function pen(canvas, opts) {
  const c = canvas.getContext('2d', { willReadFrequently: !!opts.start }); let last = null;
  const at = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * canvas.width / r.width, y: (e.clientY - r.top) * canvas.height / r.height }; };
  canvas.addEventListener('pointerdown', e => { if (e.button) return; canvas.setPointerCapture(e.pointerId); opts.start?.(); last = at(e); waxy(c, last, last, opts.color(), opts.size(), 16); });
  canvas.addEventListener('pointermove', e => { if (!last) return; for (const ev of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = at(ev); waxy(c, last, p, opts.color(), opts.size(), opts.grain); last = p; } });
  const end = () => { if (last) { last = null; opts.end?.(); } };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  return c;
}
const press = (all, b) => all.forEach(x => x.setAttribute('aria-pressed', x === b));

/* ---- the hero collage: a different pile of drinks every visit ---- */
const hero = $('.hero'), collage = $('.collage'), manila = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date()), festive = manila <= hero.dataset.holidayUntil;
if (festive) document.documentElement.classList.add('festive'); else $$('[data-holiday]', collage).forEach(i => i.remove()); // holiday drinks leave the pile by themselves
{ const d = $$('img', collage); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } const m = d.findIndex(i => i.className === 'mug'); if (m === 3 || m === 6) [d[m], d[12]] = [d[12], d[m]]; /* the wide mug would hang off the edge there */ collage.append(...d); }

/* ---- the nav steps aside while you read down, and comes back when you scroll up ---- */
let lastY = 0; addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - lastY) > 6) { $('.nav').classList.toggle('away', y > lastY && y > innerHeight * .5); lastY = y; } }, { passive: true });

/* ---- hot / iced ---- */
$$('.menu .temp input').forEach(i => i.onchange = () => $('.menu').dataset.temp = i.value);

/* ---- the wall ---- */
const pad = $('.pad'), cv = $('canvas', pad), msg = $('.msg', pad), pin = $('.pinup'), undoB = $('.undo'), clearB = $('.clear'), KEY = 'bibiya-wall';
let ink = '#1b1a1c', past = [], drawn = false;
const crayons = $$('.crayons .c'); crayons.forEach(b => b.onclick = () => { ink = b.dataset.c; press(crayons, b); });
const cx = pen(cv, {
  color: () => ink, size: () => 24, grain: 11,
  start() { past.push(cx.getImageData(0, 0, cv.width, cv.height)); if (past.length > 10) past.shift(); },
  end() { drawn = true; sync(); }
});
const sync = () => { pad.classList.toggle('used', drawn); undoB.disabled = !past.length; clearB.disabled = !drawn; };
undoB.onclick = () => { const p = past.pop(); if (p) cx.putImageData(p, 0, 0); drawn = cx.getImageData(0, 0, cv.width, cv.height).data.some(Boolean); sync(); };
const fresh = () => { cx.clearRect(0, 0, cv.width, cv.height); past = []; drawn = false; sync(); }; clearB.onclick = fresh;

let notes = []; try { notes = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(notes)); return true; } catch { return false; } };
const spots = [[38, 8], [56, 34], [20, 40], [72, 6], [4, 30], [46, 52]];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function card(n) {
  const el = document.createElement('div'); el.className = 'note-card mine tape'; el.tabIndex = 0;
  el.setAttribute('role', 'group'); el.setAttribute('aria-label', `Your drawing${n.who ? ', signed ' + n.who : ''}. Use the arrow keys to move it.`);
  const im = new Image(); im.src = n.src; im.alt = ''; const who = document.createElement('span'); who.className = 'who'; who.textContent = n.who;
  const x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.setAttribute('aria-label', 'Take this drawing down'); x.innerHTML = '<i><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8"/></svg></i>';
  el.append(im, who, x);
  const put = () => { el.style.left = n.x + '%'; el.style.top = n.y + '%'; }; el.style.setProperty('--r', n.r + 'deg'); put();
  const move = (dx, dy) => { n.x = clamp(n.x + dx / pin.clientWidth * 100, 0, 100 - el.offsetWidth / pin.clientWidth * 100); n.y = clamp(n.y + dy / pin.clientHeight * 100, 0, 100 - el.offsetHeight / pin.clientHeight * 100); put(); };
  let g = null;
  el.addEventListener('pointerdown', e => { if (e.target.closest('.x')) return; g = { x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (g) { move(e.clientX - g.x, e.clientY - g.y); g = { x: e.clientX, y: e.clientY }; } });
  const drop = () => { if (g) { g = null; save(); } }; el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
  el.addEventListener('keydown', e => { const k = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key]; if (k && e.target === el) { e.preventDefault(); move(...k); save(); } });
  x.onclick = () => { notes = notes.filter(m => m !== n); save(); el.remove(); msg.textContent = 'Taken down.'; cv.focus?.(); };
  pin.append(el); return el;
}
notes.forEach(card);
$('form', pad).onsubmit = e => {
  e.preventDefault();
  if (!drawn) { msg.textContent = 'The napkin is still empty. Draw a little something first.'; return; }
  if (notes.length >= 6) { msg.textContent = 'Your wall is full. Take one down to make room.'; return; }
  const s = document.createElement('canvas'); s.width = 400; s.height = 300; const k = s.getContext('2d'); k.fillStyle = '#fffefb'; k.fillRect(0, 0, 400, 300); k.drawImage(cv, 0, 0, 400, 300);
  const small = innerWidth < 760, q = spots[notes.length], n = { src: s.toDataURL('image/webp', .85), who: $('#who').value.trim(), x: small ? q[0] * .7 : q[0], y: q[1], r: Math.round(Math.random() * 10 - 5) };
  notes.push(n); const kept = save(), el = card(n), from = pad.getBoundingClientRect(); fresh();
  msg.textContent = kept ? 'Taped up! It’s on the wall just below.' : 'Taped up, but this browser won’t remember it after you leave.';
  const r = pin.getBoundingClientRect(); if (r.top > innerHeight * .72) (window.__lenis ? window.__lenis.scrollTo(pin, { offset: -innerHeight * .42 }) : pin.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }));
  if (!calm && window.gsap) { const to = el.getBoundingClientRect(); gsap.from(el, { x: from.left + from.width / 2 - to.left - to.width / 2, y: from.top + from.height / 3 - to.top - to.height / 2, scale: from.width / to.width, rotation: 0, duration: .95, ease: 'power3.inOut', clearProps: 'transform' }); }
};

/* ---- paper-chain garland: hangs still, swings when you scroll ---- */
function garland(swing, kick) {
  const c = garland.c ||= $('.garland'), W = garland.w ||= c.clientWidth, H = 150, s = Math.min(devicePixelRatio || 1, 2); if (c.width !== Math.round(W * s)) { c.width = Math.round(W * s); c.height = Math.round(H * s); }
  const x = c.getContext('2d'); x.setTransform(s, 0, 0, s, 0, 0); x.clearRect(0, 0, W, H); x.lineWidth = 6;
  const col = ['#ef6f84', '#f2b33c', '#6fbbe6', '#86c96f', '#f08a4b', '#8a6bd0'], n = Math.max(1, Math.round(W / 420)), span = W / n; let i = 0;
  for (let g = 0; g < n; g++) for (let k = 0; k < span; k += 19) {
    const t = k / span, b = 4 * t * (1 - t), sag = 74 + kick * 26, px = g * span + k + swing * b * 30 * (g % 2 ? .8 : 1), py = -4 + sag * b;
    x.strokeStyle = col[i % 6]; x.beginPath(); x.ellipse(px, py, i % 2 ? 14 : 13, i % 2 ? 5 : 11, Math.atan(4 * sag * (1 - 2 * t) / span) + swing * b * .35, 0, 6.3); x.stroke(); i++;
  }
}
addEventListener('resize', () => { garland.w = 0; }); garland(0, 0);

/* ---- the counter film: plays when you arrive, waits when you leave ---- */
{ const box = $('.counter'), v = $('video', box), tall = matchMedia('(max-width:560px) and (max-aspect-ratio:4/5)'), FILM = { wide: 'assets/counter-wide.mp4', tall: 'assets/counter-tall.mp4' }; let set = '';
  const load = () => { const k = tall.matches ? 'tall' : 'wide'; if (k !== set) { set = k; v.src = FILM[k]; } }, still = () => box.classList.add('still'), on = () => box.classList.contains('on'), play = () => v.play().catch(e => e.name === 'NotAllowedError' && still()); let again;
  if (calm) still(); else {
    v.addEventListener('error', () => { if (!v.src.startsWith('data:')) return still(); const b = atob(v.src.split(',')[1]), a = Uint8Array.from(b, c => c.charCodeAt(0)); v.src = URL.createObjectURL(new Blob([a], { type: 'video/mp4' })); }); // Safari wants a file, not a data link
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { load(); o.disconnect(); } }, { rootMargin: '150% 0px' }).observe(box);
    new IntersectionObserver(([e]) => { if (e.intersectionRatio > .55) { load(); if (on()) return; box.classList.remove('still'); box.classList.add('on'); if (v.ended) v.currentTime = 0; play(); } else if (!e.isIntersecting) { clearTimeout(again); v.pause(); box.classList.remove('on', 'again'); } }, { threshold: [0, .56] }).observe(box);
    // the finished drink stays a moment, then it fades back to the empty glass (the poster behind) and plays again
    v.addEventListener('ended', () => { again = setTimeout(() => { box.classList.add('again'); again = setTimeout(() => { v.currentTime = 0; box.classList.remove('again'); play(); }, 600); }, 3500); });
    tall.addEventListener('change', () => { clearTimeout(again); box.classList.remove('again'); load(); if (on()) play(); });
  } }

/* ---- movement ---- */
const words = ['kape', 'matcha', 'merienda', 'cake', 'tambay', 'kwentuhan'], bit = i => i % 2 ? '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1l3 7 7.5.8-5.7 5 1.7 7.5-6.5-4-6.5 4 1.7-7.5-5.7-5L9 8z"/></svg>' : $('.duck svg').outerHTML;
$$('.rib').forEach((r, k) => { const one = '<span>' + words.map((w, i) => w + bit(i + k)).join('') + '</span>'; r.innerHTML = one.repeat(4); $$('svg', r).forEach(v => { if (v.querySelector('.legs')) v.style.cssText = 'fill:none;stroke:#1b1a1c;stroke-width:5;stroke-linejoin:round;stroke-linecap:round'; }); });
if (!window.gsap || calm) { addEventListener('resize', () => garland(0, 0)); return; }
gsap.registerPlugin(ScrollTrigger, Draggable, InertiaPlugin); ScrollTrigger.config({ ignoreMobileResize: true });
document.documentElement.classList.add('motion');
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches, { clamp: cl } = gsap.utils;
if (fine) {
  const lenis = window.__lenis = new Lenis({ autoRaf: false, lerp: .085, wheelMultiplier: .95 });
  lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const t = $(a.getAttribute('href')); if (!t) return; e.preventDefault(); lenis.scrollTo(t, { duration: 1.3 }); try { history.replaceState(null, '', a.getAttribute('href')); } catch { /* previews inside another page don't allow it */ } t.tabIndex = -1; t.focus({ preventScroll: true }); }));
}
const seen = new WeakMap(), io = new IntersectionObserver(es => es.forEach(e => seen.set(e.target, e.isIntersecting)), { rootMargin: '10% 0px' }), watch = el => { io.observe(el); return () => seen.get(el); };
const split = el => { const text = el.textContent; el.setAttribute('aria-label', text); el.setAttribute('role', 'heading'); el.setAttribute('aria-level', el.tagName[1]); el.classList.add('split'); el.innerHTML = text.split(/[ \u00a0]/).map(w => `<span class="wd" aria-hidden="true">${[...w].map(c => `<span class="ch">${c}</span>`).join('')}</span>`).join(' '); return $$('.ch', el); };

// arrival: the collage is stuck down piece by piece. Leaving: the hero stays put and whirls away while the menu slides over it
gsap.from('.scrap', { scale: 0, rotation: -20, duration: .6, stagger: .09, delay: .1, ease: 'back.out(1.4)', clearProps: 'transform' });
gsap.from('.collage img', { y: 120, scale: .55, rotation: () => gsap.utils.random(-40, 40), opacity: 0, duration: .75, stagger: .055, delay: .3, ease: 'back.out(1.5)', clearProps: 'transform,opacity' });
const h1 = $('.hero h1'), names = $$('span', h1); h1.setAttribute('aria-label', 'Hello mga bibi!'); h1.classList.add('split');
names.forEach(w => { w.setAttribute('aria-hidden', 'true'); w.innerHTML = [...w.textContent].map(c => `<span class="ch">${c}</span>`).join(''); });
const hc = $$('.ch', h1), scrib = $('.scrib path'), sl = scrib.getTotalLength();
gsap.fromTo(hc, { clipPath: 'inset(-10% 105% -10% -5%)' }, { clipPath: 'inset(-10% -8% -10% -5%)', duration: .34, stagger: .085, delay: .15, ease: 'power1.inOut', clearProps: 'clipPath' }); // written, not faded
gsap.fromTo(scrib, { strokeDasharray: sl, strokeDashoffset: sl }, { strokeDashoffset: 0, duration: .7, delay: 1.45, ease: 'power2.inOut' });
gsap.from('.hero p, .hero .acts > *', { opacity: 0, y: 14, duration: .5, stagger: .08, delay: 1.1, ease: 'power3.out', clearProps: 'all' });
// the pile never sits still: two neighbours hop over each other, or a new drink takes an empty spot. Tap one to make it jump
{ let busy = true; const now = () => $$('img', collage), slot = m => ({ l: m.offsetLeft, t: m.offsetTop, h: m.offsetHeight, a: parseFloat(getComputedStyle(m).rotate) || 0 });
  const go = (m, s, up) => { const o = slot(m), k = s.h / o.h, z = m.offsetWidth; return gsap.timeline().set(m, { zIndex: up ? 6 : 5 }).to(m, { x: s.l + z * k / 2 - o.l - z / 2, rotation: s.a - o.a, scale: k, duration: .75, ease: 'power2.inOut' }, 0).to(m, { y: s.t + s.h / 2 - o.t - o.h / 2 - s.h * (up ? .42 : .12), duration: .375, ease: 'power2.out' }, 0).to(m, { y: s.t + s.h / 2 - o.t - o.h / 2, duration: .375, ease: 'power2.in' }, .375); };
  const trade = (a, b) => { const x = document.createComment(''); a.replaceWith(x); b.replaceWith(a); x.replaceWith(b); }, land = m => gsap.fromTo(m, { scaleY: .9, scaleX: 1.07, transformOrigin: '50% 100%' }, { scaleY: 1, scaleX: 1, duration: .6, ease: 'elastic.out(1,.4)', clearProps: 'all' });
  const hop = i => { const m = now(), top = Math.min(14, m.length), row = i < 5 ? [0, 5] : i < 10 ? [5, 10] : [10, top], others = [...Array(top).keys()].slice(...row).filter(j => j !== i), a = m[i], b = m[others[Math.random() * others.length | 0]]; if (!a || !b) return; busy = true;
    gsap.timeline({ onComplete() { gsap.set([a, b], { clearProps: 'all' }); trade(a, b); land(a); land(b); busy = false; } }).add(go(a, slot(b), true), 0).add(go(b, slot(a), false), 0); };
  const fresh = i => { const m = now(), a = m[i], b = m[14 + Math.random() * (m.length - 14) | 0]; if (!b) return hop(i); busy = true; gsap.to(a, { y: -40, scale: 0, rotation: 25, duration: .35, ease: 'back.in(1.6)', onComplete() { gsap.set(a, { clearProps: 'all' }); trade(a, b); gsap.fromTo(b, { scale: 0, rotation: -25 }, { scale: 1, rotation: 0, duration: .6, ease: 'back.out(1.8)', clearProps: 'all', onComplete() { busy = false; } }); } }); };
  gsap.delayedCall(2.6, () => { busy = false; }); let turn = 0; const up = watch(collage);
  setInterval(() => { if (!busy && up() && !document.hidden && scrollY < innerHeight * .4) (++turn % 3 ? hop : fresh)(Math.random() * 14 | 0); }, 1900);
  collage.addEventListener('click', e => { const i = now().indexOf(e.target); if (i >= 0 && !busy) hop(i); }); }
if (fine) { // the pile shifts with the pointer, nearer drinks more; letters lean out of its way
  const p = { x: 0, y: 0 }, set = () => { collage.style.setProperty('--px', p.x.toFixed(3)); collage.style.setProperty('--py', p.y.toFixed(3)); }, px = gsap.quickTo(p, 'x', { duration: .9, ease: 'power3', onUpdate: set }), py = gsap.quickTo(p, 'y', { duration: .9, ease: 'power3', onUpdate: set });
  hero.addEventListener('pointermove', e => { px(e.clientX / innerWidth * -2 + 1); py(e.clientY / innerHeight * -2 + 1); });
  const mv = hc.map(c => [gsap.quickTo(c, 'x', { duration: .7, ease: 'power3' }), gsap.quickTo(c, 'y', { duration: .7, ease: 'power3' }), gsap.quickTo(c, 'rotation', { duration: .9, ease: 'power3' })]);
  hero.addEventListener('pointermove', e => { const r0 = h1.getBoundingClientRect(), R = r0.width * .2; hc.forEach((c, i) => { const w = c.parentNode, dx = r0.left + w.offsetLeft - h1.offsetLeft + c.offsetLeft - (c.offsetParent === w ? 0 : w.offsetLeft) + c.offsetWidth / 2 - e.clientX, dy = r0.top + w.offsetTop - h1.offsetTop + c.offsetHeight / 2 - e.clientY, d = Math.hypot(dx, dy) || 1, k = Math.max(0, 1 - d / R) ** 2; mv[i][0](dx / d * k * 46); mv[i][1](dy / d * k * 46); mv[i][2](dx / d * k * 16); }); });
  hero.addEventListener('pointerleave', () => mv.forEach(m => { m[0](0); m[1](0); m[2](0); }));
}
const whirl = gsap.timeline({ paused: true, defaults: { ease: 'power1.in' } }).to(names, { rotation: i => [-34, 28, -46][i], x: i => ['30%', '-60%', '70%'][i], y: i => ['60%', '80%', '-40%'][i], scale: .35, opacity: 0, duration: 1 }).to('.scrib', { opacity: 0, duration: .3 }, 0);
ScrollTrigger.create({ trigger: hero, refreshPriority: 4, start: 'bottom bottom', end: () => '+=' + innerHeight, pin: true, pinSpacing: false, onUpdate: s => { whirl.progress(cl(0, 1, s.progress * 1.25)); collage.style.setProperty('--s', s.progress * 3.2); } });

// pins are measured top to bottom whatever order a resize rebuilds them in (refreshPriority), or a lower one lands on top of the page
const mm = gsap.matchMedia();
// a pinned scene stays for one more screen while the next sheet slides over it
const under = (tl, inner, len) => tl.to(inner, { scale: .92, yPercent: -3, transformOrigin: '50% 40%', ease: 'none', duration: len });
mm.add('(min-height:560px) and (min-width:681px)', () => { // phones scroll the boards downwards instead
  const menu = $('.menu'), track = $('.track'), panels = $$('.panel'), jump = $$('.jump button'); menu.classList.add('pan');
  const far = () => Math.max(0, track.scrollWidth - innerWidth);
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.stage', refreshPriority: 3, start: 'top top', end: () => '+=' + far(), pin: true, scrub: true, invalidateOnRefresh: true } });
  const walk = gsap.to(track, { x: () => -far(), duration: () => far(), ease: 'none' }); tl.add(walk, 0);
  const pos = ScrollTrigger.create({ trigger: '.stage', start: 'top top', end: () => '+=' + far(), onUpdate(s) { const x = s.progress * far() + innerWidth * .4; let on = 0; panels.forEach((p, i) => { if (p.offsetLeft <= x) on = i; }); if (s.progress > .97) on = 3; jump.forEach((b, i) => b.setAttribute('aria-current', i === on)); } });
  jump.forEach((b, i) => b.onclick = () => { const y = pos.start + Math.min(far(), Math.max(0, panels[i].offsetLeft - (innerWidth - panels[i].offsetWidth) / 2)); window.__lenis ? __lenis.scrollTo(y, { duration: 1 }) : scrollTo({ top: y, behavior: 'smooth' }); });
  // boards lean with your walking speed; the glass behind each one pops up as it arrives
  gsap.set(panels, { transformOrigin: '50% -40px' }); const lean = panels.map((p, i) => gsap.quickTo(p, 'rotation', { duration: 1 + i * .12, ease: 'elastic.out(1,.4)' })), skew = gsap.quickTo(track, 'skewX', { duration: .6, ease: 'power3' }); let rest;
  ScrollTrigger.create({ trigger: '.stage', start: 'top top', end: () => '+=' + far(), onUpdate: s => { const v = s.getVelocity(); lean.forEach(f => f(cl(-1.5, 1.5, v / 1500))); skew(cl(-3, 3, v / -900)); clearTimeout(rest); rest = setTimeout(() => { lean.forEach(f => f(0)); skew(0); }, 80); } });
  const shown = new Set(), show = () => panels.forEach(p => { const pk = $('.peek', p), r = p.getBoundingClientRect(); if (pk && !shown.has(p) && r.left < innerWidth * .8 && r.top < innerHeight * .7) { shown.add(p); gsap.fromTo(pk, { yPercent: 10, rotation: -8 }, { yPercent: -48, rotation: 7, duration: 1.1, ease: 'back.out(1.7)' }); } });
  gsap.set('.peek', { yPercent: 10, y: 0 }); ScrollTrigger.create({ trigger: '.stage', start: 'top 70%', end: () => '+=' + (far() + innerHeight), onUpdate: show });
  return () => { menu.classList.remove('pan'); jump.forEach(b => b.onclick = null); clearTimeout(rest); };
});
mm.add('(min-width:900px) and (min-height:560px) and (min-aspect-ratio:1/1)', () => { // a deck of drinks fans out like cards
  const sky = $('.sky'), cards = $$('.card'), next = $('.food'); sky.classList.add('fan'); next.classList.add('covers');
  const w = () => cards[0].offsetWidth, tl = gsap.timeline({ defaults: { ease: 'power2.inOut' }, scrollTrigger: { trigger: '.sky-pin', refreshPriority: 2, start: 'top top', end: () => '+=' + innerHeight * 3.4, pin: true, scrub: fine ? true : .35, invalidateOnRefresh: true } });
  gsap.set(cards, { zIndex: i => 5 - Math.abs(i - 2) });
  tl.fromTo(cards, { y: () => innerHeight * 1.05, rotation: i => (i - 2) * 5 + 4, x: 0 }, { y: () => innerHeight * .06, rotation: i => (i - 2) * 3, duration: 1, stagger: .05 }, 0)
    .fromTo('.fan h2', { y: 0, scale: 1 }, { y: () => -innerHeight * .355, scale: .56, duration: 1 }, .1)
    .to(cards, { x: i => (i - 2) * w() * 1.045, y: i => innerHeight * .055 + Math.pow(Math.abs(i - 2), 2) * w() * .035, rotation: i => (i - 2) * 3.2, duration: 1.1 }, 1.15)
    .fromTo('.fan p', { opacity: 0 }, { opacity: 1, duration: .4 }, 1.8);
  tl.to({}, { duration: .45 }); under(tl, '.sky-in', 1.12);
  return () => { sky.classList.remove('fan'); next.classList.remove('covers'); };
});
mm.add('(min-height:560px) and (max-width:899px), (min-height:560px) and (max-aspect-ratio:999/1000)', () => { // narrower screens: a stack of photos, scrolling throws the top one off
  const sky = $('.sky'), cards = $$('.card'), next = $('.food'), n = cards.length; sky.classList.add('deck'); next.classList.add('covers');
  const w = () => cards[0].offsetWidth, rest = r => ({ scale: 1 - r * .05, y: () => r * w() * .04, rotation: r ? (r % 2 ? 4 : -3.5) : 0 });
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.sky-pin', refreshPriority: 2, start: 'top top', end: () => '+=' + innerHeight * 3.6, pin: true, scrub: fine ? true : .35, invalidateOnRefresh: true } });
  cards.forEach((c, i) => gsap.set(c, { zIndex: n - i, transformOrigin: '50% 90%', ...rest(i), y: rest(i).y() }));
  for (let k = 0; k < n - 1; k++) { const t = .3 + k * 1.05, s = k % 2 ? -1 : 1;
    tl.to(cards[k], { x: () => s * (innerWidth / 2 + w()), y: () => -w() * .25, rotation: s * 32, duration: .95, ease: 'power1.in' }, t);
    for (let j = k + 1; j < n; j++) tl.to(cards[j], { ...rest(j - k - 1), duration: .6, ease: 'back.out(1.5)' }, t + .28); }
  tl.to({}, { duration: .4 }); under(tl, '.sky-in', 1.25);
  gsap.from('.cards', { y: () => innerHeight * .3, rotation: 9, scale: .8, ease: 'power2.out', scrollTrigger: { trigger: '.sky', start: 'top 85%', end: 'top 5%', scrub: true } });
  return () => { sky.classList.remove('deck'); next.classList.remove('covers'); };
});
const dish = $$('.dishes h3').map(split);
mm.add('all', () => { // the lazy Susan turns one dish at a time
  const next = $('.wall'), li = $$('.dishes li'), im = $$('.wheel img'); next.classList.add('covers');
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.food-pin', refreshPriority: 1, start: 'top top', end: () => '+=' + innerHeight * 4, pin: true, scrub: fine ? true : .35, invalidateOnRefresh: true } });
  const size = () => { const at = gsap.getProperty('.wheel', 'rotation') / -90; im.forEach((m, i) => m.style.setProperty('--s', .74 + .26 * Math.max(0, 1 - Math.abs(at - i)))); }; tl.eventCallback('onUpdate', size); size(); gsap.set(li, { autoAlpha: i => i ? 0 : 1 });
  for (let i = 0; i < 3; i++) { const t = .35 + i * 1.35;
    tl.to('.wheel', { rotation: -90 * (i + 1), duration: 1, ease: 'power2.inOut' }, t)
      .to(li[i], { autoAlpha: 0, y: -70, duration: .32, ease: 'power2.in' }, t + .05).fromTo(li[i + 1], { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: .3, ease: 'power3.out' }, t + .5).fromTo(dish[i + 1], { yPercent: 95, rotation: n => n % 2 ? 16 : -12 }, { yPercent: 0, rotation: 0, duration: .34, stagger: .012, ease: 'back.out(1.9)' }, t + .5); }
  tl.to({}, { duration: .35 }); under(tl, '.food-in', 1.6);
  return () => next.classList.remove('covers');
});

// headings: each arrives in its own way
$$('[data-in]').forEach(h => { const ch = split(h), kind = h.dataset.in, st = { trigger: h, start: 'top 84%' }, text = h.getAttribute('aria-label'), onComplete = () => { h.textContent = text; h.classList.remove('split'); ['role', 'aria-level', 'aria-label'].forEach(a => h.removeAttribute(a)); }; // back to plain text once it has landed
  if (kind === 'rise') gsap.from(ch, { yPercent: 120, rotation: i => (i % 2 ? 14 : -10), opacity: 0, duration: .8, stagger: .022, ease: 'back.out(1.8)', onComplete, scrollTrigger: st });
  if (kind === 'tape') gsap.from(ch, { scale: 0, rotation: () => gsap.utils.random(-50, 50), duration: .6, stagger: { each: .02, from: 'random' }, ease: 'back.out(2.2)', onComplete, scrollTrigger: st });
  if (kind === 'wave') gsap.from(ch, { yPercent: 60, scaleY: .2, transformOrigin: '50% 100%', duration: 1.1, stagger: .05, ease: 'elastic.out(1,.45)', onComplete, scrollTrigger: st }); });

// arrivals: boards are chalked in row by row, photos and tiles are tossed onto the table (the moves are in the stylesheet)
$$('.board').forEach(b => $$('ul,.run,.addon', b).forEach((u, k) => [...(u.matches('ul') ? u.children : [u])].forEach((l, i) => l.style.setProperty('--n', i + k * 2))));
$$('.case figure,.bento .tile,.shots .tile').forEach((t, i) => { t.classList.add('toss'); t.style.setProperty('--tr', [-9, 7, -6, 10][i % 4] + 'deg'); }); $$('.hours tr,.info address,.info .acts,footer nav a').forEach((r, i) => { r.classList.add('slide'); r.style.setProperty('--n', i); });
{ const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { o.unobserve(e.target); e.target.classList.add('on'); } }), { threshold: .14 }); $$('.board,.toss,.slide').forEach(e => o.observe(e)); }
if (fine) $$('.card,.toss').forEach(c => c.addEventListener('pointerenter', () => { gsap.set(c, { transformPerspective: 900 }); const rx = gsap.quickTo(c, 'rotationX', { duration: .6, ease: 'power3' }), ry = gsap.quickTo(c, 'rotationY', { duration: .6, ease: 'power3' }); // they tip toward the pointer
  c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - .5) * 13); rx(((e.clientY - r.top) / r.height - .5) * -11); }); c.addEventListener('pointerleave', () => { rx(0); ry(0); }); }, { once: true }));

// photos drift inside their frames
$$('.ph:not(.t6,.t1) img').forEach(i => gsap.fromTo(i, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: i.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } }));

// the wall: doodles are slapped on, wiggle like hand-drawn cartoons, and can be flicked around
const doodles = $$('.note-card:not(.mine)');
gsap.from(doodles, { scale: 1.5, opacity: 0, rotation: () => gsap.utils.random(-30, 30), duration: .5, stagger: .07, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.pinup', start: 'top 82%' } });
doodles.forEach(d => Draggable.create(d, { type: 'x,y', bounds: '.pinup', edgeResistance: .7, inertia: true, zIndexBoost: true, allowNativeTouchScrolling: true, onPress() { gsap.to(d, { scale: 1.08, duration: .2 }); }, onRelease() { gsap.to(d, { scale: 1, duration: .5, ease: 'elastic.out(1,.4)' }); } }));
new IntersectionObserver(([e]) => $('.pinup').classList.toggle('live', e.isIntersecting)).observe($('.pinup'));

// stay a while: the cake gets painted, the corn pops, the bubble nags, the strings ring
const loop = { repeat: -1, paused: true }, paint = $$('.paint path'), L = paint.map(p => p.getTotalLength());
const cake = gsap.timeline({ ...loop, repeatDelay: 1.4 }); paint.forEach((p, i) => cake.fromTo(p, { strokeDasharray: L[i], strokeDashoffset: L[i] }, { strokeDashoffset: 0, duration: .8, ease: 'power1.inOut' }, i * .75).fromTo('.brush', { x: -96, y: 22 + i * 14 }, { x: 0, y: 14 + i * 16, duration: .8, ease: 'power1.inOut' }, i * .75)); cake.to(paint, { opacity: 0, duration: .4 }, '+=1.6').set(paint, { strokeDashoffset: i => L[i] }).set(paint, { opacity: 1 });
const corn = gsap.timeline(loop); $$('.pop').forEach((k, i) => corn.to(k, { keyframes: { y: [0, -34 - i % 3 * 12, 0], rotation: [0, i % 2 ? 160 : -140, i % 2 ? 360 : -360] }, transformOrigin: '50% 50%', duration: .9, ease: 'power1.inOut' }, i * .37 % 1.9));
const nag = gsap.timeline({ ...loop, repeatDelay: 1.1 }).to('.bub', { keyframes: { rotation: [0, -7, 7, -5, 4, 0], scale: [1, 1.07, 1.07, 1.05, 1.03, 1] }, transformOrigin: '50% 60%', duration: .8 });
new IntersectionObserver(([e]) => [cake, corn, nag].forEach(t => e.isIntersecting ? t.play() : t.pause())).observe($('.bento'));
const strings = $$('.strings path').map((p, i) => ({ p, y: 20 + i * 27, a: 0, x: 200, t: 0 })), t5 = $('.t5'); let py = null;
const ring = (s, x, a) => { s.x = x; s.a = a; s.t = 0; }; t5.addEventListener('pointermove', e => { const r = $('.strings').getBoundingClientRect(), y = (e.clientY - r.top) / r.height * 150, x = cl(40, 360, (e.clientX - r.left) / r.width * 400); if (py !== null) strings.forEach(s => { if ((py - s.y) * (y - s.y) < 0) ring(s, x, cl(-26, 26, (y - py) * 2.4)); }); py = y; }); t5.addEventListener('pointerleave', () => { py = null; });
t5.addEventListener('click', () => strings.forEach((s, i) => gsap.delayedCall(i * .06, ring, [s, 200, 20]))); ScrollTrigger.create({ trigger: t5, start: 'top 70%', onEnter: () => t5.click() });
gsap.ticker.add((t, dt) => strings.forEach((s, i) => { if (Math.abs(s.a) < .05) return; s.t += dt / 1000; s.a *= Math.exp(-dt / 520); s.p.setAttribute('d', `M0 ${s.y}Q${s.x} ${s.y + s.a * 2 * Math.cos(s.t * (62 - i * 6))} 400 ${s.y}`); }));

// one speedometer drives everything that hangs, rolls or waddles
const sign = $('.sign'), hang = $('.hang'), duck = $('.duck'), body = $('svg', duck), legs = $$('.legs path', duck), ribs = $$('.rib').map(r => ({ r, x: 0 })), gSeen = watch($('.stage')), rSeen = watch($('.band')), sSeen = watch(sign), hSeen = watch($('.wall .side')), foot = $('footer'), fSeen = watch($('.dishes')), wSeen = watch($('.wall-copy'));
let y0 = scrollY, v = 0, sw = 0, sv = 0, px = 0, dist = 0, face = -1, max = 1, dw = 60, vw = innerWidth, pan = false, gt = 0, said = '';
const remeasure = () => { max = document.documentElement.scrollHeight - innerHeight; dw = duck.offsetWidth; vw = innerWidth; pan = !!$('.menu.pan'); ribs.forEach(b => { b.w = b.r.scrollWidth / 4; }); }; ScrollTrigger.addEventListener('refresh', remeasure); remeasure(); // sizes are read here only, never inside a frame
gsap.ticker.add((t, dt) => {
  const y = scrollY, d = y - y0, f = Math.min(dt, 40) / 1000; y0 = y; v += (cl(-60, 60, d) - v) * .12; sv += (-sw * 46 - sv * 2.1 + v * 1.1) * f; sw += sv * f; // damped pendulum
  if (gSeen() && (gt = !gt)) garland(cl(-1.6, 1.6, sw * 1.6) + Math.sin(t * 1.1) * .1, cl(-1, 1, v / 30));
  if (sSeen()) sign.style.transform = `rotate(${sw * 7 + Math.sin(t * 1.4) * .7}deg)`; if (hSeen()) hang.style.transform = `rotate(${2 + sw * 6 + Math.sin(t * 1.2) * .6}deg)`;
  if (rSeen()) ribs.forEach((b, i) => { const w = b.w; b.x = (b.x + (i ? -1 : 1) * (1.1 + Math.abs(v) * .28) * dt / 16) % w; b.r.style.transform = `translateX(${(i ? 0 : -w) + b.x}px) rotate(${i ? 2.6 : -2.2}deg)`; });
  const p = max ? y / max : 0, end = p > .985; const say = 'duck' + (end || (pan ? y > vw * .5 : fSeen() && !wSeen()) ? ' out' : '') + (end ? ' bye' : ''); if (say !== said) duck.className = said = say;
  const x = p * (vw - dw - 12) + 6; dist += Math.abs(x - px); if (Math.abs(x - px) > .15) face = x > px ? -1 : 1; px = x;
  const k = dist / 7, hop = end ? Math.abs(Math.sin(t * 5)) * 10 : 0; duck.style.transform = `translate(${x}px,${-Math.abs(Math.sin(k)) * 5 - hop}px)`; body.style.transform = `scaleX(${face}) rotate(${Math.sin(k) * 7}deg)`; legs.forEach((l, i) => { l.style.transform = `rotate(${Math.sin(k + i * 3.14) * 26}deg)`; });
});

// footer letters lean toward the cursor
const fl = split($('footer h2')), fy = fl.map(c => gsap.quickTo(c, 'y', { duration: .5, ease: 'power3' })), fs = fl.map(c => gsap.quickTo(c, 'scaleY', { duration: .5, ease: 'power3' })); gsap.set(fl, { transformOrigin: '50% 100%' });
gsap.from(fl, { yPercent: 90, opacity: 0, duration: .9, stagger: .04, ease: 'back.out(2)', scrollTrigger: { trigger: foot, start: 'top 88%' } });
if (fine) {
  foot.addEventListener('pointermove', e => fl.forEach((c, i) => { const r = c.getBoundingClientRect(), k = Math.max(0, 1 - Math.abs(e.clientX - r.left - r.width / 2) / 260); fs[i](1 + k * k * .34); })); foot.addEventListener('pointerleave', () => fs.forEach(f => f(1)));
  $$('.btn').forEach(b => { const x = gsap.quickTo(b, 'x', { duration: .5, ease: 'power3' }), y = gsap.quickTo(b, 'y', { duration: .5, ease: 'power3' }); b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * .22); y((e.clientY - r.top - r.height / 2) * .3); }); b.addEventListener('pointerleave', () => { x(0); y(0); }); });
}

// the nav marker slides to where you are
const ind = $('.nav nav i'), links = $$('.nav nav a'); let cur = null;
const mark = () => { ind.style.width = cur ? cur.offsetWidth + 'px' : 0; if (cur) ind.style.left = cur.offsetLeft + 'px'; links.forEach(l => l === cur ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')); };
ind.style.transition = 'left .5s cubic-bezier(.16,1,.3,1),width .5s cubic-bezier(.16,1,.3,1)';
const spots2 = links.map(l => [l, $(l.getAttribute('href')), 0]), find = () => spots2.forEach(s => { s[2] = (s[1].closest('.pin-spacer') || s[1]).getBoundingClientRect().top + scrollY; }); ScrollTrigger.addEventListener('refresh', find); find(); ScrollTrigger.create({ start: 0, end: 'max', onUpdate(st) { let c = null; const at = st.scroll() + innerHeight * .4; spots2.forEach(([l, , y]) => { if (y < at) c = l; }); if (c !== cur) { cur = c; mark(); } } });
document.fonts?.ready.then(() => ScrollTrigger.refresh());
// unpack the photos while nothing else is going on, not in the middle of a scroll
const idle = window.requestIdleCallback || (f => setTimeout(f, 60)); (function next(a) { const im = a.shift(); if (im) im.decode().catch(() => {}).then(() => idle(() => next(a))); })($$('main > :not(.hero) img')); addEventListener('load', () => ScrollTrigger.refresh());
})();
