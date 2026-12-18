/* Rebuilds a figure from its packed form. tools/sculpt.js uses the same walk to pack it.
   Only the inside/outside bit of each grid cell is stored, so vertices and triangles can be found again;
   then one byte plane per vertex value, each as the difference from its neighbours. */
(function (root) {
  const SEPH = root.SEPH = root.SEPH || {};
  // surface cells of a sign grid, and for each the vertex before it along x, y and z
  SEPH.gridCells = (sg, N) => {
    const sx = N[0], sz = sx * N[1], id = new Int32Array(sg.length).fill(-1), at = [], nb = [];
    for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let a = 0, o = j * sx + k * sz; a < sx - 1; a++, o++) {
      const n = sg[o] + sg[o + 1] + sg[o + sx] + sg[o + sx + 1] + sg[o + sz] + sg[o + sz + 1] + sg[o + sz + sx] + sg[o + sz + sx + 1];
      if (!n || n === 8) continue;
      id[o] = at.length / 3; at.push(a, j, k); nb.push(a ? id[o - 1] : -1, j ? id[o - sx] : -1, k ? id[o - sz] : -1);
    }
    return { id, at, nb };
  };
  SEPH.gridFaces = (sg, N, id) => {
    const sx = N[0], sz = sx * N[1], I = [];
    const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (f) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
    for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let a = 1, o = 1 + j * sx + k * sz; a < sx - 1; a++, o++) {
      const n = sg[o];
      if (n !== sg[o + 1]) quad(id[o - sx - sz], id[o - sz], id[o], id[o - sx], n);
      if (n !== sg[o + sx]) quad(id[o - 1 - sz], id[o - 1], id[o], id[o - sz], n);
      if (n !== sg[o + sz]) quad(id[o - 1 - sx], id[o - sx], id[o], id[o - 1], n);
    }
    return I;
  };
  // the value a vertex most likely has, judging by the neighbours already known
  SEPH.guess = (v, nb, i) => {
    const a = nb[i * 3], b = nb[i * 3 + 1], c = nb[i * 3 + 2];
    if (a < 0 && b < 0 && c < 0) return i ? v[i - 1] : 0;
    if (a >= 0 && b >= 0 && c >= 0) { const x = v[a], y = v[b], z = v[c]; return Math.max(Math.min(x, y), Math.min(Math.max(x, y), z)); }
    if (a >= 0) return b >= 0 ? (v[a] + v[b]) >> 1 : c >= 0 ? (v[a] + v[c]) >> 1 : v[a];
    return b >= 0 ? (c >= 0 ? (v[b] + v[c]) >> 1 : v[b]) : v[c];
  };
  SEPH.POS = 32;                              // steps per grid cell
  SEPH.signGuess = (sg, i, sx, sz) => ((i ? sg[i - 1] : 0) + (i >= sx ? sg[i - sx] : 0) + (i >= sz ? sg[i - sz] : 0) > 1 ? 1 : 0);

  // returns 16 bytes per vertex (position u16x3, occlusion, gloss, normal i8x3, glow, colour u8x3, team tint), then the triangles as u16
  SEPH.unpack = (src, m) => {
    const N = m.n, sx = N[0], sz = sx * N[1], len = sz * N[2], sg = new Uint8Array(len);
    for (let i = 0; i < len; i++) sg[i] = (src[i >> 3] >> (i & 7) & 1) ^ SEPH.signGuess(sg, i, sx, sz);
    const { id, at, nb } = SEPH.gridCells(sg, N), I = SEPH.gridFaces(sg, N, id), nv = at.length / 3;
    if (nv !== m.v || I.length !== m.i) throw Error('damaged model');
    const buf = new ArrayBuffer(nv * 16 + I.length * 2), u8 = new Uint8Array(buf), i8 = new Int8Array(buf), u16 = new Uint16Array(buf);
    let p = (len >> 3) + 1;
    for (let q = 0; q < 3; q++) for (let i = 0; i < nv; i++) {
      const w = m.g[q] + (at[i * 3 + q] + (src[p++] + .5) / SEPH.POS) * m.h;
      u16[i * 8 + q] = Math.max(0, Math.min(65535, Math.round((w - m.lo[q]) / (m.hi[q] - m.lo[q]) * 65535)));
    }
    const plane = () => { const v = new Uint8Array(nv); for (let i = 0; i < nv; i++) v[i] = src[p++] + SEPH.guess(v, nb, i); return v; };
    const nx = plane(), nz = plane();         // normals, folded onto an octahedron
    for (let i = 0; i < nv; i++) {
      let x = (nx[i] - 127) / 127, z = (nz[i] - 127) / 127; const y = 1 - Math.abs(x) - Math.abs(z);
      if (y < 0) { const t = (1 - Math.abs(z)) * (x < 0 ? -1 : 1); z = (1 - Math.abs(x)) * (z < 0 ? -1 : 1); x = t; }
      const l = Math.sqrt(x * x + y * y + z * z) || 1; i8[i * 16 + 8] = Math.round(x / l * 127); i8[i * 16 + 9] = Math.round(y / l * 127); i8[i * 16 + 10] = Math.round(z / l * 127);
    }
    for (const o of SEPH.PLAIN) { const v = plane(); for (let i = 0; i < nv; i++) u8[i * 16 + o] = v[i]; }
    u16.set(I, nv * 8);
    return buf;
  };
  SEPH.MODEL_PARTS = 8;                       // files in js/models
  SEPH.PLAIN = [6, 7, 11, 12, 13, 14, 15];    // stored exactly
  if (typeof module !== 'undefined') module.exports = SEPH;
})(typeof window !== 'undefined' ? window : globalThis);
