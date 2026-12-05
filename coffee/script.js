'use strict';

/* ============ 1. LOAD DATA (async/await, JSON) ============ */
const DATA_URL = 'data/coffee.json';

async function loadData(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed: ${res.status} ${res.statusText}`);
  return res.json();
}

async function main() {
  const status = document.getElementById('status');
  try {
    const data = await loadData(DATA_URL);
    status.textContent = '';
    // slimmed JSON omits empty fields, so restore defaults
    init(data.respondents.map((r) => ({ where: [], adds: [], ...r })), data.total);
  } catch (err) {
    console.error(err);
    status.textContent = 'The survey data could not be loaded (' + err.message + '). If you opened this file by double-clicking, run a local server instead: python3 -m http.server';
    document.getElementById('lede').textContent = 'Data unavailable.';
  }
}

/* ============ 2. HELPERS ============ */
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const fmt = (n) => n.toLocaleString('en-US');
const pctStr = (n, d) => { const p = (n / d) * 100; return (p >= 10 ? p.toFixed(0) : p.toFixed(1)) + '%'; };
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasGsap = typeof gsap !== 'undefined';
if (hasGsap && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);

function tally(list) {
  const m = new Map();
  list.forEach((v) => m.set(v, (m.get(v) || 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}
// largest-remainder rounding so N dots always sum to 100
function toHundred(counts) {
  const total = counts.reduce((s, c) => s + c, 0);
  const raw = counts.map((c) => (c / total) * 100);
  const out = raw.map(Math.floor);
  let left = 100 - out.reduce((s, c) => s + c, 0);
  raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0]).slice(0, left).forEach(([, i]) => out[i]++);
  return out;
}
const normStyle = (s) => (s === 'Caramalized' ? 'Caramelized' : s === 'Full Bodied' ? 'Full bodied' : s);
const roastGroup = (r) => ({ Nordic: 'Light', Blonde: 'Light', Italian: 'Dark', French: 'Dark' }[r] || r);
const MILKS = ['Whole milk', 'Oat milk', 'Half & half', 'Almond milk', 'Skim milk', 'Soy milk', 'Creamer', 'Flavored creamer'];

/* ============ 3. INIT ============ */
function init(rows, total) {
  document.getElementById('lede').textContent = `${fmt(total)} people took the Great American Coffee Taste Test. Here are the results.`;
  const totalEl = document.getElementById('total');
  if (totalEl) totalEl.textContent = fmt(total);
  renderRace(rows, total);
  renderGender(rows);
  renderWhere(rows);
  renderCups(rows);
  renderNotebook(rows);
  renderOrder(rows);
  watchDemoHeader();
  animate();
}

/* sticky header: swap the subtitle to match the page being read */
function watchDemoHeader() {
  const sub = document.getElementById('demoSub');
  const pages = document.querySelectorAll('.demo-group .page[data-sub]');
  if (!sub || !pages.length) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) sub.textContent = e.target.dataset.sub; });
  }, { rootMargin: '-40% 0px -55% 0px' });   // fires when a page crosses the middle of the screen
  pages.forEach((p) => io.observe(p));
}

/* ============ 4. DEMOGRAPHICS ============ */
// One entry per group, in the order they fill the grid.
// bg = the colored block behind the group's faces, icon = your SVG (add the files to /img).
const RACE_STYLE = {
    'White':                    { bg: '#d5f2e3',     icons: ['images/white-man.svg', 'images/white-woman.svg'] },
    'Asian / Pacific Islander': { bg: '#e0b0f5',     icons: ['images/asian-man.svg'] },
    'Hispanic / Latino':        { bg: '#5b4be0',     icons: ['images/hispanic-woman.svg'] },
    'Black':                    { bg: 'transparent', icons: ['images/black-woman.svg'] },
    'Other':                    { bg: 'transparent', icons: [],
      note: 'Includes Native American and Alaska Native respondents, and people who wrote in another answer.' },
  };
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
// an <img> that swaps itself for a simple circle until your SVG file exists
function faceImg(src, cls) {
  const img = new Image();
  img.src = src; img.alt = ''; img.className = cls;
  img.addEventListener('error', () => {
    const ph = document.createElement('span');
    ph.className = cls + ' placeholder';
    img.replaceWith(ph);
  });
  return img;
}

function renderRace(rows, total) {
  const answered = rows.filter((r) => r.race);
  const group = (r) => ({
    'White/Caucasian': 'White',
    'Asian/Pacific Islander': 'Asian / Pacific Islander',
    'Hispanic/Latino': 'Hispanic / Latino',
    'Black/African American': 'Black',
  }[r] || 'Other');
  const tallies = tally(answered.map((r) => group(r.race)));
  const names = Object.keys(RACE_STYLE);
  const counts = names.map((k) => [k, (tallies.find((t) => t[0] === k) || [k, 0])[1]]);
  const dots = toHundred(counts.map((c) => c[1]));

  document.getElementById('raceText').textContent = `Before looking at America’s coffee habits, it’s important to understand who is represented in the data. The survey received ${fmt(total)} responses, though only ${fmt(answered.length)} participants provided a race or ethnicity response.`;

  const grid = document.getElementById('waffle');
  grid.innerHTML = '';
  counts.forEach(([name], gi) => {
    for (let i = 0; i < dots[gi]; i++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.style.background = RACE_STYLE[name].bg;
      if (RACE_STYLE[name].icons.length)       if (RACE_STYLE[name].icons.length) cell.appendChild(faceImg(pick(RACE_STYLE[name].icons), 'face'));
      grid.appendChild(cell);
    }
  });

  const legend = document.getElementById('raceLegend');
  legend.innerHTML = '';
  counts.forEach(([name, n]) => {
    const { icons, note } = RACE_STYLE[name];
    const li = document.createElement('li');
    if (icons.length) li.appendChild(faceImg(icons[0], 'icon'));
    else li.insertAdjacentHTML('beforeend', '<span class="icon spacer"></span>');
    const text = document.createElement('div');
    text.textContent = `${name} ${pctStr(n, answered.length)}`;
    if (note) { const s = document.createElement('small'); s.textContent = note; text.appendChild(s); }
    li.appendChild(text);
    legend.appendChild(li);
  });
}

function renderGender(rows) {
  const answered = rows.filter((r) => r.gender);
  const n = answered.length;
  const pick = (g) => answered.filter((r) => r.gender === g).length;
  const segs = [
    { n: 'Male', v: pick('Male'), c: 'var(--blue)' },
    { n: 'Female', v: pick('Female'), c: 'var(--green)' },
    { n: 'Non-binary', v: pick('Non-binary'), c: 'var(--grey)' },
  ];
  segs.push({ n: 'Other or prefer not to say', v: n - segs.reduce((s, x) => s + x.v, 0), c: 'var(--clay)' });
  segs.forEach((s) => (s.p = (s.v / n) * 100));
  document.getElementById('genderText').textContent = `${fmt(n)} respondents answered the gender question, while ${fmt(rows.length - n)} skipped it. The percentages below use only the ${fmt(n)} valid responses.`;
  const figs = document.getElementById('figs');
  figs.innerHTML = '';
  // one head per 10%: men in the first row, women in the second
  [['Male', 'images/white-man.svg'], ['Female', 'images/white-woman.svg']].forEach(([label, src]) => {
    const seg = segs.find((s) => s.n === label);
    const row = document.createElement('div');
    row.className = 'head-row';
    for (let i = 0; i < Math.round(seg.p / 10); i++) row.appendChild(faceImg(src, 'head'));
    figs.appendChild(row);
  });
  figs.setAttribute('aria-label', `Pictogram of heads. Each head is about ten percent of people who answered the gender question: ${Math.round(segs[0].p / 10)} men and ${Math.round(segs[1].p / 10)} women.`);
  for (let i = 0; i < 10; i++) {
    const lo = i * 10, hi = lo + 10;
    let acc = 0, pos = 0;
    const stops = [];
    segs.forEach((s) => {
      const a = Math.max(acc, lo), b = Math.min(acc + s.p, hi);
      if (b > a) { stops.push(`${s.c} ${(a - lo) * 10}% ${(b - lo) * 10}%`); pos = (b - lo) * 10; }
      acc += s.p;
    });
    stops.push(`var(--empty) ${pos}% 100%`);
    const f = document.createElement('div');
    f.className = 'fig';
    f.style.background = `linear-gradient(to top, ${stops.join(',')})`;
    figs.appendChild(f);
  }
  document.getElementById('genderRows').innerHTML = segs.map((s) => `<div class="r"><dt>${s.n}</dt><dd>${s.p.toFixed(1)}%</dd></div>`).join('');
}

/* ============ 5. WHERE (image panels) + CUPS ============ */
function renderWhere(rows) {
  const answered = rows.filter((r) => r.where.length);
  document.querySelectorAll('#where [data-place]').forEach((fig) => {
    const place = fig.dataset.place;
    const pct = (answered.filter((r) => r.where.includes(place)).length / answered.length) * 100;
    const out = fig.querySelector('.num');
    const show = (v) => { out.textContent = Math.round(v) + '%'; };
    show(pct);
    // count up when the panel scrolls into view
    if (hasGsap && !reduced && typeof ScrollTrigger !== 'undefined') {
      const o = { v: 0 };
      gsap.fromTo(o, { v: 0 }, { v: pct, duration: 1.4, ease: 'power2.out', onUpdate: () => show(o.v),
        scrollTrigger: { trigger: fig, start: 'top 85%', once: true } });
    }
  });
}

function renderCups(rows) {
  const order = ['Less than 1', '1', '2', '3', '4', 'More than 4'];
  const labels = ['Under 1', '1', '2', '3', '4', '4+'];
  const answered = rows.filter((r) => r.cups);
  const vals = order.map((k) => +((answered.filter((r) => r.cups === k).length / answered.length) * 100).toFixed(1));
  document.getElementById('cupsText').textContent = `${fmt(answered.length)} people told us how many cups they drink in a typical day.`;
  const canvas = document.getElementById('cupsChart');
  canvas.setAttribute('aria-label', 'Bar chart of cups per day: ' + labels.map((l, i) => `${l} cups ${vals[i]}%`).join(', '));
  new Chart(canvas, {
    type: 'bar',
    data: { labels, datasets: [{ data: vals, backgroundColor: css('--clay'), borderRadius: 8 }] },
    options: {
      maintainAspectRatio: false, animation: false,   // static chart: no animation
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `${c.parsed.y}% of respondents` } } },
      scales: {
        x: { title: { display: true, text: 'Cups per day', color: css('--ink') }, ticks: { color: css('--ink') }, grid: { display: false } },
        y: { beginAtZero: true, ticks: { color: css('--ink'), callback: (v) => v + '%' }, grid: { color: 'rgba(128,128,128,.25)' } },
      },
    },
  });
}

/* ============ 6. NOTEBOOK MENU ============ */
function renderNotebook(rows) {
  const share = (list, order) => { const t = tally(list); const n = list.length; return (order ? order.map((k) => [k, (t.find((x) => x[0] === k) || [k, 0])[1]]) : t).map(([k, c]) => [k, +((c / n) * 100).toFixed(1)]); };
  const hasMilk = rows.filter((r) => r.adds.some((a) => MILKS.includes(a)));
  const hasAdds = rows.filter((r) => r.adds.length);
  const pages = {
    Style: { t: 'Style', d: 'Which flavor style do people reach for? Fruity leads, with chocolatey and full bodied behind it.', data: share(rows.filter((r) => r.style).map((r) => normStyle(r.style)).filter((s) => !['Complex', 'Light'].includes(s))) },
    Roast: { t: 'Roast level', d: 'Not all coffee is roasted the same. When asked about their preferred roast level, nearly half of respondents selected light roast, followed closely by medium roast. Dark roast preferences were considerably less common.', data: share(rows.filter((r) => r.roast).map((r) => roastGroup(r.roast)), ['Light', 'Medium', 'Dark']) },
    Strength: { t: 'Strength', d: 'How strong do people like their coffee? Most land at somewhat strong or medium.', data: share(rows.filter((r) => r.strength).map((r) => r.strength), ['Weak', 'Somewhat light', 'Medium', 'Somewhat strong', 'Very strong']) },
    Milk: { t: 'Milk', d: `Among the ${fmt(hasMilk.length)} respondents who add milk, a dairy alternative or creamer, which one is it?`, data: [] },
    Sweetener: { t: 'Sweetener', d: 'Sugar, syrup or nothing sweet at all?', data: [] },
  };
  // milk: count respondents per milk type
  pages.Milk.data = MILKS.map((m) => [m, +((hasMilk.filter((r) => r.adds.includes(m)).length / hasMilk.length) * 100).toFixed(1)]).sort((a, b) => b[1] - a[1]);
  pages.Sweetener.data = [
    ['No sweetener', +((hasAdds.filter((r) => !r.adds.includes('Sugar') && !r.adds.includes('Flavor syrup')).length / hasAdds.length) * 100).toFixed(1)],
    ['Sugar or sweetener', +((hasAdds.filter((r) => r.adds.includes('Sugar')).length / hasAdds.length) * 100).toFixed(1)],
    ['Flavor syrup', +((hasAdds.filter((r) => r.adds.includes('Flavor syrup')).length / hasAdds.length) * 100).toFixed(1)],
  ];

  const tabs = document.getElementById('tabs');
  const panel = document.getElementById('panel');
  let chart;
  const show = (key) => {
    const p = pages[key];
    document.getElementById('pgTitle').textContent = p.t;
    document.getElementById('pgText').textContent = p.d;
    tabs.querySelectorAll('button').forEach((b) => { const on = b.dataset.k === key; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    panel.setAttribute('aria-labelledby', 'tab-' + key);
    document.getElementById('howChart').setAttribute('aria-label', `Bar chart of ${p.t.toLowerCase()}: ` + p.data.map(([k, v]) => `${k} ${v}%`).join(', '));
    if (chart) chart.destroy();
    chart = new Chart(document.getElementById('howChart'), {
      type: 'bar',
      data: { labels: p.data.map((d) => d[0]), datasets: [{ data: p.data.map((d) => d[1]), backgroundColor: css('--clay'), borderRadius: 8 }] },
      options: {
        indexAxis: 'y', maintainAspectRatio: false, animation: reduced ? false : { duration: 600 },
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `${c.parsed.x}%` } } },
        scales: { x: { beginAtZero: true, ticks: { color: css('--ink'), callback: (v) => v + '%' }, grid: { color: 'rgba(128,128,128,.25)' } }, y: { ticks: { color: css('--ink') }, grid: { display: false } } },
      },
    });
  };
  Object.keys(pages).forEach((k) => {
    const b = document.createElement('button');
    b.type = 'button'; b.role = 'tab'; b.id = 'tab-' + k; b.dataset.k = k; b.textContent = k;
    b.addEventListener('click', () => show(k));
    b.addEventListener('keydown', (e) => {
      const keys = Object.keys(pages); const i = keys.indexOf(k);
      const j = e.key === 'ArrowRight' ? (i + 1) % keys.length : e.key === 'ArrowLeft' ? (i - 1 + keys.length) % keys.length : -1;
      if (j >= 0) { e.preventDefault(); show(keys[j]); tabs.querySelector(`[data-k="${keys[j]}"]`).focus(); }
    });
    tabs.appendChild(b);
  });
  show('Roast');
}

/* ============ 7. INTERACTIVE ORDER ============ */
function renderOrder(rows) {
  const complete = rows.filter((r) => r.drink && r.style && r.adds.length).map((r) => ({ ...r, style: normStyle(r.style) }));
  const DRINKS = ['Pourover', 'Latte', 'Regular drip coffee', 'Cappuccino', 'Espresso', 'Cortado', 'Americano', 'Iced coffee', 'Mocha', 'Cold brew'];
  const STYLES = ['Fruity', 'Chocolatey', 'Full bodied', 'Bright', 'Nutty', 'Sweet', 'Caramelized', 'Juicy', 'Bold', 'Floral'];
  const ADDS = ['Nothing', 'Whole milk', 'Oat milk', 'Half & half', 'Almond milk', 'Skim milk', 'Soy milk', 'Creamer', 'Flavored creamer', 'Sugar', 'Flavor syrup'];
  const key = (d, s, a) => `${d}|${s}|${[...a].sort().join('+')}`;
  const combos = tally(complete.map((r) => key(r.drink, r.style, r.adds)));
  const comboCount = new Map(combos);
  const state = { drink: 'Latte', style: 'Chocolatey', adds: new Set(['Whole milk']) };

  const form = document.getElementById('builder');
  const group = (legend, name, opts, multi) => `<fieldset><legend>${legend}</legend><div class="opts">${opts.map((o) => `<button type="button" data-g="${name}" data-o="${o}" aria-pressed="false">${o}</button>`).join('')}</div></fieldset>`;
  form.innerHTML = group('Drink', 'drink', DRINKS) + group('Style', 'style', STYLES) + group('Additions (choose any)', 'adds', ADDS);

  const sync = () => {
    form.querySelectorAll('button').forEach((b) => {
      const on = b.dataset.g === 'adds' ? state.adds.has(b.dataset.o) : state[b.dataset.g] === b.dataset.o;
      b.setAttribute('aria-pressed', on);
    });
    const adds = [...state.adds];
    const n = comboCount.get(key(state.drink, state.style, adds)) || 0;
    const top = combos[0];
    const [td, ts, ta] = top[0].split('|');
    document.getElementById('summary').innerHTML =
      `<div class="r"><dt>Drink</dt><dd>${state.drink}</dd></div><div class="r"><dt>Style</dt><dd>${state.style}</dd></div>` +
      adds.map((a) => `<div class="r"><dt>+ ${a}</dt><dd></dd></div>`).join('');
    document.getElementById('pct').textContent = pctStr(n, complete.length);
    document.getElementById('pctText').textContent = n ? `of people order this (${fmt(n)} of ${fmt(complete.length)})` : `of people order this exact combination (0 of ${fmt(complete.length)})`;
    document.getElementById('avg').textContent = `The most popular order: ${td.toLowerCase()}, ${ts.toLowerCase()}, ${ta.replace(/\+/g, ' + ').toLowerCase()} (${pctStr(top[1], complete.length)}).`;
  };
  form.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const { g, o } = b.dataset;
    if (g === 'adds') {
      if (o === 'Nothing') state.adds = new Set(['Nothing']);
      else { state.adds.delete('Nothing'); state.adds.has(o) ? state.adds.delete(o) : state.adds.add(o); if (!state.adds.size) state.adds.add('Nothing'); }
    } else state[g] = o;
    sync();
    if (hasGsap && !reduced) gsap.fromTo('#pct', { scale: 0.85 }, { scale: 1, duration: 0.35, ease: 'back.out(3)' });
  });
  sync();
}

/* ============ 8. MOTION (GSAP) ============ */
function animate() {
  if (!hasGsap || reduced) return;
  gsap.from('.hero h1', { y: 60, opacity: 0, duration: 1, stagger: 0.15, ease: 'power3.out' });
  if (typeof ScrollTrigger === 'undefined') return;
  gsap.from('.faces-grid .cell', { scale: 0.6, opacity: 0, duration: 0.3, stagger: { amount: 1.2, from: 'start' }, ease: 'back.out(2)', scrollTrigger: { trigger: '#waffle', start: 'top 85%' } });
  gsap.from('.fig', { y: 30, opacity: 0, stagger: 0.07, duration: 0.5, scrollTrigger: { trigger: '#figs', start: 'top 85%' } });
}

main();