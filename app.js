'use strict';
const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString('en-US');

/* Theme */
$('theme').addEventListener('click', () => {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
});

/* Fictional data: enrolment, checkout and periods, each as [reported, verified] */
const schools = [
  [[210,210],[640,638],[16,16]], [[185,185],[512,512],[16,16]], [[240,238],[955,595],[16,16]], [[162,162],[430,430],[12,12]],
  [[198,198],[610,604],[16,15]], [[225,225],[702,702],[16,16]], [[174,171],[498,498],[16,12]], [[206,206],[588,580],[14,14]],
  [[232,232],[720,520],[16,16]], [[190,190],[null,410],[12,12]], [[215,215],[566,566],[16,16]], [[178,160],[470,455],[16,16]],
  [[201,201],[540,480],[16,10]], [[188,188],[502,502],[14,14]], [[220,220],[648,600],[16,16]], [[169,169],[415,415],[12,12]],
  [[195,195],[530,530],[16,16]], [[208,208],[604,604],[16,16]], [[183,183],[4700,470],[14,14]], [[226,226],[690,684],[16,16]],
  [[172,172],[455,455],[12,11]], [[214,205],[615,615],[16,16]], [[199,199],[560,560],[16,12]], [[180,180],[492,488],[14,14]]
].map((v, i) => ({ id: 'S' + String(i + 1).padStart(2, '0'), area: 'ABC'[Math.floor(i / 8)], v }));
const indicators = ['Enrolment', 'Books checked out', 'Library periods'];
const short = ['Students', 'Books', 'Periods'];
const held = 'The timetable was reported, not the periods held. Next step: report from the lesson record.';
const causes = {
  'S03-1': 'Two digits were swapped. Next step: a second person reads the total back.',
  'S05-2': 'A period cancelled for an exam was still reported. Next step: report from the lesson record.',
  'S07-2': held, 'S13-2': held, 'S23-2': held,
  'S09-1': 'In-class reading was counted as checkout. Next step: explain the definition to the teacher.',
  'S10-1': 'The report was left blank although the log was available. Next step: make the field required.',
  'S12-0': 'Students who had transferred were still counted. Next step: update the register before reporting.',
  'S13-1': 'Two log pages were added twice. Next step: mark each page once it is counted.',
  'S15-1': 'One log page was added twice. Next step: mark each page once it is counted.',
  'S19-1': 'An extra zero was typed. Next step: add a limit to the form so it rejects impossible figures.',
  'S21-2': 'A period missed on a teacher training day was still reported. Next step: report from the lesson record.'
};
const icon = {
  ok: '<path d="M3 8.5l3.2 3L13 4.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  minor: '<path d="M2.5 9.5c2-4 4-4 5.5-1.8s3.500 2 5.500-1.700" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  major: '<path d="M8 2.500v6.500M8 12.800v.2" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round"/>',
  missing: '<path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>'
};
const names = { ok: 'OK', minor: 'Minor', major: 'Major', missing: 'Missing' };
const colour = { ok: '--good', minor: '--warn', major: '--bad', missing: '--none' };
const svg = s => `<svg class="st" viewBox="0 0 16 16" aria-hidden="true">${icon[s]}</svg>`;

/* Find the error */
const wrong = 'S19';
$('game').innerHTML = ['S17', 'S18', 'S19', 'S20', 'S22'].map(id => {
  const s = schools.find(x => x.id === id);
  return `<tr data-id="${id}"><td>${id}</td><td>${s.v[0][0]}</td><td>${fmt(s.v[1][0])}</td><td><button class="pick" type="button" aria-label="Check ${id}">Check</button></td></tr>`;
}).join('');
$('game').addEventListener('click', e => {
  const b = e.target.closest('.pick'); if (!b) return;
  const row = b.closest('tr'), s = schools.find(x => x.id === row.dataset.id);
  if (s.id !== wrong) {
    b.disabled = true; b.textContent = 'Plausible';
    $('game-msg').textContent = `${s.id} reports about ${(s.v[1][0] / s.v[0][0]).toFixed(1)} books per student, which is reasonable. Compare books with students and try again.`;
    return;
  }
  row.children[2].innerHTML = '<span class="wrongnum">4,700</span><span class="fix">470</span>';
  document.querySelectorAll('.pick').forEach(x => { x.disabled = true; x.textContent = x === b ? 'Found' : ''; });
  $('game-msg').innerHTML = '<strong>You found it.</strong> 4,700 books for 183 students is about 26 each. The school log shows 470, so someone typed an extra zero. A good check finds the error, corrects it and stops it from happening again.';
});

/* Tabs */
const tabs = [...document.querySelectorAll('[role=tab]')];
function openTab(t, focus) {
  tabs.forEach(x => {
    const on = x === t;
    x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
    $(x.getAttribute('aria-controls')).hidden = !on;
  });
  if (focus) t.focus();
  if (t.id === 't-gep') drawStrips();
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => openTab(t));
  t.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); openTab(tabs[(i + d + tabs.length) % tabs.length], true); }
  });
});

/* Data quality check */
let chosen = 'S19-1';
const diff = ([r, v]) => r === null ? null : (r - v) / v * 100;
function status(pair) {
  const d = diff(pair);
  if (d === null) return 'missing';
  return Math.abs(d) <= +$('acc').value ? 'ok' : Math.abs(d) <= +$('maj').value ? 'minor' : 'major';
}
const pct = d => d === null ? 'None' : Math.abs(d) < .05 ? '0%' : (d > 0 ? '+' : '') + (Math.abs(d) >= 100 ? d.toFixed(0) : d.toFixed(1)) + '%';
$('areas').innerHTML = [...'ABC'].map(a => `<table><caption>Area ${a}</caption><thead><tr><th scope="col"><span class="vh">School</span></th>${short.map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${
  schools.filter(s => s.area === a).map(s => `<tr><th scope="row">${s.id}</th>${s.v.map((_, i) => `<td><button type="button" class="cell" data-k="${s.id}-${i}"></button></td>`).join('')}</tr>`).join('')}</tbody></table>`).join('');
function find(k) { const [id, i] = k.split('-'); const s = schools.find(x => x.id === id); return { s, i: +i, pair: s.v[i] }; }
function drawDqm() {
  const count = { ok: 0, minor: 0, major: 0, missing: 0 };
  $('acc-out').textContent = $('acc').value + '%'; $('maj-out').textContent = $('maj').value + '%';
  document.querySelectorAll('.cell').forEach(c => {
    const { s, i, pair } = find(c.dataset.k), st = status(pair), d = diff(pair);
    count[st]++;
    c.style.setProperty('--c', `var(${colour[st]})`);
    c.innerHTML = svg(st) + (st === 'ok' && Math.abs(d) < .05 ? '' : `<span>${pct(d)}</span>`);
    c.setAttribute('aria-label', `${s.id}, ${indicators[i]}: ${names[st]}, difference ${pct(d)}`);
    c.setAttribute('aria-pressed', c.dataset.k === chosen);
  });
  $('dqm-ok').textContent = count.ok;
  $('dqm-legend').innerHTML = Object.keys(count).map(k => `<li>${svg(k)}${names[k]}: ${count[k]}</li>`).join('');
  const { s, i, pair } = find(chosen), st = status(pair);
  $('dqm-detail').innerHTML = `<h4>${s.id}: ${indicators[i].toLowerCase()}</h4><dl><dt>Reported</dt><dd>${pair[0] === null ? 'Blank' : fmt(pair[0])}</dd><dt>Found at school</dt><dd>${fmt(pair[1])}</dd><dt>Difference</dt><dd>${pct(diff(pair))}</dd><dt>Result</dt><dd>${names[st]}</dd></dl><p>${causes[chosen] || (pair[0] === pair[1] ? 'The report matches the school record.' : 'A small difference with no clear cause recorded.')}</p>`;
}
$('areas').addEventListener('click', e => { const c = e.target.closest('.cell'); if (c) { chosen = c.dataset.k; drawDqm(); } });
$('acc').addEventListener('input', () => { if (+$('maj').value < +$('acc').value) $('maj').value = $('acc').value; drawDqm(); });
$('maj').addEventListener('input', () => { if (+$('acc').value > +$('maj').value) $('acc').value = $('maj').value; drawDqm(); });

/* Library rating */
const ratings = '23222|33232 22222|32232 22212|22212 32222|33223 22121|23222 33232|33333 22221|22221 22222|23222 21211|22212 11101|12101 22222|32322 22122|22222 11111|21110 22222|23232 22212|22212 21222|22222 23222|33232 32232|33233 12111|22111 22222|23232 21121|22221 22222|32232 12121|22221 22122|22232'
  .split(' ').map((x, i) => { const [a, b] = x.split('|').map(t => [...t].reduce((n, d) => n + +d, 0)); return { id: schools[i].id, area: schools[i].area, a, b }; });
let area = 'All';
$('lib-filter').innerHTML = ['All', 'A', 'B', 'C'].map(a => `<button type="button" data-a="${a}">${a === 'All' ? 'All' : 'Area ' + a}</button>`).join('');
function drawLib() {
  const rows = ratings.filter(r => area === 'All' || r.area === area).sort((x, y) => y.b - x.b || x.id.localeCompare(y.id));
  const x = n => (n / 15 - .2) / .8 * 100, strong = k => rows.filter(r => r[k] >= 12).length;
  document.querySelectorAll('#lib-filter button').forEach(b => b.setAttribute('aria-pressed', b.dataset.a === area));
  $('lib-title').textContent = `Strong libraries rose from ${strong('a')} to ${strong('b')}, but ${rows.filter(r => r.b < 9).length} still need support`;
  if (!rows.some(r => r.b < 9)) $('lib-title').textContent = `Strong libraries rose from ${strong('a')} to ${strong('b')}, and none need urgent support`;
  const refs = `<i class="ref" style="left:${x(9)}%"></i><i class="ref" style="left:${x(12)}%"></i>`;
  $('lib').innerHTML = `<div class="lib-axis"><span></span><span class="track"><span style="left:${x(9)}%">60%</span><span style="left:${x(12)}%">80%<b class="long" style="font-weight:400"> Strong</b></span></span><span></span></div>` +
    rows.map(r => `<div class="lib-row" title="${r.id}: ${Math.round(r.a / 15 * 100)}% in Round 1, ${Math.round(r.b / 15 * 100)}% in Round 2"><span>${r.id}</span><span class="track">${refs}<i class="join" style="left:${x(r.a)}%;width:${x(r.b) - x(r.a)}%"></i><i class="dot hollow" style="left:${x(r.a)}%"></i><i class="dot solid" style="left:${x(r.b)}%"></i></span><span>${Math.round(r.b / 15 * 100)}%</span></div>`).join('');
}
$('lib-filter').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { area = b.dataset.a; drawLib(); } });

/* Student tracking: code, grade, status, days present out of 60, first score, final score */
const students = [
  ['G01-01',8,'Enrolled',53,17,23],
  ['G01-02',9,'Enrolled',53,16,17],
  ['G01-03',10,'Enrolled',59,17,21],
  ['G01-04',8,'Enrolled',54,11,19],
  ['G01-05',9,'Enrolled',58,13,20],
  ['G01-06',10,'Enrolled',57,15,17],
  ['G01-07',8,'Enrolled',53,11,19],
  ['G01-08',9,'Enrolled',54,16,23],
  ['G01-09',10,'Enrolled',50,12,34],
  ['G01-10',8,'Enrolled',58,12,17],
  ['G01-11',9,'Enrolled',59,16,17],
  ['G01-12',10,'Enrolled',56,18,24],
  ['G01-13',8,'Transferred',22,12,null],
  ['G01-14',9,'Enrolled',57,18,23],
  ['G01-15',10,'Enrolled',57,12,18],
  ['G01-16',8,'Enrolled',57,11,15],
  ['G02-01',8,'Enrolled',47,12,19],
  ['G02-02',9,'Enrolled',46,17,22],
  ['G02-03',10,'Enrolled',55,18,20],
  ['G02-04',8,'Enrolled',58,11,19],
  ['G02-05',9,'Enrolled',49,14,16],
  ['G02-06',10,'Enrolled',51,18,23],
  ['G02-07',8,'Enrolled',52,13,16],
  ['G02-08',9,'Enrolled',51,12,14],
  ['G02-09',10,'Enrolled',48,18,26],
  ['G02-10',8,'Enrolled',47,14,19],
  ['G02-11',9,'Enrolled',52,15,null],
  ['G02-12',10,'Enrolled',55,15,19],
  ['G02-13',8,'Enrolled',49,12,13],
  ['G02-14',9,'Enrolled',55,12,18],
  ['G02-15',10,'Enrolled',52,15,21],
  ['G02-16',8,'Enrolled',51,18,20],
  ['G03-01',8,'Enrolled',48,13,21],
  ['G03-02',9,'Enrolled',38,14,17],
  ['G03-03',10,'Enrolled',50,12,19],
  ['G03-04',8,'Enrolled',49,17,21],
  ['G03-05',9,'Enrolled',50,17,20],
  ['G03-06',10,'Dropped out',19,17,null],
  ['G03-07',8,'Enrolled',44,17,25],
  ['G03-08',9,'Enrolled',40,17,22],
  ['G03-09',10,'Enrolled',44,14,15],
  ['G03-10',8,'Enrolled',47,18,22],
  ['G03-11',9,'Enrolled',51,12,16],
  ['G03-12',10,'Enrolled',44,16,19],
  ['G03-13',8,'Enrolled',42,16,23],
  ['G03-14',9,'Dropped out',26,18,null],
  ['G03-15',10,'Enrolled',42,17,18],
  ['G03-16',8,'Enrolled',46,17,19]
];
let picked = '';
function drawStrips() {
  const lim = +$('att').value, lo = 30, x = p => (p - lo) / (100 - lo) * 100;
  $('att-out').textContent = lim + '%';
  const enrolled = students.filter(s => s[2] === 'Enrolled'), low = enrolled.filter(s => s[3] / 60 * 100 < lim);
  $('gep-title').textContent = `${low.length} of ${enrolled.length} enrolled students need follow-up`;
  $('strips').innerHTML = ['G01', 'G02', 'G03'].map(g => {
    const n = low.filter(s => s[0].startsWith(g)).length;
    return `<div class="strip"><div class="strip-name"><strong>School ${g}</strong><span>${n} to follow up</span></div><div class="strip-plot" data-g="${g}"></div></div>`;
  }).join('') + `<div class="strip-axis">${[40, 60, 80, 100].map(p => `<span style="left:${x(p)}%">${p}%</span>`).join('')}</div>`;
  document.querySelectorAll('.strip-plot').forEach(plot => {
    const w = plot.clientWidth || 600, placed = []; let top = 0;
    const html = students.filter(s => s[0].startsWith(plot.dataset.g)).sort((a, b) => a[3] - b[3]).map(s => {
      const p = s[3] / 60 * 100, px = x(p) / 100 * w; let lvl = 0;
      while (placed.some(q => q.lvl === lvl && Math.abs(q.px - px) < 17)) lvl++;
      placed.push({ px, lvl }); top = Math.max(top, lvl);
      const kind = s[2] !== 'Enrolled' ? 'left' : p < lim ? 'alert' : 'solid';
      return `<button type="button" data-s="${s[0]}" aria-pressed="${s[0] === picked}" aria-label="${s[0]}, attendance ${Math.round(p)}%, ${s[2]}" style="left:${x(p)}%;bottom:${14 + lvl * 18}px"><i class="dot ${kind}"></i></button>`;
    }).join('');
    plot.style.height = 34 + top * 18 + 'px';
    plot.innerHTML = `<i class="limit" style="left:${x(lim)}%"></i>` + html;
  });
}
$('att').addEventListener('input', drawStrips);
$('strips').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  picked = b.dataset.s; const s = students.find(x => x[0] === picked);
  const score = s[5] === null ? 'No final life skills score' : s[5] > 30 ? `Final score of ${s[5]} is above the maximum of 30, so it is an entry error` : `Life skills score went from ${s[4]} to ${s[5]} out of 30`;
  $('gep-detail').innerHTML = `<strong>${s[0]}</strong>, grade ${s[1]}, ${s[2].toLowerCase()}. Present ${s[3]} of 60 days (${Math.round(s[3] / 60 * 100)}%). ${score}.`;
  document.querySelectorAll('.strip-plot button').forEach(x => x.setAttribute('aria-pressed', x === b));
});
let timer; addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { if (!$('p-gep').hidden) drawStrips(); }, 120); });

/* Copy email */
$('copy').addEventListener('click', async e => {
  try { await navigator.clipboard.writeText('mdrizviazim@gmail.com'); e.target.textContent = 'Email copied'; }
  catch (err) { e.target.textContent = 'Could not copy'; }
  setTimeout(() => { e.target.textContent = 'Copy email'; }, 2500);
});

drawDqm(); drawLib(); drawStrips();
