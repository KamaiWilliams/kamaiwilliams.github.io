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

function toHundred(counts) {
  const total = counts.reduce((s, c) => s + c, 0);
  const raw = counts.map((c) => (c / total) * 100);
  const out = raw.map(Math.floor);
  let left = 100 - out.reduce((s, c) => s + c, 0);
  raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0]).slice(0, left).forEach(([, i]) => out[i]++);
  return out;
}
const normStyle = (s) => (s === 'Caramalized' ? 'Caramelized' : s === 'Full Bodied' ? 'Full bodied' : s);

const drinkName = (d) => (d === 'Regular drip coffee' ? 'Drip coffee' : d.replace(/ \(.*\)$/, ''));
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
  renderFacts(rows); 
  watchDemoHeader();
  animate();
}


function watchDemoHeader() {
  const sub = document.getElementById('demoSub');
  const pages = document.querySelectorAll('.demo-group .page[data-sub]');
  if (!sub || !pages.length) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) sub.textContent = e.target.dataset.sub; });
  }, { rootMargin: '-40% 0px -55% 0px' }); 
  pages.forEach((p) => io.observe(p));
}

/* ============ 4. DEMOGRAPHICS ============ */

const RACE_STYLE = {
    'White':                    { bg: '#d5f2e3',     icons: ['images/white-man.svg', 'images/white-woman.svg'] },
    'Asian / Pacific Islander': { bg: '#e0b0f5',     icons: ['images/asian-man.svg'] },
    'Hispanic / Latino':        { bg: '#F2A2C3',     icons: ['images/hispanic-woman.svg'] },
    'Black':                    { bg: 'var(--yellow)', icons: ['images/black-woman.svg'] },
    'Other':                    { bg: '61FF7Et', icons: [],
      note: 'Includes Native American and Alaska Native respondents, and people who wrote in another answer.' },
  };
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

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
    const body = document.createElement('div');
    body.className = 'legend-body';
    const row = document.createElement('div');
    row.className = 'legend-row';
    row.style.background = RACE_STYLE[name].bg;
    if (RACE_STYLE[name].fg) row.style.color = RACE_STYLE[name].fg;
    const nm = document.createElement('span');
    nm.className = 'legend-name';
    nm.textContent = name;
    const pc = document.createElement('span');
    pc.className = 'legend-pct';
    pc.textContent = pctStr(n, answered.length);
    row.appendChild(nm);
    row.appendChild(pc);
    body.appendChild(row);
    if (note) { const s = document.createElement('small'); s.textContent = note; body.appendChild(s); }
    li.appendChild(body);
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
    const show = (v) => { out.textContent = Math.round(v) + '%'; fig.style.setProperty('--p', v / 100); };    show(pct);
  
    if (hasGsap && !reduced && typeof ScrollTrigger !== 'undefined') {
      const o = { v: 0 };
      gsap.fromTo(o, { v: 0 }, { v: pct, duration: 1.4, ease: 'power2.out', onUpdate: () => show(o.v),
        scrollTrigger: { trigger: fig, start: 'top 85%', once: true } });
    }
  });
}

function renderCups(rows) {
    const cols = [
      ['Less than 1', 'Less than a cup', 'images/less-than-1-cup.svg'],
      ['1', '1 cup', 'images/1-cup.svg'],
      ['2', '2 cups', 'images/2-cup.svg'],
      ['3', '3 cups', 'images/3-cup.svg'],
      ['4+', '4+ cups', 'images/4-or-more-cup.svg'],
    ];
    const answered = rows.filter((r) => r.cups);
    const count = (k) => answered.filter((r) => (k === '4+' ? r.cups === '4' || r.cups === 'More than 4' : r.cups === k)).length;
    const counts = cols.map(([k]) => count(k));
    const max = Math.max(...counts);
    document.getElementById('cupsText').textContent = `${fmt(answered.length)} people told us how many cups they drink in a typical day.`;
    document.getElementById('cupChart').innerHTML = cols.map(([, label, src], i) => `
      <li class="cup-col" style="--h:${counts[i] / max}">
        <span class="cup-pct">${pctStr(counts[i], answered.length)}</span>
        <span class="cup-bar" aria-hidden="true"></span>
        <img class="cup-img" src="${src}" alt="" onerror="this.remove()">
        <span class="cup-label">${label}</span>
      </li>`).join('');
  }

/* ============ 6. HOW DO PEOPLE LIKE THEIR COFFEE ============ */
const slug = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ICON_NAMES = {
    'Strength:Medium': 'medium',
    'Roast:Light': 'light-roast',
    'Roast:Medium': 'medium-roast',
    'Roast:Dark': 'dark-roast',
  }; 
const BUBBLE_CLUSTER = { x: 70, y: 52 };                        
const BUBBLES_PER_PERCENT = 7;                                


function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function drawBubbles(label, pct) {
  const svg = document.getElementById('bubbles');
  const n = Math.max(1, Math.round(pct * BUBBLES_PER_PERCENT));
  const rand = mulberry32([...label].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7));
  const spread = 6 + Math.sqrt(n) * 1.3;
  const placed = [];
  for (let i = 0; i < n; i++) {
    let r = 0.35 + rand() ** 2 * 1.4;
    for (let tries = 0; tries < 60; tries++) {
      const x = BUBBLE_CLUSTER.x + (rand() + rand() + rand() - 1.5) * spread;
      const y = BUBBLE_CLUSTER.y + (rand() + rand() + rand() - 1.5) * spread;
      if (placed.every((p) => Math.hypot(p.x - x, p.y - y) > p.r + r + 0.25)) { placed.push({ x, y, r }); break; }
      if (tries % 15 === 14) r *= 0.8;
    }
  }
  svg.innerHTML = placed.map((p) => `<circle cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" r="${p.r.toFixed(2)}"/>`).join('');
  if (hasGsap && !reduced) gsap.from('#bubbles circle', { scale: 0, transformOrigin: '50% 50%', duration: 0.4, stagger: { amount: 0.6 }, ease: 'back.out(2)' });
}

function renderNotebook(rows) {
  const share = (list, order) => { const t = tally(list); const n = list.length; return (order ? order.map((k) => [k, (t.find((x) => x[0] === k) || [k, 0])[1]]) : t).map(([k, c]) => [k, +((c / n) * 100).toFixed(1)]); };
  const hasMilk = rows.filter((r) => r.adds.some((a) => MILKS.includes(a)));
  const hasAdds = rows.filter((r) => r.adds.length);
  const pages = {
    Drink: { t: 'Drink', d: 'What is your favorite way to drink coffee? Pourover leads the pack, with lattes and regular drip coffee behind it.', data: [] },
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
    
    const drinks = rows.filter((r) => r.drink);
    pages.Drink.data = tally(drinks.map((r) => r.drink)).filter(([k]) => k !== 'Other')
    .map(([k, c]) => [drinkName(k), +((c / drinks.length) * 100).toFixed(1)]); 
  Object.values(pages).forEach((p) => p.data.sort((a, b) => b[1] - a[1]));

  const tabs = document.getElementById('tabs');
  const list = document.getElementById('options');
  let items = [], active = -1, current = '', lock = 0;

  const setActive = (i, scroll) => {
    if (i === active || !items[i]) return;
    active = i;
    items.forEach((li, j) => li.classList.toggle('is-active', j === i));
    const [label, pct] = pages[current].data[i];
    drawBubbles(label, pct);
    document.getElementById('bubbleNote').textContent = `${label}: ${pct}% of respondents`;
    if (scroll) {
      lock = performance.now() + 700;   
      list.scrollTo({ top: items[i].offsetTop, behavior: reduced ? 'auto' : 'smooth' });
    }
  };

  const show = (key) => {
    const p = pages[key];
    current = key; active = -1;
    document.getElementById('pgTitle').textContent = p.t;
    document.getElementById('pgText').textContent = p.d;
    tabs.querySelectorAll('button').forEach((b) => { const on = b.dataset.k === key; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    document.getElementById('panel').setAttribute('aria-labelledby', 'tab-' + key);
    list.innerHTML = '';
    p.data.forEach(([label, pct], i) => {
      const li = document.createElement('li');
      li.className = 'opt';
      li.innerHTML = `<button type="button"><img class="opt-icon" src="images/${ICON_NAMES[key + ':' + label] || slug(label)}.svg" alt="" onerror="this.remove()"><span class="opt-text"><span class="opt-pct">${pct}%</span><span class="opt-label">${label}</span></span></button>`;
      const btn = li.querySelector('button');
      btn.addEventListener('click', () => setActive(i, true));
      btn.addEventListener('focus', () => setActive(i, true));
      list.appendChild(li);
    });
    items = [...list.children];
    list.scrollTop = 0;
    setActive(0, false);
    if (hasGsap && !reduced) gsap.from(items, { y: 16, opacity: 0, stagger: 0.05, duration: 0.4 });
  };

  
  let ticking = false;
  list.addEventListener('scroll', () => {
    if (ticking || performance.now() < lock) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      let best = 0, bestD = Infinity;
      items.forEach((li, j) => { const d = Math.abs(li.offsetTop - list.scrollTop); if (d < bestD) { bestD = d; best = j; } });
      setActive(best, false);
    });
  });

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
  show('Drink');

}

/* ============ 7. INTERACTIVE ORDER ============ */
const MIN_MATCH = 2;   // 2 = "shares at least 2 of your 3 choices". Set to 3 to require all three.
const KIND_TEXT = { black: 'drink it black', milk: 'add milk or creamer', sweet: 'sweeten it', 'milk+sweet': 'add milk and sweetener' };


function kindsOf(adds) {
  const k = new Set();
  adds.forEach((a) => k.add(a === 'Nothing' ? 'black' : a === 'Sugar' || a === 'Flavor syrup' ? 'sweet' : 'milk'));
  return [...k].sort().join('+');
}


function orderStats(complete, mine) {
  const s = { like: 0, drink: 0, style: 0, kind: 0, exact: 0 };
  complete.forEach((r) => {
    const d = r.drink === mine.drink, st = r.style === mine.style, k = r.kinds === mine.kinds;
    s.drink += d; s.style += st; s.kind += k;
    if (d + st + k >= MIN_MATCH) s.like++;
    if (d && st && r.key === mine.key) s.exact++;
  });
  return s;
}

function renderOrder(rows) {
  const complete = rows.filter((r) => r.drink && r.style && r.adds.length)
    .map((r) => ({ drink: drinkName(r.drink), style: normStyle(r.style), key: [...r.adds].sort().join('+'), kinds: kindsOf(r.adds) }));
  const N = complete.length;
  const PARTS = [
    ['drink', 'Drink', ['Pourover', 'Latte', 'Drip coffee', 'Cappuccino', 'Espresso', 'Cortado', 'Americano', 'Iced coffee', 'Mocha', 'Cold brew', 'Blended drink']],
    ['style', 'Style', ['Fruity', 'Chocolatey', 'Full bodied', 'Bright', 'Nutty', 'Sweet', 'Caramelized', 'Juicy', 'Bold', 'Floral']],
    ['adds', 'Additions', ['Nothing', 'Whole milk', 'Oat milk', 'Half & half', 'Almond milk', 'Skim milk', 'Soy milk', 'Creamer', 'Flavored creamer', 'Sugar', 'Flavor syrup']],
  ];
  const state = { drink: 'Pourover', style: 'Fruity', adds: new Set(['Nothing']) };
  let open = 'style';
  const pct1 = (n) => ((n / N) * 100).toFixed(1) + '%';

  const form = document.getElementById('builder');
  form.innerHTML = PARTS.map(([key, title, opts]) => `
    <div class="pick-col" data-part="${key}">
      <h3><button type="button" class="pick-head" aria-controls="pick-${key}">${title}</button></h3>
      <div class="pick-body" id="pick-${key}">
        <div class="pick-opts">${opts.map((o) => `<button type="button" data-g="${key}" data-o="${o}" aria-pressed="false"><img class="pick-icon" src="images/${slug(o)}.svg" alt="" onerror="this.remove()"><span>${o}</span></button>`).join('')}</div>
        <p class="pick-current"></p>
      </div>
    </div>`).join('');

  const sync = () => {
    form.querySelectorAll('.pick-col').forEach((col) => {
      const key = col.dataset.part, isOpen = key === open;
      col.classList.toggle('is-open', isOpen);
      col.querySelector('.pick-head').setAttribute('aria-expanded', isOpen);
      col.querySelector('.pick-current').innerHTML = (key === 'adds' ? [...state.adds] : [state[key]])
      .map((o) => `<span class="cur"><img class="cur-icon" src="images/${slug(o)}.svg" alt="" onerror="this.style.visibility='hidden'"><span>${o}</span></span>`).join('');    });
    form.querySelectorAll('.pick-opts button').forEach((b) => {
      const on = b.dataset.g === 'adds' ? state.adds.has(b.dataset.o) : state[b.dataset.g] === b.dataset.o;
      b.setAttribute('aria-pressed', on);
    });

    const adds = [...state.adds];
    const mine = { drink: state.drink, style: state.style, key: [...adds].sort().join('+'), kinds: kindsOf(adds) };
    const s = orderStats(complete, mine);


    document.getElementById('summary').innerHTML =
      `<div><dd>${state.style}</dd><dd>${state.drink}</dd></div>` +
      `<div><dt class="sr-only">Additions</dt><dd>${adds.map((a) => '+ ' + a).join('<br>')}</dd></div>`;
    document.getElementById('pct').textContent = pct1(s.like);
    document.getElementById('pctText').textContent = `of people share ${MIN_MATCH === 3 ? 'all 3' : 'at least ' + MIN_MATCH} of your 3 choices`;
    document.getElementById('breakdown').innerHTML =
      `<li>${pct1(s.drink)} also pick ${state.drink.toLowerCase()}</li>` +
      `<li>${pct1(s.style)} also pick ${state.style.toLowerCase()}</li>` +
      `<li>${pct1(s.kind)} ${KIND_TEXT[mine.kinds]}</li>`;
    document.getElementById('exact').textContent = `Exactly this order: ${pct1(s.exact)} (${fmt(s.exact)} of ${fmt(N)})`;
  };

  form.addEventListener('click', (e) => {
    const head = e.target.closest('.pick-head');
    if (head) { open = head.closest('.pick-col').dataset.part; sync(); return; }
    const b = e.target.closest('.pick-opts button');
    if (!b) return;
    const { g, o } = b.dataset;
    if (g === 'adds') {
      if (o === 'Nothing') state.adds = new Set(['Nothing']);
      else { state.adds.delete('Nothing'); state.adds.has(o) ? state.adds.delete(o) : state.adds.add(o); if (!state.adds.size) state.adds.add('Nothing'); }
    } else state[g] = o;
    sync();
    if (hasGsap && !reduced) gsap.fromTo('#pct', { scale: 0.85 }, { scale: 1, duration: 0.35, transformOrigin: 'left center', ease: 'back.out(3)' });
  });
   
    form.addEventListener('wheel', (e) => {
        const box = e.target.closest('.pick-opts');
        if (!box || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
        const max = box.scrollWidth - box.clientWidth;
        if ((e.deltaY < 0 && box.scrollLeft <= 0) || (e.deltaY > 0 && box.scrollLeft >= max - 1)) return;
        e.preventDefault();
        box.scrollLeft += e.deltaY;
      }, { passive: false });
  sync();
}

/* ============ 9. FUN FACTS ============ */

const FACTS = [
  { field: 'why_drink', test: (v) => v.includes('It tastes good'), say: (p) => `${p} of people drink coffee because it tastes good.` },
  { field: 'why_drink', test: (v) => v.includes('I need the caffeine'), say: (p) => `${p} say they drink coffee because they need the caffeine.` },
  { field: 'why_drink', test: (v) => v.includes('I need the ritual'), say: (p) => `${p} drink coffee for the ritual.` },
  { field: 'why_drink', test: (v) => v.includes('go to the bathroom'), say: (p) => `${p} say coffee makes them go to the bathroom.` },
  { field: 'brew', test: (v) => v.includes('Pour over'), say: (p) => `${p} brew with a pour over at home.` },
  { field: 'caffeine', test: (v) => v === 'Full caffeine', say: (p) => `${p} drink full-caffeine coffee. Decaf is rare.` },
  { field: 'cups', test: (v) => v === '2', say: (p) => `${p} drink exactly two cups a day, the most common answer.` },
  { field: 'cups', test: (v) => v === 'More than 4', say: (p) => `${p} drink more than four cups a day.` },
  { field: 'most_willing', test: (v) => v === 'More than $20', say: (p) => `${p} would pay more than $20 for a single cup of coffee.` },
  { field: 'most_paid', test: (v) => v === '$6-$8', say: (p) => `${p} say the most they have paid for a cup of coffee is $6 to $8.` },
  { field: 'total_spend', test: (v) => v === '$20-$40', say: (p) => `${p} spend $20 to $40 a month on coffee.` },
  { field: 'wfh', test: (v) => v === 'I primarily work from home', say: (p) => `${p} primarily work from home.` },
  { field: 'expertise', test: (v) => Number(v) >= 7, say: (p) => `${p} rate their coffee expertise a 7 out of 10 or higher.` },
];

function renderFacts(rows) {
  const slots = document.querySelectorAll('[data-fact]');
  if (!slots.length) return;
  const facts = FACTS.map((f) => {
    const answered = rows.filter((r) => r[f.field] !== undefined && r[f.field] !== null && r[f.field] !== '');
    const n = answered.filter((r) => f.test(r[f.field])).length;
    return answered.length ? f.say(pctStr(n, answered.length)) : null;
  }).filter(Boolean);
  
  for (let i = facts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [facts[i], facts[j]] = [facts[j], facts[i]]; }
  slots.forEach((el, i) => {
    if (!facts[i]) return;
    el.textContent = facts[i];
    el.closest('.fact').classList.add('is-ready');
  });
}

/* ============ 8. MOTION (GSAP) ============ */
function animate() {
  if (!hasGsap || reduced) return;
  gsap.from('.hero h1', { y: 60, opacity: 0, duration: 1, stagger: 0.15, ease: 'power3.out' });
  if (typeof ScrollTrigger === 'undefined') return;
  gsap.from('.faces-grid .cell', { scale: 0.6, opacity: 0, duration: 0.3, stagger: { amount: 1.2, from: 'start' }, ease: 'back.out(2)', scrollTrigger: { trigger: '#waffle', start: 'top 85%' } });
  gsap.from('.fig', { y: 30, opacity: 0, stagger: 0.07, duration: 0.5, scrollTrigger: { trigger: '#figs', start: 'top 85%' } });
  gsap.from('.cup-bar', { scaleY: 0, transformOrigin: 'bottom', stagger: 0.1, duration: 0.8, ease: 'power2.out', scrollTrigger: { trigger: '#cupChart', start: 'top 85%' } });
   
    document.querySelectorAll('.fact.is-ready').forEach((s) => {
      const flip = s.classList.contains('fact--flip');
      const trigger = { trigger: s, start: 'top 70%' };
      const img = s.querySelector('.fact-img');
      if (img) gsap.from(img, { x: flip ? -60 : 60, opacity: 0, duration: 0.8, ease: 'power2.out', scrollTrigger: trigger });
      gsap.from(s.querySelector('.fact-copy'), { y: 30, opacity: 0, duration: 0.8, ease: 'power2.out', scrollTrigger: trigger });
    });
}

main();