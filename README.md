# Kota Rempah

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/ikoshn91/makefun-open-world-3/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/ikoshn91/makefun-open-world-3/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

**Kota Rempah** adalah game open world kepulauan 2D top-down yang cerah dan
super padat, dibuat untuk bounty [make.fun](https://make.fun)
*best-open-world-game-20261224-0000*. Kamu adalah nakhoda muda yang
menjelajahi 7 pulau bertema — Kota Rempah, Pulau Api, Pasar Apung, Kebun
Pala, Karang Biru, Bukit Cengkeh, dan Tanjung Lada — berjalan kaki di kota
pelabuhan yang ramai, naik perahu layar raksasa di dermaga, lalu mengantar
6 kargo rempah mengikuti rute emas tebal dan kompas sampai festival rempah
sukses.

Seluruh game berjalan offline di satu canvas 2D: tanpa library, tanpa
jaringan, tanpa berkas aset. Semua bangunan beratap jenuh, kios pasar
bergaris berlampion, mercusuar belang, gunung berapi, NPC pembawa peti,
perahu lalu lintas, burung camar, dan suara WebAudio digambar serta
dibunyikan prosedural dari kode.

## Run it

Butuh Node.js versi baru (yang bisa menjalankan TypeScript langsung).

```bash
node serve.ts
```

Lalu buka alamat yang tercetak di terminal (bawaan `http://localhost:8080/`).

Untuk menyiapkan keluaran make.fun (menyalin `game/` + `screenshots/` dan
menulis `dossier.json`):

```bash
node main.ts
```

Direktori keluaran mengikuti `MAKEFUN_OUTPUT_DIR`, atau `/output` bila tidak
diatur.

## Kontrol

| Masukan | Aksi |
| --- | --- |
| `WASD` / tombol panah | Jalan kaki / berlayar |
| Klik mouse / sentuh | Bergerak ke titik itu |
| `E` | Naik perahu di dermaga / turun di dermaga pulau |
| `M` atau klik minimap | Buka-tutup peta besar kepulauan |
| `Esc` | Tutup peta besar |
| `Enter` / `Space` | Mulai bermain |
| `N` | Matikan / nyalakan suara |
| `R` | Ulang dari awal (juga di layar tamat) |

## Dunia & misi

- **7 pulau bertema berlandmark berlabel**: Mercusuar Rempah, Gunung Api
  Bara, Gerbang Pasar Apung, Kincir Pala, Menara Karang, Pagoda Cengkeh,
  dan Benteng Lada — masing-masing dengan kota padat, pasar, jalan batu,
  dermaga, dan papan nama.
- **6 misi antar barang**: penanda `!` untuk mengambil kargo dari pemberi,
  penanda `?` untuk mengantar ke penerima. Setiap pengantaran memberi koin
  dan bintang; panel misi besar, panel koin/bintang, minimap berute emas,
  dan kompas selalu menunjukkan tujuan.
- **Berlayar bebas**: perahu layar raksasa berlabel PERAHU KAMU menunggu di
  dermaga; rute emas tebal membelah laut dan darat menuju tujuan, juga
  tampil di minimap dan peta besar.
- **Dunia hidup**: NPC berjalan (sebagian membawa peti di kepala), perahu
  lalu lintas antar pulau, burung camar berputar, asap cerobong dan kawah,
  lampion bergoyang, bendera segitiga festival, dan buih di tepi air.
- **Tamat & ulang**: setelah Mahkota Rempah terkirim ke Pasar Apung, layar
  festival menampilkan total koin, bintang, dan waktu berlayar; tekan `R`
  atau tombol MAIN LAGI untuk berpetualang lagi.

## Struktur proyek

```text
game/
  index.html        halaman canvas 1280x800
  src/
    config.js       konstanta, palet, 7 pulau, 6 misi, RNG deterministik
    world.js        pembangkit dunia: bangunan, kios, pohon, NPC, perahu
    render.js       penggambar canvas: laut, kota, landmark, kapal, rute
    hud.js          panel misi, koin/bintang, minimap, peta, judul, tamat
    input.js        keyboard + mouse + sentuh
    audio.js        efek suara WebAudio prosedural
    shots.js        adegan screenshot deterministik (?shot=cover|sail|port|map)
    main.js         keadaan game, gerak, perahu, misi, putaran utama
screenshots/        4 tangkapan layar 1280x800 (cover, sail, port, map)
shots.json          daftar adegan screenshot
vendor/             kit make.fun (buildDossier)
main.ts             penyiap keluaran + dossier.json
serve.ts            server statis lokal
```

Screenshot dapat dirender ulang dari adegan deterministik, misalnya membuka
`game/index.html?shot=cover&seed=1` (juga `sail`, `port`, `map`).

---

Dibuat untuk [make.fun](https://make.fun/r/5jsjgqpa) — bounty open world
kepulauan. Selamat berlayar, nakhoda! ⛵
