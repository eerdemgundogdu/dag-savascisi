# Dağ Savaşçısı

Windows için 3D aksiyon oyunu. Köyleri yağmala, canavarlarla savaş, köy meydanlarında Kervan kart oyununda bahse gir.

**İndir:** [DagSavascisi-Kurulum.exe](https://github.com/eerdemgundogdu/dag-savascisi/releases/latest/download/DagSavascisi-Kurulum.exe)

## Geliştirme

```
npm install
node scripts/prepare.js   # Three.js, yazı tipleri ve simgeyi hazırlar
npm start                 # oyunu açar
npm run dist              # dist/DagSavascisi-Kurulum.exe üretir
```

- `main.js`: Electron penceresi
- `game/`: oyunun kendisi (Three.js r128)
  - `js/world.js`: arazi, gök, su, köyler, orman
  - `js/hero.js`: savaşçı modeli ve animasyonları
  - `js/monsters.js`: canavarlar ve yapay zekâ
  - `js/cards.js`: Kervan kart oyunu
  - `js/items.js`: eşyalar ve envanter
  - `js/game.js`: oyun döngüsü, kontroller, kayıt
- `site/`: indirme sayfası (Vercel)
