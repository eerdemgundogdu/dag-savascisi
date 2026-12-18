'use strict';
/* Canavarlar: kurt, ork, taş golem, köy muhafızı. */
const Monsters = (() => {
  const TYPES = {
    wolf: { name: 'Boz Kurt', hp: 45, dmg: 8, speed: 9.5, range: 1.9, wind: .35, cd: 1.1, xp: 18, yang: [4, 14], r: .7, aggro: 24 },
    orc: { name: 'Yaban Orku', hp: 90, dmg: 14, speed: 6.2, range: 2.3, wind: .5, cd: 1.4, xp: 38, yang: [12, 36], r: .55, aggro: 20 },
    golem: { name: 'Taş Golem', hp: 240, dmg: 26, speed: 3.8, range: 3.1, wind: .8, cd: 2, xp: 110, yang: [40, 110], r: 1.1, aggro: 18 },
    guard: { name: 'Köy Muhafızı', hp: 75, dmg: 12, speed: 7.2, range: 2.6, wind: .42, cd: 1.2, xp: 34, yang: [10, 30], r: .5, aggro: 40 }
  };
  const list = [];
  const mat = (c, e) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .8 }, e));
  function part(geo, m, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; parent.add(o); return o;
  }
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  function buildWolf() {
    const g = new THREE.Group(), fur = mat(0x6b6660), dark = mat(0x3a3633), eye = mat(0xff3010, { emissive: 0xff2000, emissiveIntensity: 4 });
    const body = new THREE.Group(); body.position.y = .78; g.add(body);
    part(B(.5, .45, 1.15), fur, body); part(B(.58, .58, .5), fur, body, 0, .06, .38); part(B(.3, .12, .9), dark, body, 0, .26, -.05);
    const head = new THREE.Group(); head.position.set(0, .18, .72); body.add(head);
    part(B(.32, .3, .38), fur, head); part(B(.18, .15, .32), dark, head, 0, -.05, .3);
    for (const s of [-1, 1]) { part(new THREE.ConeGeometry(.06, .16, 4), dark, head, s * .1, .2, -.06); part(B(.05, .03, .02), eye, head, s * .09, .05, .19); }
    part(B(.1, .1, .55), fur, body, 0, .12, -.8, .55);
    const legs = [];
    for (const [x, z] of [[-.17, .42], [.17, .42], [-.17, -.42], [.17, -.42]]) {
      const p = new THREE.Group(); p.position.set(x, .7, z); g.add(p);
      part(B(.12, .7, .14), dark, p, 0, -.35, 0); legs.push(p);
    }
    return { g, body, head, legs, arms: [], mats: [fur, dark], weapon: null };
  }
  function buildHumanoid(kind) {
    const g = new THREE.Group(), golem = kind === 'golem';
    const skin = golem ? mat(0x6f6a64, { flatShading: true }) : kind === 'orc' ? mat(0x5d7a3a) : mat(0xc99572);
    const cloth = golem ? mat(0x4f4a45, { flatShading: true }) : kind === 'orc' ? mat(0x4a3220) : mat(0x2d4a7a);
    const metal = mat(0x8a8e96, { metalness: .9, roughness: .4 });
    const eye = mat(golem ? 0xffa040 : 0xffe080, { emissive: golem ? 0xff6a10 : 0xffa020, emissiveIntensity: golem ? 6 : 2 });
    const body = new THREE.Group(); g.add(body);
    part(golem ? new THREE.DodecahedronGeometry(.48) : B(.56, .66, .34), golem ? skin : cloth, body, 0, 1.28, 0);
    if (golem) for (let i = 0; i < 4; i++) part(B(.04, .3, .02), eye, body, rand(-.25, .25), 1.25 + rand(-.15, .15), .42, 0, 0, rand(-.6, .6)).castShadow = false;
    else part(B(.6, .12, .36), mat(0x3a2414), body, 0, 1.0, 0);
    const head = new THREE.Group(); head.position.set(0, 1.86, golem ? .05 : 0); body.add(head);
    part(golem ? new THREE.DodecahedronGeometry(.24) : B(.3, .32, .3), skin, head);
    for (const s of [-1, 1]) part(B(.06, .04, .02), eye, head, s * .08, .03, golem ? .22 : .16);
    if (kind === 'orc') for (const s of [-1, 1]) part(new THREE.ConeGeometry(.03, .1, 5), mat(0xf0ead8), head, s * .08, -.12, .15, -.4);
    if (kind === 'guard') { part(new THREE.ConeGeometry(.22, .28, 8), metal, head, 0, .26, 0); part(B(.5, .4, .05), mat(0x8a2a1a), body, 0, 1.3, .18); }
    const arms = [];
    for (const s of [-1, 1]) {
      const p = new THREE.Group(); p.position.set(s * (golem ? .52 : .37), 1.55, 0); body.add(p);
      part(golem ? new THREE.DodecahedronGeometry(.2) : B(.16, .64, .16), skin, p, 0, -.32, 0);
      if (golem) part(new THREE.DodecahedronGeometry(.24), skin, p, 0, -.72, .05);
      arms.push(p);
    }
    let weapon = null;
    if (kind === 'orc') { weapon = new THREE.Group(); part(new THREE.CylinderGeometry(.05, .12, .9, 7), mat(0x5a3418), weapon, 0, .3, 0); part(new THREE.DodecahedronGeometry(.14), metal, weapon, 0, .72, 0); }
    if (kind === 'guard') { weapon = new THREE.Group(); part(new THREE.CylinderGeometry(.025, .025, 2, 6), mat(0x5a3418), weapon, 0, .4, 0); part(new THREE.ConeGeometry(.06, .3, 4), metal, weapon, 0, 1.5, 0); }
    if (weapon) { weapon.position.set(0, -.62, .05); weapon.rotation.x = 1.3; arms[0].add(weapon); }
    const legs = [];
    for (const s of [-1, 1]) {
      const p = new THREE.Group(); p.position.set(s * (golem ? .25 : .15), .95, 0); g.add(p);
      part(golem ? B(.32, .95, .34) : B(.2, .92, .22), golem ? skin : cloth, p, 0, -.47, 0); legs.push(p);
    }
    if (golem) g.scale.setScalar(1.6);
    return { g, body, head, legs, arms, mats: [skin, cloth], weapon };
  }

  const ui = $('float');
  function spawn(type, x, z, lvl, provoked) {
    const T = TYPES[type], rig = type === 'wolf' ? buildWolf() : buildHumanoid(type);
    const k = 1 + .35 * (lvl - 1);
    const m = Object.assign(rig, {
      type, T, lvl, maxHp: Math.round(T.hp * k), hp: Math.round(T.hp * k), dmg: T.dmg * (1 + .25 * (lvl - 1)),
      x, z, y: groundAt(x, z), face: rand(0, TAU), phase: 0, speed: 0, atk: -1, cd: 0, flash: 0, kbx: 0, kbz: 0,
      provoked: !!provoked, dead: false, deadT: 0, wander: null, wanderT: 0
    });
    linTree(m.g); m.g.position.set(x, m.y, z); scene.add(m.g);
    m.el = document.createElement('div'); m.el.className = 'mhp'; m.el.style.display = 'none';
    m.el.innerHTML = `<s>${T.name} · Sv.${lvl}</s><i></i>`; ui.append(m.el); m.bar = m.el.querySelector('i');
    list.push(m); return m;
  }
  function remove(m) {
    scene.remove(m.g); m.el.remove();
    m.g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    list.splice(list.indexOf(m), 1);
  }
  function damage(m, dmg, fx, fz, crit) {
    if (m.dead) return;
    m.hp -= dmg; m.flash = .12; m.provoked = true;
    const kb = m.type === 'golem' ? 3 : 9; m.kbx = fx * kb; m.kbz = fz * kb;
    if (m.atk >= 0 && m.atk < m.T.wind && Math.random() < (m.type === 'golem' ? .25 : .7)) { m.atk = -1; m.cd = .5; }
    const c = m.type === 'golem' ? [3, 1.4, .3] : [2.2, .15, .1];
    burstFx(glowFx, m.x, m.y + 1.1 * (m.type === 'golem' ? 1.6 : 1), m.z, 14, c, 4, .3, .45, 9);
    floatText(m.x, m.y + (m.type === 'golem' ? 3.4 : 2.3), m.z, Math.round(dmg) + (crit ? '!' : ''), crit ? '#ffcf40' : '#fff');
    if (m.hp <= 0) kill(m);
  }
  function kill(m) {
    m.dead = true; m.hp = 0; m.el.style.display = 'none'; Sfx.die();
    m.fall = Math.random() < .5 ? 1 : -1;
    onMonsterKilled(m);
  }
  function pickType(h) {
    const r = Math.random();
    if (h > 55) return r < .5 ? 'golem' : r < .8 ? 'wolf' : 'orc';
    return r < .48 ? 'wolf' : r < .9 ? 'orc' : 'golem';
  }
  let spawnT = 0;
  const v2 = new THREE.Vector3();
  function update(dt, px, pz, playerY, playerAlive) {
    spawnT -= dt;
    const wild = list.filter(m => m.type !== 'guard' && !m.dead).length;
    if (spawnT <= 0 && wild < 13) {
      spawnT = .4;
      const a = rand(0, TAU), r = rand(45, 85), x = clamp(px + Math.sin(a) * r, -LIMIT, LIMIT), z = clamp(pz + Math.cos(a) * r, -LIMIT, LIMIT), h = groundAt(x, z);
      const v = villageAt(x, z);
      if (h > WATER + 1 && slopeAt(x, z) < .9 && !(v && Math.hypot(x - v.x, z - v.z) < 30)) spawn(pickType(h), x, z, zoneLevel(x, z));
    }
    for (let i = list.length - 1; i >= 0; i--) {
      const m = list[i], dx = px - m.x, dz = pz - m.z, d = Math.hypot(dx, dz);
      if (d > 170) { remove(m); continue; }
      if (m.dead) {
        m.deadT += dt;
        m.g.rotation.z = lerp(m.g.rotation.z, m.fall * Math.PI / 2, Math.min(1, dt * 8));
        if (m.deadT > 1.4) m.g.position.y -= dt * .8;
        if (m.deadT > 3.5) remove(m);
        continue;
      }
      const T = m.T;
      m.cd -= dt;
      let tx = 0, tz = 0, spd = 0;
      const chasing = playerAlive && (d < T.aggro || (m.provoked && d < 60));
      if (m.atk >= 0) {
        m.atk += dt; m.face += angDiff(m.face, Math.atan2(dx, dz)) * Math.min(1, dt * 6);
        if (!m.struck && m.atk >= T.wind) {
          m.struck = true;
          if (d < T.range + T.r + .8 && Math.abs(playerY - m.y) < 3) hurtPlayer(m.dmg, m.x, m.z);
        }
        if (m.atk >= T.wind + .35) { m.atk = -1; m.cd = T.cd; }
      } else if (chasing) {
        if (d < T.range + T.r && m.cd <= 0) { m.atk = 0; m.struck = false; }
        else if (d > T.range * .8 + T.r) { tx = dx / d; tz = dz / d; spd = T.speed; }
      } else {
        m.wanderT -= dt;
        if (m.wanderT <= 0) { m.wanderT = rand(2, 6); m.wander = Math.random() < .55 ? { x: m.x + rand(-12, 12), z: m.z + rand(-12, 12) } : null; }
        if (m.wander) { const wx = m.wander.x - m.x, wz = m.wander.z - m.z, wd = Math.hypot(wx, wz); if (wd > 1) { tx = wx / wd; tz = wz / wd; spd = T.speed * .35; } }
      }
      m.speed = lerp(m.speed, spd, Math.min(1, dt * 6));
      if (spd > 0) m.face += angDiff(m.face, Math.atan2(tx, tz)) * Math.min(1, dt * 8);
      const fx = Math.sin(m.face), fz = Math.cos(m.face);
      let nx = m.x + (fx * m.speed + m.kbx) * dt, nz = m.z + (fz * m.speed + m.kbz) * dt;
      m.kbx *= Math.max(0, 1 - dt * 7); m.kbz *= Math.max(0, 1 - dt * 7);
      if (groundAt(nx, nz) > WATER - .3) { m.x = nx; m.z = nz; } else m.speed = 0;
      for (const o of list) {
        if (o === m || o.dead) continue;
        const ox = m.x - o.x, oz = m.z - o.z, od = Math.hypot(ox, oz), min = m.T.r + o.T.r;
        if (od < min && od > .01) { m.x += ox / od * (min - od) * .5; m.z += oz / od * (min - od) * .5; }
      }
      if (d < T.r + .55 && d > .01) { m.x -= dx / d * (T.r + .55 - d); m.z -= dz / d * (T.r + .55 - d); }
      v2.set(m.x, 0, m.z); collide(v2, T.r); m.x = v2.x; m.z = v2.z;
      m.y = groundAt(m.x, m.z);
      m.g.position.set(m.x, m.y, m.z); m.g.rotation.y = m.face;
      /* animasyon */
      m.phase += m.speed * dt * (m.type === 'wolf' ? .9 : .7);
      const s = Math.sin(m.phase), amp = Math.min(1, m.speed / T.speed);
      if (m.type === 'wolf') {
        m.legs.forEach((l, j) => { l.rotation.x = Math.sin(m.phase + (j === 0 || j === 3 ? 0 : Math.PI)) * .9 * amp; });
        m.body.position.y = .78 + Math.abs(Math.cos(m.phase)) * .08 * amp;
        const a = m.atk >= 0 ? m.atk / T.wind : 0;
        m.body.rotation.x = m.atk >= 0 ? (a < 1 ? .25 * a : -.35) : 0;
        m.head.rotation.x = m.atk >= 0 && a >= 1 ? -.4 : 0;
        if (m.atk >= T.wind && m.atk < T.wind + .1) { m.g.position.x += fx * .5; m.g.position.z += fz * .5; }
      } else {
        m.legs[0].rotation.x = s * .8 * amp; m.legs[1].rotation.x = -s * .8 * amp;
        m.arms[1].rotation.x = s * .6 * amp;
        if (m.atk >= 0) {
          const a = m.atk / T.wind;
          m.arms[0].rotation.x = a < 1 ? lerp(0, -2.7, sstep(0, 1, a)) : lerp(-2.7, .4, Math.min(1, (m.atk - T.wind) / .12));
          m.body.rotation.x = a < 1 ? -.1 * a : .2;
        } else { m.arms[0].rotation.x = -s * .6 * amp; m.body.rotation.x = 0; }
        m.body.position.y = Math.abs(Math.cos(m.phase)) * .06 * amp;
      }
      if (m.flash > 0 || m.wasFlash) {
        m.flash -= dt; const f = Math.max(0, m.flash) * 6;
        m.mats.forEach(mt => mt.emissive.setRGB(f, f, f)); m.wasFlash = m.flash > 0;
      }
      if (d < 32 && (m.hp < m.maxHp || m.provoked || d < 14)) {
        v2.set(m.x, m.y + (m.type === 'golem' ? 3.5 : m.type === 'wolf' ? 1.5 : 2.3), m.z).project(camera);
        if (v2.z < 1) {
          m.el.style.display = 'block';
          m.el.style.transform = `translate(${(v2.x * .5 + .5) * innerWidth - 35}px,${(-v2.y * .5 + .5) * innerHeight}px)`;
          m.bar.style.width = (m.hp / m.maxHp * 100) + '%';
        } else m.el.style.display = 'none';
      } else m.el.style.display = 'none';
    }
  }
  function clearAll() { while (list.length) remove(list[0]); }
  return { list, spawn, damage, update, clearAll, TYPES };
})();
