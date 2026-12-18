'use strict';
/* "Kervan": köy meydanında oynanan üç sıralı kart düellosu. İki raunt alan kazanır. */
const CARDS = {
  mizrak: { n: 'Köylü Mızrakçı', row: 'm', p: 2 },
  kalkan: { n: 'Kalkan Eri', row: 'm', p: 4 },
  balta: { n: 'Balta Ustası', row: 'm', p: 6 },
  avci: { n: 'Kurt Avcısı', row: 'm', p: 4, bond: 1 },
  ciftkilic: { n: 'Çifte Kılıç', row: 'm', p: 8 },
  sapanci: { n: 'Sapancı', row: 'r', p: 2 },
  okcu: { n: 'Okçu', row: 'r', p: 3, bond: 1 },
  nisanci: { n: 'Usta Nişancı', row: 'r', p: 6 },
  atli: { n: 'Atlı Okçu', row: 'r', p: 8 },
  koc: { n: 'Koçbaşı', row: 's', p: 5, bond: 1 },
  mancinik: { n: 'Mancınık', row: 's', p: 6 },
  kule: { n: 'Ateş Kulesi', row: 's', p: 9 },
  hakan: { n: 'Demir Hakan', row: 'm', p: 15, hero: 1 },
  kartal: { n: 'Ak Kartal', row: 'r', p: 12, hero: 1 },
  dev: { n: 'Dev Golem', row: 's', p: 13, hero: 1 },
  gozcu: { n: 'Kaçak Gözcü', row: 'm', p: 4, spy: 1 },
  ajan: { n: 'Çift Ajan', row: 'r', p: 3, spy: 1 },
  ayaz: { n: 'Ayaz', w: 'm' },
  sis: { n: 'Sis', w: 'r' },
  saganak: { n: 'Sağanak', w: 's' },
  acik: { n: 'Açık Gökyüzü', w: 'clear' },
  boru: { n: 'Savaş Borusu', horn: 1 }
};
const STARTER = ['mizrak', 'mizrak', 'mizrak', 'kalkan', 'kalkan', 'balta', 'avci', 'avci', 'sapanci', 'okcu', 'okcu', 'okcu', 'nisanci', 'koc', 'koc', 'mancinik', 'gozcu', 'ayaz', 'acik', 'boru'];
function randomCard(level) {
  const pool = ['mizrak', 'kalkan', 'balta', 'avci', 'okcu', 'nisanci', 'koc', 'mancinik', 'sapanci', 'ayaz', 'sis', 'saganak', 'acik', 'boru', 'gozcu', 'ajan', 'ciftkilic', 'atli', 'kule'];
  if (Math.random() < .06 * level) return pick(['hakan', 'kartal', 'dev']);
  return pick(pool);
}

const Cards = (() => {
  const ROWS = ['m', 'r', 's'], RN = { m: 'Yakın dövüş', r: 'Menzilli', s: 'Kuşatma' };
  const INK = '#3a2412';
  const ART = {
    m: `<path d="M8 32 L30 8 M32 32 L10 8" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M6 26 L14 34 M34 26 L26 34" stroke="#b8862a" stroke-width="3"/>`,
    r: `<path d="M12 5 Q36 20 12 35" fill="none" stroke="${INK}" stroke-width="3"/><path d="M12 5 V35" stroke="${INK}" stroke-width="1.2"/><path d="M5 20 H34 M30 16 L35 20 L30 24" stroke="${INK}" stroke-width="2" fill="none"/>`,
    s: `<path d="M9 35 V15 H13 V9 H17 V15 H23 V9 H27 V15 H31 V35 Z" fill="${INK}"/><path d="M17 35 V27 Q20 23 23 27 V35" fill="#e9d6a8"/>`,
    ayaz: `<path d="M20 4 V36 M6 12 L34 28 M6 28 L34 12" stroke="#2a5a8a" stroke-width="3" stroke-linecap="round"/>`,
    sis: `<path d="M5 16 H32 M8 22 H36 M4 28 H30" stroke="#5a6a7a" stroke-width="3.5" stroke-linecap="round"/>`,
    saganak: `<path d="M8 16 Q8 7 18 8 Q22 3 29 7 Q36 8 34 16 Z" fill="#4a5a6a"/><path d="M12 22 L10 30 M20 22 L18 32 M28 22 L26 30" stroke="#2a5a8a" stroke-width="2.5" stroke-linecap="round"/>`,
    acik: `<circle cx="20" cy="20" r="8" fill="#e0a020"/><path d="M20 3 V9 M20 31 V37 M3 20 H9 M31 20 H37 M8 8 L12 12 M28 28 L32 32 M8 32 L12 28 M28 12 L32 8" stroke="#e0a020" stroke-width="2.5"/>`,
    boru: `<path d="M5 26 Q14 26 24 14 L34 8 L36 22 L26 22 Q18 30 6 32 Z" fill="#b8862a" stroke="${INK}" stroke-width="1.5"/>`,
    spy: `<path d="M4 20 Q20 6 36 20 Q20 34 4 20 Z" fill="none" stroke="${INK}" stroke-width="2.5"/><circle cx="20" cy="20" r="5" fill="${INK}"/>`
  };
  let S = null, done = null;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const side = deck => { const d = shuffle(deck.slice()); return { deck: d, hand: d.splice(0, 10), rows: { m: [], r: [], s: [] }, horn: { m: 0, r: 0, s: 0 }, lives: 2, passed: false }; };
  const other = w => w === 'me' ? 'ai' : 'me';

  function rowScore(st, who, row) {
    const pl = st[who], cnt = {}; let tot = 0;
    pl.rows[row].forEach(id => { cnt[id] = (cnt[id] || 0) + 1; });
    for (const id of pl.rows[row]) {
      const c = CARDS[id];
      if (c.hero) { tot += c.p; continue; }
      let v = st.weather[row] ? 1 : c.p;
      if (c.bond) v *= cnt[id];
      if (pl.horn[row]) v *= 2;
      tot += v;
    }
    return tot;
  }
  const total = (st, who) => ROWS.reduce((s, r) => s + rowScore(st, who, r), 0);
  function apply(st, who, id, draw) {
    const me = st[who], c = CARDS[id];
    if (c.w) { if (c.w === 'clear') st.weather = { m: 0, r: 0, s: 0 }; else st.weather[c.w] = 1; }
    else if (c.horn) {
      const r = ROWS.filter(x => !me.horn[x]).sort((a, b) => me.rows[b].filter(i => !CARDS[i].hero).length - me.rows[a].filter(i => !CARDS[i].hero).length)[0];
      if (r) me.horn[r] = 1;
    } else if (c.spy) {
      st[other(who)].rows[c.row].push(id);
      if (draw) for (let k = 0; k < 2; k++) if (me.deck.length) me.hand.push(me.deck.pop());
    } else me.rows[c.row].push(id);
  }
  const clone = st => JSON.parse(JSON.stringify(st));

  function tag(c) {
    if (c.hero) return 'Kahraman: hava etkilemez';
    if (c.spy) return 'Casus: rakibe geçer, 2 kart çek';
    if (c.bond) return 'Kardeşlik: aynılar katlanır';
    if (c.w === 'clear') return 'Havayı temizler';
    if (c.w) return RN[c.w] + ' sırası 1 olur';
    if (c.horn) return 'En kalabalık sıran ×2';
    return RN[c.row];
  }
  function cardHtml(id, i) {
    const c = CARDS[id], art = c.w ? ART[id] : c.horn ? ART.boru : c.spy ? ART.spy : ART[c.row];
    const cls = 'card' + (c.hero ? ' hero' : '') + (c.w || c.horn ? ' special' : '') + (c.spy ? ' spy' : '');
    return `<div class="${cls}"${i != null ? ` data-i="${i}"` : ''}>${c.p ? `<span class="p">${c.p}</span>` : ''}<svg viewBox="0 0 40 40">${art}</svg><span>${c.n}</span><small>${tag(c)}</small></div>`;
  }
  const lives = n => '<span class="lives">' + '●'.repeat(n) + '○'.repeat(2 - n) + '</span>';
  function rowHtml(who, r) {
    const pl = S[who];
    return `<div class="row${S.weather[r] ? ' weather' : ''}${pl.horn[r] ? ' horn' : ''}"><span class="rl">${RN[r]}${pl.horn[r] ? '<br>Borulu ×2' : ''}${S.weather[r] ? '<br>' + CARDS[{ m: 'ayaz', r: 'sis', s: 'saganak' }[r]].n : ''}</span>${pl.rows[r].map(id => cardHtml(id)).join('')}<span class="rs">${rowScore(S, who, r)}</span></div>`;
  }
  function render() {
    const el = $('cards');
    el.innerHTML = `<div class="table">
      <div class="thead"><span>${S.name} · ${lives(S.ai.lives)} · elde ${S.ai.hand.length} kart${S.ai.passed ? ' · pas geçti' : ''}</span><span>Raunt ${S.round}</span><span>Bahis: ${S.bet} yang</span></div>
      ${['s', 'r', 'm'].map(r => rowHtml('ai', r)).join('')}
      <div class="mid"><span>${S.name}<b>${total(S, 'ai')}</b></span><span id="cmsg">${S.msg}</span><span>Sen<b>${total(S, 'me')}</b></span></div>
      ${['m', 'r', 's'].map(r => rowHtml('me', r)).join('')}
      <div class="hand">${S.me.hand.map((id, i) => cardHtml(id, i)).join('')}</div>
      <div class="thead"><span>Sen · ${lives(S.me.lives)} · destede ${S.me.deck.length}${S.me.passed ? ' · pas geçtin' : ''}</span><span>${S.turn === 'me' && !S.me.passed ? 'Sıra sende: bir kart seç' : ''}</span><span><button class="tbtn" id="passBtn"${S.turn !== 'me' || S.me.passed || S.over ? ' disabled' : ''}>Pas geç</button> <button class="tbtn" id="fleeBtn">Masadan kalk</button></span></div>
      ${S.banner || ''}
    </div>`;
    el.querySelectorAll('.hand .card').forEach(d => { d.onclick = () => { if (S.turn === 'me' && !S.me.passed && !S.over && !S.wait) play('me', +d.dataset.i); }; });
    $('passBtn').onclick = () => { if (S.turn === 'me' && !S.me.passed && !S.wait) pass('me'); };
    $('fleeBtn').onclick = () => { if (!S.over) { S.over = true; finish(false, true); } else close(); };
    const bb = $('bannerBtn'); if (bb) bb.onclick = close;
  }
  function play(who, i) {
    const pl = S[who], id = pl.hand.splice(i, 1)[0];
    apply(S, who, id, true); Sfx.card();
    S.msg = (who === 'me' ? 'Sen: ' : S.name + ': ') + CARDS[id].n;
    next(who);
  }
  function pass(who) { S[who].passed = true; S.msg = (who === 'me' ? 'Pas geçtin' : S.name + ' pas geçti'); next(who); }
  function next(who) {
    if (S.me.passed && S.ai.passed) return endRound();
    const o = other(who);
    S.turn = S[o].passed ? who : o;
    if (!S[S.turn].hand.length && !S[S.turn].passed) return pass(S.turn);
    render();
    if (S.turn === 'ai') { S.wait = true; setTimeout(() => { S.wait = false; if (!S.over) aiMove(); }, 750); }
  }
  function endRound() {
    const m = total(S, 'me'), a = total(S, 'ai');
    if (m >= a) S.ai.lives--; if (a >= m) S.me.lives--;
    S.msg = m > a ? `Raundu aldın (${m}–${a})` : a > m ? `Raundu ${S.name} aldı (${a}–${m})` : `Berabere (${m}–${a})`;
    (m > a ? Sfx.coin : Sfx.card)();
    if (S.me.lives <= 0 || S.ai.lives <= 0) { S.over = true; render(); return setTimeout(() => finish(S.me.lives > S.ai.lives), 1200); }
    S.wait = true; render();
    setTimeout(() => {
      S.wait = false; S.round++;
      for (const w of ['me', 'ai']) { S[w].rows = { m: [], r: [], s: [] }; S[w].horn = { m: 0, r: 0, s: 0 }; S[w].passed = false; if (S[w].deck.length) S[w].hand.push(S[w].deck.pop()); }
      S.weather = { m: 0, r: 0, s: 0 };
      S.turn = a > m ? 'me' : 'ai';
      S.msg = 'Raunt ' + S.round;
      render();
      if (S.turn === 'ai') setTimeout(aiMove, 750);
    }, 1600);
  }
  function aiMove() {
    if (S.over || S.turn !== 'ai' || S.ai.passed) return;
    const ai = S.ai, me = S.me, diff = total(S, 'ai') - total(S, 'me');
    if (!ai.hand.length) return pass('ai');
    if (me.passed && diff > 0) return pass('ai');
    if (!me.passed && diff > 14 && ai.hand.length <= me.hand.length + 1 && ai.lives === 2) return pass('ai');
    let best = -1e9, bi = 0;
    ai.hand.forEach((id, i) => {
      const st = clone(S); st.ai.hand.splice(i, 1); apply(st, 'ai', id, false);
      const nd = total(st, 'ai') - total(st, 'me');
      let g = nd - diff;
      if (CARDS[id].spy) g += S.round < 3 ? 7 : 2;
      if (CARDS[id].hero && S.round === 1 && !me.passed) g -= 4;
      if (me.passed) g = nd > 0 ? 100 - (CARDS[id].p || 6) : g;
      if (g > best) { best = g; bi = i; }
    });
    if (me.passed && best < 100 && ai.lives === 2) return pass('ai');
    if (best <= 0 && diff > 0) return pass('ai');
    play('ai', bi);
  }
  function finish(win, fled) {
    let txt;
    if (win) {
      const pool = S.aiDeck.filter(id => !CARDS[id].w), card = pick(pool.length ? pool : S.aiDeck);
      G.yang += S.bet * 2; G.cards.push(card); G.wins++;
      txt = `+${S.bet * 2} yang · Yeni kart: <b>${CARDS[card].n}</b>`; Sfx.win();
    } else { txt = fled ? `Masadan kalktın, bahsi kaybettin (${S.bet} yang).` : `${S.bet} yang kaybettin.`; Sfx.lose(); }
    S.banner = `<div class="banner">${win ? 'Zafer!' : 'Yenilgi'}<p>${txt}</p><button class="tbtn" id="bannerBtn">Köye dön</button></div>`;
    S.over = true; render(); saveGame();
  }
  function close() { $('cards').hidden = true; $('cards').innerHTML = ''; const d = done; done = null; S = null; if (d) d(); }
  function open(v, cb) {
    const lvl = zoneLevel(v.x, v.z);
    const aiDeck = Array.from({ length: 22 }, () => randomCard(lvl));
    const deck = G.cards.length >= 12 ? G.cards : STARTER;
    const bet = Math.min(G.yang, 20 + lvl * 15);
    G.yang -= bet;
    S = { name: v.name + ' kumarbazı', bet, aiDeck, me: side(deck), ai: side(aiDeck), weather: { m: 0, r: 0, s: 0 }, round: 1, turn: Math.random() < .5 ? 'me' : 'ai', msg: 'Kervan başlıyor', over: false };
    done = cb; $('cards').hidden = false; render();
    if (S.turn === 'ai') setTimeout(aiMove, 900);
  }
  return { open };
})();
