/* SEPHTURICA dice: real 3D dice with engraved symbols, thrown onto a felt tray.
   The engine has already decided every face; this file only shows them when the attacker chooses to roll. */
(function (root) {
  'use strict';
  const A = root.SEPH.art, ORDER = [0, 1, 2, 3, 'D', 'DD', 'HD'], NF = 7, SIZE = 256;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- the symbols, drawn once into a texture: red = sword, green = skull, blue = miss ---------- */
  function atlas() {
    const c = document.createElement('canvas'); c.width = SIZE * NF; c.height = SIZE; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    ORDER.forEach((f, i) => { x.save(); x.translate(i * SIZE, 0); x.scale(SIZE / 48, SIZE / 48); A.drawFace(x, f, { sword: '#f00', skull: '#0f0', miss: '#00f', gap: '#000' }); x.restore(); });
    return c;
  }
  const VS = `#version 300 es
    layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aT; layout(location=3) in vec3 aU; layout(location=4) in vec4 aB; uniform mat4 uV; uniform mat3 uR; uniform vec3 uO; uniform float uS;
    out vec3 vW, vN, vT, vL; out vec4 vB; out vec2 vU; flat out int vF; void main(){ vec3 w=uR*aP*uS+uO; vW=w; vN=uR*aN; vT=uR*aT; vB=vec4(uR*aB.xyz,aB.w); vU=aU.xy; vF=int(aU.z+.5); vL=aP; gl_Position=uV*vec4(w,1.); }`;
  const NOISE = `float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
    float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
    const vec3 L=vec3(-.40,.82,.41);`;
  const FS = `#version 300 es
    precision highp float; in vec3 vW, vN, vT, vL; in vec4 vB; in vec2 vU; flat in int vF; out vec4 o; uniform sampler2D uT; uniform int uF[20]; uniform int uK; uniform vec3 uE, uC; uniform float uG, uTime; ${NOISE}
    float cov(vec2 u){ vec2 q=clamp(u,0.,1.); vec3 t=texture(uT, vec2((float(uF[vF])+.01+q.x*.98)/7., q.y)).rgb; return max(t.r,max(t.g,t.b*.8)); }
    void main(){ vec2 u=(vU-.5)/.84+.5; vec3 m=texture(uT, vec2((float(uF[vF])+.01+clamp(u.x,0.,1.)*.98)/7., clamp(u.y,0.,1.))).rgb; float e=.014, gx=cov(u+vec2(e,0.))-cov(u-vec2(e,0.)), gy=cov(u+vec2(0.,e))-cov(u-vec2(0.,e));
      float bev=smoothstep(.075,.0,vB.w); vec3 N=normalize(vN), T=normalize(vT), Bt=cross(N,T); N=normalize(mix(N,vB.xyz,bev*.85)); N=normalize(N+(T*gx-Bt*gy)*.55); vec3 V=normalize(uE-vW), H=normalize(L+V), c; float g=n3(vL*5.+3.), q=n3(vL*vec3(3.,14.,3.)), sp=.5; vec3 em=vec3(0.);
      if(uK==0){ c=mix(vec3(.80,.72,.56),vec3(.97,.93,.83),g*.6+q*.4); c=mix(c,vec3(.15,.17,.30),smoothstep(.2,.7,m.r)); c=mix(c,vec3(.62,.05,.04),smoothstep(.2,.7,m.g)); c=mix(c,vec3(.50,.42,.34),smoothstep(.2,.7,m.b)); }
      else if(uK==1){ vec3 h=pow(uC,vec3(1.9)); float v=n3(vL*4.+n3(vL*6.)*2.5); c=mix(h*.50,h*.82,v); c+=.10*smoothstep(.05,0.,abs(v-.5)); sp=1.; c=mix(c,vec3(1.,.96,.86),smoothstep(.2,.7,max(m.r,m.g))); c=mix(c,h*.22,smoothstep(.2,.7,m.b)); }
      else if(uK==2){ float v=n3(vL*4.+n3(vL*9.)*2.); c=mix(vec3(.27,.28,.31),vec3(.46,.47,.50),v); c=mix(c,vec3(.98,.98,1.),smoothstep(.2,.7,m.r)); c=mix(c,vec3(.95,.12,.08),smoothstep(.2,.7,m.g)); c=mix(c,vec3(.16),smoothstep(.2,.7,m.b)); }
      else { float v=n3(vL*4.+n3(vL*6.)*2.5), r=smoothstep(.06,0.,abs(v-.5)); c=mix(uC*.16,uC*.42,v); em=uC*(r*.34+bev*.30); sp=1.; c=mix(c,vec3(.95,.74,.34),smoothstep(.2,.7,m.r)); c=mix(c,vec3(1.,.25,.12),smoothstep(.2,.7,m.g)); em+=vec3(1.,.16,.06)*smoothstep(.2,.7,m.g)*.8+vec3(.9,.6,.2)*smoothstep(.2,.7,m.r)*.22; c=mix(c,uC*.75,smoothstep(.2,.7,m.b)); }
      c*=c; float d=max(dot(N,L),0.), ao=.45+.55*smoothstep(-.15,.75,vW.y+N.y*.35); vec3 r=c*(vec3(.40,.38,.52)*ao*(.7+.3*N.y)+vec3(2.1,1.9,1.6)*d); r+=pow(max(dot(N,H),0.),60.)*sp*vec3(1.1); float rim=pow(1.-max(dot(normalize(vN),V),0.),3.); r+=rim*mix(vec3(.12),uC*.5,float(uK>0)); r+=em*em*2.; r+=uG*(rim*1.4+.07)*vec3(1.,.8,.4);
      r=r*(2.51*r+.03)/(r*(2.43*r+.59)+.14); o=vec4(sqrt(r),1.); }`;
  // the tray: felt with a gold inlay; soft shadows come straight from the dice positions
  const TVS = `#version 300 es
    layout(location=0) in vec2 aP; uniform mat4 uV; out vec2 vP; void main(){ vP=aP; gl_Position=uV*vec4(aP.x,0.,aP.y,1.); }`;
  const TFS = `#version 300 es
    precision highp float; in vec2 vP; out vec4 o; uniform vec4 uD[40]; uniform int uN; uniform vec2 uH; uniform vec3 uA, uB; ${NOISE}
    float box(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
    void main(){ float d=box(vP,uH,.55); if(d>0.) discard; float n=n3(vec3(vP*26.,1.)), n2=n3(vec3(vP*3.,4.)); vec3 c=mix(vec3(.15,.10,.24),vec3(.23,.16,.35),n*.5+n2*.4); c=mix(c,mix(uA,uB,step(0.,vP.x)),.13*smoothstep(.2,2.5,abs(vP.x)));
      float g=smoothstep(.05,.025,abs(d+.2)); g=max(g,smoothstep(.04,.015,abs(vP.x))*step(d,-.2)*smoothstep(.75,.6,abs(vP.y))); float wood=smoothstep(-.18,-.14,d); c=mix(c,mix(vec3(.20,.11,.07),vec3(.34,.20,.12),n3(vec3(vP.x*1.5,vP.y*20.,2.))),wood); c=mix(c,vec3(.80,.58,.25),g);
      float s=1.; for(int i=0;i<uN;i++){ vec3 p=uD[i].xyz; float z=uD[i].w; vec2 k=p.xz-L.xz/L.y*(p.y-.1); float h=max(p.y-z,0.), w=.16+h*.5; s*=1.-(.72/(1.+h*1.4))*smoothstep(w,-w,box(vP-k,vec2(z),z*.5)); }
      c*=c; c*=1.9*s+.12; c*=1.-.35*smoothstep(-.9,0.,d); o=vec4(sqrt(clamp(c,0.,1.)),1.)*smoothstep(0.,-.02,d); }`;

  /* ---------- the other dice shapes: 4, 8, 10, 12 and 20 faces ---------- */
  const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k) => a.map((v, i) => v + b[i] * (k === undefined ? 1 : k)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nor = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function solid(n) {
    const g = (1 + Math.sqrt(5)) / 2, s2 = [1, -1], V = [];
    if (n === 4) V.push([1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]);
    if (n === 8) for (const s of s2) V.push([s, 0, 0], [0, s, 0], [0, 0, s]);
    if (n === 10) { const c = Math.cos(Math.PI / 5); for (let i = 0; i < 10; i++) V.push([Math.cos(i * Math.PI / 5), (i % 2 ? 1 : -1) * 1.05 * (1 - c) / (1 + c), Math.sin(i * Math.PI / 5)]); V.push([0, 1.05, 0], [0, -1.05, 0]); }
    if (n === 12) { for (const a of s2) for (const b of s2) { for (const c of s2) V.push([a, b, c]); V.push([0, a / g, b * g], [a / g, b * g, 0], [a * g, 0, b / g]); } }
    if (n === 20) for (const a of s2) for (const b of s2) V.push([0, a, b * g], [a, b * g, 0], [a * g, 0, b]);
    const R = { 4: 1.12, 8: .98, 10: .94, 12: .9, 20: .96 }[n], big = Math.max(...V.map(v => Math.hypot(...v))), P = V.map(v => v.map(c => c / big * R)), F = [];
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) for (let k = j + 1; k < P.length; k++) {      // every plane with all points on one side is a face
      let N = crs(sub(P[j], P[i]), sub(P[k], P[i])); if (Math.hypot(...N) < 1e-6) continue; N = nor(N); let d = dot(N, P[i]); if (d < 0) { N = N.map(v => -v); d = -d; }
      if (P.some(p => dot(N, p) > d + 1e-5) || F.some(q => dot(q.N, N) > .9999)) continue; F.push({ N, d, v: P.map((p, q) => q).filter(q => dot(N, P[q]) > d - 1e-5) });
    }
    const f = [], up = [];
    for (const Q of F) { let c = [0, 0, 0]; Q.v.forEach(q => { c = add(c, P[q], 1 / Q.v.length); }); const X = nor(sub(P[Q.v[0]], c)), Y = crs(Q.N, X); Q.v.sort((a, b) => Math.atan2(dot(sub(P[a], c), Y), dot(sub(P[a], c), X)) - Math.atan2(dot(sub(P[b], c), Y), dot(sub(P[b], c), X))); Q.c = c; }
    F.forEach((Q, id) => {
      const m = Q.v.length, E = Q.v.map((a, i) => [a, Q.v[(i + 1) % m]]), far = p => Math.min(...E.map(([a, b]) => dot(sub(p, P[a]), nor(crs(Q.N, sub(P[b], P[a]))))));
      let o = Q.c, w = .12; const X = nor(sub(P[Q.v[0]], Q.c)), Y = crs(Q.N, X); while (w > .002) { const best = [[w, 0], [-w, 0], [0, w], [0, -w]].map(([x, y]) => add(add(o, X, x), Y, y)).sort((a, b) => far(b) - far(a))[0]; if (far(best) > far(o) + 1e-6) o = best; else w /= 2; }
      const top = n === 10 ? Q.v.find(q => q > 9) : Q.v[0], U = nor(sub(P[top], Q.c)), h = far(o) * { 8: 1.02, 10: .98, 12: .86, 20: 1.06 }[n];
      if (n !== 4) up.push({ N: Q.N, U });
      E.forEach(([a, b]) => {
        const O = F.find(q => q !== Q && q.v.includes(a) && q.v.includes(b)), bis = nor(add(Q.N, O.N)), mid = add(P[a].map(v => v / 2), P[b], .5), ed = far2(Q.c, P[a], P[b], Q.N);
        const put = (p, e, C, u, k, half) => { const T = crs(u, Q.N), q = sub(p, C); f.push(...p, ...Q.N, ...T, .5 + dot(q, T) / half / 2, .5 - dot(q, u) / half / 2, k, ...bis, e); };
        if (n === 4) for (const [v, L] of [[a, [P[a], mid]], [b, [mid, P[b]]]]) { const u = nor(sub(P[v], Q.c)), C = add(Q.c, sub(P[v], Q.c), .46); put(Q.c, ed, C, u, v, .27); L.forEach(p => put(p, 0, C, u, v, .27)); }
        else { put(Q.c, ed, o, U, id, h); put(P[a], 0, o, U, id, h); put(P[b], 0, o, U, id, h); }
      });
    });
    // a D4 shows its result at the top corner, on every side you can see
    if (n === 4) P.forEach((p, v) => { const N = nor(p), q = F.find(x => x.v.includes(v)).N; up.push({ N, U: nor(add(N.map(c => c * dot(q, N)), q, -1)) }); });
    return { f, up, rest: F[0].d };
  }
  const far2 = (c, a, b, N) => Math.abs(dot(sub(c, a), nor(crs(N, sub(b, a)))));

  let G = null;
  function setup() {
    if (G !== null) return G; const cv = document.createElement('canvas'), g = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true }); if (!g) return (G = false);
    const prog = (v, f) => { const p = g.createProgram(); [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(h)); g.attachShader(p, h); }); g.linkProgram(p); return { p, u: n => g.getUniformLocation(p, n) }; };
    const die = prog(VS, FS), tray = prog(TVS, TFS), tex = g.createTexture(); g.bindTexture(g.TEXTURE_2D, tex); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, atlas()); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    // rounded cube; face order: top, bottom, front, back, right, left. Each has an outward axis, a right axis and an up axis
    const FACES = [[[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]]], f = [], n = 16, r = .13, h = .5;
    FACES.forEach(([N, X, Y], id) => { const pt = (a, b) => { const bend = t => Math.sign(t) * Math.pow(Math.abs(t), .7), u = bend(a / n * 2 - 1), v = bend(b / n * 2 - 1), p = [0, 1, 2].map(i => (N[i] + X[i] * u + Y[i] * v) * h), q = p.map(c => Math.max(-(h - r), Math.min(h - r, c))), d = p.map((c, i) => c - q[i]), l = Math.hypot(...d), m = d.map(c => c / l); return [...q.map((c, i) => c + m[i] * r), ...m, ...X, (u + 1) / 2, (1 - v) / 2, id, ...m, 9]; };
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) f.push(...pt(a, b), ...pt(a + 1, b), ...pt(a + 1, b + 1), ...pt(a, b), ...pt(a + 1, b + 1), ...pt(a, b + 1)); });
    const mesh = f => { const vao = g.createVertexArray(), b = g.createBuffer(); g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(f), g.STATIC_DRAW); [[3, 0], [3, 12], [3, 24], [3, 36], [4, 48]].forEach(([c, o], i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, c, g.FLOAT, false, 64, o); }); return { vao, n: f.length / 16 }; };
    const shapes = { 6: { ...mesh(f), rest: .5 } }; for (const k of [4, 8, 10, 12, 20]) { const P = solid(k); shapes[k] = { ...mesh(P.f), rest: P.rest, up: P.up }; }
    const tv = g.createVertexArray(), tb = g.createBuffer(); g.bindVertexArray(tv); g.bindBuffer(g.ARRAY_BUFFER, tb); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-9, -4, 9, -4, 9, 4, -9, -4, 9, 4, -9, 4]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    return (G = { cv, g, die, tray, shapes, tv });
  }
  const mm = (a, b) => a.map(r => [0, 1, 2].map(j => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]));
  // rotation of `ang` round a unit axis, after a turn of `yaw`; column major 3x3
  function spin(ax, ang, yaw, base) {
    const c = Math.cos(ang), s = Math.sin(ang), t = 1 - c, [x, y, z] = ax, a = [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]], cy = Math.cos(yaw), sy = Math.sin(yaw), b = mm([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], base || [[1, 0, 0], [0, 1, 0], [0, 0, 1]]), o = [];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) o.push(a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j]); return o;
  }
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

  /* sides: { at: { dice: [{ face, all: [its faces, 4 to 20], kind: 'bone'|'hero'|'beast', color }], color }, df: … } */
  function tray(canvas, sides, opt) {
    const X = setup(); if (!X) return null; const g = X.g, ctx = canvas.getContext('2d'), px = Math.min(2, devicePixelRatio || 1), W = canvas.width = Math.round(canvas.clientWidth * px) || 600, H = canvas.height = Math.round(canvas.clientHeight * px) || 150, fast = opt.speed || 1;
    const hw = 5.6, dist = 11.5, fov = 2 * Math.atan((hw + .12) / (W / H) / dist), pitch = 1.18, eye = [0, dist * Math.sin(pitch), dist * Math.cos(pitch)], t = 1 / Math.tan(fov / 2), sp = Math.sin(pitch), cp = Math.cos(pitch), as = W / H, n = 1, f = 40, a = (f + n) / (n - f), b = 2 * f * n / (n - f);
    // camera looks at the origin: right = x, up = (0, cp, -sp), back = (0, sp, cp)
    const view = [t / as, 0, 0, 0, 0, t * cp, a * sp, -sp, 0, -t * sp, a * cp, -cp, 0, 0, -a * dist + b, dist], depth = Math.min(2.02, hw / as * .93 / sp);
    // army dice stand in front, the Hero's die and the larger Monster dice behind them
    const D = []; ['at', 'df'].forEach((k, s) => { const sg = s ? 1 : -1, small = sides[k].dice.filter(d => d.kind === 'bone').length, cols = small > 5 ? Math.max(5, Math.ceil(small / 2)) : 5, pitch = small > 5 ? 4.75 / cols : small > 4 ? .99 : 1.06; let big = .86; sides[k].dice.forEach((d, i) => {
      const n = d.all.length, G6 = n === 6, Q = X.shapes[n], faces = d.all.slice(), same = faces.map((q, j) => (q === d.face ? j : -1)).filter(j => j >= 0), j = same[Math.floor(Math.random() * same.length)]; let base = null;
      if (G6) { faces[j] = faces[0]; faces[0] = d.face; } else { const u = Q.up[j]; base = [crs(u.U, u.N), u.N, u.U.map(v => -v)]; }
      const bone = d.kind === 'bone', sc = bone ? (small > 5 ? Math.min(.7, pitch * .78) : .82) : d.kind === 'hero' ? 1 : G6 ? 1.2 : 1, x = bone ? .72 + (i % cols) * pitch : big; if (!bone) big += d.kind === 'hero' ? 1.5 : 1.76;
      D.push({ side: k, i, n, base, rest0: Q.rest * sc, faces: Array.from({ length: 20 }, (_, q) => ORDER.indexOf(faces[q % n])), kind: bone ? 0 : d.kind === 'hero' ? 1 : 3, s: sc, c: rgb(d.color || '#7a3ff0'), x: sg * x, z: (bone ? (small > 5 ? (i < cols ? 1.14 : .36) : 1.08) : small > 5 ? -.74 : -.46) + (i % 2 ? .06 : -.04), yaw: (Math.random() - .5) * .4, ax: (() => { const q = [Math.random() - .5, (Math.random() - .5) * .5, -sg * .9], l = Math.hypot(...q); return q.map(v => v / l); })(), turns: (2 + Math.random()) * Math.PI * 2, rest: Math.random() * 6, sg, state: 0, t0: 0 }); }); });
    const ms = 1150 / fast; let hover = -1;
    const land = d => { d.state = 2; opt.onLand && opt.onLand(d.side, d.i); if (D.every(q => q.side !== d.side || q.state === 2)) opt.onSide && opt.onSide(d.side); };
    function pose(d, now) {
      if (d.state === 0) { const w = calm ? 0 : Math.sin(now / 420 + d.i * 1.3) * .05, mine = d.side === opt.hot; return { p: [d.x, d.rest0 + .06 + (mine ? .12 + w : 0), d.z + (mine ? .15 : 0)], r: spin([.6, .5, .62], d.rest + (mine && !calm ? now / 2600 : 0), 0, d.base), g: mine ? (hover === D.indexOf(d) ? 1 : .35 + .2 * Math.sin(now / 250)) : 0 }; }
      const k = d.state === 2 ? 1 : Math.min(1, (now - d.t0) / ms); if (k >= 1 && d.state === 1) land(d);
      const e = 1 - (1 - k) ** 2.4, bounce = Math.abs(Math.cos(k * Math.PI * 2.6)) * (1 - k) ** 1.5 * 1.9, ang = -d.turns * (1 - e);
      return { p: [d.x + d.sg * (1 - e) * 3.4, d.rest0 + bounce * (k < 1 ? 1 : 0) + (k < 1 ? .14 * (1 - k) : 0), d.z + (1 - e) * 1.1], r: spin(d.ax, ang, d.yaw, d.base), g: 0 };
    }
    let dead = false;
    function frame(now) {
      if (dead || !canvas.isConnected) return; const P = D.map(d => pose(d, now)); if (X.cv.width !== W || X.cv.height !== H) { X.cv.width = W; X.cv.height = H; }
      g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.disable(g.DEPTH_TEST); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      const T = X.tray; g.useProgram(T.p); g.uniformMatrix4fv(T.u('uV'), false, view); g.uniform2f(T.u('uH'), hw, depth); g.uniform3fv(T.u('uA'), rgb(sides.at.color)); g.uniform3fv(T.u('uB'), rgb(sides.df.color)); g.uniform1i(T.u('uN'), P.length); if (P.length) g.uniform4fv(T.u('uD'), P.flatMap((q, i) => [...q.p, D[i].n === 6 ? D[i].s * .5 : .62])); g.bindVertexArray(X.tv); g.drawArrays(g.TRIANGLES, 0, 6);
      g.enable(g.DEPTH_TEST); const M = X.die; g.useProgram(M.p); g.uniformMatrix4fv(M.u('uV'), false, view); g.uniform3fv(M.u('uE'), eye); g.uniform1i(M.u('uT'), 0);
      P.forEach((q, i) => { const d = D[i], Q = X.shapes[d.n]; g.bindVertexArray(Q.vao); g.uniformMatrix3fv(M.u('uR'), false, q.r); g.uniform3fv(M.u('uO'), q.p); g.uniform1f(M.u('uS'), d.s); g.uniform1iv(M.u('uF[0]'), d.faces); g.uniform1i(M.u('uK'), d.kind); g.uniform3fv(M.u('uC'), d.c); g.uniform1f(M.u('uG'), q.g); g.drawArrays(g.TRIANGLES, 0, Q.n); });
      ctx.clearRect(0, 0, W, H); ctx.drawImage(X.cv, 0, 0); requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    const roll = d => { if (d.state) return; d.state = 1; d.t0 = performance.now(); if (calm) setTimeout(() => d.state === 1 && land(d), 60); else setTimeout(() => d.state === 1 && land(d), ms + 250); };   // the timer covers a hidden tab
    const find = ev => { const r = canvas.getBoundingClientRect(), mx = (ev.clientX - r.left) / r.width * 2 - 1, my = 1 - (ev.clientY - r.top) / r.height * 2; let best = -1, bd = 1; D.forEach((d, i) => { const q = [0, 1, 3].map(k => view[k] * d.x + view[4 + k] * d.rest0 + view[8 + k] * d.z + view[12 + k]), e = Math.hypot(q[0] / q[2] - mx, (q[1] / q[2] - my) / as) * hw / (d.n === 6 ? .6 * d.s : .85); if (d.side === opt.hot && !d.state && e < bd) { bd = e; best = i; } }); return best; };
    canvas.onmousemove = ev => { hover = find(ev); canvas.style.cursor = hover >= 0 ? 'pointer' : ''; };
    canvas.onclick = ev => { const i = find(ev); if (i >= 0) { roll(D[i]); opt.onPick && opt.onPick(); } };
    return { rollAll(k) { const L = D.filter(d => d.side === k && !d.state); L.forEach((d, i) => setTimeout(() => roll(d), calm ? 0 : i * Math.min(110, 900 / L.length) / fast)); if (!D.some(d => d.side === k)) opt.onSide && opt.onSide(k); }, stop() { dead = true; } };
  }
  root.SEPH.dice3d = { tray };
})(window);
