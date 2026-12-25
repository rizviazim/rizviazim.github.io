'use strict';
/* The book checkout questions of the SurveyCTO form, with the same rules as the Excel file. */
(() => {
  const v = { id: '', enrol: '', rep: '', ver: '', cause: '' }, num = s => /^\d+$/.test(s) ? +s : NaN, within = (s, a, b) => num(s) >= a && num(s) <= b;
  const F = [
    ['id', 'School ID', "regex(., '^S[0-9]{2}$')", 'Use S and two digits, for example S07.', () => /^S[0-9]{2}$/.test(v.id)],
    ['enrol', 'Enrolment counted from the register', '. > 0 and . <= 2000', 'Enter a number from 1 to 2000.', () => within(v.enrol, 1, 2000)],
    ['rep', 'Books checked out in the monthly report', '. >= 0 and . <= 20000', 'Enter a number from 0 to 20000.', () => within(v.rep, 0, 20000)],
    ['ver', 'Books checked out counted from the log', '. >= 0 and . <= enrolment * 10', 'This is more than 10 books per student. Count the log again.', () => within(v.ver, 0, (num(v.enrol) || 0) * 10)]
  ];
  const causeList = ['Typing or digit error', 'Pages added twice or missed', 'Definition misunderstood', 'Log not up to date', 'Other'];
  const good = k => F.find(f => f[0] === k)[4]();
  const gap = () => good('rep') && good('enrol') && good('ver') ? (num(v.ver) > 0 ? Math.round((num(v.rep) - num(v.ver)) / num(v.ver) * 1000) / 10 : num(v.rep) > 0 ? 100 : 0) : null;
  $('form').innerHTML = F.map(f => `<label class="q" data-q="${f[0]}"><span>${f[1]}</span><input id="q-${f[0]}" ${f[0] === 'id' ? 'maxlength="4"' : 'inputmode="numeric" maxlength="6"'} autocomplete="off" aria-describedby="e-${f[0]}"><small id="e-${f[0]}" role="status"></small></label>`).join('') +
    `<fieldset class="q" id="q-cause" hidden><legend></legend><div>${causeList.map(c => `<button type="button" data-c="${c}">${c}</button>`).join('')}</div></fieldset><p class="done" id="done" role="status"></p>`;
  $('rules').innerHTML = [...F.map(f => [f[0], f[1], f[2]]), ['gap', 'Difference between report and log', '(reported - log) / log * 100'], ['cause', 'Ask for the cause', 'difference > 5 or difference < -5']].map(r => `<li data-r="${r[0]}"><b>${r[1]}</b><code>${r[2]}</code><em></em></li>`).join('');
  let busy = false, bt; const typing = () => { busy = true; clearTimeout(bt); bt = setTimeout(() => { busy = false; draw(); }, still ? 0 : 450); };
  function draw() {
    const set = (k, c, t) => { const li = document.querySelector(`#rules [data-r=${k}]`); li.className = c; li.querySelector('em').textContent = t; };
    F.forEach(f => {
      const bad = v[f[0]] !== '' && !f[4](), half = f[0] === 'id' && v.id.length < 3 && /^S?\d?$/.test(v.id);
      const st = v[f[0]] === '' || half ? '' : bad ? 'stop' : 'pass';
      set(f[0], st, st === 'stop' ? 'Stopped' : st ? 'Passed' : 'Waiting'); $('e-' + f[0]).textContent = st === 'stop' ? f[3] : '';
      document.querySelector(`[data-q=${f[0]}]`).className = 'q ' + st;
      const i = $('q-' + f[0]); if (i.value !== v[f[0]]) i.value = v[f[0]]; i.setAttribute('aria-invalid', st === 'stop');
    });
    const g = busy ? null : gap(), ask = g !== null && Math.abs(g) > 5; if (!ask && !busy) v.cause = '';
    set('gap', g === null ? '' : 'pass', g === null ? 'Waiting' : `${g}%`); set('cause', g === null ? '' : ask ? 'ask' : 'pass', g === null ? 'Waiting' : ask ? 'Asked' : 'Not needed');
    const q = $('q-cause'); q.hidden = !ask; if (ask) q.querySelector('legend').textContent = `The figures differ by ${g}%. What is the main cause?`;
    press(all('button', q), b => b.dataset.c === v.cause);
    const ready = F.every(f => f[4]()) && g !== null && (!ask || v.cause); $('done').textContent = ready ? 'Every rule passed. This record can be submitted.' : ''; $('done').classList.toggle('on', !!ready);
  }
  let run = 0; const wait = t => new Promise(r => setTimeout(r, t));
  const clear = () => { Object.keys(v).forEach(k => { v[k] = ''; }); draw(); };
  async function demo() {
    const me = ++run, live = () => me === run; clear(); $('form').classList.add('auto');
    const type = async (k, s) => { all('.q').forEach(q => q.classList.remove('now')); v[k] = ''; for (const c of s) { if (!live()) return; v[k] += c; typing(); draw(); document.querySelector(`[data-q=${k}]`).classList.add('now'); await wait(still ? 0 : 130); } await wait(still ? 0 : 520); };
    for (const [k, s] of [['id', 'S19'], ['enrol', '183'], ['rep', '4700'], ['ver', '4700']]) { if (!live()) return; await type(k, s); }
    await wait(still ? 0 : 1700); if (!live()) return; await type('ver', '470'); await wait(still ? 0 : 1100); if (!live()) return; v.cause = causeList[0]; draw(); $('form').classList.remove('auto');
  }
  const mine = () => { run++; $('form').classList.remove('auto'); };
  F.forEach(f => $('q-' + f[0]).addEventListener('input', e => { mine(); v[f[0]] = f[0] === 'id' ? e.target.value.trim().toUpperCase() : e.target.value.trim(); typing(); draw(); }));
  $('form').addEventListener('pointerdown', mine);
  $('q-cause').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { mine(); v.cause = b.dataset.c; draw(); } });
  $('replay').addEventListener('click', demo); $('empty').addEventListener('click', () => { mine(); clear(); $('q-id').focus(); });
  draw(); once($('form'), demo, .5);
})();
