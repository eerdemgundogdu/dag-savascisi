'use strict';
/* Oyun döngüsü: oyuncu, su fiziği, dövüş, yağma, arayüz, kayıt. */
const SAVE = 'dag-savascisi-v1';
const DEFAULTS = () => ({
  hp: 100, sta: 100, rage: 0, yang: 60, xp: 0, level: 1, wins: 0,
  bag: [{ id: 'p1', n: 5 }, { id: 'p2', n: 1 }, { id: 's2', n: 1 }, { id: 'h2', n: 1 }],
  equip: { sword: 's1', armor: 'a2', helm: 'h1', ring: null },
  cards: STARTER.slice(), chests: [], villages: [], x: null, z: null, yaw: 0, fp: false
});
let G = DEFAULTS();
try { Object.assign(G, JSON.parse(localStorage.getItem(SAVE)) || {}); } catch (e) { /* kayıt yoksa yeni oyun */ }
function saveGame() { try { G.x = pos.x; G.z = pos.z; G.yaw = view.yaw; G.fp = view.fp; localStorage.setItem(SAVE, JSON.stringify(G)); } catch (e) { /* yer yoksa geç */ } }

const chestByKey = new Map(villages.flatMap(v => v.chests).map(c => [c.key, c]));
function applyWorldState() {
  for (const v of villages) v.looted = G.villages.includes(v.key);
  for (const c of chestByKey.values()) { c.looted = G.chests.includes(c.key); setChestVisual(c); }
}

const zoneLevel = (x, z) => 1 + Math.floor(Math.hypot(x, z) / 200);
const xpNeed = l => 60 * l + 25 * l * l;
const ring = () => ITEMS[G.equip.ring] || {};
const maxHp = () => 100 + (G.level - 1) * 18 + (ring().hp || 0);
const defense = () => ((ITEMS[G.equip.armor] || {}).def || 0) + ((ITEMS[G.equip.helm] || {}).def || 0);
const speedBonus = () => ring().spd || 0;

/* ---------- arayüz yardımcıları ---------- */
function toast(msg) {
  const box = $('toast'), d = document.createElement('div'); d.textContent = msg; box.append(d);
  while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => d.remove(), 3300);
}
const floats = [];
function floatText(x, y, z, text, color) {
  const el = document.createElement('div'); el.textContent = text; el.style.color = color; $('float').append(el);
  floats.push({ el, p: new THREE.Vector3(x + rand(-.4, .4), y, z + rand(-.4, .4)), t: 0 });
}
function updateFloats(dt) {
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i]; f.t += dt; f.p.y += dt * 1.6;
    if (f.t > .9) { f.el.remove(); floats.splice(i, 1); continue; }
    const v = f.p.clone().project(camera);
    if (v.z > 1) { f.el.style.display = 'none'; continue; }
    f.el.style.display = 'block'; f.el.style.opacity = 1 - Math.max(0, f.t - .5) * 2.5;
    f.el.style.transform = `translate(-50%,-50%) translate(${(v.x * .5 + .5) * innerWidth}px,${(-v.y * .5 + .5) * innerHeight}px) scale(${1 + Math.max(0, .15 - f.t) * 3})`;
  }
}

/* ---------- oyuncu durumu ---------- */
const pos = new THREE.Vector3(), vel = new THREE.Vector3(), kb = new THREE.Vector3();
const view = { yaw: G.yaw || 0, pitch: -.18, dist: 6.5, fp: !!G.fp };
let vy = 0, grounded = true, swimming = false, inWater = false, face = view.yaw, stepPh = 0, rippleT = 0, staLock = 0, hurtFlash = 0, shake = 0, deadT = 0, hitStop = 0;
let mode = 'menu';
const keys = {};

function respawn() {
  let best = null, bd = 1e9;
  for (const v of villages) { const d = Math.hypot(v.x - pos.x, v.z - pos.z) + (v.looted ? 300 : 0); if (d < bd) { bd = d; best = v; } }
  if (!best || isNaN(pos.x)) best = villageAt(50, 50);
  pos.set(best.x + 3, best.y, best.z + 3); collide(pos, .5); pos.y = groundAt(pos.x, pos.z);
  vel.set(0, 0, 0); vy = 0;
}
if (G.x == null || isNaN(G.x)) { pos.set(0, 0, 0); respawn(); } else { pos.set(G.x, groundAt(G.x, G.z), G.z); }

function hurtPlayer(dmg, fx, fz) {
  if (mode === 'dead' || G.hp <= 0) return;
  const d = Math.max(1, Math.round(dmg * 100 / (100 + defense() * 9)));
  G.hp -= d; Sfx.hurt(); hurtFlash = 1; shake = .35;
  floatText(pos.x, pos.y + 2.2, pos.z, '-' + d, '#ff5a4a');
  if (fx != null) { const dx = pos.x - fx, dz = pos.z - fz, l = Math.hypot(dx, dz) || 1; kb.set(dx / l * 7, 0, dz / l * 7); }
  if (G.hp <= 0) {
    G.hp = 0; mode = 'dead'; deadT = 2.8; $('dead').hidden = false; Sfx.die();
    G.yang = Math.floor(G.yang * .9);
  }
}
function gainXp(n) {
  G.xp += n;
  while (G.xp >= xpNeed(G.level)) {
    G.xp -= xpNeed(G.level); G.level++; G.hp = maxHp(); Sfx.level();
    toast('Seviye atladın! Artık ' + G.level + '. seviyesin');
    burstFx(glowFx, pos.x, pos.y + 1, pos.z, 60, [3, 2.2, .6], 5, .35, 1, -1);
  }
}
function onMonsterKilled(m) {
  const yang = Math.round(rand(m.T.yang[0], m.T.yang[1]) * (1 + .3 * (m.lvl - 1)));
  G.yang += yang; gainXp(Math.round(m.T.xp * (1 + .3 * (m.lvl - 1))));
  floatText(m.x, m.y + 1.6, m.z, '+' + yang + ' yang', '#ffd24a'); Sfx.coin();
  burstFx(glowFx, m.x, m.y + 1, m.z, 30, [3, 2.1, .4], 3, .25, .9, 6);
  if (Math.random() < (m.type === 'golem' ? .6 : .2)) { const id = rollItem(m.lvl); if (Inv.add(id)) toast(m.T.name + ' düşürdü: ' + ITEMS[id].name); }
  if (Math.random() < .08) { const c = randomCard(m.lvl); G.cards.push(c); toast('Kart buldun: ' + CARDS[c].n); }
}

/* ---------- dövüş ---------- */
function startAttack() {
  if (mode !== 'play' || swimming || G.hp <= 0) return;
  if (Attack.t >= 0) { if (Attack.t / Attack.dur > .4) Attack.queued = true; return; }
  if (G.sta < 8) return toast('Çok yorgunsun');
  if (Attack.idle > .55) Attack.combo = 0;
  beginSwing();
}
function beginSwing() {
  Attack.t = 0; Attack.hit = false; Attack.queued = false; Attack.dur = Attack.combo === 2 ? .62 : .48;
  G.sta -= 8; Sfx.swing();
  face = view.yaw;
  if (Attack.combo === 2 && grounded) { vel.x += Math.sin(face) * 7; vel.z += Math.cos(face) * 7; }
}
function attackHits() {
  const sw = ITEMS[G.equip.sword], fx = Math.sin(face), fz = Math.cos(face), reach = 1.3 + sw.len;
  let any = false;
  for (const m of Monsters.list) {
    if (m.dead) continue;
    const dx = m.x - pos.x, dz = m.z - pos.z, d = Math.hypot(dx, dz);
    if (d > reach + m.T.r || Math.abs(m.y - pos.y) > 3) continue;
    if (d > 1.2 && (dx * fx + dz * fz) / d < (Attack.combo === 2 ? .55 : .1)) continue;
    const crit = Math.random() < .12;
    const dmg = sw.dmg * (1 + (ring().pow || 0)) * (G.rage > 0 ? 1.5 : 1) * (Attack.combo === 2 ? 1.6 : 1) * (crit ? 1.8 : 1) * (1 + (G.level - 1) * .05) * rand(.9, 1.1);
    Monsters.damage(m, dmg, dx / (d || 1), dz / (d || 1), crit); any = true;
  }
  if (any) { Sfx.hit(); shake = Math.max(shake, Attack.combo === 2 ? .5 : .25); hitStop = Attack.combo === 2 ? .08 : .045; }
}
const tipW = new THREE.Vector3(), midW = new THREE.Vector3();
function updateAttack(dt) {
  Attack.idle += dt;
  if (Attack.t < 0) return;
  Attack.t += dt; Attack.idle = 0;
  const k = Attack.t / Attack.dur;
  if (!Attack.hit && k >= .42) { Attack.hit = true; attackHits(); }
  if (k > .26 && k < .6) {
    swordTip.getWorldPosition(tipW); swordMid.getWorldPosition(midW);
    const g = (ITEMS[G.equip.sword].glow || 0xffe6c0), r = (g >> 16 & 255) / 255 * 2.2, gg = (g >> 8 & 255) / 255 * 2.2, b = (g & 255) / 255 * 2.2;
    for (let i = 0; i < 3; i++) {
      const u = Math.random();
      glowFx.emit(lerp(midW.x, tipW.x, u), lerp(midW.y, tipW.y, u), lerp(midW.z, tipW.z, u), 0, 0, 0, r, gg, b, .32, .22);
    }
  }
  if (k >= 1) {
    if (Attack.queued && G.sta >= 8) { Attack.combo = (Attack.combo + 1) % 3; beginSwing(); }
    else { Attack.t = -1; Attack.combo = (Attack.combo + 1) % 3; }
  }
}

/* ---------- etkileşim: sandık ve kart masası ---------- */
let near = null;
function findNear() {
  near = null;
  const v = villageAt(pos.x, pos.z); if (!v) return;
  for (const c of v.chests) if (!c.looted && Math.hypot(c.x - pos.x, c.z - pos.z) < 2.6) { near = { type: 'chest', c, v }; return; }
  if (Math.hypot(v.table.x - pos.x, v.table.z - pos.z) < 2.8) near = { type: 'table', v };
}
function interact() {
  if (!near || mode !== 'play') return;
  if (near.type === 'chest') lootChest(near.c, near.v);
  else if (near.v.looted) toast('Köyü yağmaladın, kimse seninle kart oynamak istemiyor');
  else if (G.yang < 1) toast('Bahis için yangın yok');
  else { setMode('cards'); Cards.open(near.v, () => setMode('play', true)); }
}
function lootChest(c, v) {
  c.looted = true; G.chests.push(c.key); setChestVisual(c); Sfx.chest();
  const lvl = zoneLevel(c.x, c.z), yang = Math.round(rand(25, 70) * lvl);
  G.yang += yang;
  burstFx(glowFx, c.x, c.y + .8, c.z, 50, [3, 2.2, .5], 3.5, .3, 1.1, 5);
  const id = rollItem(lvl + 1); Inv.add(id, ITEMS[id].t === 'potion' ? 2 : 1);
  toast(`Sandık: +${yang} yang, ${ITEMS[id].name}`);
  if (Math.random() < .35) { const cd = randomCard(lvl); G.cards.push(cd); toast('Kart buldun: ' + CARDS[cd].n); }
  if (!v.looted) {
    v.looted = true; G.villages.push(v.key);
    toast(v.name + ' yağmalandı! Muhafızlar geliyor');
    for (let i = 0; i < 2 + Math.min(3, Math.floor(lvl / 2)); i++) {
      const a = rand(0, TAU); Monsters.spawn('guard', v.x + Math.sin(a) * 18, v.z + Math.cos(a) * 18, lvl, true);
    }
  }
  saveGame();
}

/* ---------- modlar ve fare kilidi ---------- */
function lock() { try { const p = renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { /* desteklenmiyorsa sürükleyerek bakılır */ } }
function setMode(m, relock) {
  mode = m;
  $('inv').hidden = m !== 'inv'; $('pause').hidden = m !== 'pause'; $('tip').style.display = 'none';
  if (m === 'inv') Inv.render();
  if (m === 'inv' || m === 'cards') { if (document.pointerLockElement) document.exitPointerLock(); }
  if (m === 'play' && relock) lock();
  saveGame();
}
document.addEventListener('pointerlockchange', () => {
  $('cross').style.display = document.pointerLockElement && view.fp ? 'block' : 'none';
  if (!document.pointerLockElement && mode === 'play') setMode('pause');
});
addEventListener('keydown', e => {
  if (e.repeat && e.code !== 'KeyW') { keys[e.code] = true; return; }
  keys[e.code] = true;
  if (e.code === 'Space') e.preventDefault();
  if (mode === 'inv' && (e.code === 'KeyI' || e.code === 'Escape' || e.code === 'Tab')) { e.preventDefault(); return setMode('play', true); }
  if (mode !== 'play') return;
  if (e.code === 'Space' && grounded && !swimming) { vy = 11; grounded = false; Sfx.jump(); }
  if (e.code === 'KeyV') { view.fp = !view.fp; $('mode').textContent = view.fp ? '1. şahıs' : '3. şahıs'; $('cross').style.display = view.fp ? 'block' : 'none'; }
  if (e.code === 'KeyI' || e.code === 'Tab') { e.preventDefault(); setMode('inv'); }
  if (e.code === 'KeyE') interact();
  if (e.code === 'KeyF') startAttack();
  if (e.code === 'Digit1') { Inv.quick('p1'); Inv.render(); }
  if (e.code === 'Digit2') { Inv.quick('p2'); Inv.render(); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
addEventListener('mousemove', e => {
  if (mode !== 'play') return;
  if (document.pointerLockElement || (e.buttons & 2)) { view.yaw -= e.movementX * .0024; view.pitch -= e.movementY * .0022; }
});
renderer.domElement.addEventListener('mousedown', e => {
  if (mode !== 'play') return;
  if (!document.pointerLockElement) return lock();
  if (e.button === 0) startAttack();
});
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (mode === 'play') view.dist = clamp(view.dist + Math.sign(e.deltaY) * .8, 2.5, 16); }, { passive: true });
$('playBtn').onclick = () => { $('start').hidden = true; $('hud').hidden = false; Sfx.wind(); setMode('play', true); };
$('resumeBtn').onclick = () => setMode('play', true);
$('fullBtn').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => { }); };
$('newBtn').onclick = () => {
  try { localStorage.removeItem(SAVE); } catch (e) { /* yok */ }
  G = DEFAULTS(); Monsters.clearAll(); applyWorldState(); applyEquipment(); pos.set(0, 0, 0); respawn(); G.hp = maxHp();
  toast('Yeni oyun başladı'); setMode('play', true);
};
$('quitBtn').onclick = () => { saveGame(); window.close(); };
$('invX').onclick = () => setMode('play', true);
addEventListener('beforeunload', saveGame);
setInterval(() => { if (mode !== 'menu') saveGame(); }, 5000);

/* ---------- oyuncu güncelleme ---------- */
function updatePlayer(dt) {
  const t = clock.value, active = mode === 'play' || mode === 'inv';
  const fx = Math.sin(view.yaw), fz = Math.cos(view.yaw);
  let ix = 0, iz = 0;
  if (active) {
    if (keys.KeyW) { ix += fx; iz += fz; }
    if (keys.KeyS) { ix -= fx; iz -= fz; }
    if (keys.KeyA) { ix += fz; iz -= fx; }
    if (keys.KeyD) { ix -= fz; iz += fx; }
  }
  const il = Math.hypot(ix, iz); if (il) { ix /= il; iz /= il; }
  const ground = groundAt(pos.x, pos.z), surf = WATER + waveAt(pos.x, pos.z, t), depth = surf - ground;
  swimming = depth > 1.45;
  const wading = !swimming && depth > .25;
  const sprint = active && (keys.ShiftLeft || keys.ShiftRight) && il > 0 && staLock <= 0 && G.sta > 0;
  let speed = (swimming ? (sprint ? 8 : 5) : (sprint ? 19 : 10.5)) * (1 + speedBonus());
  if (!swimming && il) {
    const up = groundAt(pos.x + ix, pos.z + iz) - ground;
    speed *= clamp(1 - Math.max(0, up) * .5, .45, 1);
    if (wading) speed *= .65;
  }
  if (Attack.t >= 0) speed *= .3;
  if (sprint) { G.sta -= (swimming ? 14 : 20) * dt; if (G.sta <= 0) { G.sta = 0; staLock = 1.5; toast('Nefesin kesildi'); } }
  else if (Attack.t < 0) G.sta = Math.min(100, G.sta + 16 * dt);
  staLock -= dt;
  if (G.rage > 0) G.rage -= dt;
  G.hp = Math.min(maxHp(), G.hp + dt * (swimming ? 0 : .6));

  const acc = swimming ? 2.6 : grounded ? 11 : 2.5;
  vel.x += (ix * speed - vel.x) * Math.min(1, acc * dt); vel.z += (iz * speed - vel.z) * Math.min(1, acc * dt);
  if (swimming) { const drag = Math.exp(-1.2 * dt); vel.x *= drag; vel.z *= drag; }
  pos.x = clamp(pos.x + (vel.x + kb.x) * dt, -LIMIT, LIMIT); pos.z = clamp(pos.z + (vel.z + kb.z) * dt, -LIMIT, LIMIT);
  kb.multiplyScalar(Math.max(0, 1 - 6 * dt));
  collide(pos, .45);
  const g2 = groundAt(pos.x, pos.z);
  const wasIn = inWater;
  if (swimming) {
    /* Kaldırma kuvveti: göğüs hizasında yüzer, dalgayla iner kalkar. */
    const target = surf - 1.05 + (active && keys.Space ? .35 : 0);
    vy += ((target - pos.y) * 16 - vy * 4.5) * dt;
    pos.y += vy * dt; if (pos.y < g2) { pos.y = g2; vy = Math.max(0, vy); }
    grounded = false;
  } else {
    vy -= 30 * dt; pos.y += vy * dt;
    if (pos.y <= g2 || (grounded && vy <= 0 && pos.y - g2 < .7)) {
      if (!grounded && vy < -17 && !wading) hurtPlayer((-vy - 17) * 4);
      pos.y = g2; vy = 0; grounded = true;
    } else grounded = false;
  }
  inWater = pos.y < surf - .15;
  const hs = Math.hypot(vel.x, vel.z);
  if (inWater && !wasIn && (vy < -4 || hs > 8)) {
    const s = Math.min(1, Math.max(-vy, hs) / 16);
    addRipple(pos.x, pos.z, .25 + s * .35); Sfx.splash();
    for (let i = 0; i < 40 + s * 50; i++) puffFx.emit(pos.x + rand(-.6, .6), surf, pos.z + rand(-.6, .6), rand(-3, 3), rand(3, 8) * (.5 + s), rand(-3, 3), .75, .85, .9, rand(.15, .4), rand(.5, 1), 18);
  }
  if (inWater && hs > 1.2) {
    rippleT -= dt;
    if (rippleT <= 0) { rippleT = swimming ? .32 : .22; addRipple(pos.x, pos.z, swimming ? .12 : .07); }
    if (Math.random() < dt * 30) puffFx.emit(pos.x - vel.x * .05 + rand(-.4, .4), surf + .05, pos.z - vel.z * .05 + rand(-.4, .4), rand(-1, 1), rand(.5, 2), rand(-1, 1), .8, .88, .92, rand(.12, .3), rand(.3, .6), 8);
  }
  if (Attack.t >= 0) face += angDiff(face, view.yaw) * Math.min(1, dt * 20);
  else if (view.fp) face = view.yaw;
  else if (hs > .5) face += angDiff(face, Math.atan2(vel.x, vel.z)) * Math.min(1, dt * 12);
  hero.position.copy(pos); hero.rotation.y = face;
  if (grounded && hs > 1.5) {
    const before = Math.floor(stepPh / Math.PI); stepPh += hs * dt * .62;
    if (Math.floor(stepPh / Math.PI) !== before) {
      Sfx.step(wading);
      if (wading) { addRipple(pos.x, pos.z, .06); for (let i = 0; i < 6; i++) puffFx.emit(pos.x, surf, pos.z, rand(-1.5, 1.5), rand(1.5, 3.5), rand(-1.5, 1.5), .8, .88, .92, .2, .5, 14); }
      else if (sprint) puffFx.emit(pos.x, pos.y + .1, pos.z, rand(-.5, .5), rand(.3, .8), rand(-.5, .5), .45, .38, .3, .5, .7, 0, 2);
    }
  }
  animateHero(dt, { hs, grounded: grounded && !swimming, swimming });
  return hs;
}

/* ---------- kamera ---------- */
const look = new THREE.Vector3(), tmp = new THREE.Vector3(), desired = new THREE.Vector3();
function updateCamera(dt, hs) {
  view.pitch = view.fp ? clamp(view.pitch, -1.4, 1.4) : clamp(view.pitch, -1.1, .6);
  const cp = Math.cos(view.pitch);
  look.set(Math.sin(view.yaw) * cp, Math.sin(view.pitch), Math.cos(view.yaw) * cp);
  head.visible = !view.fp;
  let fov;
  if (view.fp) {
    hero.updateMatrixWorld(true); head.getWorldPosition(tmp);
    tmp.x += Math.sin(face) * .16; tmp.z += Math.cos(face) * .16;
    camera.position.copy(tmp); camera.lookAt(tmp.add(look)); fov = 75 + clamp((hs - 10.5) / 9, 0, 1) * 8;
  } else {
    tmp.set(pos.x, pos.y + (swimming ? 1.2 : 1.7), pos.z);
    desired.copy(tmp).addScaledVector(look, -view.dist);
    desired.y = Math.max(desired.y, groundAt(desired.x, desired.z) + .6);
    camera.position.lerp(desired, Math.min(1, 16 * dt)); camera.lookAt(tmp);
    fov = 65 + clamp((hs - 10.5) / 9, 0, 1) * 10;
  }
  if (shake > 0) { camera.position.x += rand(-1, 1) * shake * .25; camera.position.y += rand(-1, 1) * shake * .25; shake = Math.max(0, shake - dt * 2); }
  camera.fov += (fov - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix();
  /* su altı */
  const under = camera.position.y < WATER + waveAt(camera.position.x, camera.position.z, clock.value) - .02;
  $('under').style.display = under ? 'block' : 'none';
  scene.fog.color.copy(under ? waterFog : fogColor); scene.fog.density = under ? .06 : FOG;
}

/* ---------- arayüz ---------- */
const mapCtx = $('map').getContext('2d');
let hudT = 0, place = '';
function updateHud(dt) {
  $('hpb').style.width = (G.hp / maxHp() * 100) + '%';
  $('stb').style.width = G.sta + '%';
  $('hurt').style.opacity = hurtFlash = Math.max(0, hurtFlash - dt * 2.5);
  if ((hudT -= dt) > 0) return;
  hudT = .15;
  $('hpt').textContent = Math.ceil(G.hp) + ' / ' + maxHp() + (G.rage > 0 ? ' · Hiddet ' + Math.ceil(G.rage) + ' sn' : '');
  $('lvl').textContent = 'Seviye ' + G.level; $('xpb').style.width = (G.xp / xpNeed(G.level) * 100) + '%';
  $('yangHud').textContent = G.yang + ' yang · Bölge Sv.' + zoneLevel(pos.x, pos.z);
  const v = villageAt(pos.x, pos.z), inV = v && Math.hypot(v.x - pos.x, v.z - pos.z) < 32;
  const p = inV ? v.name + ' köyü' + (v.looted ? ' (yağmalandı)' : '') : swimming ? 'Suda' : 'Yaban · ' + Math.round(pos.y * 4 + 800) + ' m';
  if (p !== place) { $('place').textContent = place = p; }
  findNear();
  const pr = $('prompt');
  if (near && mode === 'play') {
    pr.style.display = 'block';
    pr.textContent = near.type === 'chest' ? 'E: Sandığı yağmala' : near.v.looted ? 'Kumarbaz kaçmış' : `E: Kervan oyna (bahis ${Math.min(G.yang, 20 + zoneLevel(near.v.x, near.v.z) * 15)} yang)`;
  } else pr.style.display = 'none';
  const R = 90, sc = .75, c = mapCtx;
  c.clearRect(0, 0, 180, 180); c.save(); c.beginPath(); c.arc(R, R, R, 0, TAU); c.clip();
  c.fillStyle = '#1a2414e6'; c.fillRect(0, 0, 180, 180);
  c.translate(R, R); c.rotate(view.yaw + Math.PI);
  const pt = (x, z) => [-(x - pos.x) * sc, (z - pos.z) * sc];
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
    const x = pos.x + i * 16, z = pos.z + j * 16, h = groundAt(x, z), [a, b] = pt(x, z);
    c.fillStyle = h < WATER ? '#1d4a6a' : h > 85 ? '#d8dde4' : h > 45 ? '#6a625a' : '#3a5424';
    c.fillRect(a - 7, b - 7, 14, 14);
  }
  for (const vv of villages) {
    if (Math.abs(vv.x - pos.x) > 140 || Math.abs(vv.z - pos.z) > 140) continue;
    const [a, b] = pt(vv.x, vv.z); c.fillStyle = vv.looted ? '#ff5a2a' : '#ffd24a'; c.fillRect(a - 4, b - 4, 8, 8);
  }
  c.fillStyle = '#ff3a2a';
  for (const m of Monsters.list) { if (m.dead) continue; const [a, b] = pt(m.x, m.z); c.beginPath(); c.arc(a, b, 2.6, 0, TAU); c.fill(); }
  c.restore();
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(R, R - 7); c.lineTo(R - 5, R + 5); c.lineTo(R + 5, R + 5); c.fill();
}

/* ---------- ana döngü ---------- */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(.05, (now - last) / 1000); last = now;
  if (hitStop > 0) { hitStop -= dt; dt *= .15; }
  clock.value += dt;
  const live = mode === 'play' || mode === 'inv';
  let hs = 0;
  if (mode === 'dead') {
    deadT -= dt;
    if (deadT <= 0) { respawn(); G.hp = maxHp(); G.sta = 100; $('dead').hidden = true; mode = 'play'; toast('Köyde gözlerini açtın'); }
  }
  if (live || mode === 'dead') {
    hs = updatePlayer(mode === 'dead' ? 0 : dt);
    updateAttack(dt);
    Monsters.update(dt, pos.x, pos.z, pos.y, mode !== 'dead');
  }
  if (mode !== 'cards') {
    glowFx.update(dt); puffFx.update(dt); burnVillages(pos.x, pos.z, dt); updateFloats(dt);
    updateCamera(dt, hs); updateHud(dt);
  }
  chestBeam.material.opacity = .13 + Math.sin(clock.value * 3) * .05;
  sky.position.copy(camera.position);
  water.position.x = Math.round(pos.x / 4) * 4; water.position.z = Math.round(pos.z / 4) * 4;
  sun.position.set(pos.x + sunDir.x * 200, pos.y + sunDir.y * 200, pos.z + sunDir.z * 200); sun.target.position.copy(pos);
  motes.position.set(Math.round(pos.x / 40) * 40, pos.y - 5, Math.round(pos.z / 40) * 40); motes.rotation.y = clock.value * .02;
  composer.render();
}

linTree(scene);
applyWorldState();
applyEquipment();
G.hp = Math.min(G.hp, maxHp()); if (G.hp <= 0) G.hp = maxHp();
$('mode').textContent = view.fp ? '1. şahıs' : '3. şahıs';
Inv.render();
$('load').remove();
$('start').hidden = false;
requestAnimationFrame(frame);
