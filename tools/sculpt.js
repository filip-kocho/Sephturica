/* Turns the soft-shape figures of tools/figures.js into meshes and bakes them into js/models3d.js.
   node tools/sculpt.js            bake everything (uses several processes) */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), os = require('os'), { spawn } = require('child_process');
const H = require('./figures.js');
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);

const RES = n => (/^hero/.test(n) ? 84 : /^m\d/.test(n) ? 78 : /^army/.test(n) ? 62 : /^t_/.test(n) ? 46 : /castle/.test(n) ? 104 : /^nexus/.test(n) ? 52 : /peak|volcano/.test(n) ? 24 : 17);
function bake(name) {
  const all = H[name]().flat(Infinity), stand = all.find(p => p.base), parts = all.filter(p => p.d);
  const mix = (d, e, p) => (p.cut ? cl(.5 - .5 * (d + e) / p.k, 0, 1) : cl(.5 + .5 * (d - e) / p.k, 0, 1));
  const join = (d, e, h, p) => (p.cut ? d * (1 - h) - e * h + p.k * h * (1 - h) : d * (1 - h) + e * h - p.k * h * (1 - h));
  const sdf = (x, y, z) => { let d = 9; for (const p of parts) { const e = p.d(x, y, z); d = join(d, e, mix(d, e, p), p); } return d; };
  const paint = (x, y, z) => {
    let d = 9; const c = [0, 0, 0, 0, 0, 0];
    for (const p of parts) { const e = p.d(x, y, z), h = mix(d, e, p); d = join(d, e, h, p); const s = cl((h - .5) * 2.2 + .5, 0, 1); for (let i = 0; i < 6; i++) c[i] += (p.m[i] - c[i]) * s; }
    return c;
  };
  // bounds, found on a coarse grid
  const lo = [9, 9, 9], hi = [-9, -9, -9], st = .05;
  for (let x = -1.1; x < 1.1; x += st) for (let y = 0; y < 1.8; y += st) for (let z = -1.1; z < 1.1; z += st) if (sdf(x, y, z) < st) [x, y, z].forEach((v, i) => { lo[i] = Math.min(lo[i], v - st); hi[i] = Math.max(hi[i], v + st); });
  lo[1] = Math.max(lo[1], -.03);
  const h = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / RES(name), N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 2);
  const sy = N[0], sz = N[0] * N[1], F = new Float32Array(N[0] * N[1] * N[2]), full = (x, y, z) => Math.max(sdf(x, y, z), -y);   // flat underside
  for (let k = 0, i = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let a = 0; a < N[0]; a++, i++) F[i] = full(lo[0] + a * h, lo[1] + j * h, lo[2] + k * h);
  // surface nets: one vertex per crossed cell, one quad per crossed edge
  const id = new Int32Array(F.length).fill(-1), V = [], I = [], OFF = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1];
  const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let a = 0; a < N[0] - 1; a++) {
    const o = a + j * sy + k * sz, c = OFF.map(q => F[o + q]), neg = c.filter(v => v < 0).length; if (!neg || neg === 8) continue;
    let n = 0; const s = [0, 0, 0];
    for (const [u, v] of EDGES) if ((c[u] < 0) !== (c[v] < 0)) { const t = c[u] / (c[u] - c[v]); for (let q = 0; q < 3; q++) { const A = u >> q & 1, Z = v >> q & 1; s[q] += A + (Z - A) * t; } n++; }
    id[o] = V.length; V.push([lo[0] + (a + s[0] / n) * h, lo[1] + (j + s[1] / n) * h, lo[2] + (k + s[2] / n) * h]);
  }
  const quad = (a, b, c, d, f) => { if (Math.min(a, b, c, d) < 0) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let a = 1; a < N[0] - 1; a++) {
    const o = a + j * sy + k * sz, n = F[o] < 0;
    if (n !== (F[o + 1] < 0)) quad(id[o - sy - sz], id[o - sz], id[o], id[o - sy], n);
    if (n !== (F[o + sy] < 0)) quad(id[o - 1 - sz], id[o - 1], id[o], id[o - sz], n);
    if (n !== (F[o + sz] < 0)) quad(id[o - 1 - sy], id[o - sy], id[o], id[o - 1], n);
  }
  const nv = V.length; if (nv > 65535) throw Error(name + ' is too dense');
  const buf = Buffer.alloc(nv * 16 + I.length * 2), mn = [9, 9, 9], mx = [-9, -9, -9];
  V.forEach(v => v.forEach((c, i) => { mn[i] = Math.min(mn[i], c); mx[i] = Math.max(mx[i], c); }));
  // 16 bytes per vertex: position u16x3, occlusion, gloss, normal i8x3, glow, colour u8x3, team tint
  V.forEach((v, i) => {
    const e = h * .6; let n = [0, 1, 2].map(q => { const a = v.slice(), b = v.slice(); a[q] += e; b[q] -= e; return full(...a) - full(...b); }); const l = Math.hypot(...n) || 1; n = n.map(q => q / l);
    let ao = 0; for (let s = 1; s <= 5; s++) { const t = s * .035, q = v.map((c, j) => c + n[j] * t); ao += Math.max(0, t - Math.min(sdf(...q), Math.max(0, q[1]))) / t * (1 - s * .12); }
    const c = paint(...v), o = i * 16;
    for (let j = 0; j < 3; j++) { buf.writeUInt16LE(Math.round((v[j] - mn[j]) / (mx[j] - mn[j]) * 65535), o + j * 2); buf.writeInt8(Math.round(n[j] * 127), o + 8 + j); buf[o + 12 + j] = cl(Math.round(c[j]), 0, 255); }
    buf[o + 6] = Math.round(cl(1 - ao * .24, .15, 1) * 255); buf[o + 7] = Math.round(c[4] * 255); buf[o + 11] = Math.round(c[5] * 127); buf[o + 15] = Math.round(c[3] * 255);
  });
  I.forEach((q, i) => buf.writeUInt16LE(q, nv * 16 + i * 2));
  return { v: nv, i: I.length, b: stand && stand.base.map(q => +q.toFixed(3)), lo: mn.map(q => +q.toFixed(4)), hi: mx.map(q => +q.toFixed(4)), d: zlib.gzipSync(buf, { level: 9 }).toString('base64') };
}

if (process.argv[2]) process.stdout.write(JSON.stringify(bake(process.argv[2])));
else {
  const out = {}, names = Object.keys(H), q = names.slice(); let fail = 0;
  const go = () => { const n = q.shift(); if (!n) return Promise.resolve(); return new Promise(res => {
    const c = spawn(process.execPath, [__filename, n]); let o = '', e = ''; c.stdout.on('data', d => { o += d; }); c.stderr.on('data', d => { e += d; });
    c.on('close', k => { if (k) { fail++; console.log(n, e.slice(0, 600)); } else out[n] = JSON.parse(o); res(go()); }); }); };
  Promise.all(Array.from({ length: Math.max(1, Math.min(14, os.cpus().length - 3)) }, go)).then(() => {
    const f = path.join(__dirname, '../js/models3d.js');
    fs.writeFileSync(f, '/* Baked by tools/sculpt.js. Do not edit by hand. */\nSEPH.meshes = {\n' + names.filter(n => out[n]).map(n => JSON.stringify(n) + ':' + JSON.stringify(out[n])).join(',\n') + '\n};\n');
    console.log(names.length - fail, 'models,', Math.round(fs.statSync(f).size / 1024), 'KB,', Object.values(out).reduce((t, m) => t + m.i / 3, 0), 'triangles'); process.exit(fail ? 1 : 0);
  });
}
