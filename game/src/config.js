// Kota Rempah — konfigurasi dunia, palet warna, dan definisi pulau & misi.
// Semua angka gameplay tinggal di sini supaya file lain tetap fokus.

export const WORLD_W = 4600;
export const WORLD_H = 3300;
export const VIEW_W = 1280;
export const VIEW_H = 800;

// Kecepatan gerak (piksel dunia per detik).
export const WALK_SPEED = 300;
export const SAIL_SPEED = 430;
export const NPC_SPEED = 62;
export const BOAT_TRAFFIC_SPEED = 95;

// Jarak interaksi: ambil/antar barang dan naik-turun perahu.
export const TALK_RADIUS = 96;
export const DOCK_RADIUS = 190;

// Palet laut dan langit pesisir yang cerah.
export const SEA = {
  deep: '#0b6fa8',
  mid: '#1293c4',
  shallow: '#3fc1d4',
  foam: 'rgba(255,255,255,0.85)',
  sparkle: 'rgba(255,255,255,0.35)',
};

// Warna atap jenuh untuk bangunan kota pelabuhan.
export const ROOF_COLORS = [
  '#e2483d', '#f2762e', '#f5b921', '#2ea86b', '#1f9db4',
  '#3867d6', '#7c4dc4', '#d94f8e', '#c93b2e', '#0e9594',
];

// Warna dinding pastel cerah.
export const WALL_COLORS = [
  '#fff3d6', '#ffe3c2', '#ffd9d2', '#d9f2e2', '#d6ecff',
  '#f3e2ff', '#fff8e6', '#ffe9f2', '#e6f7d9', '#fdeec9',
];

// Warna awning / tenda kios pasar (dipakai bergaris dengan putih).
export const AWNING_COLORS = [
  '#e2483d', '#f2762e', '#2ea86b', '#1f9db4', '#3867d6',
  '#d94f8e', '#f5b921', '#7c4dc4',
];

// Warna pakaian NPC dan pemain.
export const CLOTH_COLORS = [
  '#e2483d', '#f2762e', '#f5b921', '#2ea86b', '#1f9db4',
  '#3867d6', '#7c4dc4', '#d94f8e', '#0e9594', '#8a5a2b',
];

export const SKIN_COLORS = ['#f2c79b', '#e0a878', '#c98a5a', '#a96f42', '#8a5a34'];

// Tujuh pulau bertema. x,y = pusat; rx,ry = jari-jari elips daratan.
// dockAngle = arah dermaga (radian, 0 = timur, positif searah jarum jam di layar).
export const ISLANDS = [
  {
    id: 'rempah', name: 'KOTA REMPAH', theme: 'Pelabuhan Utama',
    x: 900, y: 1750, rx: 640, ry: 470, dockAngle: 0.15,
    grass: '#58b368', grassDark: '#3f9950', sand: '#f7dd9a',
    landmark: 'lighthouse', landmarkName: 'Mercusuar Rempah',
    sign: 'PELABUHAN', density: 1.25,
  },
  {
    id: 'api', name: 'PULAU API', theme: 'Gunung Berapi',
    x: 2350, y: 760, rx: 600, ry: 440, dockAngle: 2.35,
    grass: '#7fae56', grassDark: '#5d8a3e', sand: '#e8cf9e',
    landmark: 'volcano', landmarkName: 'Gunung Api Bara',
    sign: 'BARA', density: 1.0,
  },
  {
    id: 'pasar', name: 'PASAR APUNG', theme: 'Kota Pasar',
    x: 3550, y: 1500, rx: 620, ry: 460, dockAngle: 3.0,
    grass: '#4fb477', grassDark: '#37945c', sand: '#f7dd9a',
    landmark: 'market', landmarkName: 'Gerbang Pasar Apung',
    sign: 'PASAR', density: 1.3,
  },
  {
    id: 'pala', name: 'KEBUN PALA', theme: 'Perkebunan Pala',
    x: 1500, y: 640, rx: 520, ry: 380, dockAngle: 1.25,
    grass: '#3fae6a', grassDark: '#2c8a50', sand: '#f2d894',
    landmark: 'windmill', landmarkName: 'Kincir Pala',
    sign: 'PALA', density: 0.9,
  },
  {
    id: 'karang', name: 'KARANG BIRU', theme: 'Desa Nelayan',
    x: 3950, y: 2650, rx: 560, ry: 410, dockAngle: -2.2,
    grass: '#5cb98a', grassDark: '#419a6e', sand: '#fae3a8',
    landmark: 'tower', landmarkName: 'Menara Karang',
    sign: 'KARANG', density: 1.0,
  },
  {
    id: 'cengkeh', name: 'BUKIT CENGKEH', theme: 'Perbukitan Cengkeh',
    x: 2250, y: 2600, rx: 600, ry: 440, dockAngle: -0.7,
    grass: '#67b45e', grassDark: '#4a9444', sand: '#f2d894',
    landmark: 'pagoda', landmarkName: 'Pagoda Cengkeh',
    sign: 'CENGKEH', density: 1.05,
  },
  {
    id: 'lada', name: 'TANJUNG LADA', theme: 'Tanjung Lada Hitam',
    x: 750, y: 2850, rx: 500, ry: 360, dockAngle: -0.25,
    grass: '#4aa864', grassDark: '#35854b', sand: '#f7dd9a',
    landmark: 'fort', landmarkName: 'Benteng Lada',
    sign: 'LADA', density: 0.95,
  },
];

// Enam misi antar barang: ambil di pulau `from`, antar ke pulau `to`.
export const MISSIONS = [
  {
    cargo: 'Peti Pala Emas', from: 'pala', to: 'rempah',
    giver: 'Bu Sari', receiver: 'Kapten Raka', coins: 120, stars: 1,
    blurb: 'Pala terbaik untuk dapur pelabuhan.',
  },
  {
    cargo: 'Karung Cengkeh', from: 'cengkeh', to: 'pasar',
    giver: 'Pak Darto', receiver: 'Nyonya Liem', coins: 160, stars: 1,
    blurb: 'Pedagang Pasar Apung menunggu sejak pagi.',
  },
  {
    cargo: 'Bara Vulkanik', from: 'api', to: 'karang',
    giver: 'Mbah Bara', receiver: 'Pak Nelayan Jo', coins: 200, stars: 2,
    blurb: 'Bara panas untuk tungku pengasapan ikan.',
  },
  {
    cargo: 'Lada Hitam Premium', from: 'lada', to: 'api',
    giver: 'Sinta Lada', receiver: 'Mbah Bara', coins: 220, stars: 2,
    blurb: 'Lada paling pedas di seluruh kepulauan.',
  },
  {
    cargo: 'Ikan Asin Karang', from: 'karang', to: 'cengkeh',
    giver: 'Pak Nelayan Jo', receiver: 'Pak Darto', coins: 240, stars: 2,
    blurb: 'Bekal untuk para pemetik cengkeh di bukit.',
  },
  {
    cargo: 'Mahkota Rempah', from: 'rempah', to: 'pasar',
    giver: 'Kapten Raka', receiver: 'Nyonya Liem', coins: 400, stars: 3,
    blurb: 'Pengantaran terakhir: mahkota untuk festival!',
  },
];

// Nama papan toko yang dipasang di bangunan kota.
export const SHOP_SIGNS = [
  'REMPAH', 'KOPI', 'TEH', 'GULA', 'BERAS', 'IKAN', 'ROTI', 'KAIN',
  'EMAS', 'PERAHU', 'LAYAR', 'PETA', 'OBAT', 'BUKU', 'SATE', 'SOTO',
  'JAMU', 'GARAM', 'MADU', 'SUTRA', 'KAYU', 'TAMBANG', 'PASAR', 'WARUNG',
];

// ---------- utilitas kecil ----------
export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function dist(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.hypot(dx, dy);
}

export function angleLerp(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

// RNG deterministik (mulberry32) agar dunia & screenshot selalu sama.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function rng() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

export function islandById(id) {
  return ISLANDS.find((i) => i.id === id) || ISLANDS[0];
}
