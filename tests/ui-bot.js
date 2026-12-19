/* Paste into the browser console on the title screen. Plays the human seats by clicking the real interface.
   await uiBot({ humans: 2, seats: 4 }) */
window.uiBot = async function (o) {
  const E = SEPH.engine, D = SEPH.debug, sleep = ms => new Promise(r => setTimeout(r, ms)), $ = q => document.querySelector(q);
  const errors = [], used = {}, tips = new Set(); const onErr = e => errors.push(String(e.message || e.reason)); addEventListener('error', onErr); addEventListener('unhandledrejection', onErr);
  localStorage.setItem('sephturica.speed', '30');
  const click = q => { const el = $(q); if (!el) throw new Error('missing ' + q); if (el.disabled) throw new Error('disabled ' + q); el.dispatchEvent(new MouseEvent('click', { bubbles: true })); };
  const until = async (f, what) => { for (let i = 0; i < 600; i++) { if (f()) return; if ($('[data-a=roll]')) click('[data-a=roll]'); if ($('[data-a=battleok]')) click('[data-a=battleok]'); if ($('[data-a=secretok]')) { click('[data-a=secretok]'); used.secretcard = (used.secretcard || 0) + 1; } await sleep(10); } throw new Error('timeout ' + what); };
  if (!o.learn) click('[data-a=newgame]');
  if (!o.learn) for (let i = 0; i < 4; i++) { const s = document.querySelectorAll('.seat select')[i]; s.value = i < o.humans ? '' : i < o.seats ? 'adept' : 'off'; s.dispatchEvent(new Event('change', { bubbles: true })); }
  click(o.learn ? '[data-a=learn]' : '[data-a=start]'); const t0 = Date.now(); let n = 0;
  const hex = i => click(`[data-hex="${i}"]`);
  try {
    while (D.S && D.S.winner < 0 && Date.now() - t0 < (o.ms || 25000)) {
      await until(() => D.S.winner >= 0 || (!D.U.busy && (D.U.curtain || !D.S.P[E.actor(D.S)].ai)), 'human turn');
      if (D.S.winner >= 0) break;
      if (D.U.curtain) { if (document.querySelectorAll('#hand .tile').length) throw new Error('hand visible behind curtain'); click('[data-a=ready]'); continue; }
      const S = D.S, a = SEPH.ai.next(S, 'adept'), log = JSON.stringify(Object.assign({}, S, { ev: 0 })); used[a.t + (a.op || '')] = (used[a.t + (a.op || '')] || 0) + 1; n++;
      const st = S.pending[0], tip = $('#coach'); if (tip && !tip.hidden) tips.add($('#coach b').textContent);
      if (D.U.modal === 'market' && a.t !== 'buy') click('[data-a=close]');
      if (a.t === 'settle') hex(a.hex);
      else if (a.t === 'stand') { if (!/Stand or withdraw/.test($('#prompt').textContent)) throw new Error('no question'); click('[data-a=stand]'); }
      else if (a.t === 'withdraw') { if (D.S.turn !== S.defend.p && document.querySelectorAll('#hand .tile:not(.back)').length) throw new Error('rival hand visible'); hex(a.hex); }
      else if (a.t === 'grow') { click('#prompt [data-a=herolv]'); click(`.box [data-a=grow][data-k="${a.face}"]`); }
      else if (a.t === 'retreat') { if (D.S.turn !== S.retreat.p && document.querySelectorAll('#hand .tile:not(.back)').length) throw new Error('rival hand visible'); if (a.hex === S.P[S.retreat.p].home && S.retreat.opts.includes(a.hex)) click('[data-a=gohome]'); else hex(a.hex); }
      else if (a.t === 'buy') { if (!E.buys(S)) throw new Error('bought without a sacrifice'); if (D.U.modal !== 'market') click('#market [data-a=market]'); click(`.box [data-a=buy][data-u="${a.u}"]`); } else
      if (a.t === 'build') hex(a.hex);
      else if (a.t === 'play') { click(`.tile[data-u="${a.u}"]`); click(`[data-a=slot][data-i="${a.slot}"]`); }
      else if (a.t === 'channel') { click(`.tile[data-u="${a.u}"]`); click('[data-a=channel]'); }
      else if (a.t === 'march') {
        hex(a.from); const h = S.hex[a.from];
        while (D.U.f.a > a.a) { if (D.U.f.a - a.a >= 5 && $('[data-a=take][data-n="-5"]')) click('[data-a=take][data-n="-5"]'); else click($('[data-a=dec][data-k=a]') ? '[data-a=dec][data-k=a]' : '[data-a=take][data-n="-1"]'); } if (document.querySelectorAll('[data-a=take][aria-pressed=true]').length !== Math.floor(a.a / 5) + a.a % 5) throw new Error('wrong figures for ' + a.a);
        if (h.h && !a.h) click('[data-a=hero]'); for (const id of h.m) if (!a.m.includes(id)) click(`[data-a=beast][data-id="${id}"]`);
        hex(a.to); if (a.fight) click('[data-a=attack]');
      } else if (a.t === 'recruit') { while (D.U.n > a.n) click('[data-a=dec][data-k=n]'); hex(a.hex); }
      else if (a.t === 'spy') { click(`[data-a=spyway][data-k=${a.op}]`); if (a.op === 'move') hex(a.from); hex(a.to); }
      else if (a.t === 'kill') hex(a.hex);
      else if (a.t === 'tunnel') hex(a.to);
      else if (a.t === 'summon') { click('[data-a=primal]'); click(`.box [data-a=summon][data-id="${a.id}"]`); hex(a.hex); }
      else if (a.t === 'pattern') click(`.box [data-a=pattern][data-id="${a.id}"]`);
      else if (a.t === 'rite') { a.sac.forEach(i => click(`[data-a=sac][data-i="${i}"]`)); click('[data-a=riteok]'); }
      else if (a.t === 'skip') click('[data-a=skip]');
      else if (a.t === 'end') { click('[data-a=end]'); if (D.U.warn) click('[data-a=end]'); }
      await sleep(5); await until(() => !D.U.busy, 'action');
      if (JSON.stringify(Object.assign({}, D.S, { ev: 0 })) === log) throw new Error('no change after ' + JSON.stringify(a) + ' pending ' + JSON.stringify(st));
    }
  } catch (e) { errors.push(e.message); }
  localStorage.setItem('sephturica.speed', '1'); removeEventListener('error', onErr); removeEventListener('unhandledrejection', onErr);
  return { errors, tips: [...tips], clicksFor: used, actions: n, round: D.S && D.S.round, winner: D.S && D.S.winner, why: D.S && D.S.why };
};
