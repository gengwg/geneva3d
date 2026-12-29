import * as THREE from 'three';
import { Builder, ll, G } from './util.js';
import * as T from './tex.js';

export function buildLandmarks(scene, city) {
  const stone = new THREE.MeshStandardMaterial({ color: 0xe4dccb, vertexColors: true, roughness: .8, emissive: 0xffd2a0, emissiveIntensity: 0 }), stone0 = new THREE.MeshStandardMaterial({ color: 0x5a5550, roughness: .8 });
  const L = { stone, solid: city.solid = [], lanterns: [], open: [] }; // open: discs kept free of trees and parked cars
  // floodlit at night in its own colours
  stone.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;'); }; city.night.push([stone, .5]);
  const flat = (b, mat) => city.layer(b, mat);
  const pv = new Builder(), lawn = new Builder(), soil = new Builder(), glow = (color, k = 1, o = {}) => { const m = new THREE.MeshStandardMaterial({ color, emissive: o.e ?? 0xffc875, emissiveIntensity: 0, roughness: .2, metalness: .3, ...o.m }); city.night.push([m, k]); return m; };
  const circle = (x, z, r, n = 48) => { const p = []; for (let i = 0; i < n; i++) p.push(x + Math.cos(i / n * 6.283) * r, z + Math.sin(i / n * 6.283) * r); return p; };
  // local frame at x,z turned by a: u to the right, v to the front
  const frame = (x, z, a) => {
    const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + c * u + s * v, z - s * u + c * v], g = new THREE.Group(); g.position.set(x, G(x, z), z); g.rotation.y = a; scene.add(g);
    const f = { at, a, g, solid: (u, v, r) => city.solid.push([...at(u, v), r]), face: (u, v, U, V) => { const p = at(u, v), q = at(U, V); return [p[0], p[1], Math.atan2(q[0] - p[0], q[1] - p[1])]; } };
    f.mesh = (b, m, cast = true) => { const o = new THREE.Mesh(b.isBufferGeometry ? b : b.build(), m); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
    f.put = (parts, u, v, ry = 0, rad = 0) => { const q = new THREE.Group(); parts.forEach((p, i) => { const m = new THREE.Mesh(p, stone); m.castShadow = m.receiveShadow = true; q.add(m); }); q.position.set(u, 0, v); q.rotation.y = ry; g.add(q); if (rad) f.solid(u, v, rad); return q; };
    f.sign = (text, u, y, v, w, h, o = {}) => { const t = T.label(text, { w: o.vertical ? 1024 : 1024, h: Math.round(1024 * (o.vertical ? w / h : h / w)), ...o }), mt = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0, roughness: .6 }); city.night.push([mt, .6]); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .14), [stone0, stone0, stone0, stone0, mt, o.back === false ? stone0 : mt]); m.position.set(u, y, v); m.rotation.y = o.ry || 0; m.castShadow = true; g.add(m); return m; };
    f.letters = (text, u, y, v, w, h, color = '#d3201a', ry = 0, font = 'Georgia,serif') => { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = color; c.font = `400 230px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 512, 134, 1000); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .25, alphaTest: .4 }), q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(u, y, v); q.rotation.y = ry; g.add(q); return q; };
    f.rect = (u, v, w, d) => [at(u - w / 2, v - d / 2), at(u + w / 2, v - d / 2), at(u + w / 2, v + d / 2), at(u - w / 2, v + d / 2)].flat();
    f.pave = (u, v, w, d, c = 0xe4e1da) => pv.poly(f.rect(u, v, w, d), 0, 2.4, c); f.grass = (u, v, w, d) => lawn.poly(f.rect(u, v, w, d), 0, 9, 0xe6ecd2);
    f.wall = (u0, v0, u1, v1, h, c, cap = 0x4b5052) => { const b = new Builder(), l = Math.hypot(u1 - u0, v1 - v0), a2 = Math.atan2(u1 - u0, v1 - v0); b.box((u0 + u1) / 2, h / 2, (v0 + v1) / 2, .45, h, l, c, a2); b.box((u0 + u1) / 2, h + .16, (v0 + v1) / 2, .95, .32, l + .3, cap, a2); f.mesh(b, stone); for (let q = 1; q < l; q += 3) f.solid(u0 + (u1 - u0) * q / l, v0 + (v1 - v0) * q / l, 1.2); };
    return f;
  };
  const gable = (b, u, v, w, d, y, rise, col) => { for (const k of [1, -1]) b.quad([u + k * (w / 2 + .5), y, v + k * d / 2], [u + k * (w / 2 + .5), y, v - k * d / 2], [u, y + rise, v - k * d / 2], [u, y + rise, v + k * d / 2], undefined, col); }; // ridge along v
  const BRICK = 0xbb8462, BRICK2 = 0xa8714f, WHITE = 0xf3efe4, COPPER = 0x6fae98, GRAN = 0x8d8783, BRONZE = 0x55695f, GOLD = 0xd9ac3a, rad = d => d * Math.PI / 180, GLS = 0x2b3a44;
  const V3 = (...a) => new THREE.Vector3(...a), pole = (b, a, c, r0, r1, col, n = 8) => { const A = V3(...a), C = V3(...c), d = C.clone().sub(A); b.geo(new THREE.CylinderGeometry(r1, r0, d.length(), n), new THREE.Matrix4().compose(A.add(C).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(1, 1, 1)), col); };
  const ball = (b, x, y, z, sx, sy, sz, col) => b.geo(new THREE.SphereGeometry(1, 14, 10), new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z), col);
  const spire = (b, u, y, v, w, h, col, n = 4) => b.geo(new THREE.ConeGeometry(w / (n === 4 ? Math.SQRT2 : 2), h, n), new THREE.Matrix4().makeRotationY(n === 4 ? Math.PI / 4 : 0).setPosition(u, y + h / 2, v), col);
  const helm = (b, u, y, v, r, col) => { b.cyl(u, y + r * .5, v, r, r * 1.05, r, col, 12); ball(b, u, y + r * 1.2, v, r * 1.02, r * .75, r * 1.02, col); b.cyl(u, y + r * 2.4, v, r * .42, r * .42, r * 1.1, col, 10); ball(b, u, y + r * 3.1, v, r * .5, r * .42, r * .5, col); b.cyl(u, y + r * 4, v, r * .1, .03, r * 1.6, col, 8); ball(b, u, y + r * 4.8, v, r * .1, r * .1, r * .1, GOLD); };
  const front = (x, z) => Math.atan2(x, z); // angle that turns a frame's front to this direction
  const merlons = (b, u0, v0, u1, v1, y, th, col, gap = 1.7) => { const l = Math.hypot(u1 - u0, v1 - v0), a = Math.atan2(u1 - u0, v1 - v0), n = Math.max(1, Math.round(l / gap)); for (let i = 0; i < n; i++) { const t = (i + .5) / n; b.box(u0 + (u1 - u0) * t, y + .4, v0 + (v1 - v0) * t, th, .8, gap * .55, col, a); } };
  // a spot r metres from x,z with nothing built in between, as near as possible to direction a
  const clearView = (x, z, r, a, up, stop = 6) => { for (let i = 0; i < 48; i++) { const t = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .13, X = x + Math.sin(t) * r, Z = z + Math.cos(t) * r; let ok = !city.wetAt(X, Z) && !city.nearDeck(X, Z, 1.5); for (let d = 0; ok && d < r - stop; d += 3) if (d < 40 && city.nearDeck(X - Math.sin(t) * d, Z - Math.cos(t) * d, 0) || city.blocked(X - Math.sin(t) * d, Z - Math.cos(t) * d)) ok = false; if (ok) return [X, Z, t + Math.PI, up]; } return [x + Math.sin(a) * r, z + Math.cos(a) * r, a + Math.PI, up]; };
  const person = (b, u, y, v, s, col, ry = 0) => { ball(b, u, y + 1.62 * s, v, .11 * s, .14 * s, .12 * s, col); b.cyl(u, y + 1.15 * s, v, .17 * s, .21 * s, .72 * s, col, 10); b.cyl(u, y + .42 * s, v, .26 * s, .17 * s, .84 * s, col, 10); };

//LM
  // ---------- shared shapes
  const both = stone.clone(); both.side = THREE.DoubleSide; both.onBeforeCompile = stone.onBeforeCompile; city.night.push([both, .5]);
  const hipf = (b, u0, u1, v0, v1, y, h, ins, col, top = col) => { const a = [[u0, y, v1], [u1, y, v1], [u1, y, v0], [u0, y, v0]], t = [[u0 + ins, y + h, v1 - ins], [u1 - ins, y + h, v1 - ins], [u1 - ins, y + h, v0 + ins], [u0 + ins, y + h, v0 + ins]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.quad(a[i], a[j], t[j], t[i], undefined, col); } b.quad(t[0], t[1], t[2], t[3], undefined, top); };
  const arch = (b, u, y, v, w, h, ry = 0, col = GLS, d = .16) => { b.box(u, y + (h - w / 2) / 2, v, w, h - w / 2, d, col, ry); b.geo(new THREE.CylinderGeometry(w / 2, w / 2, d, 8), new THREE.Matrix4().makeRotationY(ry).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).setPosition(u, y + h - w / 2, v), col); };
  const row = (n, a, c, f) => { for (let i = 0; i < n; i++) f(n > 1 ? a + (c - a) * i / (n - 1) : (a + c) / 2, i); };
  const dome = (b, u, y, v, r, h, col, n = 16) => b.geo(new THREE.SphereGeometry(1, n, 8, 0, 6.2832, 0, Math.PI / 2), new THREE.Matrix4().makeScale(r, h, r).setPosition(u, y, v), col);
  const bank = (x, z, dx, dz, tx, tz, up, on = 5) => { const l = Math.hypot(dx, dz); let d = 0; while (d < 600 && !city.wetAt(x + dx / l * d, z + dz / l * d)) d += 2; while (d < 900 && city.wetAt(x + dx / l * d, z + dz / l * d)) d += 2; d += on; const X = x + dx / l * d, Z = z + dz / l * d; return [X, Z, Math.atan2(tx - X, tz - Z), up]; };
  const horse = (b, y, s, col, u = 0, v = 0) => { ball(b, u, y + 1.6 * s, v, .42 * s, .5 * s, s, col); for (const p of [-1, 1]) for (const q of [-1, 1]) b.cyl(u + p * .24 * s, y + .7 * s, v + q * .62 * s, .09 * s, .13 * s, 1.4 * s, col, 4); pole(b, [u, y + 1.8 * s, v + .75 * s], [u, y + 2.7 * s, v + 1.25 * s], .3 * s, .17 * s, col, 4); pole(b, [u, y + 2.7 * s, v + 1.2 * s], [u, y + 2.4 * s, v + 1.75 * s], .17 * s, .1 * s, col, 4); person(b, u, y + 1.55 * s, v, .95 * s, col); };
  const translated = (b, q, u, v) => { for (let i = 0; i < q.p.length; i += 3) { q.p[i] += u; q.p[i + 2] += v; } for (let i = 0; i < q.i.length; i += 3) b.tri(q.p.slice(q.i[i] * 3, q.i[i] * 3 + 3), q.p.slice(q.i[i + 1] * 3, q.i[i + 1] * 3 + 3), q.p.slice(q.i[i + 2] * 3, q.i[i + 2] * 3 + 3), GLS); };
  const portico = (b, f, w, n, y0, h, v, col) => { for (let i = 0; i < 5; i++) b.box(0, y0 * (5 - i) / 10, v + 2 + i * .75, w + 3, y0 * (5 - i) / 5, .8, 0xc9c1b1); row(n, -w / 2 + 1, w / 2 - 1, u => { b.cyl(u, y0 + h / 2, v, .55, .43, h, col, 10); b.box(u, y0 + h - .2, v, 1.25, .5, 1.25, col); f.solid(u, v, .65); }); b.box(0, y0 + h + .6, v - 1.8, w + 1, 1.3, 7, col); b.tri([-w / 2 - .5, y0 + h + 1.3, v + 1.8], [w / 2 + .5, y0 + h + 1.3, v + 1.8], [0, y0 + h + 4.3, v + 1.8], col); for (const k of [-1, 1]) b.quad([k * (w / 2 + .6), y0 + h + 1.3, v + (k > 0 ? -4 : 1.9)], [k * (w / 2 + .6), y0 + h + 1.3, v + (k > 0 ? 1.9 : -4)], [0, y0 + h + 4.3, v + (k > 0 ? -4 : 1.9)], [0, y0 + h + 4.3, v + (k > 0 ? 1.9 : -4)], undefined, 0x626f6c); };
  const windows = (b, w, d, h, step = 4.5) => { for (let y = 3; y < h - 1.5; y += 6.5) { for (let u = -w / 2 + 2.2; u < w / 2 - 1; u += step) for (const k of [-1, 1]) b.box(u, y, k * (d / 2 + .04), 1.45, 2.25, .15, GLS); for (let v = -d / 2 + 2.2; v < d / 2 - 1; v += step) for (const k of [-1, 1]) b.box(k * (w / 2 + .04), y, v, .15, 2.25, 1.45, GLS); } };
  const flag = (b, u, v, h, geneva = false) => { b.cyl(u, h / 2, v, .07, .035, h, 0xe3e2d7, 6); if (geneva) { b.box(u + .8, h - .6, v, 1.6, 1.1, .05, 0xe4c431); b.box(u + 1.9, h - .6, v, .6, 1.1, .055, 0xc73c35); } else { b.box(u + .9, h - .6, v, 1.8, 1.1, .05, 0xd33838); b.box(u + .9, h - .6, v + .03, 1.05, .25, .055, WHITE); b.box(u + .9, h - .6, v + .035, .25, .75, .055, WHITE); } };
  const PLACE = { lake: [1500, 0], phare: [10, 3.14], bains: [180, 3.93], cathedral: [75, 4.71], grandtheatre: [70, 5.45], tavel: [30, 0], justice: [75, 3.14], mah: [95, 3.93], victoria: [75, 4.71], ariana: [85, 4.71], un: [850, 0], cornavin: [350, 0], oldtown: [70, .35], carouge: [500, 0], gervais: [55, 1.57] };
  const placeView = key => { const [d, a] = PLACE[key], [x, z] = L[key], dist = d * .75 + 25, X = x + Math.sin(a) * dist, Z = z + Math.cos(a) * dist; return [X, Z, Math.atan2(x - X, z - Z), -.25, G(x, z) + Math.max(25, Math.min(80, d * .75))]; };

  { // Jet d'eau: 140 m, with the small Eaux-Vives light on the same jetty
    const [x, z] = L.jet = [977.7, -331.5], f = frame(x, z, 0), b = new Builder(); f.g.position.y = 0;
    b.cyl(0, .5, 0, 5, 4.5, 1, 0xa7aaa5, 16); b.cyl(0, 1.6, 0, 1.5, 1, 2.2, 0x7d8887, 10);
    b.cyl(0, 68, 0, 1.5, 3.8, 132, 0xe4f7fa, 12); ball(b, .4, 136, 0, 4, 4.5, 3.8, 0xeafafd); b.cyl(-.5, 137, .2, 2.4, 1.2, 6, 0xf1ffff, 10);
    f.mesh(b, glow(0xf1ffff, .15, { m: { transparent: true, opacity: .8, roughness: .3, depthWrite: false } }), false);
    const q = new Builder(), A = [922, -228], B = [977.7, -331.5], dx = B[0] - A[0], dz = B[1] - A[1], len = Math.hypot(dx, dz), a = Math.atan2(dx, dz); q.box((A[0] + B[0]) / 2 - x, .5, (A[1] + B[1]) / 2 - z, 5, 1, len, 0xada99a, a); f.mesh(q, stone);
    L.jetView = [1112, -157, -2.485, .18]; L.open.push([x, z, 16]);
    const [px, pz] = L.phare = [985.4, -401.6], h = frame(px, pz, 0), p = new Builder(); h.g.position.y = 0;
    p.cyl(0, .2, 0, 4, 4, .7, 0xada99a, 12); p.cyl(0, 1.8, 0, .78, .65, 3, 0xecebdd, 8); p.cyl(0, 3.45, 0, .88, .88, .3, WHITE, 8); p.cyl(0, 3.8, 0, .45, .45, .6, 0xb74737, 8); dome(p, 0, 4.1, 0, .8, .6, 0x63816f, 8); h.mesh(p, stone); L.phareView = [987, -382, -3.054, .18]; L.open.push([px, pz, 5]);
  }
  L.lake = [639.5, -344.9]; L.lakeView = [603, -480, .262, .15]; L.open.push([639.5, -344.9, 30]);

  { // Saint-Pierre: Gothic east end and spire, classical portico facing west
    const f = frame(416.8, 366, Math.PI / 2), b = new Builder(), S = 0xc5bea8, T = 0x536d66;
    b.box(0, 11, -3, 24, 22, 50, S); b.box(0, 9, -29, 17, 18, 9, S); gable(b, 0, -3, 24, 51, 22, 9, T);
    for (const k of [-1, 1]) { b.box(k * 13, 8, -3, 3, 16, 48, S); row(6, -22, 16, v => { arch(b, k * 12.05, 7, v, 2.6, 10, Math.PI / 2); b.box(k * 13.2, 8, v + 2.7, 2, 16, 1.2, S); }); }
    b.box(0, 12, 24, 25, 24, 5, S); portico(b, f, 22, 6, 2.4, 13.5, 29, 0xd5ccb6); for (const u of [-6, 0, 6]) arch(b, u, 1, 26.6, 3.3, 8, 0, 0x514b40);
    for (const [u, h] of [[-10, 59], [10, 64]]) { b.box(u, h / 2, -20, 9, h, 10, S); for (const y of [18, 32, 43, h - 1]) b.box(u, y, -20, 10, .8, 11, 0xd1c9b5); for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2; for (const t of [-2, 2]) arch(b, u + Math.sin(a) * 5.05 + Math.cos(a) * t, h - 12, -20 + Math.cos(a) * 5.05 - Math.sin(a) * t, 1.7, 8, a); } hipf(b, u - 5, u + 5, -25, -15, h, 4, 3.8, T); f.solid(u, -20, 6); }
    b.cyl(0, 32, -18, 5.8, 5.4, 20, S, 8); for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4; arch(b, Math.sin(a) * 5.45, 30, -18 + Math.cos(a) * 5.45, 1.8, 7.5, a); } spire(b, 0, 42, -18, 10, 29, T, 8); b.cyl(0, 70.4, -18, .13, .04, 1.2, GOLD, 5);
    f.mesh(b, both); for (const v of [-24, -8, 8]) f.solid(0, v, 10); L.cathedral = [416.8, 366]; L.cathedralView = [445, 387, -2.21, .22]; L.open.push([...f.at(0, 43), 22]);
  }
  { // Bourg-de-Four: the mapped houses enclose the small fountain
    const f = frame(457.6, 456.1, 0), b = new Builder(); b.cyl(0, .3, 0, 2.5, 2.5, .6, 0xb9b09d, 12); b.cyl(0, .61, 0, 2.1, 2.1, .06, 0x83b9c1, 12); b.cyl(0, 1.8, 0, .32, .18, 2.6, 0x536c60, 8); b.cyl(0, 3.1, 0, .25, .65, .35, 0x536c60, 10); f.mesh(b, stone); f.solid(0, 0, 2.5); L.oldtown = [457.6, 456.1]; L.oldtownView = clearView(457.6, 456.1, 33, .35, .03, 8); L.open.push([457.6, 456.1, 10]);
  }
  { // Maison Tavel, decorated south front and its little corner turret
    const f = frame(296.6, 322.6, 0), b = new Builder(), S = 0xaaa69b; b.box(0, 7.5, 0, 20, 15, 15, S); gable(b, 0, 0, 20, 16, 15, 7, 0x68554b); for (const y of [4.3, 9.3]) row(4, -7.2, 7.2, u => { arch(b, u, y, 7.56, 1.7, 3.1); ball(b, u, y + 3.8, 7.7, .34, .42, .2, 0xc5c0b2); }); arch(b, 0, 0, 7.6, 2.4, 4.2, 0, 0x51493d); b.cyl(9.2, 9, 5.8, 2.3, 2.1, 17, S, 8); spire(b, 9.2, 17.5, 5.8, 4.7, 5.5, 0x68554b, 8); for (const y of [7, 12]) arch(b, 9.2, y, 7.93, 1.1, 2.2); for (let i = 0; i < 6; i++) b.box(-11, .4 * (i + 1) / 2, -3 + i * .65, 2.4, .4 * (i + 1), .7, 0x9b978c); f.mesh(b, both); f.solid(0, 0, 12); L.tavel = [296.6, 322.6]; L.tavelView = [337, 323, -1.58, .2]; L.open.push([296.6, 340, 9]);
  }
  { // The 100 m Reformation Wall faces north into the Parc des Bastions
    const f = frame(181.8, 458.4, Math.PI), b = new Builder(), S = 0xb8b7ac; b.box(0, 4.5, -2, 100, 9, 3, S); b.box(0, 9.1, -2, 101, .4, 3.5, 0xd0cbbb); b.box(0, 1.4, .5, 34, 2.8, 4, 0xa7a79c);
    for (const [u, s] of [[-43, 1.75], [-36, 1.75], [-28, 1.75], [-10.5, 2.9], [-3.5, 2.9], [3.5, 2.9], [10.5, 2.9], [28, 1.75], [36, 1.75], [43, 1.75]]) { const y = s > 2 ? 2.8 : .7; b.box(u, y / 2, .55, 4.2, y, 2.3, S); person(b, u, y, 1.15, s, 0xd0cdbf); pole(b, [u + .25 * s, y + 1.2 * s, 1.3], [u + .65 * s, y + .8 * s, 1.4], .16 * s, .1 * s, 0xd0cdbf, 4); }
    for (const u of [-20, 20]) { b.box(u, 5.8, -.43, 7, 5, .3, 0xa8aaa1); b.box(u, 7.6, -.2, 5, .35, .3, 0xd4d0c3); } f.letters('POST TENEBRAS LUX', 0, 8.1, -.47, 28, 1.35, '#6b6d63'); f.mesh(b, stone); for (let u = -48; u <= 48; u += 8) f.solid(u, -1, 2); L.reformation = [181.8, 458.4]; L.reformationView = [...f.face(10, 48, 0, 0), .16]; L.open.push([...f.at(0, 28), 30]);
  }
  { // Grand Théâtre: northeast portico, cream masonry and mansard roofs
    const f = frame(-30.8, 300.4, front(.78, -.63)), b = new Builder(), S = 0xd7c9ac; b.box(0, 12, -10, 41, 24, 48, S); b.box(0, 15, -38, 32, 30, 14, S); hipf(b, -21, 21, -34, 13, 24, 10, 6, 0x515d60); hipf(b, -17, 17, -46, -31, 30, 8, 5, 0x515d60); portico(b, f, 30, 8, 2.4, 14, 17, 0xe0d3b9); for (const u of [-11, -5.5, 0, 5.5, 11]) { arch(b, u, 1.5, 14.1, 3, 8); arch(b, u, 13, 14.1, 2.3, 6); } for (const k of [-1, 1]) { row(6, -28, 5, v => { b.box(k * 20.6, 10, v, .2, 4, 2.1, 0x97695b); b.box(k * 20.7, 18, v, .2, 4.6, 2, GLS); }); person(b, k * 15, 28.5, 14, 1.5, 0xdacfba); } f.mesh(b, both); f.solid(0, -12, 27); L.grandtheatre = [-30.8, 300.4]; L.grandtheatreView = [...f.face(10, 72, 0, 4), .18]; L.open.push([...f.at(0, 32), 18]);
  }
  { // Dufour on Place de Neuve
    const f = frame(21.6, 383.8, .2), b = new Builder(); b.box(0, .5, 0, 7, 1, 10, 0xbdb3a0); b.box(0, 2, 0, 4.5, 3, 6.5, 0xbdb3a0); horse(b, 3.5, 1.65, 0x465c4b); f.mesh(b, stone); f.solid(0, 0, 4.2); L.placeneuve = [21.6, 383.8]; L.placeneuveView = [...f.face(28, 36, 0, 0), .04]; L.open.push([21.6, 383.8, 12]);
  }
  { // Flower Clock: a shallow planted dial, not a claim about one year's planting
    const f = frame(598.6, 23.4, 0), b = new Builder(); b.cyl(0, .35, 0, 2.5, 2.5, .5, 0x50723c, 16); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; b.cyl(Math.sin(a) * 1.95, .65, Math.cos(a) * 1.95, .25, .25, .13, [0xd8b63e, 0xbb5348, 0x82668e][i % 3], 6); } pole(b, [0, .75, 0], [-1.2, .8, .7], .09, .07, 0x30392f, 4); pole(b, [0, .8, 0], [.5, .84, -1.55], .06, .04, 0x30392f, 4); pole(b, [0, .87, 0], [1.4, .9, 2.05], .035, .025, 0xc84a3f, 4); f.mesh(b, stone); f.solid(0, 0, 2.6); L.flowerclock = [598.6, 23.4]; L.flowerclockView = [...f.face(11, 12, 0, 0), -.24]; L.open.push([598.6, 23.4, 7]);
    const g = frame(655, -8, 0), q = new Builder(); q.cyl(0, .35, 0, 4.5, 4.5, .6, 0xb6ad99, 16); q.cyl(0, .67, 0, 4.1, 4.1, .05, 0x8ab5ba, 16); q.cyl(0, 2.3, 0, .5, .25, 3.2, 0x36594b, 10); q.cyl(0, 4.1, 0, .5, 2.3, .5, 0x36594b, 14); q.cyl(0, 5.2, 0, .3, .2, 2, 0x36594b, 8); ball(q, 0, 6.4, 0, .3, .45, .3, 0x36594b); g.mesh(q, stone); g.solid(0, 0, 4.5);
  }
  { // Mont-Blanc bridge: map deck, with light standards and alternating flags
    const A = [490.2, -66.9], B = [366, -255.2], f = frame((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, front(B[0] - A[0], B[1] - A[1])), b = new Builder(), len = Math.hypot(B[0] - A[0], B[1] - A[1]); f.g.position.y = 0;
    for (const k of [-1, 1]) { b.box(k * 14, 9.65, 0, .16, .16, len, 0xcbd2cb); for (let v = -len / 2 + 5, i = 0; v < len / 2 - 3; v += 20, i++) { b.cyl(k * 14, 11.1, v, .12, .07, 4.5, 0x536660, 5); b.cyl(k * 14, 13.5, v, .3, .3, .7, 0xffedcf, 5); if (i % 2 === 0) flag(b, k * 13.7, v + 5, 16.5, i % 4 === 0); } } f.mesh(b, stone); L.pontmontblanc = [423.7, -166.9]; L.pontmontblancView = [333, -194, 1.276, .2]; L.open.push([423.7, -166.9, 20]);
  }
  { // Bains des Pâquis: low flat decks and glazed changing pavilions
    const f = frame(846.7, -663.1, -.35), b = new Builder(); f.g.position.y = 0; b.box(0, .55, 0, 82, 1.1, 37, 0xd6d0bb); b.box(-5, .55, -28, 65, 1.1, 21, 0xd6d0bb); b.box(-31, .55, 35, 8, 1.1, 58, 0xd6d0bb);
    for (const [u, v, w, d] of [[-17, 2, 27, 13], [16, 1, 23, 12], [-7, -27, 31, 9]]) { b.box(u, 3.1, v, w, 5, d, 0xb9d2d1); b.box(u, 5.8, v, w + 1, .5, d + 1, 0xe4e1d4); row(Math.floor(w / 3), u - w / 2 + 1.5, u + w / 2 - 1.5, x => b.box(x, 3.2, v + d / 2 + .04, .15, 4.5, .15, WHITE)); }
    for (let u = -38; u < 41; u += 4) { b.box(u, 1.65, 18, .09, 1.5, .09, WHITE); b.box(u, 1.65, -18, .09, 1.5, .09, WHITE); } b.box(0, 2.25, 18, 80, .09, .09, WHITE); b.box(0, 2.25, -18, 80, .09, .09, WHITE); f.mesh(b, stone); L.bains = [846.7, -663.1]; L.bainsView = bank(780, -590, .8, -.6, 846.7, -663.1, .12, 5); L.open.push([846.7, -663.1, 25]);
  }
  { // Palais des Nations: stepped historic wings around the Assembly hall
    const f = frame(-203.4, -2477.5, 0), b = new Builder(), S = 0xd7d4c6, R = 0xaaa99e;
    for (const [u, v, w, d, h] of [[0, 0, 150, 28, 23], [-80, -39, 24, 83, 21], [80, -39, 25, 83, 25], [-34, 37, 69, 31, 25], [44, 36, 47, 33, 20]]) { b.box(u, h / 2, v, w, h, d, S); b.box(u, h + .3, v, w + .6, .6, d + .6, R); for (let y = 3; y < h - 1.5; y += 6.2) { for (let x = -w / 2 + 2; x < w / 2 - 1; x += 6.8) for (const k of [-1, 1]) b.box(u + x, y, v + k * (d / 2 + .04), 1.5, 2.3, .15, GLS); for (let z = -d / 2 + 2; z < d / 2 - 1; z += 6.8) for (const k of [-1, 1]) b.box(u + k * (w / 2 + .04), y, v + z, .15, 2.3, 1.5, GLS); } }
    b.cyl(-32, 25, 38, 21, 21, 4, S, 24); dome(b, -32, 27, 38, 21, 8, 0x83938d, 24); b.cyl(-32, 35.7, 38, 2, 1.5, 1.4, S, 12);
    for (const u of [-11, -5.5, 0, 5.5, 11]) { b.cyl(u, 10, 16, .65, .55, 18, 0xe1ded1, 10); arch(b, u, 2, 14.1, 3.3, 9); } f.mesh(b, stone); f.solid(0, -25, 60); L.un = [-203.4, -2477.5]; L.unView = [...f.face(152, 167, 0, 0), .13]; L.open.push([-203.4, -2380, 30]);
    const g = frame(-263, -2240, -.32), q = new Builder(); for (const k of [-1, 1]) for (let i = 0; i < 7; i++) flag(q, k * 7, i * 18, 10, i % 3 === 0); g.mesh(q, stone);
  }
  { // Broken Chair: three full legs and a splintered front-left stump
    const f = frame(-335.1, -2047, front(-.7, .7)), b = new Builder(), W = 0x9a6b3e, D = 0x654526; for (const [u, v] of [[-2.25, -2.25], [2.25, -2.25], [2.25, 2.25]]) pole(b, [u * 1.12, 0, v * 1.12], [u, 6, v], .36, .3, W, 4); pole(b, [-2.5, 0, 2.5], [-2.25, 2.25, 2.25], .34, .3, W, 4); b.tri([-2.7, 2.15, 2.7], [-1.9, 2.1, 1.9], [-2.35, 3.1, 2.3], D); b.box(0, 6, 0, 5.5, .55, 5.5, W); for (let u = -2.2; u < 2.5; u += .9) b.box(u, 6.31, 0, .08, .035, 5.3, D);
    for (const u of [-2.3, 2.3]) pole(b, [u, 5.9, -2.3], [u, 12, -2.6], .3, .27, W, 4); for (const y of [8, 10.7, 11.8]) b.box(0, y, -2.5, 4.9, y === 11.8 ? .7 : .4, .38, W); pole(b, [-2.2, 3.6, -2.2], [2.2, 3.6, -2.2], .15, .15, D, 4); f.mesh(b, stone); f.solid(0, 0, 3.2); L.chair = [-335.1, -2047]; L.chairView = [...f.face(14, 23, 0, 0), .2]; L.open.push([-335.1, -2047, 10]);
  }
  { // Cornavin: the street façade, with platform canopies behind
    const f = frame(-35.5, -655.8, front(.535, .845)), b = new Builder(), S = 0xc8bba2; b.box(0, 11, 0, 170, 22, 25, S); b.box(0, 22.4, 0, 172, .8, 27, 0xa5aaa3); row(15, -76, 76, u => { arch(b, u, 2, 12.55, 4.4, 9.5); arch(b, u, 14, 12.55, 2.2, 4.4); b.box(u + 3.5, 11.5, 12.8, .8, 20, .8, 0xd6cbb6); }); b.box(0, 14, 2, 26, 28, 26, S); b.tri([-14, 28, 15.2], [14, 28, 15.2], [0, 34, 15.2], 0xd6cbb6);
    b.geo(new THREE.CylinderGeometry(2.5, 2.5, .25, 20), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 23.5, 15.15), 0xf0eadb); pole(b, [0, 23.5, 15.35], [0, 25.2, 15.35], .1, .07, 0x303b3c, 5); pole(b, [0, 23.5, 15.35], [1.2, 22.9, 15.35], .1, .07, 0x303b3c, 5);
    for (const u of [-56, -18, 20, 58]) { b.box(u, 7, -64, 13, .6, 88, 0x849393); for (let v = -28; v > -106; v -= 15) for (const k of [-1, 1]) b.cyl(u + k * 5.3, 3.5, v, .18, .14, 7, 0x788783, 6); }
    f.mesh(b, stone); f.solid(0, 0, 28); L.cornavin = [-57.8, -647.5]; L.cornavinView = [-38, -613, -2.62, .2]; L.open.push([...f.at(0, 35), 28]);
  }
  { // Pradier's Rousseau on the mapped island
    const f = frame(349, -171.3, 1.2), b = new Builder(); b.box(0, .4, 0, 4.5, .8, 4.5, 0xb7ae9c); b.box(0, 1.8, 0, 2.6, 2.8, 2.6, 0xb7ae9c); person(b, 0, 3.2, 0, 2.1, 0x476454); pole(b, [.4, 5.7, 0], [.8, 4.3, .2], .18, .12, 0x476454); f.mesh(b, stone); f.solid(0, 0, 2.4); L.rousseau = [349, -171.3]; L.rousseauView = [369, -171, -1.571, .18]; L.open.push([349, -171.3, 9]);
  }
  { // Palais de justice: old hospital wings around two courts
    const f = frame(486.9, 416.1, 0), b = new Builder(), S = 0xb6ae9d; for (const [u, v, w, d] of [[0, -21, 60, 11], [0, 21, 60, 11], [-25, 0, 10, 33], [25, 0, 10, 33]]) { b.box(u, 8, v, w, 16, d, S); hipf(b, u - w / 2, u + w / 2, v - d / 2, v + d / 2, 16, 5, 2.8, 0x706357); const q = new Builder(); windows(q, w, d, 16, 6.5); translated(b, q, u, v); }
    b.box(0, 10, -27, 13, 20, 4, 0xc4bbaa); arch(b, 0, 1, -29.05, 3.5, 6); b.box(0, 22, -21, 5, 12, 5, S); spire(b, 0, 28, -21, 5, 7, 0x706357, 4); f.mesh(b, both); for (const u of [-25, 25]) f.solid(u, 0, 16); L.justice = [486.9, 416.1]; L.justiceView = [447, 386, .924, .2]; L.open.push([486.9, 381, 15]);
  }
  L.carouge = [-183.4, 2256.1]; L.carougeView = [-154, 2264, -1.83, .2]; L.open.push([-183.4, 2256.1, 30]);
  { // Victoria Hall: red central loggia between stone pavilions, entrance east
    const f = frame(-161.8, 333.8, Math.PI / 2), b = new Builder(), S = 0xd2c5aa; b.box(0, 13, -4, 40, 26, 38, S); hipf(b, -20, 20, -24, 16, 26, 8, 4, 0x555f60); for (const u of [-18, 18]) { b.box(u, 15, 12, 9, 30, 10, S); hipf(b, u - 5, u + 5, 6, 18, 30, 5, 3, 0x555f60); arch(b, u, 3, 17.05, 3.6, 9); arch(b, u, 17, 17.05, 2.5, 6); }
    b.box(0, 11, 16, 25, 22, 3, 0xa05246); for (const u of [-8, 0, 8]) { arch(b, u, 1.5, 17.6, 4.7, 10, 0, 0xd2c5aa, .3); arch(b, u, 2, 17.85, 3.4, 8.8, 0, 0x3f4140, .2); arch(b, u, 14, 17.6, 2.8, 6); } b.box(0, 24, 16, 28, 1.4, 5, S); b.tri([-14, 24.7, 18.4], [14, 24.7, 18.4], [0, 30, 18.4], S); person(b, 0, 27, 18.1, 1.8, 0xd6c9b1); pole(b, [1, 28.5, 18.1], [1.2, 31.3, 18.1], .13, .1, 0xbda270, 5); f.mesh(b, both); f.solid(0, -3, 23); L.victoria = [-161.8, 333.8]; L.victoriaView = [...f.face(24, 57, 0, 0), .18]; L.open.push([...f.at(0, 29), 14]);
  }
  { // Musée d'art et d'histoire: 60 m square around a courtyard
    const f = frame(644.9, 567.4, front(-.6, -.8)), b = new Builder(), S = 0xd7cbb2; for (const [u, v, w, d] of [[0, -24, 60, 12], [0, 24, 60, 12], [-24, 0, 12, 36], [24, 0, 12, 36]]) { b.box(u, 11, v, w, 22, d, S); b.box(u, 22.3, v, w + .6, .6, d + .6, 0x6c7777); const q = new Builder(); windows(q, w, d, 22, 6.5); translated(b, q, u, v); }
    portico(b, f, 22, 6, 1.6, 12, 32, 0xdfd3bd); for (const u of [-21, -10, 0, 10, 21]) for (const v of [-24, 24]) { b.box(u, 24, v, 4, 3.4, 4, S); hipf(b, u - 2.3, u + 2.3, v - 2.3, v + 2.3, 25.7, 2.2, 1.5, 0x6c7777); } f.mesh(b, both); for (const u of [-24, 24]) f.solid(u, 0, 18); L.mah = [644.9, 567.4]; L.mahView = [...f.face(-32, 72, 0, 0), .2]; L.open.push([...f.at(0, 41), 18]);
  }
  { // Saint-Gervais: buttressed Gothic body and northwest bell tower
    const f = frame(-171, -228.1, -.25), b = new Builder(), S = 0xb8ad96; b.box(0, 8, 0, 20, 16, 39, S); gable(b, 0, 0, 21, 41, 16, 9, 0x525f5e); for (const k of [-1, 1]) row(5, -14, 14, v => { arch(b, k * 10.06, 5, v, 2, 7, Math.PI / 2); b.box(k * 11, 6.5, v + 2, 2, 13, 1.3, S); }); b.box(0, 15, -18, 10, 30, 10, S); for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2; arch(b, Math.sin(a) * 5.05, 20, -18 + Math.cos(a) * 5.05, 2.3, 6, a); } b.box(0, 30.4, -18, 11, .8, 11, 0xc9bca3); spire(b, 0, 30.8, -18, 10, 5, 0x525f5e); arch(b, 0, 1, 19.55, 3, 6); f.mesh(b, both); f.solid(0, 0, 13); L.gervais = [-171, -228.1]; L.gervaisView = [...f.face(30, 42, 0, 0), .2]; L.open.push([-171, -198, 12]);
  }
  { // Ariana: symmetrical wings, colonnade and elliptical central dome
    const f = frame(-329, -2340.7, Math.PI / 2), b = new Builder(), S = 0xdec7af; for (const u of [-20, 20]) { b.box(u, 9, 0, 22, 18, 31, S); hipf(b, u - 11.5, u + 11.5, -16, 16, 18, 6, 3.5, 0x626d6c); for (const k of [-1, 1]) for (const y of [3, 10.5]) row(3, u - 7, u + 7, x => arch(b, x, y, k * 15.55, 2.2, 5.1, k < 0 ? 0 : Math.PI)); }
    b.cyl(0, 11, 0, 12, 12, 22, S, 20); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; b.cyl(Math.sin(a) * 12.2, 9, Math.cos(a) * 12.2, .55, .45, 17, 0xe8d4ba, 8); } b.cyl(0, 19, 0, 13, 13, 1, 0xe6d1b7, 20); b.geo(new THREE.SphereGeometry(1, 20, 8, 0, 6.2832, 0, Math.PI / 2), new THREE.Matrix4().makeScale(13, 8, 10).setPosition(0, 19.5, 0), 0x839086); b.cyl(0, 28.5, 0, 1.7, 1.5, 2, S, 10); dome(b, 0, 29.5, 0, 1.8, 1.3, 0x839086, 10);
    for (const u of [-9, 9]) { b.box(u, .7, 20, 4.5, 1.4, 7, 0xcdbba3); ball(b, u, 1.9, 20, 1.1, .85, 2.2, 0xcdbba3); ball(b, u, 2.8, 21.5, .85, 1, .8, 0xd7c3a7); for (const k of [-.65, .65]) b.box(u + k, 1.25, 22, .55, 1.1, 1.8, 0xcdbba3); } f.mesh(b, both); f.solid(0, 0, 25); L.ariana = [-329, -2340.7]; L.arianaView = [...f.face(-35, 64, 0, 0), .18]; L.open.push([...f.at(0, 29), 18]);
  }
  L.start = [423.7, -166.9]; L.startY = 9; L.startTo = [977.7, -331.5];
  L.grandtheatreView = [4, 300, -1.559, .2];
  L.unView = [-203.4, -2260, 0, -.17, 135];
  L.arianaView = [-255, -2340.7, Math.PI / 2, -.08, 84];
  L.victoriaView = [-122, 329, -1.45, .2];
  L.gervaisView = [-131, -233, -1.45, .2];
  flat(pv, new THREE.MeshStandardMaterial({ map: city.tPave, roughness: .95 })); flat(lawn, new THREE.MeshStandardMaterial({ map: T.field('grass'), roughness: 1 })); flat(soil, new THREE.MeshStandardMaterial({ map: T.field('earth'), roughness: 1 }));
  return L;
}
