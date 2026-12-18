'use strict';
/* Savaşçı: model, kuşanılan eşyanın görünümü, koşu / yüzme / vuruş animasyonu. */
const HM = {
  armor: new THREE.MeshStandardMaterial({ color: 0xc4c8d0, metalness: 1, roughness: .28 }),
  helm: new THREE.MeshStandardMaterial({ color: 0xc4c8d0, metalness: 1, roughness: .26 }),
  dsteel: new THREE.MeshStandardMaterial({ color: 0x5a5e66, metalness: 1, roughness: .35 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xe0b04e, metalness: 1, roughness: .28 }),
  cape: new THREE.MeshStandardMaterial({ color: 0x9a1212, roughness: .75, side: THREE.DoubleSide }),
  plume: new THREE.MeshStandardMaterial({ color: 0x9a1212, roughness: .75 }),
  leather: new THREE.MeshStandardMaterial({ color: 0x4a2c18, roughness: .8 }),
  cloth: new THREE.MeshStandardMaterial({ color: 0x2a2226, roughness: .9 }),
  eye: new THREE.MeshStandardMaterial({ color: 0xffb060, emissive: 0xff7a20, emissiveIntensity: 5 }),
  glow: null
};
function hAdd(geo, mat, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz);
  o.castShadow = o.receiveShadow = true; parent.add(o); return o;
}
const hbox = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const hero = new THREE.Group(); scene.add(hero);
const body = new THREE.Group(); hero.add(body);
const torso = new THREE.Group(); torso.position.y = .98; body.add(torso);

hAdd(hbox(.42, .2, .27), HM.cloth, torso);
hAdd(hbox(.46, .09, .3), HM.leather, torso, 0, .06, 0);
hAdd(hbox(.1, .09, .04), HM.gold, torso, 0, .06, .16);
for (const s of [-1, 1]) hAdd(hbox(.2, .26, .05), HM.armor, torso, s * .13, -.12, .15, -.15, 0, s * .12);
hAdd(new THREE.CylinderGeometry(.29, .22, .5, 10), HM.armor, torso, 0, .33, 0, 0, 0, 0, 1, 1, .68);
hAdd(hbox(.06, .42, .05), HM.gold, torso, 0, .34, .2, -.08);
hAdd(new THREE.TorusGeometry(.2, .025, 6, 16, Math.PI), HM.gold, torso, 0, .44, .14, -.5, 0, Math.PI, 1, .8, 1);
hAdd(new THREE.CylinderGeometry(.11, .14, .12, 10), HM.dsteel, torso, 0, .62, 0);

const head = new THREE.Group(); head.position.y = .77; torso.add(head);
hAdd(new THREE.SphereGeometry(.16, 18, 14), HM.helm, head, 0, 0, 0, 0, 0, 0, 1, 1.1, 1.08);
hAdd(hbox(.22, .035, .06), HM.eye, head, 0, 0, .14);
hAdd(hbox(.24, .07, .07), HM.dsteel, head, 0, -.08, .12);
hAdd(hbox(.04, .2, .05), HM.gold, head, 0, .08, .15);
const plume = hAdd(hbox(.05, .16, .38), HM.plume, head, 0, .19, -.05, .2);
const horns = [-1, 1].map(s => hAdd(new THREE.ConeGeometry(.045, .3, 8), HM.gold, head, s * .2, .08, 0, 0, 0, -s * .9));

const arms = {};
for (const s of [-1, 1]) {
  hAdd(new THREE.SphereGeometry(.2, 16, 10, 0, TAU, 0, Math.PI / 2), HM.armor, torso, s * .33, .54, 0, 0, 0, s * -.35, 1.15, .85, 1.1);
  hAdd(new THREE.TorusGeometry(.2, .02, 6, 20), HM.gold, torso, s * .33, .54, 0, Math.PI / 2, s * .35, 0, 1.15, 1.1, 1);
  hAdd(new THREE.ConeGeometry(.04, .18, 8), HM.gold, torso, s * .42, .66, 0, 0, 0, s * -.6);
  const sh = new THREE.Group(); sh.position.set(s * .34, .48, 0); torso.add(sh);
  hAdd(hbox(.13, .32, .13), HM.cloth, sh, 0, -.17, 0);
  const el = new THREE.Group(); el.position.y = -.34; sh.add(el);
  hAdd(new THREE.CylinderGeometry(.085, .07, .3, 10), HM.armor, el, 0, -.15, 0);
  hAdd(new THREE.TorusGeometry(.085, .015, 6, 14), HM.gold, el, 0, -.01, 0, Math.PI / 2);
  hAdd(hbox(.11, .11, .12), HM.dsteel, el, 0, -.34, 0);
  arms[s] = { sh, el };
}
const legs = {};
for (const s of [-1, 1]) {
  const hip = new THREE.Group(); hip.position.set(s * .13, .9, 0); body.add(hip);
  hAdd(hbox(.19, .46, .21), HM.cloth, hip, 0, -.23, 0);
  hAdd(hbox(.2, .3, .06), HM.armor, hip, 0, -.22, .1);
  const kn = new THREE.Group(); kn.position.y = -.46; hip.add(kn);
  hAdd(new THREE.SphereGeometry(.075, 10, 8), HM.gold, kn, 0, 0, .09);
  hAdd(new THREE.CylinderGeometry(.095, .075, .38, 10), HM.armor, kn, 0, -.2, 0);
  hAdd(hbox(.19, .12, .34), HM.dsteel, kn, 0, -.4, .05);
  legs[s] = { hip, kn };
}
const capeG = new THREE.PlaneGeometry(.62, 1.3, 6, 14).translate(0, -.65, 0);
const capeBase = capeG.attributes.position.array.slice();
hAdd(capeG, HM.cape, torso, 0, .58, -.2);

/* Kılıç sağ elde (karakterin sağı -x). */
const swordHolder = new THREE.Group(); swordHolder.position.set(0, -.36, .02); arms[-1].el.add(swordHolder);
const swordTip = new THREE.Object3D(), swordMid = new THREE.Object3D();
function buildSword(it) {
  while (swordHolder.children.length) { const c = swordHolder.children[0]; swordHolder.remove(c); if (c.geometry) c.geometry.dispose(); }
  const blade = new THREE.MeshStandardMaterial({ color: it.color, metalness: 1, roughness: .2 });
  HM.glow = it.glow ? new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: it.glow, emissiveIntensity: 4 }) : null;
  const great = it.shape === 'great', W = it.w * 2 * (great ? 1.5 : 1), L = it.len;
  hAdd(new THREE.CylinderGeometry(.028, .028, great ? .42 : .3, 8), HM.leather, swordHolder, 0, great ? -.05 : 0, 0);
  hAdd(new THREE.SphereGeometry(.045, 10, 8), HM.gold, swordHolder, 0, great ? -.28 : -.19, 0);
  hAdd(hbox(great ? .6 : .42, .06, .09), HM.gold, swordHolder, 0, .14, 0);
  for (const s of [-1, 1]) hAdd(new THREE.ConeGeometry(.04, .12, 6), HM.gold, swordHolder, s * (great ? .32 : .24), .17, 0, 0, 0, -s * 1.2);
  const n = { curved: 6, flame: 8 }[it.shape] || 1, sl = L / n;
  let x = 0, y = .17, a = 0;
  for (let k = 0; k < n; k++) {
    if (it.shape === 'curved') a -= .07;
    const w = it.shape === 'flame' ? W * (1 - k / n * .35) * (1 + .3 * Math.sin(k * 1.9)) : W;
    const cx = x - Math.sin(a) * sl / 2, cy = y + Math.cos(a) * sl / 2;
    hAdd(hbox(w, sl * 1.03, .025), blade, swordHolder, cx, cy, 0, 0, 0, a);
    if (HM.glow) hAdd(hbox(w * .22, sl * 1.03, .032), HM.glow, swordHolder, cx, cy, 0, 0, 0, a).castShadow = false;
    x -= Math.sin(a) * sl; y += Math.cos(a) * sl;
  }
  hAdd(new THREE.ConeGeometry(W * .72, .24, 4).rotateY(Math.PI / 4).scale(1, 1, .25), blade, swordHolder, x - Math.sin(a) * .12, y + Math.cos(a) * .12, 0, 0, 0, a);
  if (it.shape === 'serrated') for (let k = 1; k < 6; k++) hAdd(hbox(.06, .05, .02), blade, swordHolder, W / 2 + .02, .17 + k * L / 6.5, 0, 0, 0, -.7);
  swordTip.position.set(x, y + .2, 0); swordMid.position.set(x * .5, (y + .17) * .5, 0);
  swordHolder.add(swordTip, swordMid);
  linTree(swordHolder);
}
function applyEquipment() {
  buildSword(ITEMS[G.equip.sword] || ITEMS.s1);
  const a = ITEMS[G.equip.armor];
  HM.armor.color.setHex(a ? a.color : 0x4a3a2a).convertSRGBToLinear(); HM.armor.metalness = a ? a.metal : 0; HM.armor.roughness = a && a.metal > .5 ? .28 : .8;
  const h = ITEMS[G.equip.helm];
  plume.visible = !!h; horns.forEach(o => { o.visible = !!(h && h.horns); });
  if (h) HM.plume.color.setHex(h.plume).convertSRGBToLinear();
}

/* Üç vuruşluk kombo: [gövde dönüşü, omuz x, omuz z, dirsek, kılıç açısı] */
const ATK = [
  [[-1.0, -1.25, -.35, -.35, 2.5], [.35, -1.55, -.1, -.1, 3.05], [1.15, -1.35, .25, -.45, 2.75]],
  [[1.05, -1.65, .25, -.7, 2.7], [-.25, -1.5, -.15, -.1, 3.05], [-1.05, -1.3, -.4, -.3, 2.55]],
  [[.15, -2.95, -.15, -.55, 2.55], [0, -1.05, -.1, -.1, 3.1], [0, -.35, -.1, -.25, 2.9]]
];
const Attack = { t: -1, combo: 0, queued: false, hit: false, idle: 9, dur: .5 };
const mixArr = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
function attackPose() {
  const k = ATK[Attack.combo], t = Attack.t / Attack.dur;
  if (t < .3) return k[0];
  if (t < .5) { const u = (t - .3) / .2; return mixArr(k[0], k[1], u * u * (3 - 2 * u)); }
  const u = (t - .5) / .5; return mixArr(k[1], k[2], 1 - (1 - u) * (1 - u));
}
let heroPhase = 0;
function animateHero(dt, o) {
  const t = clock.value, amp = Math.min(1, o.hs / 10.5), sp = clamp((o.hs - 10.5) / 9, 0, 1);
  heroPhase += o.hs * dt * (o.swimming ? .3 : .62);
  const ph = heroPhase, sn = Math.sin(ph), R = arms[-1], L = arms[1];
  R.sh.rotation.set(0, 0, 0); L.sh.rotation.set(0, 0, 0); swordHolder.rotation.set(-2.05, 0, 0);
  torso.rotation.set(0, 0, 0); body.rotation.set(0, 0, 0); body.position.set(0, 0, 0);
  if (o.swimming) {
    body.rotation.x = .35 + Math.min(1, amp * 1.5); body.position.y = .15 + Math.sin(t * 2.2) * .05;
    for (const s of [-1, 1]) { legs[s].hip.rotation.x = Math.sin(t * 7 + s * 1.5) * .35; legs[s].kn.rotation.x = .35; }
    if (amp > .15) {
      R.sh.rotation.x = -((ph * 2) % TAU); L.sh.rotation.x = -((ph * 2 + Math.PI) % TAU); R.el.rotation.x = L.el.rotation.x = -.2;
    } else for (const s of [-1, 1]) { arms[s].sh.rotation.set(-.8 + Math.sin(t * 3 + s) * .3, 0, s * .7); arms[s].el.rotation.x = -.4; }
  } else if (!o.grounded) {
    for (const s of [-1, 1]) { legs[s].hip.rotation.x = -.75 + s * .35; legs[s].kn.rotation.x = 1.25; }
    R.sh.rotation.set(-.5, 0, -.4); L.sh.rotation.set(-.6, 0, .5); R.el.rotation.x = L.el.rotation.x = -.6; body.rotation.x = .15;
  } else {
    for (const s of [-1, 1]) {
      const p = s < 0 ? ph : ph + Math.PI;
      legs[s].hip.rotation.x = -Math.sin(p) * (.85 + sp * .3) * amp;
      legs[s].kn.rotation.x = (.12 + Math.max(0, Math.sin(p - 1.3)) * 1.3) * amp;
    }
    body.position.y = Math.abs(Math.cos(ph)) * .09 * amp - .04 * amp + Math.sin(t * 2) * .012 * (1 - amp);
    body.rotation.x = (.1 + sp * .22) * amp; torso.rotation.y = sn * .12 * amp;
    L.sh.rotation.set(sn * (.9 + sp * .3) * amp, 0, .12); L.el.rotation.x = -(.35 + .5 * amp);
    R.sh.rotation.set(-sn * .35 * amp + .15, 0, -.18 - .1 * amp); R.el.rotation.x = -.35 - .3 * amp;
  }
  if (Attack.t >= 0) {
    const tt = Attack.t / Attack.dur, w = Math.min(1, tt / .15, (1 - tt) / .2), k = attackPose();
    torso.rotation.y = lerp(torso.rotation.y, k[0], w);
    R.sh.rotation.x = lerp(R.sh.rotation.x, k[1], w); R.sh.rotation.z = lerp(R.sh.rotation.z, k[2], w);
    R.el.rotation.x = lerp(R.el.rotation.x, k[3], w); swordHolder.rotation.x = lerp(-2.05, k[4], w);
    L.sh.rotation.x = lerp(L.sh.rotation.x, -.6, w); L.sh.rotation.z = lerp(L.sh.rotation.z, .45, w);
    if (o.grounded) {
      body.rotation.x = lerp(body.rotation.x, .18, w);
      legs[-1].hip.rotation.x = lerp(legs[-1].hip.rotation.x, -.5, w * .7); legs[1].hip.rotation.x = lerp(legs[1].hip.rotation.x, .35, w * .7);
    }
  }
  if (HM.glow) HM.glow.emissiveIntensity = (G.rage > 0 ? 9 : 4) + Math.sin(t * 4) * 1.2;
  const ca = capeG.attributes.position, flow = o.swimming ? .1 : .25 + amp * .9 + (o.grounded ? 0 : .4);
  for (let i = 0; i < ca.count; i++) {
    const bx0 = capeBase[i * 3], by = capeBase[i * 3 + 1], k = -by / 1.3;
    const w = Math.sin(t * (6 + 6 * amp) + k * 5 + bx0 * 3) * .07 * k * (.4 + amp);
    ca.setXYZ(i, bx0 * (1 + k * .25), by * (1 - k * flow * .25), -k * k * flow * .9 + w);
  }
  ca.needsUpdate = true; capeG.computeVertexNormals();
}
