'use strict';
/* Eşyalar, envanter arayüzü, ganimet. */
const RARITY = ['#d8d2c4', '#6fd06f', '#5aa8ff', '#c87aff', '#ffb830'];
const ITEMS = {
  s1: { t: 'sword', name: 'Acemi Kılıcı', r: 0, dmg: 16, len: 1.0, w: .055, shape: 'straight', color: 0xa9aeb6, price: 20 },
  s2: { t: 'sword', name: 'Çelik Pala', r: 1, dmg: 24, len: 1.15, w: .06, shape: 'curved', color: 0xd5dae2, price: 90 },
  s3: { t: 'sword', name: 'Kurt Dişi', r: 1, dmg: 31, len: 1.2, w: .065, shape: 'serrated', color: 0xe8e0d0, price: 150 },
  s4: { t: 'sword', name: 'Buz Nefesi', r: 2, dmg: 40, len: 1.35, w: .06, shape: 'straight', color: 0xbfeaff, glow: 0x35b8ff, price: 300 },
  s5: { t: 'sword', name: 'Ejder Öfkesi', r: 3, dmg: 52, len: 1.45, w: .075, shape: 'flame', color: 0x5a1a12, glow: 0xff4a10, price: 500 },
  s6: { t: 'sword', name: 'Gök Yaran', r: 3, dmg: 64, len: 1.65, w: .085, shape: 'straight', color: 0xc4c8d0, glow: 0x7a5cff, price: 750 },
  s7: { t: 'sword', name: 'Güneş Kıran', r: 4, dmg: 82, len: 1.75, w: .1, shape: 'great', color: 0xffd060, glow: 0xffb000, price: 1400 },

  a1: { t: 'armor', name: 'Deri Zırh', r: 0, def: 2, color: 0x6a4426, metal: .1, price: 30 },
  a2: { t: 'armor', name: 'Çelik Zırh', r: 1, def: 5, color: 0xc4c8d0, metal: 1, price: 140 },
  a3: { t: 'armor', name: 'Kara Şövalye Zırhı', r: 2, def: 9, color: 0x2a2c34, metal: 1, price: 380 },
  a4: { t: 'armor', name: 'Altın Hakan Zırhı', r: 4, def: 14, color: 0xe0a830, metal: 1, price: 1100 },

  h1: { t: 'helm', name: 'Demir Miğfer', r: 0, def: 1, plume: 0x9a1212, horns: false, price: 20 },
  h2: { t: 'helm', name: 'Boynuzlu Miğfer', r: 1, def: 3, plume: 0x9a1212, horns: true, price: 120 },
  h3: { t: 'helm', name: 'Ejder Miğferi', r: 3, def: 6, plume: 0xff6a10, horns: true, price: 420 },

  r1: { t: 'ring', name: 'Güç Yüzüğü', r: 2, pow: .25, color: '#ff5a4a', price: 250 },
  r2: { t: 'ring', name: 'Rüzgâr Yüzüğü', r: 2, spd: .18, color: '#5ae0c0', price: 250 },
  r3: { t: 'ring', name: 'Yaşam Yüzüğü', r: 2, hp: 60, color: '#6fd06f', price: 250 },

  p1: { t: 'potion', name: 'Can İksiri', r: 0, heal: 70, color: '#e8322a', price: 16 },
  p2: { t: 'potion', name: 'Hiddet İksiri', r: 1, rage: 15, color: '#3a8cff', price: 24 }
};
const SLOTS = [['sword', 'Kılıç'], ['armor', 'Zırh'], ['helm', 'Miğfer'], ['ring', 'Yüzük']];
const BAG_SIZE = 30;

const hex = n => '#' + n.toString(16).padStart(6, '0');
function iconSvg(id) {
  const it = ITEMS[id], c = typeof it.color === 'number' ? hex(it.color) : it.color;
  let body = '';
  if (it.t === 'sword') {
    const blade = { straight: 'M17 4 L23 9 L23 27 L17 27 Z', curved: 'M16 28 C15 16 20 8 31 3 C29 13 25 22 22 28 Z', serrated: 'M17 4 L23 9 L20 12 L24 15 L20 18 L24 21 L20 24 L23 27 L17 27 Z', flame: 'M20 2 C27 8 18 13 23 18 C27 22 20 24 23 27 L17 27 C14 22 22 20 17 15 C13 10 20 8 20 2 Z', great: 'M20 2 L27 10 L25 27 L15 27 L13 10 Z' }[it.shape];
    body = `<g transform="rotate(40 20 20)"><path d="${blade}" fill="${c}" stroke="${it.glow ? hex(it.glow) : '#555'}" stroke-width="1.4"/><rect x="11" y="27" width="18" height="3" rx="1" fill="#e0b04e"/><rect x="18" y="30" width="4" height="7" fill="#5a3418"/><circle cx="20" cy="38" r="2" fill="#e0b04e"/></g>`;
  } else if (it.t === 'armor') body = `<path d="M9 7 L16 5 Q20 10 24 5 L31 7 L36 16 L30 19 L29 35 L11 35 L10 19 L4 16 Z" fill="${c}" stroke="#e0b04e" stroke-width="1.4"/><path d="M20 11 V35 M11 26 H29" stroke="#0006" stroke-width="1.5"/>`;
  else if (it.t === 'helm') body = `<path d="M9 34 V20 Q9 7 20 7 Q31 7 31 20 V34 L24 34 V24 H16 V34 Z" fill="#aab0ba" stroke="#444"/><path d="M19 3 h3 v14 h-3z" fill="${hex(it.plume)}"/>${it.horns ? '<path d="M9 18 Q1 14 3 5 Q7 12 12 13 Z M31 18 Q39 14 37 5 Q33 12 28 13 Z" fill="#e0b04e"/>' : ''}<rect x="12" y="19" width="16" height="3" fill="#201008"/>`;
  else if (it.t === 'ring') body = `<circle cx="20" cy="24" r="11" fill="none" stroke="#e0b04e" stroke-width="5"/><path d="M20 4 L27 11 L20 17 L13 11 Z" fill="${c}" stroke="#fff8"/>`;
  else body = `<path d="M16 4 h8 v3 h-2 v7 Q32 19 31 28 Q29 37 20 37 Q11 37 9 28 Q8 19 18 14 V7 h-2 Z" fill="#cfe8ff44" stroke="#bcd" stroke-width="1.2"/><path d="M11 24 H29 Q30 35 20 35 Q10 35 11 24 Z" fill="${c}"/>`;
  return `<svg viewBox="0 0 40 40">${body}</svg>`;
}
function statLines(it) {
  const o = [];
  if (it.dmg) o.push('Saldırı: ' + it.dmg);
  if (it.def) o.push('Savunma: ' + it.def);
  if (it.pow) o.push('Hasar +%' + Math.round(it.pow * 100));
  if (it.spd) o.push('Hız +%' + Math.round(it.spd * 100));
  if (it.hp) o.push('En yüksek can +' + it.hp);
  if (it.heal) o.push('Can +' + it.heal);
  if (it.rage) o.push(it.rage + ' saniye hasar +%50');
  return o;
}

const Inv = {
  add(id, n = 1) {
    const it = ITEMS[id], bag = G.bag;
    if (it.t === 'potion') { const s = bag.find(b => b.id === id); if (s) { s.n += n; return true; } }
    if (bag.length >= BAG_SIZE) { G.yang += it.price; toast('Çanta dolu: ' + it.name + ' satıldı (+' + it.price + ' yang)'); return false; }
    bag.push({ id, n }); return true;
  },
  use(i) {
    const s = G.bag[i]; if (!s) return;
    const it = ITEMS[s.id];
    if (it.t === 'potion') {
      if (it.heal) { if (G.hp >= maxHp()) return toast('Canın zaten dolu'); G.hp = Math.min(maxHp(), G.hp + it.heal); }
      if (it.rage) { G.rage = it.rage; G.sta = 100; }
      Sfx.drink(); if (--s.n <= 0) G.bag.splice(i, 1);
    } else {
      const old = G.equip[it.t]; G.equip[it.t] = s.id; G.bag.splice(i, 1); if (old) G.bag.splice(i, 0, { id: old, n: 1 });
      Sfx.coin(); applyEquipment();
    }
    this.render();
  },
  unequip(slot) {
    if (slot === 'sword') return toast('Kılıçsız savaşçı olmaz');
    const id = G.equip[slot]; if (!id || G.bag.length >= BAG_SIZE) return;
    G.equip[slot] = null; G.bag.push({ id, n: 1 }); applyEquipment(); this.render();
  },
  sell(i) {
    const s = G.bag[i]; if (!s) return;
    const p = Math.ceil(ITEMS[s.id].price / 2); G.yang += p; if (--s.n <= 0) G.bag.splice(i, 1);
    Sfx.coin(); toast('+' + p + ' yang'); this.render();
  },
  quick(id) { const i = G.bag.findIndex(b => b.id === id); if (i < 0) return toast(ITEMS[id].name + ' kalmadı'); this.use(i); },
  slot(id, n, cls) {
    const d = document.createElement('div'); d.className = 'slot' + (cls || '');
    if (id) {
      d.innerHTML = iconSvg(id) + (n > 1 ? `<span class="n">${n}</span>` : '');
      d.style.borderColor = RARITY[ITEMS[id].r] + '99';
      d.onmousemove = e => this.tip(id, e); d.onmouseleave = () => { $('tip').style.display = 'none'; };
    }
    return d;
  },
  tip(id, e) {
    const it = ITEMS[id], t = $('tip');
    const cur = it.t !== 'potion' && G.equip[it.t] && G.equip[it.t] !== id ? ITEMS[G.equip[it.t]] : null;
    t.innerHTML = `<b style="color:${RARITY[it.r]}">${it.name}</b>` + statLines(it).map(l => `<span>${l}</span>`).join('') + (cur ? `<em>Kuşanılan: ${cur.name} (${statLines(cur).join(', ')})</em>` : '') + `<em>Satış: ${Math.ceil(it.price / 2)} yang</em>`;
    t.style.display = 'block';
    t.style.left = Math.max(8, e.clientX - t.offsetWidth - 14) + 'px';
    t.style.top = Math.min(innerHeight - t.offsetHeight - 8, e.clientY + 8) + 'px';
  },
  render() {
    $('tip').style.display = 'none';
    const eq = $('eq'), grid = $('grid'); eq.innerHTML = ''; grid.innerHTML = '';
    for (const [k, label] of SLOTS) {
      const d = this.slot(G.equip[k], 1, ' eqs'); d.insertAdjacentHTML('beforeend', `<span class="lbl">${label}</span>`);
      d.onclick = () => this.unequip(k); eq.append(d);
    }
    for (let i = 0; i < BAG_SIZE; i++) {
      const s = G.bag[i], d = this.slot(s && s.id, s && s.n);
      d.onclick = () => this.use(i);
      d.oncontextmenu = e => { e.preventDefault(); this.sell(i); };
      grid.append(d);
    }
    $('yang').textContent = G.yang + ' yang · ' + G.cards.length + ' kart';
    for (const [el, id] of [['q1', 'p1'], ['q2', 'p2']]) {
      const n = G.bag.filter(b => b.id === id).reduce((s, b) => s + b.n, 0);
      $(el).innerHTML = n ? iconSvg(id) + `<span class="n">${n}</span>` : '';
    }
  }
};

/* Ağırlıklı ganimet. İleri seviyede nadir eşya şansı artar. */
function rollItem(level) {
  const pool = [['p1', 34], ['p2', 14], ['s2', 6], ['s3', 6], ['a1', 5], ['a2', 5], ['h1', 4], ['h2', 4], ['r1', 3], ['r2', 3], ['r3', 3],
    ['s4', 3 + level], ['s5', 1 + level * .8], ['a3', 1 + level * .6], ['h3', 1 + level * .4], ['s6', .5 + level * .5], ['s7', level * .25], ['a4', level * .2]];
  let t = Math.random() * pool.reduce((s, p) => s + p[1], 0);
  for (const [id, w] of pool) if ((t -= w) <= 0) return id;
  return 'p1';
}
