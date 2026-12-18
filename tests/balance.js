/* Pools many self-played games over several processes.
   node tests/balance.js [games per player count] ['{"nexusDefense":1}' ...more settings to compare] */
const { spawn } = require('child_process'), os = require('os'), path = require('path');
const N = +process.argv[2] || 200, sets = process.argv.slice(3); if (!sets.length) sets.push('{}');
const F = Object.keys(require('../js/data.js').FACTIONS), CHUNK = 25, jobs = [], sum = {};
for (const ov of sets) for (const n of [2, 3, 4]) for (let k = 0; k < N; k += CHUNK) jobs.push({ ov, n });
let failed = 0;
const run = () => { const j = jobs.shift(); if (!j) return Promise.resolve(); return new Promise(done => {
  const c = spawn(process.execPath, [path.join(__dirname, 'sim.js'), CHUNK, 0, j.n], { env: { ...process.env, OV: j.ov, RAW: '1' } }); let o = '';
  c.stdout.on('data', d => { o += d; }); c.stderr.on('data', d => { o += d; });
  c.on('close', code => { if (code) { failed++; console.log(o.slice(0, 600)); }
    const m = o.match(/RAW(.*)/); if (m) { const r = JSON.parse(m[1]), t = sum[j.ov + j.n] = sum[j.ov + j.n] || { win: {}, seen: {}, seat: [0, 0, 0, 0], rounds: [], battles: 0, atk: 0, nexus: 0 };
      F.forEach(f => { t.win[f] = (t.win[f] || 0) + (r.win[f] || 0); t.seen[f] = (t.seen[f] || 0) + (r.seen[f] || 0); }); r.seat.forEach((v, i) => { t.seat[i] += v; });
      t.rounds.push(...r.rounds); t.battles += r.battles; t.atk += r.atk; t.nexus += r.why.nexus || 0; } done(run()); }); }); };
Promise.all(Array.from({ length: Math.max(1, Math.min(10, os.cpus().length - 2)) }, run)).then(() => {
  for (const ov of sets) { console.log('\n' + ov); for (const n of [2, 3, 4]) { const t = sum[ov + n]; if (!t) continue; const g = t.rounds.length; t.rounds.sort((a, b) => a - b);
    console.log(`  ${n}p (${g}, even ${Math.round(100 / n)}%): ` + F.map(f => f + ' ' + Math.round(100 * t.win[f] / t.seen[f])).join('  ') + ` | seats ${t.seat.slice(0, n).map(v => Math.round(100 * v / g)).join('/')} | attacker ${Math.round(100 * t.atk / t.battles)}% | rounds ${t.rounds[g >> 1]}, max ${t.rounds[g - 1]} | Nexus wins ${Math.round(100 * t.nexus / g)}%`); } }
  console.log(failed ? '\nFAILED batches: ' + failed : '\nAll rule checks passed'); process.exit(failed ? 1 : 0);
});
