# Kota Rempah

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/ikoshn91/makefun-open-world-3/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/ikoshn91/makefun-open-world-3/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

Open world kepulauan 2D top-down yang cerah dan super padat: jalan kaki di
kota pelabuhan yang ramai — pasar kios bergaris, rumah atap jenuh berpapan
nama, mercusuar belang, lampion dan bendera segitiga, NPC membawa barang —
naik perahu layar raksasa di dermaga kayu, berlayar mengikuti rute emas dan
kompas, lalu selesaikan 6 misi antar barang antar 7 pulau bertema.

Dibuat untuk make.fun bounty `best-open-world-game-20261224-0000`.
Offline, tanpa library eksternal: canvas 2D + JavaScript modules biasa,
bunyi WebAudio prosedural.

## Run it

```sh
node serve.ts        # lalu buka http://localhost:8080
```

Atau sajikan folder `game/` dengan server statis apa pun.

1. Klik **MULAI BERLAYAR** di layar judul.
2. Ambil muatan misi di pasar (penanda `!`), jalan ke dermaga, tekan **E** naik perahu.
3. Berlayar mengikuti rute emas + kompas ke pulau tujuan, tekan **E** turun di dermaga.
4. Antar muatan ke penerima (penanda `?`). Selesaikan 6 misi, kumpulkan koin dan bintang.

## Kontrol

| Input | Aksi |
|---|---|
| WASD / tombol panah | Bergerak (jalan kaki / berlayar) |
| E | Naik / turun perahu di dermaga |
| M / klik minimap | Peta besar kepulauan |
| Klik mouse | Tuju titik itu |
| R | Ulang dari awal (setelah selesai) |

## Dunia

7 pulau bertema dengan landmark berlabel: Kota Rempah (pasar besar +
mercusuar), Pulau Cengkeh (kebun + rak penjemur rempah), Sawah Teras
(terasering padi), Gunung Api (kawah berlava), Laguna Karang (kolam karang),
Tambang Emas (mulut tambang + rel gerobak), dan Hutan Pinus (pinus raksasa) —
lengkap dengan NPC berjalan, perahu lalu lintas, burung, HUD misi besar,
minimap + rute emas, kompas tujuan, toast, panel selesai misi/koin/bintang,
dan bunyi WebAudio.

## Struktur

- `game/index.html` + `game/src/` — `config.js` (dunia/pulau/misi),
  `world.js` (state, generasi prosedural & update), `render.js` (adegan
  padat), `hud.js` (panel misi/minimap/peta/judul), `input.js`,
  `audio.js` (WebAudio), `shots.js` (adegan screenshot deterministik),
  `main.js` (loop).
- `main.ts` — menyalin `game/` + `screenshots/` ke output dan menulis `dossier.json`.
- `serve.ts` — server statis lokal untuk `game/`.
- `screenshots/` — 4 screenshot render asli (`?shot=cover|sail|port|map&seed=1`).

Ikut make.fun juga: https://make.fun/r/5jsjgqpa
