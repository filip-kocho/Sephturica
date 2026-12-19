/* SEPHTURICA 3D: a small WebGL2 renderer for the board, the figure portraits and the battle diorama.
   No libraries. If WebGL2 is missing, SEPH.board3d.ok is false and the interface uses the flat map. */
(function (root) {
  'use strict';
  const A = root.SEPH.art, E = root.SEPH.engine, RAW = root.SEPH.meshes || {};
  const KINDS = ['ember', 'frost', 'verdant', 'desert', 'mire', 'stone', 'void'];
  const HX = A.pos.map(p => [p.x / A.R, p.y / A.R]);                    // one hex has radius 1
  const MID = [0, 1].map(k => (Math.min(...HX.map(p => p[k])) + Math.max(...HX.map(p => p[k]))) / 2);
  const hexN = { m: i => [HX[i][0] - MID[0], HX[i][1] - MID[1]] };
  const at = hexN.m, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7 + 7.3) * 43758.5453; return v - Math.floor(v); };
  const ease = t => 1 - (1 - t) ** 3, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- model data ---------- */
  const MODELS = {}; let loaded = null;
  const ok = (() => { try { const g = document.createElement('canvas').getContext('webgl2'); if (g) { const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } return !!g && !!root.DecompressionStream && !!RAW.nexus; } catch (e) { return false; } })();
  const load = () => loaded || (loaded = Promise.all(Object.keys(RAW).map(async n => {
    const s = atob(RAW[n].d), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i);
    const buf = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    MODELS[n] = { buf: root.SEPH.unpack(new Uint8Array(buf), RAW[n]), v: RAW[n].v, i: RAW[n].i, lo: RAW[n].lo, hi: RAW[n].hi }; RAW[n].d = null;
  })));

  /* ---------- matrices (column major) ---------- */
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const persp = (f, as, n, z) => { const t = 1 / Math.tan(f / 2); return [t / as, 0, 0, 0, 0, t, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]; };
  const ortho = (r, n, z) => [1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (z - n), 0, 0, 0, -(z + n) / (z - n), 1];
  const norm = v => { const l = Math.hypot(...v); return v.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function look(e, t) { const z = norm([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; }
  const SUN = norm([-.55, 1.05, .5]);

  /* ---------- Monster magic: each has its own light, a turning rune circle and rising sparks ---------- */
  const AURA = {}, HUE = {}; root.SEPH.data.AURA.forEach((h, i) => { const [r, g, b] = rgb(h), x = Math.max(r, g, b), d = x - Math.min(r, g, b); AURA['m' + i] = [r, g, b]; HUE['m' + i] = ((x === r ? (g - b) / d : x === g ? 2 + (b - r) / d : 4 + (r - g) / d) / 6 + 1) % 1; });
  function spell(out, f, t, v) {
    const c = AURA[f.m], r = RAW[f.m].b[0] * f.s, y = (f.y || 0) + .035, R = r * 1.34, bar = (a, b, w, al) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w, nz = dx / l * w, q = (p, s) => [f.x + p[0] + nx * s, y, f.z + p[1] + nz * s, ...c, al]; out.push(...q(a, 1), ...q(b, 1), ...q(b, -1), ...q(a, 1), ...q(b, -1), ...q(a, -1)); };
    const on = (a, q) => [q * Math.cos(a), q * Math.sin(a)], a0 = t * .25 + f.x, n = 28; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; bar(on(a, R), on(b, R), r * .028, .8); if (i % 4 < 3) bar(on(a + a0, R * 1.13), on(b + a0, R * 1.13), r * .05, .5); } for (let i = 0; i < 6; i++) bar(on(a0 + i * 1.0472, R), on(a0 + (i + 2) * 1.0472, R), r * .022, .55);
    const l = Math.hypot(v[0], v[4], v[8]), rx = v[0] / l, rz = v[8] / l; for (let i = 0; i < 9; i++) { const k = (t * .22 + i * .377) % 1, a = i * 2.4 + t * .35, q = r * (1.05 + .25 * Math.sin(i * 5)), x = f.x + q * Math.cos(a), z = f.z + q * Math.sin(a), h = (f.y || 0) + .1 + k * f.s * 1.35, w = .05 * f.s * Math.sin(k * Math.PI), al = .95; for (const s of [1, -1]) for (const u of [1, -1]) out.push(x, h, z, 1, 1, 1, al, x + rx * w * s, h, z + rz * w * s, ...c, 0, x, h + w * 1.7 * u, z, ...c, 0); }
  }

  /* ---------- shaders ---------- */
  const INST = `layout(location=0) in vec3 aP; layout(location=1) in vec2 aM; layout(location=2) in vec3 aN; layout(location=3) in float aG; layout(location=4) in vec4 aC;
    layout(location=5) in vec4 i0; layout(location=6) in vec4 i1; layout(location=7) in vec4 i2; uniform vec3 uLo, uEx;
    vec3 turn(vec3 p){ float c=cos(i1.y), s=sin(i1.y); p=vec3(p.x, p.y*c-p.z*s, p.y*s+p.z*c); c=cos(i1.x); s=sin(i1.x); return vec3(p.x*c+p.z*s, p.y, -p.x*s+p.z*c); }
    vec3 place(){ return turn((uLo + aP*uEx)*i0.w) + i0.xyz; }`;
  const VS = `#version 300 es
    ${INST} uniform mat4 uV, uS; out vec3 vW, vN; out vec4 vC, vS, vT; out vec3 vM, vL, vA;
    void main(){ vec3 w=place(); vW=w; vN=turn(aN); vC=aC; vT=vec4(i2.rgb, i1.z); vM=vec3(aM, aG); vL=uLo+aP*uEx; vA=i1.w*clamp(abs(fract(i2.w+vec3(0.,2./3.,1./3.))*6.-3.)-1.,0.12,1.); vS=uS*vec4(w,1.); vS.xyz=vS.xyz*.5+.5; gl_Position=uV*vec4(w,1.); }`;
  const FS = `#version 300 es
    precision highp float; precision highp sampler2DShadow; in vec3 vW, vN, vM, vL, vA; in vec4 vC, vS, vT; out vec4 o; uniform vec3 uE, uL; uniform sampler2DShadow uT; uniform float uTime, uTx;
    float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
    float fb(vec2 p){ return ns(p)*.5+ns(p*2.1+3.7)*.28+ns(p*4.3+9.1)*.15+ns(p*9.+1.3)*.07; }
    float sh(){ if(vS.x<0.||vS.x>1.||vS.y<0.||vS.y>1.) return 1.; float s=0.; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) s+=texture(uT, vec3(vS.xy+vec2(x,y)*uTx*1.3, vS.z-.0016)); return s/9.; }
    void main(){
      vec3 N=normalize(vN), V=normalize(uE-vW), c=vC.rgb; float ao=vM.x, gl=vM.y, gw=max(vM.z,0.); vec3 em=vec3(0);
      if(vC.a<-.5){ int k=int(-vC.a+.5)-1; vec2 p=vW.xz; float n=fb(p*2.2), m=fb(p*6.+20.), g=0.; vec2 d=vec2(0);
        if(k==0){ float cr=abs(fb(p*1.9+5.)-.5); c=mix(vec3(.13,.075,.07),vec3(.30,.17,.13),m); g=smoothstep(.028,.0,cr)*step(.5,N.y); em=mix(vec3(1.,.22,.03),vec3(1.,.7,.2),smoothstep(.012,0.,cr))*g*(1.1+.35*sin(uTime*1.3+p.x*3.+p.y*2.)); c=mix(c,vec3(.06,.03,.03),smoothstep(.07,.028,cr)); }
        else if(k==1){ float ice=smoothstep(.56,.62,n); c=mix(mix(vec3(.74,.83,.90),vec3(.93,.96,.99),m),vec3(.42,.66,.80),ice); gl=mix(.12,.95,ice); }
        else if(k==2){ c=mix(vec3(.17,.33,.13),vec3(.38,.53,.20),n*.7+m*.4); c=mix(c,vec3(.50,.43,.24),smoothstep(.66,.74,n)); c*=.82+.36*ns(p*34.); }
        else if(k==3){ float r=sin((p.y+p.x*.35+n*1.2)*21.); c=mix(vec3(.78,.58,.31),vec3(.93,.76,.47),n*.6+m*.3+r*.09); d=vec2(.1,.28)*r; }
        else if(k==4){ float w=smoothstep(.47,.43,n); c=mix(vec3(.25,.28,.14),vec3(.42,.43,.22),m); c=mix(c,mix(vec3(.07,.13,.11),vec3(.16,.26,.18),m),w); gl=mix(.08,1.,w); d=w*vec2(sin(uTime*.7+p.x*14.),cos(uTime*.6+p.y*15.))*.03; }
        else if(k==5){ vec2 q=p*3.4, iq=floor(q); float f1=9., f2=9., id=0.; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ vec2 b=iq+vec2(x,y); vec2 t=b+vec2(h21(b),h21(b+7.7))*.8+.1-q; float e=dot(t,t); if(e<f1){ f2=f1; f1=e; id=h21(b+3.); } else f2=min(f2,e); } float cr=smoothstep(.02,.14,sqrt(f2)-sqrt(f1)); c=mix(vec3(.2,.18,.17),mix(vec3(.45,.42,.39),vec3(.64,.6,.54),id)*(.8+.35*m),cr); c=mix(c,vec3(.33,.4,.2),smoothstep(.6,.7,n)*.6); }
        else if(k==6){ float w=fb(p*1.7+vec2(uTime*.03,0.)); c=mix(vec3(.05,.05,.085),vec3(.125,.13,.20),w); float st=step(.975,h21(floor(p*13.)))*smoothstep(.24,.05,length(fract(p*13.)-.5)); em=vec3(.85,.9,1.)*st*(.6+.4*sin(uTime*2.+h21(floor(p*13.)+2.)*40.))*step(.5,N.y); float cr=abs(fb(p*1.5+31.)-.5); em+=vec3(.30,.40,.85)*smoothstep(.016,0.,cr)*.45*step(.5,N.y); gl=.5; }
        else { c=mix(vec3(.10,.07,.08),vec3(.17,.12,.12),ns(vec2(p.x*2.,p.y*22.))); gl=.35; }
        c*=vC.rgb; N=normalize(N+vec3(d.x,0.,d.y)); }
      else c=mix(c, c/.78*vT.rgb, clamp(vC.a,0.,1.));
      c*=c; float L=max(dot(N,uL),0.)*mix(.16,1.,sh()); ao=mix(ao*ao,ao,.35);
      vec3 sky=mix(vec3(.20,.15,.19),vec3(.50,.52,.72),N.y*.5+.5); vec3 H=normalize(uL+V);
      vec3 r=c*(sky*ao*1.05 + vec3(2.15,1.9,1.55)*L*mix(ao,1.,.5)); float sp=pow(max(dot(N,H),0.),mix(9.,70.,gl))*gl; r+=mix(vec3(.5),c*2.2,step(.7,gl)*step(0.,vC.a))*sp*L*1.5;
      vec3 rf=reflect(-V,N); r+=c*gl*gl*ao*mix(vec3(.15,.1,.25),vec3(.9,.9,1.2),smoothstep(-.1,.7,rf.y))*.8;
      float rim=pow(1.-max(dot(N,V),0.),3.); r+=rim*ao*vec3(.16,.11,.3)*(vC.a<-.5?.15:1.); r+=vT.a*(rim*1.6+.10)*vec3(1.,.85,.5);
      r+=em*em*1.5+vC.rgb*vC.rgb*gw*1.25*step(0.,vC.a)*(.88+.12*sin(uTime*2.2+vW.x*3.));
      if(vA.x+vA.y+vA.z>.1){ float v=fb(vL.xy*vec2(2.6,2.1)+vec2(vL.z*1.9,vL.z*1.3-uTime*.02)), ln=smoothstep(.017,.002,abs(v-.5))*smoothstep(.3,.05,gw)*smoothstep(.35,.75,ao); r+=vA*vA*(ln*(.75+.45*sin(uTime*1.6+vL.y*9.))+rim*.9+smoothstep(.34,.06,vL.y)*.16*ao); }
      r=r*(2.51*r+.03)/(r*(2.43*r+.59)+.14); o=vec4(sqrt(clamp(r,0.,1.)),1.); }`;
  const SVS = `#version 300 es
    ${INST} uniform mat4 uS; void main(){ gl_Position=uS*vec4(place(),1.); }`, SFS = `#version 300 es
    precision mediump float; void main(){}`;
  // flat coloured shapes: owner bands, highlights, light beams
  const OVS = `#version 300 es
    layout(location=0) in vec3 aP; layout(location=1) in vec4 aC; uniform mat4 uV; out vec4 vC; void main(){ vC=aC; gl_Position=uV*vec4(aP,1.); }`, OFS = `#version 300 es
    precision mediump float; in vec4 vC; out vec4 o; void main(){ o=vec4(vC.rgb*vC.a,vC.a); }`;

  /* ---------- renderer core: shared by the board and the studio ---------- */
  function core(canvas, shadowSize) {
    const g = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!g) return null;
    const prog = (v, f) => { const p = g.createProgram(); [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(h)); g.attachShader(p, h); }); g.linkProgram(p);
      if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name; u[n] = g.getUniformLocation(p, n); } return { p, u }; };
    const main = prog(VS, FS), shade = prog(SVS, SFS), over = prog(OVS, OFS);
    const inst = g.createBuffer(), obuf = g.createBuffer(), ovao = g.createVertexArray(), gpu = {};
    g.bindVertexArray(ovao); g.bindBuffer(g.ARRAY_BUFFER, obuf); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, 28, 0); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 4, g.FLOAT, false, 28, 12);
    const tex = g.createTexture(), fbo = g.createFramebuffer(); g.bindTexture(g.TEXTURE_2D, tex); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, shadowSize, shadowSize);
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_COMPARE_FUNC, g.LEQUAL], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
    g.bindFramebuffer(g.FRAMEBUFFER, fbo); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, tex, 0); g.bindFramebuffer(g.FRAMEBUFFER, null);
    const instAttr = () => { g.bindBuffer(g.ARRAY_BUFFER, inst); for (let k = 0; k < 3; k++) { g.enableVertexAttribArray(5 + k); g.vertexAttribPointer(5 + k, 4, g.FLOAT, false, 48, k * 16); g.vertexAttribDivisor(5 + k, 1); } };
    function model(n) {
      if (gpu[n]) return gpu[n]; const m = MODELS[n]; if (!m) return null; const vao = g.createVertexArray(), b = g.createBuffer(), ib = g.createBuffer();
      g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Uint8Array(m.buf, 0, m.v * 16), g.STATIC_DRAW);
      [[3, g.UNSIGNED_SHORT, 0], [2, g.UNSIGNED_BYTE, 6], [3, g.BYTE, 8], [1, g.BYTE, 11], [4, g.UNSIGNED_BYTE, 12]].forEach(([n, t, o], i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, t, true, 16, o); });
      g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint8Array(m.buf, m.v * 16, m.i * 2), g.STATIC_DRAW); instAttr(); g.bindVertexArray(null);
      return (gpu[n] = { vao, n: m.i, lo: m.lo, ex: m.hi.map((h, i) => h - m.lo[i]) });
    }
    // 13 floats a vertex: position 3, occlusion and gloss 2, normal 3, glow 1, colour and kind 4
    function raw(n, f) { const old = gpu[n], vao = g.createVertexArray(), b = g.createBuffer(); if (old) { g.deleteVertexArray(old.vao); g.deleteBuffer(old.b); } g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(f), g.STATIC_DRAW);
      [[3, 0], [2, 12], [3, 20], [1, 32], [4, 36]].forEach(([c, o], i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, c, g.FLOAT, false, 52, o); }); instAttr(); g.bindVertexArray(null); gpu[n] = { vao, b, n: f.length / 13, flat: 1, lo: [0, 0, 0], ex: [1, 1, 1] }; }
    // the round stand under a figure: team-coloured bevelled rim, earth top. Built in the figure's own units
    function stand(n, [r, ...top]) {
      const f = [], seg = 56, y1 = .083, y0 = y1 - .05 - r * .12, prof = [[0, y1, 0, 1, 0], [r * .88, y1, 0, 1, 0], [r * .88, y1, .5, .86, 1], [r * .93, y1 + .012, 0, 1, 1], [r * .985, y1 - .004, .75, .66, 1], [r, y1 - .02, 1, 0, 1], [r * 1.02, y0, 1, 0, 1]];
      for (let s = 0; s < seg; s++) { const a = [s, s + 1].map(q => q / seg * Math.PI * 2), v = (p, t, team) => { const C = Math.cos(t), S = Math.sin(t), n2 = team === 2 ? -1 : 1; f.push(p[0] * C, p[1], p[0] * S, .95, team ? .35 : .05, p[2] * C * n2, p[3], p[2] * S * n2, 0, ...(team ? [.74, .74, .74, 1] : [...top.map(c => c / 255), 0])); };
        prof.slice(1).forEach((q, i) => { const p = prof[i], T = i >= 1 ? 1 : 0; if (i === 0) { v(p, a[0], 0); v(q, a[0], 0); v(q, a[1], 0); return; } v(p, a[0], T); v(q, a[0], T); v(q, a[1], T); v(p, a[0], T); v(q, a[1], T); v(p, a[1], T); }); }
      raw(n, f); gpu[n].flat = 0; gpu[n].arr = 1;
    }
    let sm = null;
    /* figs: { m: model, x, y, z, s, yaw, tilt, hot, c: [r,g,b] }   flat: [additive?, floats] lists of 7 floats a vertex */
    function draw(o) {
      const by = {}; for (const f of o.figs) if (f.s > .004) { (by[f.m] = by[f.m] || []).push(f); if (RAW[f.m] && RAW[f.m].b && MODELS[f.m]) { const k = 'stand' + f.m; if (!gpu[k]) stand(k, RAW[f.m].b); (by[k] = by[k] || []).push(f); } }
      const batch = Object.keys(by).sort((a, b) => (gpu[a] && gpu[a].flat ? 1 : 0) - (gpu[b] && gpu[b].flat ? 1 : 0)).map(n => ({ m: model(n), f: by[n] })).filter(b => b.m); let total = 0; batch.forEach(b => { b.at = total; total += b.f.length; });
      const d = new Float32Array(total * 12); let k = 0; for (const b of batch) for (const f of b.f) { const body = !b.m.arr; d.set([f.x, f.y || 0, f.z, f.s, f.yaw || 0, f.tilt || 0, f.hot || 0, body && HUE[f.m] !== undefined ? 1 : 0, ...(f.c || [1, 1, 1]), HUE[f.m] || 0], k); k += 12; }
      g.bindBuffer(g.ARRAY_BUFFER, inst); g.bufferData(g.ARRAY_BUFFER, d, g.DYNAMIC_DRAW);
      const pass = (P, light) => { for (const b of batch) { if (light && b.m.flat && !o.landShadow) continue; g.uniform3fv(P.u.uLo, b.m.lo); g.uniform3fv(P.u.uEx, b.m.ex); g.bindVertexArray(b.m.vao); g.bindBuffer(g.ARRAY_BUFFER, inst); for (let q = 0; q < 3; q++) g.vertexAttribPointer(5 + q, 4, g.FLOAT, false, 48, b.at * 48 + q * 16);
        b.m.flat || b.m.arr ? g.drawArraysInstanced(g.TRIANGLES, 0, b.m.n, b.f.length) : g.drawElementsInstanced(g.TRIANGLES, b.m.n, g.UNSIGNED_SHORT, 0, b.f.length); } };
      const magic = []; for (const f of o.figs) if (AURA[f.m] && RAW[f.m] && f.s > .1 && !f.tilt) spell(magic, f, o.time || 0, o.view); if (magic.length) o.flat = (o.flat || []).concat([[1, magic]]);
      g.enable(g.DEPTH_TEST); g.disable(g.BLEND); g.depthMask(true);
      if (o.shadow !== false || !sm) { const c = o.center || [0, 0, 0], r = o.radius; sm = mul(ortho(r, 1, r * 4), look([c[0] + SUN[0] * r * 2, c[1] + SUN[1] * r * 2, c[2] + SUN[2] * r * 2], c));
        g.bindFramebuffer(g.FRAMEBUFFER, fbo); g.viewport(0, 0, shadowSize, shadowSize); g.clear(g.DEPTH_BUFFER_BIT); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(1.5, 3); g.useProgram(shade.p); g.uniformMatrix4fv(shade.u.uS, false, sm); pass(shade, true); g.disable(g.POLYGON_OFFSET_FILL); g.bindFramebuffer(g.FRAMEBUFFER, null); }
      g.viewport(0, 0, canvas.width, canvas.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      g.useProgram(main.p); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tex); g.uniform1i(main.u.uT, 0); g.uniform1f(main.u.uTx, 1 / shadowSize); g.uniform1f(main.u.uTime, o.time || 0); g.uniformMatrix4fv(main.u.uV, false, o.view); g.uniformMatrix4fv(main.u.uS, false, sm); g.uniform3fv(main.u.uE, o.eye); g.uniform3fv(main.u.uL, SUN); pass(main);
      if (o.flat) { g.useProgram(over.p); g.uniformMatrix4fv(over.u.uV, false, o.view); g.enable(g.BLEND); g.depthMask(false); g.bindVertexArray(ovao); for (const [add, f] of o.flat) if (f.length) { g.blendFunc(g.ONE, add ? g.ONE : g.ONE_MINUS_SRC_ALPHA); g.bindBuffer(g.ARRAY_BUFFER, obuf); g.bufferData(g.ARRAY_BUFFER, new Float32Array(f), g.DYNAMIC_DRAW); g.drawArrays(g.TRIANGLES, 0, f.length / 7); } g.depthMask(true); g.disable(g.BLEND); }
      g.bindVertexArray(null);
    }
    return { g, draw, raw, has: n => !!gpu[n], free: () => { const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } };
  }
  function camera(tgt, yaw, pitch, dist, fov, as) { const e = [tgt[0] + dist * Math.sin(yaw) * Math.cos(pitch), tgt[1] + dist * Math.sin(pitch), tgt[2] + dist * Math.cos(yaw) * Math.cos(pitch)]; return { eye: e, m: mul(persp(fov, as, .3, 90), look(e, tgt)) }; }
  const proj = (m, x, y, z) => { const w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, w]; };

  /* ---------- ground ---------- */
  const corner = (k, r) => { const a = Math.PI / 180 * (60 * k - 90); return [r * Math.cos(a), r * Math.sin(a)]; };
  const wave = (x, z) => Math.sin(x * 3.1 + z * 1.7) * .5 + Math.sin(z * 4.3 - x * 2.2) * .3 + Math.sin(x * 7.7 + z * 6.1) * .2;
  function land(tiles, plate) {              // tiles: [x, z, kind]
    const f = [], tri = (P, N, ao, gl, c, k) => { for (let i = 0; i < 3; i++) f.push(...P[i], ao[i], gl, ...(N[i] || N), 0, c[i], c[i], c[i], -(k + 1)); };
    const nrm = (a, b, c) => { const n = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])); return n[1] < 0 ? n.map(v => -v) : n; };
    for (const [x, z, k] of tiles) {
      const n = 8, amp = [.03, .035, .03, .045, .02, .035, .02][k];
      const pt = (s, a, b) => { const p0 = corner(s, .985), p1 = corner(s + 1, .985), u = a / n, v = b / n, px = x + p0[0] * (u - v) + p1[0] * v, pz = z + p0[1] * (u - v) + p1[1] * v, e = clamp((1 - u) * 3, 0, 1); return [px, a === n ? -.035 : wave(px, pz) * amp * e, pz]; };
      const shade = a => (a === n ? .5 : a === n - 1 ? .86 : 1);
      for (let s = 0; s < 6; s++) {
        for (let a = 0; a < n; a++) for (let b = 0; b <= a; b++) { const A0 = pt(s, a, b), B0 = pt(s, a + 1, b), C0 = pt(s, a + 1, b + 1), N = nrm(A0, B0, C0); tri([A0, B0, C0], [N, N, N], [1, 1, 1], .08, [shade(a), shade(a + 1), shade(a + 1)], k);
          if (b < a) { const D0 = pt(s, a, b + 1), M = nrm(A0, C0, D0); tri([A0, C0, D0], [M, M, M], [1, 1, 1], .08, [shade(a), shade(a + 1), shade(a)], k); } }
        const p = pt(s, n, 0), q = pt(s, n, n), lo = -.3, N = norm([(p[0] + q[0]) / 2 - x, 0, (p[2] + q[2]) / 2 - z]), P = [p[0], lo, p[2]], Q = [q[0], lo, q[2]]; tri([p, q, Q], [N, N, N], [.8, .8, .3], .1, [.6, .6, .35], k); tri([p, Q, P], [N, N, N], [.8, .3, .3], .1, [.6, .35, .35], k);
      }
      if (plate) for (let s = 0; s < 6; s++) { const a = corner(s, plate), b = corner(s + 1, plate), y0 = -.16, y1 = -.5, U = [0, 1, 0], N = norm([a[0] + b[0], 0, a[1] + b[1]]), p = [x + a[0], y0, z + a[1]], q = [x + b[0], y0, z + b[1]], P = [p[0], y1, p[2]], Q = [q[0], y1, q[2]]; tri([[x, y0, z], p, q], [U, U, U], [1, 1, 1], .4, [1.6, 1.6, 1.6], 7); tri([p, q, Q], [N, N, N], [1, 1, .4], .4, [1.6, 1.6, .7], 7); tri([p, Q, P], [N, N, N], [1, .4, .4], .4, [1.6, .7, .7], 7); }
    }
    return f;
  }
  function borders(only, tint) {             // raised gold edging around each Realm, or an inner edge in its ruler's colour
    const f = [], col = tint ? [...tint, 0] : [.40, .30, .16, 0], own = only >= 0, box = (a, b, w, y0, y1) => { const d = norm([b[0] - a[0], 0, b[1] - a[1]]), s = [-d[2] * w, d[0] * w], t = w * .55, P = (p, k, y) => [p[0] + s[0] * k, y, p[1] + s[1] * k];
      const q = (A0, B0, C0, D0, N) => [A0, B0, C0, A0, C0, D0].forEach(v => f.push(...v, .95, .85, ...N, 0, ...col)); const S = norm([s[0], w * .9, s[1]]), T = norm([-s[0], w * .9, -s[1]]), k = t / w;
      q(P(a, k, y1), P(b, k, y1), P(b, -k, y1), P(a, -k, y1), [0, 1, 0]); q(P(a, 1, y0), P(b, 1, y0), P(b, k, y1), P(a, k, y1), S); q(P(a, -1, y0), P(b, -1, y0), P(b, -k, y1), P(a, -k, y1), T); };
    E.HEX.forEach((h, i) => { if (own && h.realm !== only) return; const [x, z] = at(i); for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k, nx = x + Math.sqrt(3) * Math.cos(a), nz = z + Math.sqrt(3) * Math.sin(a), j = HX.findIndex((_, q) => Math.hypot(at(q)[0] - nx, at(q)[1] - nz) < .1);
      if (j >= 0 && (E.HEX[j].realm === h.realm || (!own && j < i))) continue; if (own) { const q = b => { const u = [x + Math.cos(b), z + Math.sin(b)], d = Math.hypot(u[0] - at(only * 7)[0], u[1] - at(only * 7)[1]), m = (d - .1) / d; return [at(only * 7)[0] + (u[0] - at(only * 7)[0]) * m, at(only * 7)[1] + (u[1] - at(only * 7)[1]) * m]; }; box(q(a - Math.PI / 6), q(a + Math.PI / 6), .075, -.06, .05); continue; } const c = b => [x + 1.0 * Math.cos(b), z + 1.0 * Math.sin(b)]; box(c(a - Math.PI / 6), c(a + Math.PI / 6), .028, -.06, .03); } });
    return f;
  }
  const SCENE = { ember: ['volcano', 'ember'], frost: ['peak', 'pine'], verdant: ['oak', 'pine'], desert: ['dune', 'cactus'], mire: ['reed', 'reed'], stone: ['rock', 'rock'], void: ['shard', 'shard'] };
  const SIZE = { volcano: .95, ember: .5, peak: .95, pine: .5, oak: .5, dune: 1, cactus: .6, reed: .62, rock: .6, shard: .62 };
  const EDGE = [[.02, -.74], [-.6, -.4], [.62, -.38], [-.68, .1], [.68, .12]];

  /* ---------- how figures stand on a hex ---------- */
  const ARMY = { 1: [[0, .14]], 2: [[-.22, .14], [.22, .14]], 3: [[0, -.06], [-.26, .26], [.26, .26]], 4: [[-.21, -.06], [.21, -.06], [-.23, .34], [.23, .34]], 5: [[-.2, -.1], [.2, -.1], [-.38, .26], [0, .3], [.38, .26]] };
  const SA = .58, SH = .74, SM = id => [.6, .64, .7][id < 5 ? 0 : id < 10 ? 1 : 2];
  function stand(f, faction, c) {
    const out = [], n = f.a, side = f.h || f.m.length, add = (k, m, x, z, s) => out.push({ k, m, x, z, s, c, yaw: (rnd(x * 9, z * 7 + n) - .5) * .5 });
    const big = Math.floor(n / 5), few = n % 5, back = big && side ? -.3 : 0;      // every 5 armies are one Dragon
    if (big) { const sc = side ? .6 : big > 1 ? .68 : few ? .74 : .86, z = side ? .26 : few ? -.2 : .08; for (let i = 0; i < big; i++) out.push({ k: 'd' + i, m: 'dragon', x: (i - (big - 1) / 2) * (big > 2 ? .5 : .62), z: z + (big > 2 && i === 1 ? -.14 : 0), s: sc, c, yaw: (i - (big - 1) / 2) * .25 }); }
    if (few) { const row = side || big ? Array.from({ length: few }, (_, i) => [(i - (few - 1) / 2) * (few > 3 ? .255 : .31), big ? .6 : few > 3 ? (i % 2 ? .42 : .6) : .5]) : ARMY[few]; row.forEach((p, i) => add('a' + i, 'army_' + faction, p[0], p[1], big ? .46 : SA)); }
    const two = f.m.length > 1; f.m.forEach((id, i) => add('m' + id, 'm' + id, two ? (i ? .46 : -.46) : f.h ? -.36 : 0, (two ? -.1 : -.04) + back, SM(id)));
    if (f.h) add('h', 'hero_' + faction, f.m.length === 1 ? .42 : 0, (two ? .12 : .02) + back, SH);
    return out;
  }

  /* ================= the board ================= */
  function board(canvas, state, facOf, onCamera) {
    const R = core(canvas, 2048); if (!R) return null;
    let cam = { yaw: 0, pitch: .84, zoom: 1, x: 0, z: 0 }, W = 1, H = 1, view = null, dirty = 2, dead = false, ready = false, owners = [], marks = {}, movers = [], last = 0, slow = 0, buried = [], dpr = Math.min(2, devicePixelRatio || 1), fit = 20, lift = 0, turned = false, built = [];
    const castles = new Map(), houses = new Map(), figs = new Map(), fov = .46, time0 = performance.now(), props = [], kindOf = i => state.terr[i];
    R.raw('land', land(E.HEX.map((h, i) => [...at(i), KINDS.indexOf(kindOf(i))]), 1.16)); R.raw('edge', borders(-1)); const rule = Array(7).fill(-1);
    E.HEX.forEach((h, i) => { const [x, z] = at(i), k = kindOf(i), home = E.homeOwner(state, i), [big, small] = SCENE[k];
      const spots = EDGE.map((p, j) => [p, rnd(i, j)]).sort((a, b) => a[1] - b[1]).slice(0, h.nexus || home >= 0 ? 2 : 3); spots.forEach(([p, r], j) => { if (h.nexus && Math.abs(p[0]) < .1) return; const m = j || big === 'volcano' || big === 'peak' || big === 'dune' ? small : big; props.push({ m, nx: h.nexus ? i : -1, x: x + p[0] + (r - .5) * .08, z: z + p[1] + (r - .5) * .06, y: -.02, s: (SIZE[m] || .5) * (.8 + r * .4) * (m === 'dune' ? .4 : 1), yaw: r * 6 }); });
      if (h.nexus) props.push({ m: 'nexus', x, z: z - .5, y: -.01, s: .82, yaw: .3 });  else if (rnd(i, 77) < .68) props.push({ m: big, x, z: z - .05, y: -.03, s: 0, full: SIZE[big] * (.85 + rnd(i, 5) * .25) * (big === 'oak' || big === 'pine' || big === 'rock' || big === 'shard' ? 1.25 : 1), yaw: big === 'peak' ? 0 : rnd(i, 9) * 6, open: i }); });
    const ext = []; HX.forEach((_, i) => { const [x, z] = at(i); for (let k = 0; k < 6; k++) { const c = corner(k, 1.12); ext.push([x + c[0], -.3, z + c[1]]); } ext.push([x, 1.0, z - .4]); });
    function refit() { let lo = 8, hi = 60; for (let n = 0; n < 24; n++) { const d = (lo + hi) / 2, m = camera([0, 0, .1], cam.yaw, cam.pitch, d, fov, W / H).m, q = ext.map(p => proj(m, ...p)), ys = q.map(p => p[1]), top = Math.max(...ys), low = Math.min(...ys); if ((top - low) / 2 < .97 && q.every(p => Math.abs(p[0]) < .985)) { hi = d; lift = -(top + low) / 2; } else lo = d; } fit = hi; }
    function aim() { const c = camera([cam.x, 0, cam.z + .1], cam.yaw, cam.pitch, fit / cam.zoom, fov, W / H); for (let k = 0; k < 4; k++) c.m[k * 4 + 1] += c.m[k * 4 + 3] * lift; view = c; onCamera(); turned = true; }
    function resize() { const b = canvas.parentElement.getBoundingClientRect(); if (!b.width || !b.height) return; W = b.width; H = b.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); refit(); aim(); }
    const ro = new ResizeObserver(resize); ro.observe(canvas.parentElement);
    const point = (x, y, z) => { const q = proj(view.m, x, y, z); return [(q[0] + 1) / 2 * W, (1 - q[1]) / 2 * H, q[2]]; };
    const ground = (px, py) => { const e = view.eye, t = [cam.x, 0, cam.z + .1], z = norm([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x), k = Math.tan(fov / 2), a = (px / W * 2 - 1) * k * W / H, b = (1 - py / H * 2 - lift) * k, d = [0, 1, 2].map(i => x[i] * a + y[i] * b - z[i]), s = -e[1] / d[1]; return [e[0] + d[0] * s, e[2] + d[2] * s]; };

    function ringFlat(out, x, z, r0, r1, y, c, a) { for (let k = 0; k < 6; k++) { const p = corner(k, r0), q = corner(k + 1, r0), P = corner(k, r1), Q = corner(k + 1, r1); for (const v of r0 ? [p, P, Q, p, Q, q] : [p, P, Q]) out.push(x + v[0], y, z + v[1], ...c, a); } }
    const MARK = { own: [[1, .8, .25], .16, 1], go: [[.12, .92, 1], .34, 1], foe: [[1, .25, .16], .32, 1], sel: [[1, 1, 1], .24, 1] };
    function frame(now) {
      if (dead) return; if (!canvas.isConnected) { stop(); return; } requestAnimationFrame(frame);
      if (!ready || !view) return; const t = (now - time0) / 1000; let moving = movers.length > 0; const list = [{ m: 'land', x: 0, z: 0, s: 1 }, { m: 'edge', x: 0, z: 0, s: 1 }]; rule.forEach((o, r) => { if (o >= 0) list.push({ m: 'rule' + r, x: 0, z: 0, s: 1 }); });
      for (const f of figs.values()) { const age = now - f.born; if (f.gone) { const k = clamp((now - f.gone) / 260, 0, 1); if (k >= 1) { figs.delete(f.key); moving = true; continue; } moving = true; list.push({ ...f, s: f.s * (1 - k), tilt: k * .9 }); continue; }
        let x = f.x, z = f.z; if (f.slide) { const k = ease(clamp((now - f.slide) / 280, 0, 1)); x = f.px + (f.x - f.px) * k; z = f.pz + (f.z - f.pz) * k; if (k < 1) moving = true; else f.slide = 0; f.cx = x; f.cz = z; }
        let y = 0, s = f.s; if (age < 420) { const k = clamp(age / 420, 0, 1); y = (1 - ease(k)) * 1.1; s *= ease(Math.min(1, k * 1.6)); moving = true; } list.push({ ...f, x, z, y, s, hot: f.hot ? .55 + .35 * Math.sin(t * 4) : 0 }); }
      for (const p of props) { if (p.rise && p.y < -.01) { p.y = Math.min(-.01, p.y + (.03 - p.y) * .09); moving = true; } if (p.open !== undefined) { const to = owners[p.open] >= 0 || buried[p.open] || built[p.open] ? 0 : p.full; if (Math.abs(p.s - to) > .005) { p.s += (to - p.s) * .2; moving = true; } else p.s = to; } list.push(p); }
      for (const m of movers) { const n = m.path.length - 1, k = clamp((now - m.t0) / m.ms, 0, 1) * (n - (m.stop || 0)), a = Math.min(n - 1, Math.floor(k)), u = k - a, A0 = at(m.path[a]), B0 = at(m.path[a + 1]), dx = B0[0] - A0[0], dz = B0[1] - A0[1], yaw = Math.atan2(dx, dz); for (const f of m.figs) list.push({ ...f, x: A0[0] + dx * u + f.x, z: A0[1] + dz * u + f.z, y: Math.abs(Math.sin(u * Math.PI * 2 + (f.x * 3))) * .12 * (k >= n - (m.stop || 0) ? 0 : 1) + Math.sin(u * Math.PI) * .12, yaw: yaw * .75 }); if (now - m.t0 >= m.ms && m.done) { const d = m.done; m.done = null; d(); } }
      const still = !moving && !dirty, busy = !still || turned; turned = false; if (!busy && (calm || slow > 3 || now - last < 48 || document.querySelector('#modal.on'))) return; const gap = now - last; last = now;
      if (busy && gap > 70 && gap < 400) { if (++slow === 12 && dpr > 1) { dpr = 1; slow = 0; resize(); } } else if (slow && gap < 40) slow -= .25;
      const under = [], glow = []; owners.forEach((o, i) => { if (o < 0) return; const [x, z] = at(i), c = rgb(facOf(o).color); ringFlat(under, x, z, .775, .80, .03, [.03, .02, .05], .6); ringFlat(under, x, z, .80, .945, .03, c, 1); ringFlat(under, x, z, 0, .775, .045, c, .2); });
      const pulse = .72 + .28 * Math.sin(t * 4); for (const i in marks) { const [k, aimed] = marks[i].split(' '), M = MARK[k]; if (!M) continue; const [x, z] = at(+i); ringFlat(under, x, z, 0, .87, .05, M[0], M[1] * (aimed ? 1.7 : pulse)); ringFlat(under, x, z, .9, .985, .052, M[0], M[2] * (k === 'sel' || aimed ? 1 : pulse)); }
      const rt = [Math.cos(cam.yaw), -Math.sin(cam.yaw)]; E.HEX.forEach((h, i) => { if (!h.nexus) return; const [x, z0] = at(i), z = z0 - .5, a = .62 + .12 * Math.sin(t * 1.1 + i), c = owners[i] >= 0 ? rgb(facOf(owners[i]).color) : [1, .93, .78], quad = (w0, w1, y0, y1, a0) => { const v = (s, w, y, al) => [x + rt[0] * w * s, y, z + rt[1] * w * s, ...c, al]; for (const s of [1, -1]) glow.push(...v(0, 0, y0, a0), ...v(s, w0, y0, 0), ...v(s, w1, y1, 0), ...v(0, 0, y0, a0), ...v(s, w1, y1, 0), ...v(0, 0, y1, 0)); }; quad(.3, .42, .1, 2.6, a); });
      R.draw({ figs: list, view: view.m, eye: view.eye, radius: 8.6, time: calm ? 0 : t, shadow: !still, flat: [[0, under], [1, glow]] }); if (dirty) dirty--;
    }
    load().then(() => { ready = true; dirty = 3; }); requestAnimationFrame(frame);
    function stop() { if (dead) return; dead = true; ro.disconnect(); R.free(); }

    let first = true, arrived = null;
    const api = {
      at, point, stop, project: i => corner0(i), get cam() { return cam; },
      // show a state; figures that appear drop in, figures that leave shrink away
      // secrets: for each hex the token face to show, or nothing
      sync(S, secrets) {
        E.NEXUS.forEach(n => { const p = E.castleOf(S, n), lv = p < 0 ? 0 : E.levelOf(S, n), is = p + '/' + lv, old = castles.get(n); if (p < 0 ? old === undefined : old === is) return; const [x, z] = at(n);      // the castle ring closes around the whole Nexus hex
          for (let i = props.length; i--;) if (props[i].nx === n || props[i].castle === n) props.splice(i, 1);
          if (p < 0) castles.delete(n); else { castles.set(n, is); props.push({ m: lv ? 'b_citadel' : 'castle', castle: n, x, z, y: first || calm || old !== undefined ? -.01 : -.5, rise: 1, s: 1, yaw: 0, c: rgb(facOf(p).color) }); } dirty = 2; });
        for (let r = 0; r < 7; r++) { const o = E.ruler(S, r); if (o !== rule[r]) { rule[r] = o; if (o >= 0) R.raw('rule' + r, borders(r, rgb(facOf(o).color).map(v => v * v * .8))); dirty = 2; } }
        const now = performance.now(), want = new Set(); built = (S.b || []).map((b, i) => (E.HEX[i].nexus ? '' : b));
        // a building stands at the back of its hex, in the colour of whoever holds it or has its Nexus; grey when nobody does
        built.forEach((b, i) => { const o = S.hex[i].o, w = b ? E.buildOwner(S, i) : -1, lv = b ? E.levelOf(S, i) : 0, id = b ? b + o + '/' + w + '/' + lv : '', old = houses.get(i); if ((old || '') === id) return; for (let k = props.length; k--;) if (props[k].house === i) props.splice(k, 1); dirty = 2; if (!b) return houses.delete(i); houses.set(i, id); const [x, z] = at(i);
          props.push({ m: 'b_' + b, house: i, x: x + (o < 0 ? 0 : .4), z: z + (o < 0 ? .02 : -.2), y: first || calm || (old && old.startsWith(b)) ? -.01 : -.5, rise: 1, s: (o < 0 ? 1 : .86) * (.8 + lv * .12), yaw: o < 0 ? 0 : -.2, c: w < 0 ? [.62, .6, .64] : rgb(facOf(w).color) }); });
        for (const i of houses.keys()) if (!built[i]) { for (let k = props.length; k--;) if (props[k].house === i) props.splice(k, 1); houses.delete(i); dirty = 2; }
        owners = S.hex.map(h => h.o); buried = secrets || [];
        // a secret token lies in the middle of a free hex, and behind the figures of a Group
        buried.forEach((k, i) => { if (!k) return; const key = 'tok' + i + k, held = owners[i] >= 0, [x, z] = at(i), nx = x + (held ? -.42 : 0), nz = z + (held ? -.34 : .06), old = figs.get(key); want.add(key); if (old && !old.gone) { if (Math.abs(old.x - nx) > .001) { old.px = old.x; old.pz = old.z; old.slide = now; old.x = nx; old.z = nz; old.s = held ? .8 : 1.12; } return; } figs.set(key, { key, k: 'tok', hex: -1, m: 'tok_' + k, x: nx, z: nz, s: held ? .8 : 1.12, yaw: 0, c: [1, 1, 1], born: first || calm ? -1e9 : now }); });
        S.hex.forEach((h, i) => { if (h.o < 0) return; const F = facOf(h.o), [x, z] = at(i); for (const f of stand(h, F.key, rgb(F.color))) { const key = i + ':' + h.o + ':' + f.k; want.add(key); const old = figs.get(key), nx = x + f.x, nz = z + f.z; if (old && !old.gone) { if (Math.abs(old.x - nx) + Math.abs(old.z - nz) > .001) { old.px = old.cx === undefined ? old.x : old.cx; old.pz = old.cz === undefined ? old.z : old.cz; old.slide = now; old.x = nx; old.z = nz; } continue; } figs.set(key, { ...f, key, hex: i, x: nx, z: nz, born: first || calm || arrived === i ? -1e9 : now }); } });
        for (const f of figs.values()) if (!want.has(f.key) && !f.gone) f.gone = calm || f.hex === arrived ? -1e9 : now; first = false; arrived = null; movers = []; dirty = 2;
      },
      mark(m, hot) { marks = m || {}; for (const f of figs.values()) f.hot = hot && f.hex === hot.hex && (f.k === 'h' ? hot.f.h : f.k[0] === 'm' ? hot.f.m.includes(+f.k.slice(1)) : f.k[0] === 'd' ? +f.k.slice(1) * 5 < hot.f.a : +f.k.slice(1) < hot.f.a % 5); turned = true; },
      // walk a force along a path; with short=true it stops at the edge of the last hex, ready to fight
      move(path, f, owner, ms, short) {
        const F = facOf(owner), src = [...figs.values()].filter(q => q.hex === path[0] && !q.gone && (q.k[0] === 'a' || q.k[0] === 'd')), stay = src.reduce((t, q) => t + (q.k[0] === 'd' ? 5 : 1), 0) - f.a;
        for (const q of src) if (+q.k.slice(1) >= (q.k[0] === 'd' ? Math.floor(stay / 5) : stay % 5)) figs.delete(q.key); if (f.h) figs.delete(path[0] + ':' + owner + ':h'); f.m.forEach(id => figs.delete(path[0] + ':' + owner + ':m' + id));
        return new Promise(done => { movers = [{ path, figs: stand(f, F.key, rgb(F.color)), t0: performance.now(), ms, stop: short ? .42 : 0, done }]; arrived = short ? null : path[path.length - 1]; setTimeout(done, ms + 500); });
      },
      turn(dx, dy) { cam.yaw -= dx * .006; cam.pitch = clamp(cam.pitch + dy * .005, .45, 1.45); if (cam.zoom <= 1) refit(); aim(); },
      pan(dx, dy) { const a = ground(W / 2, H / 2), b = ground(W / 2 - dx, H / 2 - dy); cam.x = clamp(cam.x + b[0] - a[0], -6, 6); cam.z = clamp(cam.z + b[1] - a[1], -6, 6); aim(); },
      zoom(k, px, py) { const z = clamp(cam.zoom * k, 1, 4.5), a = px === undefined ? null : ground(px, py); cam.zoom = z; if (z === 1) { cam.x = cam.z = 0; refit(); } aim(); if (a && z > 1) { const b = ground(px, py); cam.x = clamp(cam.x + a[0] - b[0], -6, 6); cam.z = clamp(cam.z + a[1] - b[1], -6, 6); aim(); } },
      reset() { cam = { yaw: 0, pitch: .84, zoom: 1, x: 0, z: 0 }; refit(); aim(); },
    };
    const corner0 = i => { const [x, z] = at(i); return [0, 1, 2, 3, 4, 5].map(k => { const c = corner(k, .97); return point(x + c[0], 0, z + c[1]); }); };
    resize(); return api;
  }

  /* ================= studio: portraits and the battle diorama ================= */
  let studio = null, sc = null; const shots = {};
  function getStudio() { if (!studio) { sc = document.createElement('canvas'); studio = core(sc, 1024); } return studio; }
  const size = (w, h) => { if (sc.width !== w || sc.height !== h) { sc.width = w; sc.height = h; } };
  function shoot(name, color, px) {
    const R = getStudio(), m = RAW[name], h = m.hi[1], w = Math.max(m.hi[0] - m.lo[0], m.hi[2] - m.lo[2]), r = Math.max(h, w * .92, (m.b ? m.b[0] * (AURA[name] ? 2.9 : 2.2) : 0)) / 2 + .02; size(px, px);
    const c = camera([0, h / 2 - .05, 0], 0, .3, r * 5.8, .42, 1); R.draw({ figs: [{ m: name, x: 0, z: 0, s: 1, yaw: .45, c: rgb(color) }], view: c.m, eye: c.eye, radius: 1.5, center: [0, .5, 0], time: 1.2 });
  }
  // gives an <img>; it fills in as soon as the portrait exists
  function img(name, color, cls, alt) { const k = name + color; if (!shots[k]) shots[k] = { url: '' }; const s = shots[k]; if (!s.url && !s.wait) { s.wait = load().then(() => new Promise(res => { shoot(name, color, 288); const c = document.createElement('canvas'); c.width = c.height = 288; c.getContext('2d').drawImage(sc, 0, 0); c.toBlob(b => { s.url = URL.createObjectURL(b); document.querySelectorAll(`img[data-fig="${k}"]`).forEach(e => { e.src = s.url; }); res(); }); })); }
    return `<img class="fig ${cls || ''}" data-fig="${k}" ${s.url ? `src="${s.url}"` : 'src="data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA="'} alt="${alt || ''}" draggable="false">`; }

  // two groups face each other on the terrain they fight for
  function duel(canvas, b, facOf) {
    let done = false, t0 = performance.now(); const ctx = canvas.getContext('2d'), k = KINDS.indexOf(b.kind), px = Math.min(2, devicePixelRatio || 1), W = canvas.width = Math.round(canvas.clientWidth * px), H = canvas.height = Math.round(canvas.clientHeight * px), ctl = { finish() { done = true; t0 = performance.now(); } }; if (!W || !H) return ctl;
    const line = (X, s) => { const F = facOf(X.p), out = [], c = rgb(F.color), yaw = -s * 1.15; const left = X.a - (X.loss || 0), big = Math.floor(X.a / 5), wide = big ? .52 : 0;
      // losses are exchanged: a Dragon that breaks leaves the armies that are still alive
      for (let i = 0; i < big; i++) out.push({ m: 'dragon', x: s * (.62 + (i % 2) * .16), z: .52 - i * .58, s: .8, c, yaw, n: 0, lost: i >= Math.floor(left / 5) ? 1 : 0, gone: 1 });
      for (let i = 0; i < 4; i++) { const was = i < X.a % 5, will = i < left % 5; if (was || will) out.push({ m: 'army_' + F.key, x: s * (.5 + wide * 1.15 + (i % 2) * .36), z: .62 - i * .31, s: .68, c, yaw, n: 0, lost: will ? 0 : 1, fresh: was ? 0 : 1 }); }
      if (X.h) out.push({ m: 'hero_' + F.key, x: s * (1.28 + wide), z: .34, s: .92, c, yaw }); X.m.forEach((id, i) => out.push({ m: 'm' + id, x: s * ((X.h || i ? 1.5 : 1.35) + wide), z: X.h ? -.42 - i * .5 : -.05 - i * .7, s: .86, c, yaw })); return out; };
    const A0 = line(b.at, -1), B0 = line(b.df, 1);
    load().then(() => { const R = getStudio(), n = 'duel' + k; (function fr(now) {
      if (!canvas.isConnected) return; const t = (now - t0) / 1000, p = calm ? 1 : clamp(t / .6, 0, 1), figs = []; if (!R.has(n)) R.raw(n, land([[-.866, 0, k], [.866, 0, k]], 1.1)); figs.push({ m: n, x: 0, z: 0, s: 1.12 });
      [[A0, -1, 'at'], [B0, 1, 'df']].forEach(([L, s, w]) => { const lost = done && b.result !== 'tie' && b.result !== w; L.forEach((f, i) => { const q = { ...f }; if (f.fresh) q.s = done ? f.s * ease(p) : 0; if (!done) { const j = calm ? 0 : Math.abs(Math.sin(t * 9 + i * 1.7)); q.x += s * (.55 * (1 - ease(p)) - j * .05); q.y = j * .07; } else if (f.n < f.lost) { q.tilt = -ease(p) * (f.gone ? .6 : 1.45); q.y = .05 * p; if (f.gone) q.s = f.s * (1 - ease(p)); } else { if (lost) q.x += s * .22 * ease(p); else if (b.result === w) q.y = calm ? 0 : Math.abs(Math.sin(Math.min(t, 1.2) * 7.8 + i)) * .1; } figs.push(q); }); });
      const c = camera([0, .22, 0], 0, .5, 6 * Math.max(1, 2.35 / (W / H)), .42, W / H); size(W, H); R.draw({ figs, view: c.m, eye: c.eye, radius: 3.2, time: t, landShadow: false }); ctx.clearRect(0, 0, W, H); ctx.drawImage(sc, 0, 0); requestAnimationFrame(fr);
    })(performance.now()); });
    return ctl;
  }

  root.SEPH.board3d = { ok, load, board, img, duel, MODELS };
})(window);
