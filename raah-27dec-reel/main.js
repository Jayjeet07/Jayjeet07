import * as THREE from 'three';
import { T, BEAT } from './timing.js';
import { makeTube, drawLine, LW, LH, RING } from './tube.js';
const W = 1080, HH = 1920, cv = document.getElementById('c'), g = cv.getContext('2d');
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), pr = (t, a, b) => cl((t - a) / (b - a));
const out3 = x => 1 - (1 - x) ** 3, outE = x => x >= 1 ? 1 : 1 - 2 ** (-10 * x), io = x => x < .5 ? 4*x*x*x : 1 - (-2*x+2)**3/2, sm = x => x*x*(3-2*x), lerp = (a, b, k) => a + (b - a) * k;
const rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const CREAM = '#f7ead4';
let R, scene, cam, tube, key, sweepL, bloomC, noise;

function goldFill(y, size, shine = -1) { const q = g.createLinearGradient(0, y - size * .8, 0, y + size * .12); q.addColorStop(0, '#fbe6b4'); q.addColorStop(.45, '#e0b066'); q.addColorStop(.62, '#c98f45'); q.addColorStop(1, '#f0cd8a'); return q; }
function words(str, x, y, size, t, t0, t1, o = {}) {   // word by word, blurred to sharp; leaves the same way
  if (t < t0 || t > t1 + .5) return; g.save(); g.font = `${o.w || ''} ${size}px ${o.f || 'Marcellus'}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.letterSpacing = (o.ls ?? 0) + 'px';
  const ws = str.split(' '), sp = g.measureText(' ').width, wd = ws.map(w => g.measureText(w).width), tot = wd.reduce((a, b) => a + b, 0) + sp * (ws.length - 1); let cx = o.left ? x : x - tot / 2;
  ws.forEach((w, i) => { const a = out3(pr(t, t0 + i * .08, t0 + i * .08 + (o.d || .45))), z = sm(pr(t, t1 + i * .03, t1 + i * .03 + .32)), al = a * (1 - z); if (al > .003) { g.globalAlpha = al * (o.a ?? 1); const b = (1 - a) * 16 + z * 14; g.filter = b > .3 ? `blur(${b.toFixed(1)}px)` : 'none'; const yy = y + (1 - a) * 34 - z * 24; g.fillStyle = o.gold ? goldFill(yy, size) : CREAM; g.fillText(w, cx, yy); } cx += wd[i] + sp; }); g.restore(); }

function bg(t, k) { g.globalAlpha = 1; g.filter = 'none'; g.fillStyle = '#000'; g.fillRect(0, 0, W, HH); if (k <= 0) return; g.globalAlpha = k;
  const px = 540 + 60 * Math.sin(t * .4), q = g.createRadialGradient(px, 900, 60, 540, 960, 1250); q.addColorStop(0, '#50301c'); q.addColorStop(.42, '#301a0f'); q.addColorStop(1, '#140a05'); g.fillStyle = q; g.fillRect(0, 0, W, HH); g.globalAlpha = 1; }
function dust(t, k, n = 46) { if (k <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const z = .4 + rnd(i) * 1.5, x = (rnd(i + 50) * W + Math.sin(t * .5 + i) * 24 + W) % W, y = ((rnd(i + 90) * HH - t * 26 * z) % HH + HH) % HH; g.globalAlpha = k * (.12 + .3 * rnd(i + 7)) * (.6 + .4 * Math.sin(t * 2 + i * 3)); g.fillStyle = '#e9bd78'; g.beginPath(); g.arc(x, y, 1.3 * z + (i % 9 === 0 ? 5 : 0), 0, 7); g.fill(); } g.restore(); }

// ---- 1. messages ----
const Q = ['Where did RAAH go?', 'Restock kab?', 'My last bottle is almost over', 'Please come back.'];
const MSG = [...Q, 'Restock kab?', '…', 'Where did RAAH go?', '🤎', 'Please come back.', 'Restock kab?', '…', 'Where did RAAH go?', 'Please come back.', '🤎', 'Restock kab?', 'Where did RAAH go?'];
const SPOT = [null, null, null, null, [330,330],[820,470],[690,1530],[215,1330],[300,1660],[790,250],[180,560],[620,1390],[760,1690],[900,1210],[260,170],[560,960]];
function bubble(txt, x, y, s, a, right, solid, blur) { g.save(); g.globalAlpha = a; if (blur > .4) g.filter = `blur(${blur.toFixed(1)}px)`; g.font = '500 60px Hanken'; const dots = txt === '…', emo = txt === '🤎'; const w = dots ? 190 : emo ? 170 : g.measureText(txt).width + 96, h = 128;
  g.translate(x, y); g.translate(right ? w*.4 : -w*.4, h/2); g.scale(s, s); g.translate(right ? -w*.4 : w*.4, -h/2);
  g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 40; g.shadowOffsetY = 14; const q = g.createLinearGradient(0, -h/2, 0, h/2); if (solid) { q.addColorStop(0, '#f3cf8c'); q.addColorStop(1, '#d5a052'); } else { q.addColorStop(0, '#6b4329'); q.addColorStop(1, '#54321d'); }
  g.fillStyle = q; g.beginPath(); g.roundRect(-w/2, -h/2, w, h, right ? [62, 62, 16, 62] : [62, 62, 62, 16]); g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 2; g.strokeStyle = solid ? 'rgba(255,240,205,.6)' : 'rgba(240,200,140,.28)'; g.stroke();
  g.fillStyle = solid ? '#2a160c' : CREAM; g.textAlign = 'center'; g.textBaseline = 'middle'; if (dots) for (let i = 0; i < 3; i++) { g.beginPath(); g.arc((i-1)*36, 0, 11, 0, 7); g.fill(); } else { if (emo) g.font = '70px "Noto Color Emoji"'; g.fillText(txt, 0, emo ? 6 : 4); } g.restore(); }
function messages(t) { if (t > T.fade + .8) return; const tt = Math.min(t, T.freeze), fz = pr(t, T.freeze, T.freeze + .08);
  MSG.forEach((m, i) => { const t0 = T.bubbles[i]; if (tt < t0 && i) return; const p = i ? tt - t0 : tt + .2, s0 = 1 - Math.exp(-13 * p) * Math.cos(15 * p), s = cl(s0, 0, 1.12); let x, y, sc = 1;
    if (i < 4) { let up = 0; for (let k = i + 1; k < 4; k++) up += outE(pr(tt, T.bubbles[k], T.bubbles[k] + .55)); x = [500, 590, 540, 580][i]; y = lerp(960, 1130, 0) - up * 168 + 0; y += 252 * outE(pr(tt, T.bubbles[1], T.bubbles[1] + .5)) * .67; sc = 1.04; if (i === 0) sc = lerp(1.26, 1.04, outE(pr(tt, T.bubbles[1], T.bubbles[1] + .5))); }
    else { [x, y] = SPOT[i]; sc = .8 + rnd(i) * .25; x = cl(x, 250, 830); }
    const f = sm(pr(t, T.fade + rnd(i + 3) * .18, T.fade + .45 + rnd(i + 3) * .18)), push = 1 + .035 * tt / 4; x = 540 + (x - 540) * push; y = 960 + (y - 960) * push; const shake = fz && t < T.freeze + .1 ? 0 : 0;
    bubble(m, x + shake, y - f * 30, s * sc * push * (1 - .08 * f), cl(p * 14) * (1 - f), i % 2 === 1, i === 1 || i === 6 || i === 10, f * 18); });
  g.save(); g.globalAlpha = .62 * (1 - sm(pr(t, T.fade, T.fade + .3))); g.font = '500 28px Hanken'; g.textAlign = 'center'; g.fillStyle = CREAM; g.fillText('Messages are illustrative', 540, 1815); g.restore(); }

// ---- 2. counter ----
function counter(t) { if (t < T.count - .3 || t > T.countOut + .5) return; const a = out3(pr(t, T.count - .3, T.count + .15)), z = sm(pr(t, T.countOut, T.countOut + .35)), n = Math.round(500 * (1 - (1 - pr(t, T.count, T.countEnd)) ** 2.2)), pl = outE(pr(t, T.countEnd, T.countEnd + .4));
  g.save(); g.globalAlpha = a * (1 - z); const b = (1 - a) * 18 + z * 16; if (b > .4) g.filter = `blur(${b.toFixed(1)}px)`; const s = 1 + .05 * pr(t, T.count - .3, T.countOut + .4); g.translate(540, 960); g.scale(s, s); g.font = '350px Marcellus'; g.textBaseline = 'alphabetic'; g.fillStyle = goldFill(60, 350);
  const dw = g.measureText('0').width, s3 = String(n), pw = g.measureText('+').width * .72, tot = dw * s3.length + pw * pl; g.textAlign = 'center'; [...s3].forEach((c, i) => g.fillText(c, -tot / 2 + dw * (i + .5), 60)); g.globalAlpha *= pl; g.font = '250px Marcellus'; g.fillText('+', tot / 2 - pw / 2 + 6, 35 + (1 - pl) * 30); g.restore();
  words('days.', 540, 1190, 130, t, T.count, T.countOut); }

// ---- 3D ----
function glowMap(t) { const q = tube.glow.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.fillStyle = '#000'; q.fillRect(0, 0, LW, LH);
  const lit = pr(t, T.drop - .05, T.drop + 1.3), dive = pr(t, T.dive, T.end - .1); let k = t < T.drop + 1.4 ? 1 - .93 * lit : 0; if (dive > 0) k = dive;
  if (k > 0) { const beat = (t0) => { const x = t - t0; return x < 0 ? 0 : Math.exp(-5 * x) + (x > .2 ? .7 * Math.exp(-6 * (x - .2)) : 0); }; const hb = beat(T.ring) + beat(T.ring + 1.2) + beat(T.ring + 2.4); const ring = t < T.drop ? cl(out3(pr(t, T.ring, T.ring + .5)) * .75 + .35 * hb) : 1;
    q.globalAlpha = k; q.strokeStyle = '#ffcf83'; const p = dive > 0 ? 1 : io(pr(t, T.line, T.lineEnd)) * .5 + .5 * pr(t, T.line, T.lineEnd); drawLine(q, pr(t, T.line, T.line + .01) * p, ring, 11 + 5 * (t < T.drop ? cl(hb) : 0)); q.globalAlpha = 1; }
  const band = (a, b, amt) => { const p = pr(t, a, b); if (p <= 0 || p >= 1) return; const x = lerp(-900, LW + 900, sm(p)); q.globalCompositeOperation = 'lighter'; const tmp = band.c ||= Object.assign(document.createElement('canvas'), { width: LW, height: LH }), c = tmp.getContext('2d'); c.globalCompositeOperation = 'copy'; const l = c.createLinearGradient(x - 380, 0, x + 380, 300); l.addColorStop(0, 'rgba(255,214,140,0)'); l.addColorStop(.5, `rgba(255,226,165,${amt})`); l.addColorStop(1, 'rgba(255,214,140,0)'); c.fillStyle = l; c.fillRect(0, 0, LW, LH); c.globalCompositeOperation = 'destination-in'; c.drawImage(tube.mask, 0, 0); q.drawImage(tmp, 0, 0); q.globalCompositeOperation = 'source-over'; };
  band(T.sweep, T.sweep + 1.6, 1); band(T.ben[0], T.ben[0] + 1.6, .7); band(T.turnEnd - .7, T.turnEnd + .5, .8); tube.glowTex.needsUpdate = true; }
function render3d(t) { if (t < T.ring || t > T.end + .25) return; const D = T.drop; glowMap(t);
  const lit = t < D ? 0 : out3(pr(t, D - .02, D + .5)), dv = pr(t, T.dive, T.end + .1), dark = 1 - sm(pr(t, T.dive + .1, T.end - .15)); const L = lit * dark;
  scene.environmentIntensity = 1.0 * L; key.intensity = 2.2 * L; sweepL.intensity = 260 * L; tube.mats.forEach(m => { if (m.clearcoat !== undefined) m.envMapIntensity = 1; });
  sweepL.position.set(lerp(-9, 9, sm(pr(t, T.sweep, T.sweep + 1.8))), 3, 7); if (t > T.turn) sweepL.position.set(5 - 8 * pr(t, T.turn, T.turnEnd), 2, 6.5);
  const pull = outE(pr(t, D, D + 1.5)), toL = io(pr(t, T.ben[0] - .55, T.ben[0] + .1)), back = io(pr(t, T.benOut - .1, T.turn + .75)), side = toL * (1 - back);
  const dist0 = 15.6 - 1.1 * sm(pr(t, T.ring, D)), dist1 = 45 - 3.6 * pr(t, D + .4, T.turnEnd); let d = Math.exp(lerp(Math.log(dist0), Math.log(dist1), pull)); d = Math.exp(lerp(Math.log(d), Math.log(3.2), dv * dv * dv));
  const ty = lerp(tube.ringY, .75, pull), diveY = lerp(ty, tube.ringY, sm(cl(dv * 1.8))); cam.position.set(0, diveY, d); cam.lookAt(0, diveY, 0);
  // rotation always travels the same way
  const rot = -.42 * sm(pr(t, D + .05, D + 1.0)) + .36 * sm(pr(t, D + .9, T.ben[0])) + .36 * toL + .1 * pr(t, T.ben[0], T.turn) * (1 - 0) + (Math.PI * 2 - .4) * io2(pr(t, T.turn, T.turnEnd));
  tube.group.rotation.set(.0, rot, .05 * side * -1); const vis = 2 * Math.tan(cam.fov * Math.PI / 360) * d, off = (px) => px / 1920 * vis; const fl = pull * (1 - sm(cl(dv * 2)));
  tube.group.position.set(-off(255) * side, (Math.sin(t * 1.3) * .1 - off(80) * (1 - side)) * fl, 0);
  R.render(scene, cam); if (t < D) { g.globalCompositeOperation = 'lighter'; } g.globalAlpha = 1 - sm(pr(t, T.end - .05, T.end + .2)); 
  if (lit > 0 && dark > 0) { g.save(); g.globalAlpha *= .55 * L; g.filter = 'blur(50px)'; g.fillStyle = '#000'; const u = 1920 / vis; g.beginPath(); g.ellipse(540 + tube.group.position.x * u, 960 + (diveY + 7.6) * u - tube.group.position.y * u + 40, 3.2 * u, .5 * u, 0, 0, 7); g.fill(); g.restore(); }
  g.drawImage(R.domElement, 0, 0, W, HH); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  const dg = t < D ? .95 : lerp(.95, .3, pull) + .6 * dv; bloom(dg); }
const io2 = x => { // slow through the back so the honeycomb reads
  const a = sm(cl(x / .42)), b = sm(cl((x - .5) / .5)); return .47 * a + .06 * x + .47 * b; };
function bloom(k) { const b = bloomC.getContext('2d'); b.globalCompositeOperation = 'copy'; b.filter = 'none'; b.drawImage(R.domElement, 0, 0, 270, 480); b.globalCompositeOperation = 'multiply'; b.drawImage(bloomC, 0, 0); g.save(); g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high'; for (const [r, a] of [[14, .6], [46, .75]]) { g.globalAlpha = k * a; g.filter = `blur(${r}px)`; g.drawImage(bloomC, 0, 0, W, HH); } g.restore(); }

// ---- end card ----
function endcard(t) { if (t < T.end - .1) return; const p = outE(pr(t, T.end - .05, T.end + .9)), s = lerp(1.22, 1, p) ;
  g.save(); g.globalAlpha = .55 * sm(pr(t, T.end, T.end + 1.4)); g.translate(540, 960); g.strokeStyle = '#c08c48'; g.lineWidth = 3; g.beginPath(); g.arc(0, -60, lerp(900, 455, p), 0, 7); g.stroke(); g.restore();
  const line = (txt, y, size) => { g.save(); g.translate(540, 900); g.scale(s, s); g.globalAlpha = cl(pr(t, T.end - .05, T.end + .18)); const b = (1 - p) * 14; if (b > .4) g.filter = `blur(${b.toFixed(1)}px)`; g.font = `${size}px Marcellus`; g.textAlign = 'center'; g.letterSpacing = '8px'; g.fillStyle = goldFill(y, size); g.fillText(txt, 4, y); g.filter = 'none';
    const x = lerp(-900, 900, sm(pr(t, T.end + .5, T.end + 2.1))); if (Math.abs(x) < 890) { const q = g.createLinearGradient(x - 170, 0, x + 170, 60); q.addColorStop(0, 'rgba(255,250,232,0)'); q.addColorStop(.5, 'rgba(255,250,232,.95)'); q.addColorStop(1, 'rgba(255,250,232,0)'); g.fillStyle = q; g.fillText(txt, 4, y); } g.restore(); };
  line('RAAH', -30, 300); line('IS BACK.', 150, 190);
  words('Thank you for waiting.', 540, 1190, 58, t, T.thanks, 99, { f: 'Hanken', w: 500 });
  const c = out3(pr(t, T.cta, T.cta + .5)); if (c > 0) { g.save(); g.globalAlpha = c; const b = (1 - c) * 12; if (b > .4) g.filter = `blur(${b}px)`; g.translate(540, 1335 + (1 - c) * 30); g.fillStyle = goldFill(40, 130); g.beginPath(); g.roundRect(-250, -62, 500, 124, 62); g.fill(); g.fillStyle = '#2a160c'; g.font = '600 52px Hanken'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Pre-register now.', 0, 3); g.restore(); } }

window.renderAt = async t => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.filter = 'none';
  const dk = t < T.drop ? 1 - sm(pr(t, T.readOut, T.dark)) : out3(pr(t, T.drop - .02, T.drop + .5)); bg(t, dk); dust(t, dk * (t < T.drop ? .5 : 1));
  messages(t); counter(t); words('We read', 540, 930, 150, t, T.read, T.readOut - .1); words('every one.', 540, 1090, 150, t, T.read + .2, T.readOut - .1, { gold: 1 });
  render3d(t); words('Same heart.', 540, 500, 128, t, T.heart, T.heartOut, { d: .7 });
  words('Stronger formula.', 540, 330, 112, t, T.l1, T.lOut, { gold: 1 }); words('A tube that goes where you go.', 540, 420, 58, t, T.l2, T.lOut, { f: 'Hanken', w: 500 });
  ['Deep cleans', 'Reduces tan', 'Exfoliates skin', 'Fades marks', 'Evens tone'].forEach((s, i) => { const t0 = T.ben[i], y = 690 + i * 138, on = i === 4 ? 1 : 1 - .5 * sm(pr(t, T.ben[i + 1], T.ben[i + 1] + .25)), all = sm(pr(t, T.ben[4] + .5, T.ben[4] + .8)); words(s, 560, y, 70, t, t0 - .04, T.benOut - .15 + i * .03, { left: 1, gold: 1, d: .22, a: lerp(on, 1, all) });
    const l = outE(pr(t, t0 - .04, t0 + .4)) * (1 - pr(t, T.benOut - .15, T.benOut + .15)); if (l > 0) { g.save(); g.globalAlpha = .45; g.fillStyle = '#e0b066'; g.fillRect(562, y + 34, 420 * l, 2); g.restore(); } });
  endcard(t);
  const f = t >= T.drop ? Math.exp(-7 * (t - T.drop)) : 0; if (f > .01) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55 * f; const q = g.createRadialGradient(540, 960, 0, 540, 960, 1100); q.addColorStop(0, '#ffd890'); q.addColorStop(1, '#5a3213'); g.fillStyle = q; g.fillRect(0, 0, W, HH); g.restore(); }
  if (dk > 0) { g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .09 * dk; const n = Math.floor(t * 30); g.translate(-(n * 97 % 256), -(n * 61 % 256)); g.fillStyle = noise; g.fillRect(0, 0, W + 256, HH + 256); g.restore(); } };
window.TOTAL = T.total;
window.ready = (async () => { await Promise.all(['100px Marcellus', '500 60px Hanken', '600 60px Hanken'].map(f => document.fonts.load(f)));
  R = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); R.setSize(W, HH, false); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.15; R.setClearColor(0, 0);
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(26, W / HH, .1, 200);
  const e = new THREE.Scene(); e.background = new THREE.Color('#1a0f08'); const box = (x, y, z, w, h, c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  box(-9, 3, 4, 3, 16, '#fff0d8', 9); box(10, 2, 1, 2, 16, '#ffc98a', 7); box(0, 12, 4, 12, 4, '#fff2df', 4); box(2, 1, 14, 9, 9, '#ffdcae', .9); box(0, -10, 6, 14, 3, '#b8743c', 1.2);
  scene.environment = new THREE.PMREMGenerator(R).fromScene(e, .02).texture; key = new THREE.DirectionalLight('#ffe9cc', 2); key.position.set(-6, 7, 10); scene.add(key); sweepL = new THREE.PointLight('#ffd79a', 200, 0, 2); scene.add(sweepL);
  tube = await makeTube(); scene.add(tube.group); bloomC = Object.assign(document.createElement('canvas'), { width: 270, height: 480 });
  const nc = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), n = nc.getContext('2d'), d = n.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = rnd(i) * 255; d.data.set([v, v, v, 255], i * 4); } n.putImageData(d, 0, 0); noise = g.createPattern(nc, 'repeat'); })();
window.ready.then(() => { const q = new URLSearchParams(location.search); if (q.has('t')) return renderAt(+q.get('t')); if (q.has('play')) { const s = performance.now(); (function f() { renderAt(((performance.now() - s) / 1000) % T.total); requestAnimationFrame(f); })(); } });
