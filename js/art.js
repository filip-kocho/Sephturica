/* SEPHTURICA artwork: every icon and terrain drawing is inline SVG, so the game needs no downloads. */
(function (root) {
  'use strict';
  const E = root.SEPH.engine;
  const R = 46, W = Math.sqrt(3) * R;
  const pos = E.HEX.map(h => ({ x: W * (h.q + h.r / 2), y: 1.5 * R * h.r }));
  const hexPts = r => [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 180 * (60 * i - 90); return (r * Math.cos(a)).toFixed(1) + ',' + (r * Math.sin(a)).toFixed(1); }).join(' ');

  const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r || 2.2}" fill="#120c1c"/>`;
  const ln = (d, w) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w || 3}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const cut = (d, w) => `<path d="${d}" fill="none" stroke="#120c1c" stroke-width="${w || 2}" stroke-linecap="round"/>`;
  const f = d => `<path d="${d}" fill="currentColor"/>`;
  const MON = [
    f('M7 31 12 13 19 19 30 18 43 27 40 33 29 34 24 43H11Z') + eye(27, 24) + cut('M30 30H39', 1.6),
    f('M9 8 18 14Q24 12 30 14L39 8V28Q37 42 24 45 11 42 9 28Z') + '<circle cx="18" cy="23" r="5.4" fill="#120c1c"/><circle cx="30" cy="23" r="5.4" fill="#120c1c"/><circle cx="18" cy="23" r="2" fill="currentColor"/><circle cx="30" cy="23" r="2" fill="currentColor"/>' + cut('M24 28V32', 3),
    f('M5 27Q9 13 24 12L27 5 32 13Q41 18 44 28L41 34 33 33Q30 41 20 41L8 37Z') + eye(31, 22) + cut('M29 29Q35 31 37 24', 2.6),
    f('M5 34Q5 23 13 21 12 11 20 13 24 17 28 13 36 11 35 21 43 23 43 34 36 43 24 43 12 43 5 34Z') + eye(17, 18, 2.6) + eye(31, 18, 2.6) + cut('M12 32Q24 39 36 32'),
    f('M7 6 18 16H30L41 6 39 26 24 44 9 26Z') + cut('M15 24 20 27M33 24 28 27', 2.6) + eye(24, 39, 2),
    f('M9 21Q11 7 24 7T39 21L42 30 33 28 28 27 27 41Q24 45 21 41L20 27 15 28 6 30Z') + ln('M14 30Q10 42 18 43M34 30Q38 42 30 43', 2.6) + eye(18, 20) + eye(30, 20),
    f('M17 21H31L28 36 24 43 20 36Z') + ln('M20 22Q9 18 10 5M11 14 4 10M16 19V9M28 22Q39 18 38 5M37 14 44 10M32 19V9', 2.6) + eye(21, 27, 1.6) + eye(27, 27, 1.6),
    ln('M7 43Q6 25 20 27 32 29 32 17', 9) + '<circle cx="32" cy="13" r="10" fill="currentColor"/><path d="M32 5 34 11 40 13 34 15 32 21 30 15 24 13 30 11Z" fill="#120c1c"/>',
    f('M10 42Q5 22 17 11 28 4 36 13L44 22 36 24Q32 28 35 35L28 31 25 42Z') + eye(30, 17) + cut('M13 34Q14 26 19 22M18 38Q19 31 23 27', 1.8),
    ln('M24 44V16M22 44Q10 38 10 20M26 44Q38 38 38 20', 5.5) + f('M17 14 24 5 31 14 24 19ZM3 18 10 9 17 18 10 23ZM31 18 38 9 45 18 38 23Z') + eye(24, 13, 1.7) + eye(10, 17, 1.7) + eye(38, 17, 1.7),
    f('M5 23 14 18 9 6 22 14 31 6V16L45 26 42 32 30 31 37 37 24 38 13 45 16 34Z') + eye(28, 21, 2.2) + cut('M33 27H41', 1.6),
    f('M18 5H30V13H39L44 26 39 40H33V29H31V44H17V29H15V40H9L4 26 9 13H18Z') + cut('M21 9H27', 2.4) + cut('M24 18V26M20 22H28', 2),
    f('M24 45 20 32Q6 32 3 9 12 19 19 19 18 10 24 3 30 10 29 19 36 19 45 9 42 32 28 32Z') + eye(24, 13, 1.8) + cut('M24 22V36M17 24 21 29M31 24 27 29', 1.7),
    f('M12 43 6 37 11 14Q24 1 37 14L42 37 36 43Z') + '<path d="M17 17H31V28Q24 38 17 28Z" fill="#120c1c"/>' + ln('M20 22H21.5M26.5 22H28M22 29H26', 2) ,
    f('M11 22Q11 4 24 4T37 22L34 29H14Z') + ln('M15 28Q15 38 6 40M20 29Q21 40 14 45M28 29Q27 40 34 45M33 28Q33 38 42 40', 3.4) + eye(19, 20, 2.6) + eye(29, 20, 2.6),
  ];
  const SUIT = {
    march: f('M10 42V6H14V9Q24 4 30 9T42 9V27Q36 32 29 27T14 27V42Z'),
    recruit: f('M24 4 41 10V23Q40 37 24 45 8 37 7 23V10Z') + cut('M24 13V34M15 22H33', 4),
    gather: f('M24 3 35 18 24 45 13 18Z') + cut('M13 18H35M24 3V45', 1.4) + f('M8 25 12 32 8 44 4 32ZM40 25 44 32 40 44 36 32Z'),
    spy: f('M3 24Q24 4 45 24 24 44 3 24Z') + '<circle cx="24" cy="24" r="8" fill="#120c1c"/><circle cx="24" cy="24" r="3.2" fill="currentColor"/>',
  };
  const CREST = {
    covenant: f('M24 3Q37 12 35 27L40 44 24 38 8 44 13 27Q11 12 24 3Z') + '<path d="M18 24Q24 16 30 24 24 31 18 24Z" fill="#120c1c"/>' ,
    pact: f('M24 3Q42 15 36 32 32 39 26 39V45H22V39Q16 39 12 32 6 15 24 3Z') + cut('M24 14V38M24 24 31 18M24 30 16 23', 2.2),
    legion: f('M24 3 28 13 38 9 34 20 45 24 34 28 38 39 28 35 24 45 20 35 10 39 14 28 3 24 14 20 10 9 20 13Z') + cut('M24 16V32M17 24H31', 2.4),
    emberborn: f('M25 2Q28 13 36 20 44 32 33 41 24 47 15 41 4 32 14 19 16 24 19 25 18 12 25 2Z') + '<path d="M24 24Q32 33 24 41 16 34 24 24Z" fill="#120c1c"/>',
  };
  Object.assign(CREST, {
    sunspire: '<circle cx="24" cy="24" r="11" fill="currentColor"/>' + ln('M24 3V9M24 39V45M3 24H9M39 24H45M9 9 13.500 13.500M34.500 34.500 39 39M39 9 34.500 13.500M13.500 34.500 9 39', 4) + eye(24, 24, 4),
    mirekin: f('M16 20Q24 15 32 20L31 34 24 43 17 34Z') + ln('M16 20Q5 17 8 4M32 20Q43 17 40 4', 5) + eye(20.5, 26) + eye(27.5, 26),
    cradle: f('M8 7H40V26Q37 39 24 45 11 39 8 26Z') + cut('M24 11V39M13 21H35', 4),
  });
  const svg = (inner, cls, style) => `<svg viewBox="0 0 48 48" class="${cls || 'ic'}" ${style ? `style="${style}"` : ''} aria-hidden="true">${inner}</svg>`;
  const SIGIL = f('M24 2 30 17 46 18 33 28 38 44 24 35 10 44 15 28 2 18 18 17Z');
  const AE = f('M24 2 38 18 24 46 10 18Z') + '<path d="M24 2 38 18H10Z" fill="#fff" opacity=".35"/>';

  /* ---------- dice symbols. Each sword adds 1, each skull kills one enemy army and adds nothing, a faint cross is a miss ---------- */
  const SWORD = 'M24 1 28.200 8V28.500H19.800V8ZM13 29.500H35L33.500 34H14.500ZM21.800 34H26.200V41H21.800ZM24 40.500A3.600 3.600 0 1 1 23.990 40.500Z';
  const SKULL = 'M24 7C35 7 40 14 40 22.500 40 28 37.500 31 34.500 32.500V39.500H29.500V36H26V39.500H22V36H18.500V39.500H13.500V32.500C10.500 31 8 28 8 22.500 8 14 13 7 24 7Z';
  const HOLES = 'M17.500 18.500A4.600 4.600 0 1 1 17.490 18.500ZM30.500 18.500A4.600 4.600 0 1 1 30.490 18.500ZM24 27.500 26.200 32H21.800Z';
  const CROSS = 'M17.500 14.500 24 21 30.500 14.500 33.500 17.500 27 24 33.500 30.500 30.500 33.500 24 27 17.500 33.500 14.500 30.500 21 24 14.500 17.500Z';
  const SWORDS = { 0: [], 1: [40], 2: [42, -42], 3: [0, 56, -56], D: [], DD: [], HD: [40] };
  const SKULLS = { D: [[24, 24.500, .96]], DD: [[14, 19, .6], [34, 30, .6]], HD: [[24, 24, .7]] };      // x, y, size
  const LABEL = { 0: 'Miss', 1: 'Hit: +1', 2: 'Double Hit: +2', 3: 'Triple Hit: +3', D: 'Death: kills 1 army', DD: 'Double Death: kills 2 armies', HD: 'Hit and Death: +1 and kills 1 army' };
  function die(face, cls, style) {
    const skull = (SKULLS[face] || []).map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s}) translate(-24 -23)"><path d="${SKULL}" fill="var(--kill)" stroke="var(--face)" stroke-width="5" paint-order="stroke"/><path d="${HOLES}" fill="var(--face)"/></g>`).join('');
    const inner = (face === 0 ? `<path d="${CROSS}" fill="currentColor" opacity=".32"/>` : '') + SWORDS[face].map(r => `<path d="${SWORD}" transform="rotate(${r} 24 24)" fill="currentColor" stroke="var(--face)" stroke-width="1.400" paint-order="stroke"/>`).join('') + skull;
    return `<span class="die ${cls || ''} f${face}" ${style ? `style="${style}"` : ''} title="${LABEL[face]}"><svg viewBox="0 0 48 48" role="img" aria-label="${LABEL[face]}">${inner}</svg></span>`;
  }
  // a whole die in short: its shape, then each different face and how often it appears
  const SHAPE = { 4: 'M24 5 45 42H3Z', 6: 'M8 8H40V40H8Z', 8: 'M24 2 45 24 24 46 3 24Z', 10: 'M24 2 46 20 40 34 24 46 8 34 2 20Z', 12: 'M24 2 46 18 38 44H10L2 18Z', 20: 'M24 2 44 13V35L24 46 4 35V13Z' };
  function dieRow(all, cls, style) {
    const n = {}; all.forEach(f => { n[f] = (n[f] || 0) + 1; }); const k = all.length;
    return `<span class="dshape" style="${style || ''}" title="${k}-sided die"><svg viewBox="0 0 48 48"><path d="${SHAPE[k]}"/><text x="24" y="${k === 4 ? 37 : 30}" text-anchor="middle">${k}</text></svg></span>` + [0, 1, 2, 3, 'HD', 'D', 'DD'].filter(f => n[f]).map(f => `<span class="fcount">${die(f, cls, style)}<i>${n[f]}</i></span>`).join('');
  }
  // the same symbols on a canvas, for the 3D dice
  function drawFace(x, face, c) {
    const p = d => new Path2D(d); if (face === 0) { x.fillStyle = c.miss; x.fill(p(CROSS)); }
    SWORDS[face].forEach(r => { x.save(); x.translate(24, 24); x.rotate(r * Math.PI / 180); x.translate(-24, -24); x.strokeStyle = c.gap; x.lineWidth = 2; x.stroke(p(SWORD)); x.fillStyle = c.sword; x.fill(p(SWORD)); x.restore(); });
    for (const [sx, sy, k] of SKULLS[face] || []) { x.save(); x.translate(sx, sy); x.scale(k, k); x.translate(-24, -23); x.strokeStyle = c.gap; x.lineWidth = 6; x.lineJoin = 'round'; x.stroke(p(SKULL)); x.fillStyle = c.skull; x.fill(p(SKULL)); x.fillStyle = c.gap; x.fill(p(HOLES)); x.restore(); }
  }

  /* ---------- terrain ---------- */
  const FILL = { ember: ['#7a2f17', '#3b1410'], frost: ['#86a7bb', '#476276'], verdant: ['#3f7440', '#1d3f29'], desert: ['#c79a4e', '#805728'],
    mire: ['#4c5a35', '#262f25'], stone: ['#7d746b', '#423d3d'], void: ['#4b2c86', '#1c1038'] };
  function deco(t, i, nexus) {
    let seed = i * 7919 + 13; const rr = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const spots = nexus ? [[-27, 8], [27, 8], [-18, -24], [20, -24]] : [[-21, -19], [2, -27], [22, -16], [-28, 4], [28, 6], [0, -8]];
    return spots.map(([x, y]) => {
      x += (rr() - .5) * 7; y += (rr() - .5) * 6; const k = .8 + rr() * .45; let g = '';
      if (t === 'ember') g = rr() > .45 ? '<path d="M-11 8-4-7 0-4 4-7 11 8Z" fill="#2b0f0c"/><path d="M-3-6 0 3 3-6 1 8-1 8Z" fill="#ff7a2c"/>' : '<path d="M-8 3-2 0 2 4 9 1" stroke="#ff9a42" stroke-width="1.800" fill="none" opacity=".85"/>';
      if (t === 'frost') g = rr() > .35 ? '<path d="M-11 8 0-12 11 8Z" fill="#4f6d81"/><path d="M0-12-5-3-1-5 2-1 5-3Z" fill="#f2faff"/><path d="M0-12 11 8H2Z" fill="#000" opacity=".16"/>' : '<path d="M0-6V6M-5-3 5 3M5-3-5 3" stroke="#e9f6ff" stroke-width="1.500" opacity=".8"/>';
      if (t === 'verdant') g = '<path d="M-1 8V2H1V8Z" fill="#2b1c10"/><path d="M0-12 8 3H-8Z" fill="#1b4a2a"/><path d="M0-12 8 3H1Z" fill="#2f7a3f"/>' + (rr() > .5 ? '<path d="M8-5 14 7H2Z" fill="#256436"/>' : '');
      if (t === 'desert') g = rr() > .25 ? '<path d="M-12 5Q-3-7 12 5Z" fill="#9b6c30"/><path d="M-12 5Q-3-7 2-2-3 1-2 5Z" fill="#e3b969"/>' : '<path d="M0 6V-7M0 0H-4V-4M0 2H4V-2" stroke="#4d6a34" stroke-width="2.400" fill="none" stroke-linecap="round"/>';
      if (t === 'mire') g = rr() > .45 ? '<ellipse rx="11" ry="4.500" cy="3" fill="#16211f"/><ellipse rx="6" ry="1.600" cy="2" fill="#7f9a55" opacity=".5"/>' : '<path d="M-4 7Q-5 0-7-6M0 7V-10M4 7Q4 0 8-5" stroke="#93a45a" stroke-width="1.700" fill="none" stroke-linecap="round"/>';
      if (t === 'stone') g = '<path d="M-10 8-8-4-2-9 3-5 9 0 11 8Z" fill="#57504c"/><path d="M-8-4-2-9 3-5-3 0Z" fill="#a79c8f"/><path d="M3-5 9 0 11 8H2Z" fill="#000" opacity=".22"/>';
      if (t === 'void') g = rr() > .4 ? '<path d="M0-12 5 0 1 9-4 1Z" fill="#8d62e8"/><path d="M0-12 1 9-4 1Z" fill="#cfb3ff" opacity=".7"/>' : '<circle r="1.500" fill="#e7dbff"/><circle cx="7" cy="-4" r="1" fill="#b998ff"/><circle cx="-6" cy="5" r="1.200" fill="#b998ff"/>';
      return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(2)})">${g}</g>`;
    }).join('');
  }
  const CRYSTAL = '<ellipse cy="7" rx="17" ry="6" fill="#0d0718" opacity=".55"/><path class="beam" d="M-5 0-9-40H9L5 0Z" fill="url(#beam)"/><path d="M0-30 9-10 0 8-9-10Z" fill="#b995ff"/><path d="M0-30 9-10H0Z" fill="#f2e9ff"/><path d="M0-10H9L0 8Z" fill="#7d4fe0"/><path d="M-13-8-9 2-13 8-17 2ZM13-8 17 2 13 8 9 2Z" fill="#9a71f0"/>';
  function mapStatic(terr) {
    let grad = '', hx = '', edge = '';
    for (const t in FILL) grad += `<radialGradient id="t-${t}" cx="50%" cy="38%" r="72%"><stop offset="0" stop-color="${FILL[t][0]}"/><stop offset="1" stop-color="${FILL[t][1]}"/></radialGradient>`;
    E.HEX.forEach((h, i) => {
      const t = terr[i], p = pos[i];
      hx += `<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})"><polygon points="${hexPts(R - .6)}" fill="url(#t-${t})"/>${deco(t, i, h.nexus)}${h.nexus ? `<g transform="translate(0 -12)">${CRYSTAL}</g>` : ''}</g>`;
      for (let k = 0; k < 6; k++) {       // golden border between realms
        const a0 = Math.PI / 180 * 60 * k, nx = p.x + W * Math.cos(a0 + 0), ny = p.y + W * Math.sin(a0);
        const j = pos.findIndex(q => Math.abs(q.x - nx) < 3 && Math.abs(q.y - ny) < 3);
        if (j >= 0 && E.HEX[j].realm === h.realm) continue;
        const c = a => `${(p.x + R * Math.cos(a)).toFixed(1)} ${(p.y + R * Math.sin(a)).toFixed(1)}`;
        edge += `M${c(a0 - Math.PI / 6)}L${c(a0 + Math.PI / 6)}`;
      }
    });
    return `<defs>${grad}<linearGradient id="beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e6d6ff" stop-opacity=".9"/><stop offset="1" stop-color="#a56bff" stop-opacity="0"/></linearGradient></defs>
      ${hx}<path d="${edge}" stroke="#1a1020" stroke-width="7" stroke-linecap="round"/><path d="${edge}" stroke="#c9a15a" stroke-width="2.200" stroke-linecap="round"/>`;
  }
  // outline of a Realm, pulled in a little from the golden border
  const realmEdge = r => { const c = pos[r * 7]; let d = ''; for (let i = r * 7; i < r * 7 + 7; i++) for (let k = 0; k < 6; k++) {
    const p = pos[i], a0 = Math.PI / 3 * k, nx = p.x + W * Math.cos(a0), ny = p.y + W * Math.sin(a0), j = pos.findIndex(q => Math.abs(q.x - nx) < 3 && Math.abs(q.y - ny) < 3); if (j >= 0 && E.HEX[j].realm === r) continue;
    const q = a => { const x = p.x + R * Math.cos(a) - c.x, y = p.y + R * Math.sin(a) - c.y, m = 1 - 4.5 / Math.hypot(x, y); return (c.x + x * m).toFixed(1) + ' ' + (c.y + y * m).toFixed(1); }; d += 'M' + q(a0 - Math.PI / 6) + 'L' + q(a0 + Math.PI / 6); } return d; };
  const xs = pos.map(p => p.x), ys = pos.map(p => p.y);
  const viewBox = [Math.min(...xs) - W / 2 - 8, Math.min(...ys) - R - 8, Math.max(...xs) - Math.min(...xs) + W + 16, Math.max(...ys) - Math.min(...ys) + 2 * R + 16].map(v => v.toFixed(0)).join(' ');

  root.SEPH.art = { R, pos, realmEdge, hexPts, viewBox, mapStatic, die, dieRow, drawFace, svg, FILL,
    monster: (id, c, st) => svg(MON[id], c, st), suit: (k, c, st) => svg(SUIT[k], c, st), crest: (k, c, st) => svg(CREST[k], c, st),
    sigil: c => svg(SIGIL, c || 'ic sg'), ae: c => svg(AE, c || 'ic aeic'), spy: (c, st) => svg(SUIT.spy, c, st),
    raw: { MON, CREST, SPY: SUIT.spy } };
})(window);
