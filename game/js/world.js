'use strict';
/* Dünya: arazi, gökyüzü, su, orman, köyler, parçacıklar, son işlem. */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.05, 5000);
scene.add(camera);

const SIZE = 2400, SEG = 480, STEP = SIZE / SEG, WATER = 3, CELL = 100, LIMIT = 1100;

/* ---------- köy yerleri ve yükseklik haritası ---------- */
function rawHeight(x, z) {
  const n = fbm(x * .0021 + 10, z * .0021 + 3, 4);
  const r = ridged(x * .0032, z * .0032, 6);
  const h = r * 175 * (.35 + n) + n * 55 - 30;
  const k = Math.min(1, Math.hypot(x, z) / 200);
  return h * (.3 + .7 * k) + (1 - k) * 10;
}
const PRE = ['Kara', 'Ak', 'Boz', 'Gök', 'Demir', 'Kızıl', 'Yeşil', 'Taş', 'Kurt', 'Çam', 'Gümüş', 'Sarı'];
const SUF = ['pınar', 'tepe', 'dere', 'kaya', 'yurt', 'ören', 'hisar', 'ova', 'geçit', 'bağ'];
const villages = [], villageByCell = new Map();
for (let i = -11; i < 11; i++) for (let j = -11; j < 11; j++) {
  const x = i * CELL + 50 + (hash(i + 91, j + 17) - .5) * 20, z = j * CELL + 50 + (hash(i + 3, j + 77) - .5) * 20;
  const v = {
    key: i + ',' + j, x, z, y: clamp(rawHeight(x, z), WATER + 2.4, 110),
    name: PRE[Math.floor(hash(i + 5, j + 41) * PRE.length)] + SUF[Math.floor(hash(i + 29, j + 7) * SUF.length)],
    houses: [], chests: [], looted: false
  };
  villages.push(v); villageByCell.set(v.key, v);
}
const villageAt = (x, z) => villageByCell.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL));

const N = SEG + 1, hmap = new Float32Array(N * N);
for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) {
  const x = ix * STEP - SIZE / 2, z = iz * STEP - SIZE / 2;
  let h = rawHeight(x, z);
  const v = villageAt(x, z);
  if (v) h = lerp(h, v.y, 1 - sstep(21, 37, Math.hypot(x - v.x, z - v.z)));
  hmap[iz * N + ix] = h;
}
/* Görünen üçgenlerle birebir aynı yükseklik: ayaklar yere tam basar. */
function groundAt(x, z) {
  const gx = clamp((x + SIZE / 2) / STEP, 0, SEG - .001), gz = clamp((z + SIZE / 2) / STEP, 0, SEG - .001);
  const ix = gx | 0, iz = gz | 0, fx = gx - ix, fz = gz - iz, a = iz * N + ix;
  const h00 = hmap[a], h10 = hmap[a + 1], h01 = hmap[a + N], h11 = hmap[a + N + 1];
  return fx + fz <= 1 ? h00 + (h10 - h00) * fx + (h01 - h00) * fz : h11 + (h01 - h11) * (1 - fx) + (h10 - h11) * (1 - fz);
}
const slopeAt = (x, z) => Math.hypot(groundAt(x + 2, z) - groundAt(x - 2, z), groundAt(x, z + 2) - groundAt(x, z - 2)) / 4;

/* ---------- gökyüzü ve ışık ---------- */
const sunDir = new THREE.Vector3(0.62, 0.32, -0.58).normalize();
const HOR = [0.86, 0.74, 0.62];
const clock = { value: 0 };
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { sunDir: { value: sunDir }, time: clock },
  vertexShader: `varying vec3 vDir;void main(){vDir=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}`,
  fragmentShader: `uniform vec3 sunDir;uniform float time;varying vec3 vDir;
  float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*vn(p);p=p*2.02+vec2(3.1,1.7);a*=.5;}return s;}
  void main(){vec3 d=normalize(vDir);float h=d.y;
    vec3 zen=pow(vec3(.16,.34,.66),vec3(2.2));vec3 hor=pow(vec3(${HOR.join(',')}),vec3(2.2));
    vec3 col=mix(hor,zen,pow(max(h,0.),.5));
    col=mix(col,hor*.8,smoothstep(0.,-.25,h));
    float s=max(dot(d,sunDir),0.);
    col+=vec3(1.,.55,.25)*pow(s,6.)*.5+vec3(1.,.8,.55)*pow(s,64.)*.8+vec3(1.,.95,.85)*smoothstep(.9994,.9997,s)*30.;
    if(h>0.){vec2 uv=d.xz/(h+.12)*1.1+vec2(time*.004,time*.002);
      float c=fb(uv);float cl=smoothstep(.48,.78,c)*smoothstep(0.,.18,h);
      vec3 cc=mix(vec3(.55,.5,.52),vec3(1.15,1.02,.94),smoothstep(.5,.9,c))+vec3(1.3,.65,.28)*pow(s,5.)*.8;
      col=mix(col,cc,cl*.85);}
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }`
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), skyMat);
sky.frustumCulled = false; sky.renderOrder = -1;
scene.add(sky);
const fogColor = new THREE.Color(...HOR).convertSRGBToLinear(), FOG = 0.0013;
const waterFog = new THREE.Color(0x0a3550).convertSRGBToLinear();
scene.fog = new THREE.FogExp2(fogColor.clone(), FOG);
{
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat));
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(envScene, 0.02).texture;
}
const sun = new THREE.DirectionalLight(0xffdcae, 2.9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 420 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(0x9fb8e0, 0x4a3a28, 0.4));

/* ---------- arazi ---------- */
const detail = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const v = Math.min(255, 172 + 84 * (fbm(x / 9, y / 9, 3) * .6 + hash(x, y) * .4)), i = (y * 256 + x) * 4;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(340, 340); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
  return t;
})();
{
  const tg = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position;
  for (let i = 0; i < tp.count; i++) tp.setY(i, hmap[i]);
  tg.computeVertexNormals();
  const nrm = tg.attributes.normal, col = new Float32Array(tp.count * 3);
  const C = h => new THREE.Color(h);
  const c = C(0), t = C(0), grass = C(0x52702a), grass2 = C(0x7a8436), forest = C(0x34501f), rock = C(0x7a7066), rock2 = C(0x4c4540), snow = C(0xf2f5fa), sand = C(0xc2ad80), dirt = C(0x7c6242);
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i), ny = nrm.getY(i);
    c.copy(grass).lerp(grass2, noise(x * .03, z * .03)).lerp(forest, sstep(.5, .75, noise(x * .008 + 4, z * .008)));
    c.lerp(sand, 1 - sstep(WATER + .8, WATER + 2.2, y));
    t.copy(rock).lerp(rock2, noise(x * .08, z * .08));
    c.lerp(t, sstep(.86, .7, ny));
    const sl = 92 + (noise(x * .01, z * .01) - .5) * 50;
    c.lerp(snow, sstep(sl - 10, sl + 10, y) * sstep(.5, .72, ny));
    const v = villageAt(x, z);
    if (v) c.lerp(dirt, (1 - sstep(9, 22, Math.hypot(x - v.x, z - v.z))) * (.55 + noise(x * .2, z * .2) * .45));
    c.convertSRGBToLinear();
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  tg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, map: detail, roughness: .95, envMapIntensity: .6 }));
  terrain.receiveShadow = true; terrain.castShadow = true;
  scene.add(terrain);
}

/* ---------- su: dalga, halka, köpük ---------- */
const waveAt = (x, z, t) => .10 * Math.sin(x * .35 + t * 1.3) + .07 * Math.sin(z * .52 - t * 1.7) + .04 * Math.sin((x + z) * 1.1 + t * 2.4);
const ripples = Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, -10, 0));
let rippleIx = 0;
function addRipple(x, z, strength) { ripples[rippleIx = (rippleIx + 1) % ripples.length].set(x, z, clock.value, strength); }
let water;
{
  const data = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { const v = clamp((hmap[i] - WATER + 8) / 16, 0, 1) * 255; data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v; data[i * 4 + 3] = 255; }
  const htex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  htex.magFilter = htex.minFilter = THREE.LinearFilter; htex.needsUpdate = true;
  const geo = new THREE.PlaneGeometry(2, 2, 240, 240); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, warp = u => Math.sign(u) * (.1 * Math.abs(u) + .9 * Math.abs(u) ** 3) * 1400;
  for (let i = 0; i < p.count; i++) { p.setX(i, warp(p.getX(i))); p.setZ(i, warp(p.getZ(i))); }
  const common = `uniform float time;uniform vec4 rip[10];
  float baseW(vec2 p){return .10*sin(p.x*.35+time*1.3)+.07*sin(p.y*.52-time*1.7)+.04*sin((p.x+p.y)*1.1+time*2.4);}
  float waveH(vec2 p){float h=baseW(p);
    for(int i=0;i<10;i++){float age=time-rip[i].z;if(age>0.&&age<2.8){float d=distance(p,rip[i].xy);float f=d-age*3.6;h+=rip[i].w*sin(f*5.)*exp(-f*f*.9)*(1.-age/2.8)/(1.+d*.3);}}return h;}`;
  const mat = new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide,
    uniforms: { time: clock, rip: { value: ripples }, sunDir: { value: sunDir }, hmapT: { value: htex }, fogCol: { value: fogColor } },
    vertexShader: common + `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);w.y+=waveH(w.xz);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: common + `uniform vec3 sunDir;uniform vec3 fogCol;uniform sampler2D hmapT;varying vec3 vW;
    float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
    float surf(vec2 p){return waveH(p)+vn(p*1.3+time*.9)*.05+vn(p*2.7-time*1.2)*.025;}
    void main(){vec2 p=vW.xz;float e=.18;float h=surf(p);
      vec3 n=normalize(vec3(h-surf(p+vec2(e,0)),e,h-surf(p+vec2(0,e))));
      vec3 v=normalize(cameraPosition-vW);if(!gl_FrontFacing)n.y=-n.y;
      vec2 uv=((p+${(SIZE / 2).toFixed(1)})/${STEP.toFixed(4)}+.5)/${N.toFixed(1)};
      float depth=8.-texture2D(hmapT,uv).r*16.;
      float fr=.02+.98*pow(1.-max(dot(n,v),0.),5.);
      vec3 r=reflect(-v,n);r.y=abs(r.y);
      vec3 skyc=mix(vec3(.72,.51,.35),vec3(.023,.093,.4),pow(r.y,.5));
      float s=max(dot(r,sunDir),0.);
      vec3 body=mix(vec3(.05,.22,.2),vec3(.004,.035,.07),smoothstep(0.,4.,depth));
      vec3 col=mix(body,skyc,fr)+vec3(1.,.75,.45)*(pow(s,240.)*9.+pow(s,30.)*.25);
      float foam=smoothstep(.55,0.,depth-vn(p*1.8+time*.6)*.35)+smoothstep(.06,.2,waveH(p)-baseW(p));
      col=mix(col,vec3(.8,.85,.85),clamp(foam,0.,1.)*.75);
      float a=clamp(mix(.45,.93,smoothstep(0.,2.5,depth))+fr*.4+foam*.3,0.,1.);
      float d=length(cameraPosition-vW)*${FOG};col=mix(col,fogCol,1.-exp(-d*d));
      gl_FragColor=vec4(col,a);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`
  });
  water = new THREE.Mesh(geo, mat);
  water.position.y = WATER; water.frustumCulled = false; water.renderOrder = 1;
  scene.add(water);
}

/* ---------- geometri yardımcıları ---------- */
function merge(list) {
  const pos = [], nor = [];
  for (const g of list) { const n = g.index ? g.toNonIndexed() : g; pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
}
const bx = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const std = (color, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .9 }, extra));
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(), EU = new THREE.Euler();
const mat4 = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => M4.compose(V3.set(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz, 'YXZ')), S3.set(sx, sy, sz));
function instanced(geo, mat, count, shadow = true) {
  const m = new THREE.InstancedMesh(geo, mat, count);
  m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = shadow; scene.add(m); return m;
}

/* ---------- köyler: her 100 metrede bir ---------- */
const timber = std(0x3b2616);
let chestLid, chestBeam;
{
  const rnd = rng(77), color = new THREE.Color();
  for (const v of villages) {
    const count = 4 + Math.floor(rnd() * 2), a0 = rnd() * TAU;
    for (let k = 0; k < count; k++) {
      const a = a0 + k / count * TAU + rnd() * .25, r = 13 + rnd() * 2.5;
      const x = v.x + Math.sin(a) * r, z = v.z + Math.cos(a) * r;
      const sx = .9 + rnd() * .35, sz = .9 + rnd() * .25, sy = .95 + rnd() * .3;
      v.houses.push({ x, z, y: groundAt(x, z) - .1, rot: Math.atan2(v.x - x, v.z - z), sx, sy, sz, hw: 2.6 * sx, hd: 2.1 * sz });
    }
    for (let k = 0; k < 2; k++) {
      const a = a0 + (k * 2 + 1) / count * TAU, r = 8.5;
      const x = v.x + Math.sin(a) * r, z = v.z + Math.cos(a) * r;
      v.chests.push({ x, z, y: groundAt(x, z), rot: Math.atan2(v.x - x, v.z - z), looted: false, village: v, key: v.key + ':' + k, id: 0 });
    }
    const ta = a0 + .2;
    v.table = { x: v.x + Math.sin(ta) * 5, z: v.z + Math.cos(ta) * 5, rot: ta };
    v.table.y = groundAt(v.table.x, v.table.z);
  }
  const houses = villages.flatMap(v => v.houses), H = houses.length;
  const roofShape = new THREE.Shape(); roofShape.moveTo(-3.1, 0); roofShape.lineTo(0, 2.3); roofShape.lineTo(3.1, 0); roofShape.closePath();
  const roofG = new THREE.ExtrudeGeometry(roofShape, { depth: 4.8, bevelEnabled: false }).translate(0, 3, -2.4);
  const beams = [];
  for (const x of [-2.5, 2.5]) for (const z of [-2, 2]) beams.push(bx(.24, 3, .24, x, 1.5, z));
  for (const z of [-2.02, 2.02]) beams.push(bx(5.2, .2, .14, 0, 2.95, z), bx(5.2, .2, .14, 0, 1.9, z), bx(.14, 2.9, .12, -1.1, 1.5, z), bx(.14, 2.9, .12, 1.1, 1.5, z));
  for (const x of [-2.52, 2.52]) beams.push(bx(.14, .2, 4.1, x, 1.9, 0));
  const wallM = instanced(bx(5, 3, 4, 0, 1.5, 0), std(0xffffff), H);
  const roofM = instanced(roofG, std(0xffffff, { roughness: .8 }), H);
  const parts = [
    instanced(merge(beams), timber, H),
    instanced(bx(1.05, 1.85, .12, 0, .93, 2.06), std(0x5a3418), H),
    instanced(merge([bx(.7, .7, .1, -1.8, 1.45, 2.04), bx(.7, .7, .1, 1.8, 1.45, 2.04), bx(.1, .7, .8, 2.54, 1.45, 0), bx(.1, .7, .8, -2.54, 1.45, 0)]), std(0xffc070, { emissive: 0xff8a22, emissiveIntensity: 1.7 }), H, false),
    instanced(merge([bx(.55, 2, .55, 1.4, 4.4, -.8), bx(.7, .15, .7, 1.4, 5.45, -.8), bx(5.3, .7, 4.3, 0, .1, 0)]), std(0x6e665c), H)
  ];
  const walls = [0xd8c8a4, 0xc9b28a, 0xbfa078, 0xe2d5bb, 0x9c7a54], roofs = [0x8a3522, 0x6e4a2a, 0x8f6b30, 0x4a4f5c, 0x7a2a2a];
  houses.forEach((h, i) => {
    const m = mat4(h.x, h.y, h.z, h.rot, h.sx, h.sy, h.sz);
    wallM.setMatrixAt(i, m); roofM.setMatrixAt(i, m); parts.forEach(p => p.setMatrixAt(i, m));
    wallM.setColorAt(i, color.setHex(walls[Math.floor(rnd() * walls.length)]).convertSRGBToLinear());
    roofM.setColorAt(i, color.setHex(roofs[Math.floor(rnd() * roofs.length)]).convertSRGBToLinear());
  });

  const V = villages.length;
  const well = instanced(merge([
    new THREE.CylinderGeometry(1.1, 1.2, 1, 12, 1, true).translate(0, .5, 0),
    new THREE.TorusGeometry(.98, .15, 6, 16).rotateX(Math.PI / 2).translate(0, 1, 0)]), std(0x7d766c, { side: THREE.DoubleSide }), V);
  const wellRoof = instanced(merge([bx(.15, 2.4, .15, -1, 1.2, 0), bx(.15, 2.4, .15, 1, 1.2, 0), new THREE.ConeGeometry(1.7, .9, 4).rotateY(Math.PI / 4).translate(0, 2.8, 0)]), timber, V);
  const wellWater = instanced(new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2).translate(0, .75, 0), std(0x0a2a38, { roughness: .05, metalness: .5 }), V, false);
  const table = instanced(merge([bx(1.5, .1, 1, 0, .85, 0), bx(.12, .85, .12, -.6, .42, -.35), bx(.12, .85, .12, .6, .42, -.35), bx(.12, .85, .12, -.6, .42, .35), bx(.12, .85, .12, .6, .42, .35), bx(.5, .5, .5, 0, .25, -1.1)]), std(0x6b4524), V);
  const cardsG = instanced(merge([bx(.2, .02, .3, -.35, .92, 0), bx(.2, .02, .3, -.05, .92, .12), bx(.2, .02, .3, .3, .92, -.1)]), std(0xf0e2bc), V, false);
  const player = instanced(merge([new THREE.CylinderGeometry(.24, .38, .85, 8).translate(0, .95, -1.1), bx(.16, .16, .6, -.3, 1.05, -.8), bx(.16, .16, .6, .3, 1.05, -.8)]), std(0x5a3a6a), V);
  const playerHead = instanced(new THREE.SphereGeometry(.2, 10, 8).translate(0, 1.58, -1.1), std(0xc99572), V);
  const hood = instanced(new THREE.ConeGeometry(.3, .45, 10).translate(0, 1.82, -1.14), std(0x3a2448), V);
  villages.forEach((v, i) => {
    const y = v.y - .05;
    well.setMatrixAt(i, mat4(v.x, y, v.z)); wellRoof.setMatrixAt(i, mat4(v.x, y, v.z)); wellWater.setMatrixAt(i, mat4(v.x, y, v.z));
    const m = mat4(v.table.x, v.table.y, v.table.z, v.table.rot);
    for (const p of [table, cardsG, player, playerHead, hood]) p.setMatrixAt(i, m);
  });

  const chests = villages.flatMap(v => v.chests), C = chests.length;
  const chestBase = instanced(merge([bx(1.15, .62, .75, 0, .31, 0), bx(1.2, .08, .8, 0, .5, 0)]), std(0x6b4018), C);
  chestLid = instanced(merge([new THREE.CylinderGeometry(.375, .375, 1.15, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, 0, .375),
    bx(.1, .12, .82, -.42, .28, .375), bx(.1, .12, .82, .42, .28, .375), bx(.18, .2, .1, 0, .02, .77)]), std(0xd9a832, { metalness: .9, roughness: .35 }), C);
  chestBeam = instanced(new THREE.CylinderGeometry(.22, .45, 7, 8, 1, true).translate(0, 4, 0),
    new THREE.MeshBasicMaterial({ color: 0xffb640, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), C, false);
  chests.forEach((c, i) => { c.id = i; chestBase.setMatrixAt(i, mat4(c.x, c.y, c.z, c.rot)); setChestVisual(c); });
}
/* Kapak arka menteşeden açılır. */
function setChestVisual(c) {
  const s = Math.sin(c.rot), co = Math.cos(c.rot), k = c.looted ? 0 : 1;
  chestLid.setMatrixAt(c.id, mat4(c.x - s * .375, c.y + .62, c.z - co * .375, c.rot, 1, 1, 1, c.looted ? -1.9 : 0));
  chestBeam.setMatrixAt(c.id, mat4(c.x, c.y, c.z, 0, k, k, k));
  chestLid.instanceMatrix.needsUpdate = chestBeam.instanceMatrix.needsUpdate = true;
}

/* Evlerden ve kuyudan dışarı iter. */
function collide(p, r) {
  const v = villageAt(p.x, p.z); if (!v) return;
  for (const h of v.houses) {
    if (p.y > h.y + 4.6 * h.sy) continue;
    const c = Math.cos(h.rot), s = Math.sin(h.rot), dx = p.x - h.x, dz = p.z - h.z;
    let lx = dx * c - dz * s, lz = dx * s + dz * c;
    const px = h.hw + r - Math.abs(lx), pz = h.hd + r - Math.abs(lz);
    if (px > 0 && pz > 0) {
      if (px < pz) lx += Math.sign(lx) * px; else lz += Math.sign(lz) * pz;
      p.x = h.x + lx * c + lz * s; p.z = h.z - lx * s + lz * c;
    }
  }
  const dx = p.x - v.x, dz = p.z - v.z, d = Math.hypot(dx, dz), min = 1.2 + r;
  if (d < min && d > .001 && p.y < v.y + 1.2) { p.x = v.x + dx / d * min; p.z = v.z + dz / d * min; }
}

/* ---------- orman ve kayalar ---------- */
{
  const rnd = rng(1337), TREES = 4200, cc = new THREE.Color();
  const leaves = merge([new THREE.ConeGeometry(2.3, 4.6, 9).translate(0, 4.4, 0), new THREE.ConeGeometry(1.7, 3.8, 9).translate(0, 6.7, 0), new THREE.ConeGeometry(1, 2.8, 9).translate(0, 8.7, 0)]);
  const trunk = instanced(new THREE.CylinderGeometry(.22, .35, 3, 6).translate(0, 1.5, 0), std(0x4a3222), TREES);
  const crown = instanced(leaves, std(0xffffff, { flatShading: true }), TREES);
  let n = 0, tries = 0;
  while (n < TREES && tries++ < 90000) {
    const x = (rnd() - .5) * 2250, z = (rnd() - .5) * 2250, y = groundAt(x, z);
    if (y < WATER + 2 || y > 72 || slopeAt(x, z) > .6 || noise(x * .012, z * .012) < .38) continue;
    const v = villageAt(x, z); if (v && Math.hypot(x - v.x, z - v.z) < 24) continue;
    const k = .7 + rnd() * 1.1, m = mat4(x, y - .3, z, rnd() * TAU, k, k * (.85 + rnd() * .4), k);
    trunk.setMatrixAt(n, m); crown.setMatrixAt(n, m);
    crown.setColorAt(n, cc.setHSL(.24 + rnd() * .09, .45, .06 + rnd() * .06));
    n++;
  }
  trunk.count = crown.count = n;
  const g = new THREE.IcosahedronGeometry(1, 0), pa = g.attributes.position;
  for (let i = 0; i < pa.count; i++) { const f = .75 + hash(Math.round(pa.getX(i) * 9), Math.round(pa.getY(i) * 9 + pa.getZ(i) * 5)) * .5; pa.setXYZ(i, pa.getX(i) * f, pa.getY(i) * f * .7, pa.getZ(i) * f); }
  g.computeVertexNormals();
  const R = 1400, rocks = instanced(g, std(0x8a8178, { flatShading: true }), R);
  let r = 0;
  for (let i = 0; i < R; i++) {
    const x = (rnd() - .5) * 2200, z = (rnd() - .5) * 2200, k = .4 + rnd() * rnd() * 3.5;
    const v = villageAt(x, z); if (v && Math.hypot(x - v.x, z - v.z) < 22) continue;
    rocks.setMatrixAt(r++, mat4(x, groundAt(x, z) - k * .2, z, rnd() * 6, k, k, k, rnd() * 6));
  }
  rocks.count = r;
}

/* ---------- parçacıklar ---------- */
class Particles {
  constructor(max, additive) {
    this.max = max; this.i = 0;
    this.p = new Float32Array(max * 3); this.c = new Float32Array(max * 3); this.s = new Float32Array(max); this.a = new Float32Array(max);
    this.d = Array.from({ length: max }, () => ({ life: 0, max: 1, vx: 0, vy: 0, vz: 0, g: 0, size: 0, grow: 0 }));
    const g = this.g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('col', new THREE.BufferAttribute(this.c, 3));
    g.setAttribute('size', new THREE.BufferAttribute(this.s, 1)); g.setAttribute('alpha', new THREE.BufferAttribute(this.a, 1));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { scale: { value: innerHeight * .9 } },
      vertexShader: `attribute vec3 col;attribute float size;attribute float alpha;uniform float scale;varying vec3 vC;varying float vA;
        void main(){vC=col;vA=alpha;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(300.,size*scale/-m.z);}`,
      fragmentShader: `varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.2,d)*vA;if(a<.01)discard;gl_FragColor=vec4(vC,a);}`
    });
    const pts = new THREE.Points(g, this.mat); pts.frustumCulled = false; pts.renderOrder = 2; scene.add(pts);
  }
  emit(x, y, z, vx, vy, vz, r, g, b, size, life, grav = 0, grow = 0) {
    const i = this.i = (this.i + 1) % this.max, d = this.d[i];
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
    this.c[i * 3] = r; this.c[i * 3 + 1] = g; this.c[i * 3 + 2] = b;
    d.life = d.max = life; d.vx = vx; d.vy = vy; d.vz = vz; d.g = grav; d.size = size; d.grow = grow;
  }
  update(dt) {
    for (let i = 0; i < this.max; i++) {
      const d = this.d[i];
      if (d.life <= 0) { this.a[i] = 0; this.s[i] = 0; continue; }
      d.life -= dt; d.vy -= d.g * dt;
      this.p[i * 3] += d.vx * dt; this.p[i * 3 + 1] += d.vy * dt; this.p[i * 3 + 2] += d.vz * dt;
      const k = Math.max(0, d.life / d.max);
      this.a[i] = Math.min(1, k * 1.6); this.s[i] = d.size * (1 + d.grow * (1 - k));
    }
    for (const n of ['position', 'col', 'size', 'alpha']) this.g.attributes[n].needsUpdate = true;
  }
}
const glowFx = new Particles(1600, true), puffFx = new Particles(1000, false);
function burstFx(sys, x, y, z, n, col, speed, size, life, grav) {
  for (let i = 0; i < n; i++) sys.emit(x, y, z, rand(-speed, speed), rand(-speed * .3, speed), rand(-speed, speed), col[0], col[1], col[2], rand(size * .5, size), rand(life * .5, life), grav);
}
/* Yağmalanan köyler yanar. */
function burnVillages(px, pz, dt) {
  for (const v of villages) {
    if (!v.looted || Math.abs(v.x - px) > 220 || Math.abs(v.z - pz) > 220) continue;
    for (let i = 0; i < v.houses.length; i += 2) {
      const h = v.houses[i];
      if (Math.random() < dt * 26) glowFx.emit(h.x + rand(-1.8, 1.8), h.y + rand(2.6, 4.2) * h.sy, h.z + rand(-1.8, 1.8), rand(-.3, .3), rand(1, 3), rand(-.3, .3), 3, rand(.6, 1.4), .12, rand(.7, 1.7), rand(.5, 1.1), 0, .2);
      if (Math.random() < dt * 7) puffFx.emit(h.x + rand(-1, 1), h.y + 5 * h.sy, h.z + rand(-1, 1), rand(.4, 1.2), rand(1.5, 2.8), rand(-.3, .5), .06, .05, .05, rand(1.6, 2.8), rand(3, 5), 0, 2);
    }
  }
}

/* ---------- uçuşan ışık tozu ---------- */
const motes = (() => {
  const n = 700, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p[i * 3] = rand(-40, 40); p[i * 3 + 1] = rand(0, 25); p[i * 3 + 2] = rand(-40, 40); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffd9a0, size: .1, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.frustumCulled = false; scene.add(m); return m;
})();

/* ---------- son işlem: bloom + sinema renk ---------- */
const composer = (() => {
  const pr = renderer.getPixelRatio();
  const RT = renderer.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget ? THREE.WebGLMultisampleRenderTarget : THREE.WebGLRenderTarget;
  const c = new THREE.EffectComposer(renderer, new RT(innerWidth * pr, innerHeight * pr, { type: THREE.HalfFloatType }));
  c.addPass(new THREE.RenderPass(scene, camera));
  c.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .42, .55, .92));
  c.addPass(new THREE.ShaderPass({
    uniforms: { tDiffuse: { value: null }, exposure: { value: 1.02 } },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D tDiffuse;uniform float exposure;varying vec2 vUv;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec3 c=aces(texture2D(tDiffuse,vUv).rgb*exposure);c=pow(c,vec3(1./2.2));
        float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,1.12)*vec3(1.03,1.,.95);
        c=mix(c,c*vec3(.85,.95,1.1),smoothstep(.5,0.,l)*.4);
        vec2 q=vUv-.5;c*=1.-dot(q,q)*.7;gl_FragColor=vec4(c,1.);}`
  }));
  return c;
})();
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
  glowFx.mat.uniforms.scale.value = puffFx.mat.uniforms.scale.value = innerHeight * .9;
});
