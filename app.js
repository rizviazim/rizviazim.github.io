'use strict';
/* Data comes from data.js: students. All data is fictional. */
const $ = id => document.getElementById(id);
const all = (q, r = document) => [...r.querySelectorAll(q)];
const fmt = n => Math.round(n).toLocaleString('en-US');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const press = (els, test) => els.forEach(e => e.setAttribute('aria-pressed', test(e)));

const schools = [
  [[210,210],[640,638],[16,16]], [[185,185],[512,512],[16,16]], [[240,238],[955,595],[16,16]], [[162,162],[430,430],[12,12]],
  [[198,198],[610,604],[16,15]], [[225,225],[702,702],[16,16]], [[174,171],[498,498],[16,12]], [[206,206],[588,580],[14,14]],
  [[232,232],[720,520],[16,16]], [[190,190],[null,410],[12,12]], [[215,215],[566,566],[16,16]], [[178,160],[470,455],[16,16]],
  [[201,201],[540,480],[16,10]], [[188,188],[502,502],[14,14]], [[220,220],[648,600],[16,16]], [[169,169],[415,415],[12,12]],
  [[195,195],[530,530],[16,16]], [[208,208],[604,604],[16,16]], [[183,183],[4700,470],[14,14]], [[226,226],[690,684],[16,16]],
  [[172,172],[455,455],[12,11]], [[214,205],[615,615],[16,16]], [[199,199],[560,560],[16,12]], [[180,180],[492,488],[14,14]]
].map((v, i) => ({ id: 'S' + String(i + 1).padStart(2, '0'), n: i, area: 'ABC'[Math.floor(i / 8)], v }));
const indicators = ['Enrolment', 'Books checked out', 'Library periods'];
const causes = {
  time: ['Timetable reported instead of periods held', 'The school reported the timetable, not the periods held.', 'Report from the lesson record.', ['S07-2', 'S13-2', 'S23-2']],
  type: ['Typing error', '', 'Read the total back, and add limits to the form.', ['S03-1', 'S19-1']],
  twice: ['Log pages counted twice', 'Pages of the checkout log were added twice.', 'Mark each page once it is counted.', ['S13-1', 'S15-1']],
  cancel: ['Cancelled period still counted', 'A period lost to an exam or a training day was still reported.', 'Report from the lesson record.', ['S05-2', 'S21-2']],
  define: ['Reading in class counted as checkout', 'Books read in class were counted as checked out.', 'Explain the definition to the teacher.', ['S09-1']],
  moved: ['Transferred students still counted', 'Students who had moved to another school were still on the count.', 'Update the register before reporting.', ['S12-0']],
  blank: ['Report left blank', 'The figure was not reported, although the log was available.', 'Make this field required on the form.', ['S10-1']]
};
const own = { 'S03-1': 'Two digits were swapped: 955 instead of 595.', 'S19-1': 'An extra zero was typed: 4,700 instead of 470.' };
const causeOf = {}; Object.entries(causes).forEach(([k, c]) => c[3].forEach(x => { causeOf[x] = k; }));

const st = { view: 'dq', area: 'All', sel: 'S19', ind: 1, tol: 5, maj: 10, fixed: new Set(), cause: null, table: false, round: 1, lib: null, step: -1, arr: null };
const inYet = id => !st.arr || st.arr.has(id);
if (innerWidth < 760) st.area = 'C';
const key = (s, i) => `${s.id}-${i}`;
const rep = (s, i) => st.fixed.has(key(s, i)) ? s.v[i][1] : s.v[i][0];
const diff = (s, i) => { const r = rep(s, i); return r === null ? null : (r - s.v[i][1]) / s.v[i][1] * 100; };
const status = (s, i) => { const d = diff(s, i); return d === null ? 'missing' : Math.abs(d) <= st.tol ? 'ok' : Math.abs(d) <= st.maj ? 'minor' : 'major'; };
const names = { ok: 'Within the limit', minor: 'Minor difference', major: 'Major difference', missing: 'Not reported' };
const pct = d => d === null ? 'blank' : Math.abs(d) < .05 ? '0%' : '+' + (d >= 100 ? d.toFixed(0) : d.toFixed(1)) + '%';
const shown = () => schools.filter(s => st.area === 'All' || s.area === st.area);
const school = id => schools.find(s => s.id === id);

/* Tooltip */
const tip = $('tip');
function showTip(html, x, y) {
  tip.innerHTML = html; tip.hidden = false;
  const r = tip.getBoundingClientRect();
  tip.style.left = clamp(x + 14, 8, innerWidth - r.width - 8) + 'px';
  tip.style.top = (y - r.height - 12 < 8 ? y + 18 : y - r.height - 12) + 'px';
}
const hideTip = () => { tip.hidden = true; };
addEventListener('scroll', hideTip, { passive: true });

/* Run once when an element comes into view */
function once(el, fn, part = .35) { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn(); } }, { threshold: part }); io.observe(el); }

/* Animated numbers */
function tween(ms, step, done) {
  if (still) { step(1); if (done) done(); return () => {}; }
  let id, t0; const f = t => { t0 = t0 || t; const p = clamp((t - t0) / ms, 0, 1); step(p); if (p < 1) id = requestAnimationFrame(f); else if (done) done(); };
  id = requestAnimationFrame(f); return () => cancelAnimationFrame(id);
}
const shownNum = {};
function roll(el, k, to, unit = '', ms = 650) {
  const from = shownNum[k] === undefined ? to : shownNum[k]; if (el._stop) el._stop();
  shownNum[k] = to; if (from === to) { el.textContent = fmt(to) + unit; return; }
  el._stop = tween(ms, p => { el.textContent = fmt(from + (to - from) * (1 - (1 - p) ** 3)) + unit; });
}

/* ---------- Data quality ---------- */
const shape = ['<circle class="m" r="6"/>', '<rect class="m" x="-5.5" y="-5.500" width="11" height="11" rx="1.500"/>', '<path class="m" d="M0-7.500L7 5.500H-7Z"/>'];
$('dq-legend').innerHTML = indicators.map((n, i) => `<li><svg viewBox="-8 -8 16 16">${shape[i].replace('class="m"', '')}</svg>${n}</li>`).join('');
$('kpis').innerHTML = [['rate', 'Figures within the limit'], ['flag', 'Schools to revisit'], ['over', 'Books reported minus verified'], ['fix', 'Corrections made']].map(([k, l]) => `<div><dt>${l}</dt><dd><span id="k-${k}"></span><small id="s-${k}"></small></dd><i class="meter ${k}"><b id="m-${k}"></b></i></div>`).join('');
const logMax = Math.log10(501), up = d => Math.log10(1 + Math.max(0, d) / 2) / logMax, down = t => 2 * (10 ** (t * logMax) - 1);
let G;
function buildPlot() {
  const box = $('plot'), W = box.clientWidth; if (!W) return;
  const small = W < 560, L = 46, R = small ? 78 : 122, T = 34, B = 8, H = small ? 330 : 380, base = H - B - 10, list = shown(), bw = (W - L - R) / list.length;
  G = { W, L, R, T, base, bw, list, small, y: d => d === null ? T - 18 : base - up(d) * (base - T) };
  box.innerHTML = `<svg height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="Difference between reported and verified figures by school">
    <rect class="okband" id="okband" x="${L}" width="${W - L - R}"/>
    ${[0, 10, 30, 100, 300, 1000].map(t => `<line class="grid" x1="${L}" x2="${W - R}" y1="${G.y(t)}" y2="${G.y(t)}"/><text x="${L - 10}" y="${G.y(t) + 4}" text-anchor="end">${t}%</text>`).join('')}
    <text x="${L - 10}" y="${T - 14}" text-anchor="end">Blank</text>
    <rect class="bandsel" id="bandsel" y="4" height="${base - 4}" width="${bw}" rx="6"/>
    ${list.map((s, c) => s.v.map((_, i) => { const x = L + bw * c + bw * (.5 + (i - 1) * .29); return `<rect class="stem" data-k="${key(s, i)}" data-x="${x}" x="-.75" width="1.5" height="1"/>`; }).join('')).join('')}
    ${['tol', 'maj'].map(k => `<g class="lim" data-lim="${k}" role="slider" tabindex="0" aria-orientation="vertical" aria-valuemin="1" aria-valuemax="100" aria-label="${k === 'tol' ? 'Accept a difference up to, percent' : 'Major above, percent'}"><line class="grab" x1="${L}" x2="${W}"/><line x1="${L}" x2="${W - R + 4}"/><g class="pill"><rect x="${W - R + 4}" y="-11" width="${R - 4}" height="22" rx="11"/><text class="cap" x="${W - R / 2 + 2}" y="4.500" text-anchor="middle"></text></g></g>`).join('')}
    ${list.map((s, c) => s.v.map((_, i) => { const x = L + bw * c + bw * (.5 + (i - 1) * .29), k = Math.min(1, bw * .29 / 12 + .12); return `<g class="mk" data-k="${key(s, i)}" data-x="${x}"><circle class="ring" r="8" style="animation-delay:${(c * 7 % 10) / 5}s"/><circle class="hit" r="${Math.max(6, bw * .16)}"/><g transform="scale(${k})">${shape[i]}</g></g>`; }).join('')).join('')}
  </svg>`;
  $('schools').style.cssText = `margin-left:${L}px;margin-right:${R}px;grid-template-columns:repeat(${list.length},minmax(0,1fr))`;
  $('schools').innerHTML = list.map(s => `<button type="button" data-id="${s.id}">${bw < 27 ? s.id.slice(1) : s.id}</button>`).join('');
  all('.lim', box).forEach(el => {
    const set = v => { const k = el.dataset.lim; v = Math.round(v); if (k === 'tol') { st.tol = clamp(v, 1, 60); st.maj = Math.max(st.maj, st.tol + 1); } else { st.maj = clamp(v, 2, 100); st.tol = Math.min(st.tol, st.maj - 1); } drawDQ(); };
    el.addEventListener('pointerdown', e => {
      e.preventDefault(); el.focus({ preventScroll: true }); el.setPointerCapture(e.pointerId);
      const move = q => set(down((base - (q.clientY - box.getBoundingClientRect().top)) / (base - T)));
      el.onpointermove = move; el.onpointerup = el.onpointercancel = () => { el.onpointermove = null; };
    });
    el.addEventListener('keydown', e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); set(st[el.dataset.lim] + d); } });
  });
}
function drawDQ() {
  if (!G) return;
  const seen = G.list.filter(s => inYet(s.id)), flagged = seen.flatMap(s => s.v.map((_, i) => [s, i])).filter(([s, i]) => status(s, i) !== 'ok');
  all('.mk,.stem').forEach(el => {
    const [id, i] = el.dataset.k.split('-'), s = school(id), n = +i, there = inYet(id), y = there ? G.y(diff(s, n)) : -30, z = status(s, n);
    el.classList.toggle('wait', !there);
    el.classList.toggle('dim', !!st.cause && causeOf[el.dataset.k] !== st.cause);
    if (el.classList.contains('stem')) { el.style.transform = `translate(${el.dataset.x}px,${y}px) scale(1,${Math.max(0, G.base - y)})`; el.setAttribute('class', el.getAttribute('class').replace(/ s-\w+/, '') + ' s-' + (z === 'missing' ? 'major' : z)); return; }
    el.style.transform = `translate(${el.dataset.x}px,${y}px)`;
    el.querySelector('.m').setAttribute('class', 'm s-' + z);
    el.classList.toggle('on', id === st.sel && n === st.ind); el.classList.toggle('alert', there && (z === 'major' || z === 'missing'));
  });
  all('.lim').forEach(el => {
    const v = st[el.dataset.lim]; el.setAttribute('transform', `translate(0,${G.y(v)})`); el.setAttribute('aria-valuenow', v);
    el.querySelector('.cap').textContent = el.dataset.lim === 'tol' ? (G.small ? `OK ${v}%` : `Accept to ${v}%`) : (G.small ? `Major ${v}%` : `Major over ${v}%`);
  });
  document.querySelector('[data-lim=tol] .pill').setAttribute('transform', `translate(0,${Math.max(0, 25 - (G.y(st.tol) - G.y(st.maj)))})`);
  const t = G.y(st.tol); $('okband').setAttribute('y', t); $('okband').setAttribute('height', G.base - t);
  const at = G.list.findIndex(s => s.id === st.sel); $('bandsel').setAttribute('x', G.L + G.bw * Math.max(0, at)); $('bandsel').style.display = at < 0 ? 'none' : '';
  all('#schools button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.id === st.sel); const bad = flagged.some(([s]) => s.id === b.dataset.id); b.classList.toggle('flag', bad); b.setAttribute('aria-label', `School ${b.dataset.id}${bad ? ', flagged' : ''}`); });

  const total = seen.length * 3, ok = total - flagged.length, over = seen.reduce((n, s) => n + (rep(s, 1) || 0) - s.v[1][1], 0), made = G.list.reduce((n, s) => n + s.v.filter((_, i) => st.fixed.has(key(s, i))).length, 0);
  roll($('k-rate'), 'rate', total ? ok / total * 100 : 0, '%'); $('s-rate').textContent = `${ok} of ${total}`;
  roll($('k-flag'), 'flag', new Set(flagged.map(([s]) => s.id)).size); $('s-flag').textContent = `of ${seen.length}`;
  roll($('k-over'), 'over', over); roll($('k-fix'), 'fix', made); $('s-fix').textContent = `${flagged.length} still open`;

  const ver = seen.reduce((n, s) => n + s.v[1][1], 0) || 1, bar = (k, p) => { $('m-' + k).style.transform = `scaleX(${clamp(p, 0, 1)})`; };
  bar('rate', total ? ok / total : 0); bar('flag', seen.length ? new Set(flagged.map(([s]) => s.id)).size / seen.length : 0); bar('over', over / ver); bar('fix', made + flagged.length ? made / (made + flagged.length) : 0);

  $('causes').innerHTML = $('causes').innerHTML || Object.entries(causes).map(([k, c]) => `<button class="cause" type="button" data-c="${k}"><span>${c[0]}</span><i></i><em></em></button>`).join('');
  all('.cause').forEach(b => {
    const n = flagged.filter(([s, i]) => causeOf[key(s, i)] === b.dataset.c).length;
    b.querySelector('i').style.transform = `scaleX(${n / 3})`; b.querySelector('em').textContent = n;
    b.classList.toggle('zero', !n); b.setAttribute('aria-pressed', st.cause === b.dataset.c);
  });
  $('fixall').textContent = flagged.length ? 'Correct all flagged' : 'Undo all corrections';
  $('fixall').hidden = !flagged.length && !made;

  const s = school(st.sel), i = st.ind, k = key(s, i), c = causes[causeOf[k]], z = status(s, i), done = st.fixed.has(k), exact = s.v[i][0] === s.v[i][1];
  $('inspector').innerHTML = `<p class="big">${s.id}</p><p class="sub">Area ${s.area}, ${s.v[0][1]} students</p>` +
    s.v.map((v, j) => `<button class="ind" type="button" data-i="${j}" aria-pressed="${j === i}"><span><b>${indicators[j]}</b><b>${pct(diff(s, j))}</b></span><span class="nums"><span>Reported ${rep(s, j) === null ? 'blank' : fmt(rep(s, j))}</span><span>School record ${fmt(v[1])}</span></span></button>`).join('') +
    `<div class="why"><p><b>${done ? 'Corrected to the school record' : names[z]}</b></p><p>${c ? (own[k] || c[1]) : exact ? 'The report matches the school record.' : 'A small difference, with no cause recorded.'}</p>${c ? `<p>To prevent it: ${c[2].charAt(0).toLowerCase() + c[2].slice(1)}</p>` : ''}</div>` +
    (exact ? '' : `<button class="btn ${done ? 'line' : 'solid'}" id="fix" type="button">${done ? 'Undo correction' : `Correct to ${fmt(s.v[i][1])}`}</button>`);
  if (st.table) drawTable();
}
$('plot').addEventListener('click', e => { const m = e.target.closest('.mk'); if (m) { const [a, b] = m.dataset.k.split('-'); st.sel = a; st.ind = +b; drawDQ(); } });
$('plot').addEventListener('pointermove', e => {
  const m = e.target.closest('.mk'); if (!m) return hideTip();
  const [a, b] = m.dataset.k.split('-'), s = school(a), i = +b, r = rep(s, i);
  showTip(`<b>${a}: ${indicators[i].toLowerCase()}</b>Reported ${r === null ? 'blank' : fmt(r)}, record ${fmt(s.v[i][1])}<br>${names[status(s, i)]}${r === null ? '' : ', ' + pct(diff(s, i))}`, e.clientX, e.clientY);
});
$('plot').addEventListener('pointerleave', hideTip);
$('schools').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const s = school(b.dataset.id); st.sel = s.id;
  const w = [0, 1, 2].find(i => status(s, i) !== 'ok'); st.ind = w === undefined ? 1 : w; drawDQ();
});
$('inspector').addEventListener('click', e => {
  const i = e.target.closest('.ind'), f = e.target.closest('#fix');
  if (i) { st.ind = +i.dataset.i; drawDQ(); all('.ind')[st.ind].focus(); }
  if (f) { const k = `${st.sel}-${st.ind}`; st.fixed.has(k) ? st.fixed.delete(k) : st.fixed.add(k); drawDQ(); $('fix').focus(); }
});
$('causes').addEventListener('click', e => { const b = e.target.closest('.cause'); if (b) { st.cause = st.cause === b.dataset.c ? null : b.dataset.c; drawDQ(); } });
const fixAll = () => shown().forEach(s => s.v.forEach((_, i) => { if (status(s, i) !== 'ok') st.fixed.add(key(s, i)); }));
$('fixall').addEventListener('click', () => {
  const open = shown().some(s => s.v.some((_, i) => status(s, i) !== 'ok'));
  if (open) fixAll(); else shown().forEach(s => s.v.forEach((_, i) => st.fixed.delete(key(s, i))));
  drawDQ();
});

/* Guided check */
const steps = [
  ['Each mark compares one reported figure with the school record. Marks on the bottom line match. The higher the mark, the bigger the error.', () => { st.cause = null; st.sel = 'S17'; st.ind = 1; }],
  ['S19 stands out: 4,700 books for 183 students is about 26 each. The school log shows 470. Someone typed an extra zero.', () => { st.cause = null; st.sel = 'S19'; st.ind = 1; }],
  ['Some errors share a cause. These schools reported the timetable, not the periods held. That calls for a clear definition and a conversation, not just a correction.', () => { st.cause = 'time'; st.sel = 'S23'; st.ind = 2; }],
  ['The flagged figures now match the school records. The prevention step in each school panel helps stop the same error next month.', () => { st.cause = null; st.sel = 'S19'; st.ind = 1; fixAll(); }]
];
/* Live month: reports arrive one school at a time */
let clock = 0;
function endLive(text) { if (!st.arr) return; clearInterval(clock); st.arr = null; $('guide').classList.remove('live'); $('inspector').setAttribute('aria-live', 'polite'); $('live').textContent = 'Watch reports arrive'; $('guide-text').textContent = text || 'All reports are in. Drag the limits, or select any school.'; drawDQ(); }
function startLive() {
  if (st.arr) return endLive();
  const q = [...shown()].sort((a, b) => (a.n * 11 + 5) % 24 - (b.n * 11 + 5) % 24), end = q.length;
  st.step = -1; $('guide-back').hidden = true; $('guide-next').textContent = 'Walk me through it';
  st.fixed.clear(); st.cause = null; st.tol = 5; st.maj = 10; st.arr = new Set(); $('inspector').setAttribute('aria-live', 'off'); $('live').textContent = 'Skip'; $('guide').classList.add('live'); $('live-bar').style.transform = 'scaleX(0)';
  let bad = 0; drawDQ();
  clock = setInterval(() => {
    const s = q.shift(); if (!s) { const w = shown().find(z => z.id === 'S19') || shown().find(z => z.v.some((_, i) => status(z, i) !== 'ok')); st.sel = w.id; st.ind = Math.max(0, [0, 1, 2].findIndex(i => status(w, i) !== 'ok')); return endLive(`All ${end} reports are in. ${bad} of ${end * 3} figures need follow-up. Select one, or let me walk you through it.`); }
    st.arr.add(s.id); const f = [0, 1, 2].filter(i => status(s, i) !== 'ok'); bad += f.length; st.sel = s.id; st.ind = f.length ? f[0] : 1;
    $('guide-text').innerHTML = `<b>${s.id} reported.</b> ` + (f.length ? f.map(i => `${indicators[i]}: ${diff(s, i) === null ? 'left blank' : pct(diff(s, i))}`).join(', ') + '. Flagged.' : 'All three figures are within the limit.');
    $('guide-text').className = f.length ? 'warn' : ''; $('live-bar').style.transform = `scaleX(${(end - q.length) / end})`; drawDQ();
  }, 380);
}
$('live').addEventListener('click', startLive);
['plot', 'schools', 'causes', 'inspector', 'fixall', 'area', 'table'].forEach(id => $(id).addEventListener('click', () => endLive(), true));
if (!still) once($('plot'), () => { if (st.view === 'dq' && !st.table && st.step < 0 && !st.fixed.size) startLive(); }, .3);

function guide(n) {
  endLive(); $('guide-text').className = '';
  if (n >= steps.length) n = -1;
  st.step = n; st.fixed.clear(); st.tol = 5; st.maj = 10;
  if (n < 0) { st.cause = null; $('guide-text').textContent = 'Your turn. Drag the limits, or select any school.'; } else { steps[n][1](); $('guide-text').textContent = steps[n][0]; }
  $('guide-next').textContent = n < 0 ? 'Start again' : n === steps.length - 1 ? 'Explore on my own' : 'Next';
  $('guide-back').hidden = n < 1; drawDQ();
}
$('guide-next').addEventListener('click', () => guide(st.step + 1));
$('guide-back').addEventListener('click', () => guide(st.step - 1));

/* ---------- Libraries ---------- */
const parts = ['Space', 'Display', 'Levels', 'Checkout', 'Period'], partsLong = ['Library space', 'Book display', 'Reading levels', 'Checkout system', 'Library period'];
'23222|33232 22222|32232 22212|22212 32222|33223 22121|23222 33232|33333 22221|22221 22222|23222 21211|22212 11101|12101 22222|32322 22122|22222 11111|21110 22222|23232 22212|22212 21222|22222 23222|33232 32232|33233 12111|22111 22222|23232 21121|22221 22222|32232 12121|22221 22122|22232'
  .split(' ').forEach((x, i) => { schools[i].lib = x.split('|').map(r => [...r].map(Number)); });
const sum = a => a.reduce((x, y) => x + y, 0), score = (s, r) => sum(s.lib[r]) / 15;
function drawLib() {
  const list = shown(), r = st.round, box = $('lib'), sig = list.map(s => s.id).join();
  if (box.dataset.sig !== sig) {
    box.dataset.sig = sig; box.style.setProperty('--n', list.length);
    box.innerHTML = `<div class="libgrid cols"><i class="ln" style="bottom:60%"></i><i class="ln" style="bottom:80%"></i><span class="lb" style="bottom:80%">Strong 80%</span><span class="lb" style="bottom:60%">60%</span><span></span>${list.map(s => `<button class="col" type="button" data-id="${s.id}"></button>`).join('')}</div>` +
      `<div class="libgrid">${parts.map((p, j) => `<span class="rowname">${p}</span>${list.map(s => `<span class="lc" data-id="${s.id}" data-j="${j}"></span>`).join('')}`).join('')}<span></span>${list.map(s => `<span class="sn">${list.length > 8 ? s.id.slice(1) : s.id}</span>`).join('')}</div>`;
  }
  all('.col', box).forEach(b => { const s = school(b.dataset.id), v = score(s, r); b.style.height = v * 100 + '%'; b.className = 'col ' + (v >= .8 ? 'high' : v >= .6 ? 'mid' : 'low'); b.setAttribute('aria-pressed', st.lib === s.id); b.setAttribute('aria-label', `${s.id}: ${Math.round(v * 100)}% in Round ${r + 1}`); });
  all('.lc', box).forEach(c => { const v = school(c.dataset.id).lib[r][+c.dataset.j]; c.className = 'lc l' + v; c.textContent = v; });
  const strong = k => list.filter(s => score(s, k) >= .8).length, low = list.filter(s => score(s, 1) < .6).length;
  $('lib-title').textContent = `Strong libraries rose from ${strong(0)} to ${strong(1)}${low ? `, and ${low} still need${low === 1 ? 's' : ''} support` : ''}`;
  press(all('#round button'), b => +b.dataset.r === r);
  const one = st.lib && list.some(s => s.id === st.lib) ? [school(st.lib)] : list, av = (k, j) => sum(one.map(s => s.lib[k][j])) / one.length, f = n => one.length === 1 ? n : n.toFixed(1);
  const t = k => Math.round(sum(one.map(s => score(s, k))) / one.length * 100);
  const html = `<p class="big">${one.length === 1 ? one[0].id : st.area === 'All' ? 'All schools' : 'Area ' + st.area}</p><p class="sub">Total score: ${t(0)}% to ${t(1)}%${one.length > 1 ? ' on average' : ''}</p><div class="dumb">${partsLong.map((p, j) => { const a = av(0, j), z = av(1, j); return `<div><span>${p}<em>${f(a)} to ${f(z)}</em></span><div class="tr"><i class="j" style="left:${Math.min(a, z) / 3 * 100}%;width:${Math.abs(z - a) / 3 * 100}%"></i><i class="a" style="left:${a / 3 * 100}%"></i><i class="z" style="left:${z / 3 * 100}%"></i></div></div>`; }).join('')}</div><p class="hint">Hollow is Round 1, filled is Round 2, on an example scale from 0 to 3.</p>`;
  $('lib-side').innerHTML = html;
}
$('lib').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) { st.lib = st.lib === b.dataset.id ? null : b.dataset.id; drawLib(); } });
$('lib').addEventListener('pointermove', e => {
  const b = e.target.closest('[data-id]'); if (!b) return hideTip(); const s = school(b.dataset.id);
  showTip(`<b>${s.id}, Area ${s.area}</b>Round 1: ${Math.round(score(s, 0) * 100)}%, Round 2: ${Math.round(score(s, 1) * 100)}%${b.dataset.j ? `<br>${partsLong[b.dataset.j]}: ${s.lib[0][b.dataset.j]} to ${s.lib[1][b.dataset.j]}` : ''}`, e.clientX, e.clientY);
});
$('lib').addEventListener('pointerleave', hideTip);
$('round').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.round = +b.dataset.r; drawLib(); if (st.table) drawTable(); } });

/* ---------- Students: code, grade, status, days present of 60, first score, final score ---------- */
let picked = null;
const paired = students.filter(s => s[4] !== null && s[5] !== null && s[5] <= 30);
function drawStu() {
  const lim = +$('att').value, lo = 28, x = p => (p - lo) / (100 - lo) * 100, isIn = s => s[2] === 'Enrolled', low = students.filter(s => isIn(s) && s[3] / .6 < lim);
  $('att-out').textContent = lim + '%';
  $('stu-title').textContent = `${low.length} of ${students.filter(isIn).length} enrolled students need follow-up`;
  $('swarm').innerHTML = ['G01', 'G02', 'G03'].map(g => `<div class="lane"><p><b>${g}</b><span>${low.filter(s => s[0].startsWith(g)).length} to follow up</span></p><div class="sw" data-g="${g}"></div></div>`).join('') + `<div class="axis">${[40, 60, 80, 100].map(p => `<span style="left:${x(p)}%">${p}%</span>`).join('')}</div>`;
  all('.sw').forEach(box => {
    const w = box.clientWidth || 500, put = []; let top = 0;
    const html = students.filter(s => s[0].startsWith(box.dataset.g)).sort((a, b) => a[3] - b[3]).map(s => {
      const p = s[3] / .6, px = x(p) / 100 * w; let l = 0; while (put.some(q => q.l === l && Math.abs(q.px - px) < 17)) l++;
      put.push({ px, l }); top = Math.max(top, l);
      return `<button type="button" data-s="${s[0]}" aria-label="${s[0]}, attendance ${Math.round(p)}%, ${s[2]}" style="--i:${put.length};left:${x(p)}%;bottom:${15 + l * 18}px"><i class="k ${!isIn(s) ? 'gone' : p < lim ? 'bad' : 'ok'}"></i></button>`;
    }).join('');
    box.style.height = Math.max(108, 40 + top * 18) + 'px'; box.innerHTML = `<u style="left:${x(lim)}%"></u>` + html;
  });
  const W = $('slopes').clientWidth || 290, H = 330, y = v => H - 34 - v / 30 * (H - 54), a = 34, b = W - 34, av = i => sum(paired.map(s => s[i])) / paired.length;
  $('ls-title').textContent = `Life skills scores rose from ${av(4).toFixed(1)} to ${av(5).toFixed(1)}`;
  $('ls-note').textContent = `Scores out of 30 for ${paired.length} students with two usable scores. The thick line is the average. There was no comparison group, so this does not prove that a programme caused the rise.`;
  $('slopes').innerHTML = `<svg height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Life skills scores, first and final">${[0, 10, 20, 30].map(v => `<line class="grid" x1="${a}" x2="${b}" y1="${y(v)}" y2="${y(v)}"/><text x="${a - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('')}${paired.map(s => `<path class="sl" pathLength="1" data-s="${s[0]}" d="M${a} ${y(s[4])}L${b} ${y(s[5])}"/>`).join('')}<path class="sl avg" pathLength="1" d="M${a} ${y(av(4))}L${b} ${y(av(5))}"/>${paired.map(s => `<path class="slhit" data-s="${s[0]}" d="M${a} ${y(s[4])}L${b} ${y(s[5])}"/>`).join('')}<text class="v" x="${b + 5}" y="${y(av(5)) + 5}">${av(5).toFixed(1)}</text><text x="${a}" y="${H - 10}">First</text><text x="${b}" y="${H - 10}" text-anchor="end">Final</text></svg>`;
  hot(picked);
}
function hot(id) { all('#v-stu [data-s]').forEach(e => { if (!e.classList.contains('slhit')) e.classList.toggle('hot', e.dataset.s === id); }); }
function record(id) {
  const s = students.find(q => q[0] === id), sc = s[5] === null ? 'No final life skills score.' : s[5] > 30 ? `The final score of ${s[5]} is above the maximum of 30, so it is an entry error.` : `Life skills score: ${s[4]} to ${s[5]} out of 30.`;
  $('student').innerHTML = `<b>${s[0]}</b>, grade ${s[1]}, ${s[2].toLowerCase()}. Present ${s[3]} of 60 days (${Math.round(s[3] / .6)}%). ${sc}`;
}
const V = $('v-stu');
V.addEventListener('pointerover', e => { const b = e.target.closest('[data-s]'); hot(b ? b.dataset.s : picked); });
V.addEventListener('pointermove', e => { const b = e.target.closest('[data-s]'); if (!b) return hideTip(); const s = students.find(q => q[0] === b.dataset.s); showTip(`<b>${s[0]}</b>Attendance ${Math.round(s[3] / .6)}%, ${s[2].toLowerCase()}`, e.clientX, e.clientY); });
V.addEventListener('pointerleave', () => { hideTip(); hot(picked); });
V.addEventListener('focusin', e => { const b = e.target.closest('[data-s]'); if (b) hot(b.dataset.s); });
V.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) { picked = b.dataset.s; hot(picked); record(picked); } });
$('att').addEventListener('input', () => { V.classList.remove('enter'); drawStu(); });

/* ---------- Views, filters, table and export ---------- */
$('area').innerHTML = ['All', 'A', 'B', 'C'].map(a => `<button type="button" data-a="${a}">${a === 'All' ? 'All areas' : 'Area ' + a}</button>`).join('');
function rows() {
  if (st.view === 'dq') return [['School', 'Area', 'Indicator', 'Reported', 'School record', 'Difference', 'Result'], ...shown().flatMap(s => s.v.map((v, i) => [s.id, s.area, indicators[i], rep(s, i) === null ? '' : rep(s, i), v[1], rep(s, i) === null ? '' : pct(diff(s, i)), names[status(s, i)]]))];
  if (st.view === 'lib') return [['School', 'Area', 'Round', ...partsLong, 'Score'], ...shown().flatMap(s => [0, 1].map(r => [s.id, s.area, r + 1, ...s.lib[r], Math.round(score(s, r) * 100) + '%']))];
  return [['Student', 'Grade', 'Status', 'Days present of 60', 'First score', 'Final score'], ...students.map(s => s.map(c => c === null ? '' : c))];
}
function drawTable() { const [h, ...b] = rows(); $('v-table').innerHTML = `<table><thead><tr>${h.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${b.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }
function render() {
  ['dq', 'lib', 'stu'].forEach(v => { $('v-' + v).hidden = st.table || st.view !== v; const t = $('t-' + v), on = st.view === v; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
  $('v-table').hidden = !st.table; $('table').setAttribute('aria-pressed', st.table); $('table').textContent = st.table ? 'Charts' : 'Table';
  $('area').hidden = st.view === 'stu'; press(all('#area button'), b => b.dataset.a === st.area);
  if (st.table) return drawTable();
  if (st.view === 'dq') { buildPlot(); drawDQ(); } else if (st.view === 'lib') { if (!st.libSeen && !still) { st.libSeen = true; st.round = 0; drawLib(); setTimeout(() => { st.round = 1; drawLib(); }, 900); } else drawLib(); } else { $('v-stu').classList.toggle('enter', !st.stuSeen); st.stuSeen = true; drawStu(); }
}
$('area').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; st.area = b.dataset.a; st.lib = null;
  if (!shown().some(s => s.id === st.sel)) { const s = shown().find(q => q.v.some((_, i) => status(q, i) !== 'ok')) || shown()[0]; st.sel = s.id; st.ind = Math.max(0, [0, 1, 2].findIndex(i => status(s, i) !== 'ok')); }
  render();
});
const tabs = all('.tabs [role=tab]');
tabs.forEach((t, i) => {
  t.addEventListener('click', () => { endLive(); st.view = t.id.slice(2); render(); });
  t.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const n = tabs[(i + d + 3) % 3]; n.click(); n.focus(); } });
});
$('table').addEventListener('click', () => { st.table = !st.table; render(); });
$('csv').addEventListener('click', () => {
  const text = rows().map(r => r.map(c => /[",\n]/.test(c) ? `"${String(c).replace(/"/g, '""')}"` : c).join(',')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv' }));
  a.download = { dq: 'data_quality', lib: 'library_ratings', stu: 'student_tracking' }[st.view] + '_sample.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

/* ---------- Experience: start and length in months from October 2024 ---------- */
const work = [
  { t: 'Shushilan', a: 0, n: 4, role: 1, when: 'Oct 2024 to Jan 2025', h: 'Management Trainee, Shushilan', p: 'Dhaka', k: ['research', 'track'], l: ['Conducted qualitative and quantitative research, including field data collection.', 'Prepared project reports and presentations, and kept Management Information System records.', 'Tracked progress and followed up on assigned tasks.'] },
  { t: 'Road project (ADB)', a: 2, n: 2, when: 'Dec 2024 to Jan 2025', h: 'Road Transport Connectivity Improvement Project', p: 'Monitoring and Evaluation Officer, Shushilan. ADB funded. Kachpur, Narayanganj.', k: ['kobo', 'survey', 'clean', 'research'], l: ['Helped develop the project questionnaire in KoboToolbox.', 'Monitored household surveys, interviews and group discussions with affected people.', 'Monitored form checking for errors and missing answers, data entry and cleaning.', 'Monitored the recording of community complaints and feedback.'] },
  { t: 'SSIL', a: 4, n: 23, role: 1, when: 'Feb 2025 to present', h: 'Assistant Manager, Business Development, SSIL', p: 'Services and Solutions International Ltd., Dhaka', k: ['design', 'track'], l: ['Prepare expressions of interest and proposals for assignments funded by partners such as ADB, the World Bank and the EU.', 'Coordinate teams and consultants to meet client requirements and deadlines.', 'Conduct market research and support senior management in planning.'] },
  { t: 'EDGE (World Bank)', a: 6, n: 15, when: 'Apr 2025 to Jun 2026', h: 'Enhancing Digital Government and Economy (EDGE)', p: 'Project management and reporting support, SSIL. World Bank funded. Client: Bangladesh Computer Council.', k: ['report', 'track'], l: ['Supported the Training Evaluation and Monitoring Report, covering test results, satisfaction and use of skills at work.', 'Assisted in preparing training reports for 30 batches. The project trained 600 government officials.', 'Assisted with the consolidated report on 25 group discussions and workshops.'] },
  { t: 'DCNUP (World Bank)', a: 7, n: 13, when: 'May 2025 to May 2026', h: 'Dhaka City Neighbourhood Upgrading Project, monitoring and final evaluation', p: 'Proposal and project management support, SSIL. World Bank funded. Client: Dhaka South City Corporation.', k: ['design', 'track'], l: ['Supported the technical proposal that secured the work, including the M&amp;E approach, methodology and work plan.', 'Followed up on the work plan, deliverables and deadlines.'] }
];
const skills = { kobo: 'KoboToolbox questionnaires', survey: 'Survey monitoring', clean: 'Data checking and cleaning', research: 'Interviews and research', report: 'Evaluation reporting', design: 'M&amp;E proposals', track: 'Project tracking' };
let skill = null, job = 1;
$('chips').innerHTML = Object.entries(skills).map(([k, n]) => `<button type="button" data-k="${k}">${n}</button>`).join('');
$('gantt').innerHTML = [[0, '2024'], [3, '2025'], [15, '2026']].map(([m, y]) => `<span class="yr" style="left:${m / 27 * 100}%">${y}</span>`).join('') +
  work.map((w, i) => `<button class="bar${w.role ? ' role' : ''}${w.n < 8 ? ' out' : ''}" type="button" data-i="${i}" style="margin-left:${w.a / 27 * 100}%;width:${w.n / 27 * 100}%" aria-label="${w.h}, ${w.when}"><span>${w.t}</span></button>`).join('');
function drawWork() {
  press(all('#chips button'), b => b.dataset.k === skill); press(all('.bar'), b => +b.dataset.i === job);
  all('.bar').forEach(b => b.classList.toggle('fade', !!skill && !work[b.dataset.i].k.includes(skill)));
  const w = work[job]; $('job').innerHTML = `<div><h3>${w.h}</h3><p>${w.p}</p><p>${w.when}</p></div><ul>${w.l.map(x => `<li>${x}</li>`).join('')}</ul>`;
}
$('chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; skill = skill === b.dataset.k ? null : b.dataset.k; if (skill && !work[job].k.includes(skill)) job = work.findIndex(w => w.k.includes(skill)); drawWork(); });
$('gantt').addEventListener('click', e => { const b = e.target.closest('.bar'); if (b) { job = +b.dataset.i; if (skill && !work[job].k.includes(skill)) skill = null; drawWork(); } });

$('copy').addEventListener('click', async e => {
  try { await navigator.clipboard.writeText('mdrizviazim@gmail.com'); e.target.textContent = 'Email copied'; } catch (x) { e.target.textContent = 'Could not copy'; }
  setTimeout(() => { e.target.textContent = 'Copy email'; }, 2500);
});
let rw = innerWidth, rt; addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; clearTimeout(rt); rt = setTimeout(render, 120); });
render(); drawWork(); once($('gantt'), () => $('gantt').classList.add('in'));
