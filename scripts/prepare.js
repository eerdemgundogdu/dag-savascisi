// Three.js ve yazı tiplerini oyunun klasörüne kopyalar, simge üretir.
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const root = path.join(__dirname, '..'), nm = p => path.join(root, 'node_modules', p);
const vendor = path.join(root, 'game', 'vendor'), fonts = path.join(vendor, 'fonts');
fs.mkdirSync(fonts, { recursive: true });
const copy = (src, dir = vendor) => fs.copyFileSync(nm(src), path.join(dir, path.basename(src)));
copy('three/build/three.min.js');
for (const f of ['shaders/CopyShader.js', 'shaders/LuminosityHighPassShader.js', 'postprocessing/EffectComposer.js', 'postprocessing/RenderPass.js', 'postprocessing/ShaderPass.js', 'postprocessing/UnrealBloomPass.js']) copy('three/examples/js/' + f);
for (const w of [600, 800]) for (const s of ['latin', 'latin-ext']) copy(`@fontsource/cinzel/files/cinzel-${s}-${w}-normal.woff2`, fonts);
for (const w of [400, 600]) for (const s of ['latin', 'latin-ext']) copy(`@fontsource/inter/files/inter-${s}-${w}-normal.woff2`, fonts);

// 256x256 simge: koyu kalkan üstünde altın kılıç.
const S = 256, px = Buffer.alloc(S * S * 4);
const set = (x, y, r, g, b, a = 255) => { const i = (y * S + x) * 4; px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a; };
for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
  const u = (x - 128) / 128, v = (y - 128) / 128;
  const shield = Math.abs(u) < .82 - Math.max(0, v) * .5 * Math.max(0, v + .2) && v > -.86 && v < .95 - Math.abs(u) * 1.1;
  if (!shield) { set(x, y, 0, 0, 0, 0); continue; }
  const edge = Math.abs(u) > .72 - Math.max(0, v) * .45 * Math.max(0, v + .2) || v < -.76 || v > .85 - Math.abs(u) * 1.1;
  const t = .6 + .4 * (1 - (v + 1) / 2);
  if (edge) set(x, y, 224, 176, 78); else set(x, y, 120 * t, 18 * t, 18 * t);
  const blade = Math.abs(u) < .07 && v > -.7 && v < .35, guard = Math.abs(u) < .38 && Math.abs(v - .38) < .05, grip = Math.abs(u) < .045 && v > .38 && v < .62, pommel = u * u + (v - .68) ** 2 < .006;
  if (blade) set(x, y, 230 - Math.abs(u) * 400, 236, 244);
  if (guard || grip || pommel) set(x, y, 224, 176, 78);
}
const raw = Buffer.alloc((S * 4 + 1) * S);
for (let y = 0; y < S; y++) { raw[y * (S * 4 + 1)] = 0; px.copy(raw, y * (S * 4 + 1) + 1, y * S * 4, (y + 1) * S * 4); }
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(S, 0); ihdr.writeUInt32BE(S, 4); ihdr[8] = 8; ihdr[9] = 6;
fs.mkdirSync(path.join(root, 'build'), { recursive: true });
fs.writeFileSync(path.join(root, 'build', 'icon.png'), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('hazır');
