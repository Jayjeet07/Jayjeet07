import * as THREE from 'three';
// ---------- label artwork (STAND-IN for the real pack artwork) ----------
export const LW = 1536, LH = 3328;
export const RING = { x: 768, y: 1560, r: 185 };
const GOLD = '#d8a656', BROWN = '#2a160c';
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const hexPts = (x, y, r) => [...Array(7)].map((_, i) => [x + r * Math.sin(i * Math.PI / 3), y - r * Math.cos(i * Math.PI / 3)]);

// polylines that leave the ring in both directions
const bez = (p0, p1, p2, p3, n = 80) => [...Array(n + 1)].map((_, i) => { const t = i / n, u = 1 - t;
  return [0, 1].map(k => u*u*u*p0[k] + 3*u*u*t*p1[k] + 3*u*t*t*p2[k] + t*t*t*p3[k]); });
const { x: RX, y: RY, r: RR } = RING;
export const EARTH = [
  bez([RX - RR, RY], [RX - RR, RY + 330], [380, RY + 330], [-20, RY + 560]),
];
const HR = 118, HW = HR * Math.sqrt(3);
const h0 = [RX + RR + HW / 2, RY];            // first hexagon touches the ring
export const HEXES = [h0, [h0[0] + HW / 2, h0[1] + HR * 1.5], [h0[0], h0[1] + HR * 3], [h0[0] + HW / 2, h0[1] + HR * 4.5], [h0[0] + HW, h0[1] + HR * 3]];
function partial(g, pts, p) { if (p <= 0) return; let L = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]); seg.push(d); L += d; }
  let left = L * Math.min(1, p); g.beginPath(); g.moveTo(...pts[0]);
  for (let i = 1; i < pts.length && left > 0; i++) { const k = Math.min(1, left / seg[i-1]);
    g.lineTo(pts[i-1][0] + (pts[i][0]-pts[i-1][0])*k, pts[i-1][1] + (pts[i][1]-pts[i-1][1])*k); left -= seg[i-1]; }
  g.stroke(); }
export function drawLine(g, p, ring = 1, w = 11) {   // p: 0..1 of the stroke, ring: 0..1 alpha
  g.lineWidth = w; g.lineCap = g.lineJoin = 'round';
  g.save(); g.globalAlpha *= ring; g.beginPath(); g.arc(RX, RY, RR, 0, 7); g.stroke(); g.restore();
  EARTH.forEach(e => partial(g, e, p * 1.05));
  HEXES.forEach((h, i) => { const q = (p * (HEXES.length + .6) - i) / 1.6; let pts = hexPts(h[0], h[1], HR).slice(0, 6);
    const s = i === 0 ? 4 : i === 4 ? 4 : i % 2 ? 5 : 0; pts = [...pts.slice(s), ...pts.slice(0, s)]; pts.push(pts[0]); partial(g, pts, q); });
}
function wordmark(g) { g.font = '330px Marcellus'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.letterSpacing = '40px'; g.fillText('RAAH', LW/2 + 20, 1010); g.letterSpacing = '0px'; }
function seal(g) { const x = LW/2 - 330, y = 2660, r = 165; g.lineWidth = 6; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(x, y, r - 52, 0, 7); g.stroke();
  g.font = '600 31px Hanken'; g.textAlign = 'center'; const s = 'OLD SOUL · NEW SCIENCE · '; for (let i = 0; i < s.length; i++) { g.save(); g.translate(x, y); g.rotate(i / s.length * Math.PI * 2 - 1.2); g.fillText(s[i], 0, -r + 38); g.restore(); }
  g.lineWidth = 6; g.beginPath(); hexPts(x, y, 62).forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(x, y + 36); g.bezierCurveTo(x - 44, y + 4, x - 20, y - 30, x, y - 42); g.bezierCurveTo(x + 20, y - 30, x + 44, y + 4, x, y + 36); g.moveTo(x, y + 36); g.lineTo(x, y - 8); g.stroke(); }
function frontGold(g) { g.strokeStyle = g.fillStyle = '#fff'; wordmark(g); drawLine(g, 1); seal(g);
  g.font = '500 62px Hanken'; g.letterSpacing = '16px'; g.textAlign = 'right'; g.fillText('BODY WASH', LW - 270, 2682); g.letterSpacing = '0px'; }
function backGold(g) { g.strokeStyle = g.fillStyle = '#fff'; const r = 122, w = r * Math.sqrt(3);
  for (let j = 0; j < 20; j++) for (let i = -1; i < 9; i++) { const x = i * w + (j % 2) * w / 2, y = 420 + j * r * 1.5; if (y > 3300) continue;
    g.lineWidth = 7; g.beginPath(); hexPts(x, y, r - 9).forEach((p, k) => k ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.stroke(); }
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.roundRect(330, 1330, LW - 660, 560, 60); g.fill(); g.globalCompositeOperation = 'source-over';
  g.lineWidth = 7; g.beginPath(); g.roundRect(330, 1330, LW - 660, 560, 60); g.stroke();
  g.font = '190px Marcellus'; g.textAlign = 'center'; g.letterSpacing = '24px'; g.fillText('RAAH', LW/2 + 12, 1620); g.letterSpacing = '3px'; g.font = '500 56px Hanken'; g.fillText('Same path, better steps.', LW/2, 1760); g.letterSpacing = '0px'; }

async function face(which) {
  const mask = mk(LW, LH), m = mask.getContext('2d'); (which === 'front' ? frontGold : backGold)(m);
  const map = mk(LW, LH), g = map.getContext('2d'); g.fillStyle = BROWN; g.fillRect(0, 0, LW, LH);
  const gold = mk(LW, LH), q = gold.getContext('2d'); q.drawImage(mask, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = GOLD; q.fillRect(0, 0, LW, LH); g.drawImage(gold, 0, 0);
  // G = roughness, B = metalness
  const orm = mk(LW, LH), o = orm.getContext('2d'); o.fillStyle = 'rgb(0,112,0)'; o.fillRect(0, 0, LW, LH);
  q.fillStyle = 'rgb(0,72,255)'; q.fillRect(0, 0, LW, LH); o.drawImage(gold, 0, 0);
  const bump = mk(LW, LH), b = bump.getContext('2d'); b.fillStyle = '#fff'; b.fillRect(0, 0, LW, LH); b.filter = 'blur(2px)';
  q.fillStyle = '#555'; q.fillRect(0, 0, LW, LH); b.drawImage(gold, 0, 0); b.filter = 'none';
  for (let y = 0; y < 200; y += 20) { b.fillStyle = '#777'; b.fillRect(0, y, LW, 9); }        // crimp ridges
  // drop assets/pack-front.png / pack-back.png in to use the real print
  let real = null; if (window.REAL_PACK) { const im = new Image(); im.src = `assets/pack-${which}.png`; try { await im.decode(); real = im; } catch {} }
  if (real) { g.drawImage(real, 0, 0, LW, LH); o.fillStyle = 'rgb(0,100,60)'; o.fillRect(0, 0, LW, LH); b.fillStyle = '#fff'; b.fillRect(0, 200, LW, LH); }
  return { mask, map, orm, bump };
}
const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

// ---------- geometry: oval at the shoulder, flat at the crimp ----------
export const H = 12.4, Y0 = -5.2;
const sm = x => x * x * (3 - 2 * x), cl = x => Math.min(1, Math.max(0, x));
const prof = v => { const k = Math.pow(cl(v / 0.93), 1.25); let a = 2.62 + 0.36 * sm(k), b = 1.75 * Math.sqrt(Math.max(0, 1 - Math.pow(k, 2.1))) + 0.07; const s = cl(v / 0.03); const r = 0.93 + 0.07 * Math.sqrt(1 - (1 - s) * (1 - s)); return [a * r, b * r]; };
const pos = (th, v) => { const [a, b] = prof(v); return new THREE.Vector3(a * Math.cos(th), Y0 + H * v, b * Math.sin(th)); };
function half(back) { const N = 72, M = 150, P = [], Nn = [], U = [], I = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const v = j / M, th = Math.PI * (1 - i / N) + (back ? Math.PI : 0), p = pos(th, v), e = 1e-3;
    const du = pos(th + e, v).sub(pos(th - e, v)), dv = pos(th, Math.min(1, v + e)).sub(pos(th, Math.max(0, v - e))), n = dv.cross(du).normalize(); if (n.x * p.x + n.z * p.z < 0) n.negate();
    P.push(p.x, p.y, p.z); Nn.push(n.x, n.y, n.z); const u = (back ? -1 : 1) * Math.cos(th) / 2 + .5; U.push(u, v); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; I.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; }

export async function makeTube() {
  const group = new THREE.Group(), F = await face('front'), B = await face('back');
  const glow = mk(LW, LH), glowTex = tex(glow, true), mats = [];
  for (const [f, back] of [[F, false], [B, true]]) {
    const orm = tex(f.orm), mat = new THREE.MeshPhysicalMaterial({ map: tex(f.map, true), roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, bumpMap: tex(f.bump), bumpScale: 5, clearcoat: .25, clearcoatRoughness: .35, side: THREE.DoubleSide });
    if (!back) { mat.emissiveMap = glowTex; mat.emissive = new THREE.Color('#fff'); mat.emissiveIntensity = 1; }
    mats.push(mat); group.add(new THREE.Mesh(half(back), mat)); }
  // cap: satin gold, fine vertical ribs
  const cp = [], cn = [], ci = [], S = 360, rows = [[0,.95],[.05,.985],[.12,1],[2.1,1],[2.2,.985],[2.25,.95]];
  rows.forEach(([y, r]) => { for (let i = 0; i <= S; i++) { const th = i / S * Math.PI * 2, rib = 1 + .006 * Math.cos(th * 90); cp.push(2.5 * r * rib * Math.cos(th), Y0 - 2.32 + y, 1.72 * r * rib * Math.sin(th)); } });
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < S; i++) { const a = j * (S + 1) + i, c = a + S + 1; ci.push(a, c, c + 1, a, c + 1, a + 1); }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setIndex(ci); cg.computeVertexNormals();
  const cm = new THREE.MeshPhysicalMaterial({ color: '#c8944a', metalness: 1, roughness: .34, side: THREE.DoubleSide }); group.add(new THREE.Mesh(cg, cm));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 80), new THREE.MeshStandardMaterial({ color: '#170b05', roughness: .7, side: THREE.DoubleSide })); disc.scale.set(2.5, 1.7, 1); disc.rotation.x = Math.PI / 2; disc.position.y = Y0 - .06; group.add(disc);
  mats.push(cm, disc.material);
  return { group, glow, glowTex, mask: F.mask, mats, ringY: Y0 + H * (1 - RY / LH) };
}
