// KOTA REMPAH — konfigurasi dunia: kepulauan, misi, palet warna.
// Semua angka dunia tinggal di sini; modul lain membaca, tidak mengubah.

export const TAU = Math.PI * 2;
export const WORLD = { w: 4400, h: 3100 };

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

// RNG deterministik (mulberry32): seed sama -> dunia sama persis,
// penting untuk screenshot ?shot=...&seed=1 yang bisa direproduksi.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length) % arr.length];
export const range = (rng, lo, hi) => lo + rng() * (hi - lo);

// Tujuh pulau bertema. dock = sudut dermaga (radian, 0 = timur).
// Setiap pulau punya landmark berlabel sendiri.
export const ISLANDS = [
  {
    id: 'kota', name: 'KOTA REMPAH', short: 'Kota Rempah', theme: 'port',
    x: 820, y: 920, r: 610, dock: 0.12,
    grass: ['#57c84b', '#3da53a'], sand: '#ffe3a1', plazaColor: '#e8b06a',
    roofs: ['#e63946', '#f4841f', '#2a9d8f', '#4361ee', '#e91e63', '#ffb703'],
    walls: ['#fff3d6', '#ffe0b2', '#d8f3dc', '#caf0f8', '#ffe5ec', '#fff8e1'],
    landmark: 'Mercusuar Rempah', houses: 11, stalls: 9, npcs: 18, trees: 30,
  },
  {
    id: 'cengkeh', name: 'PULAU CENGKEH', short: 'Cengkeh', theme: 'spice',
    x: 1960, y: 590, r: 460, dock: 2.5,
    grass: ['#6abe30', '#4c9a2a'], sand: '#ffe9b0', plazaColor: '#d9a05b',
    roofs: ['#9b2226', '#ee6c4d', '#606c38', '#bc6c25', '#7f4f24'],
    walls: ['#fefae0', '#faedcd', '#e9edc9', '#ffe8d6'],
    landmark: 'Kebun Cengkeh', houses: 7, stalls: 6, npcs: 11, trees: 38,
  },
  {
    id: 'sawah', name: 'SAWAH TERAS', short: 'Sawah Teras', theme: 'rice',
    x: 3060, y: 560, r: 480, dock: 1.9,
    grass: ['#8ee63f', '#5cb531'], sand: '#ffedb3', plazaColor: '#cfa15c',
    roofs: ['#d62828', '#f77f00', '#fcbf49', '#588157', '#3a86ff'],
    walls: ['#fff8e7', '#fef9c3', '#dcfce7', '#ffedd5'],
    landmark: 'Terasering Padi', houses: 7, stalls: 6, npcs: 12, trees: 26,
  },
  {
    id: 'api', name: 'GUNUNG API', short: 'Gunung Api', theme: 'volcano',
    x: 3640, y: 1460, r: 530, dock: 3.6,
    grass: ['#4caf50', '#2e7d46'], sand: '#ffd9a0', plazaColor: '#b08968',
    roofs: ['#c1121f', '#780000', '#e85d04', '#370617', '#9d0208'],
    walls: ['#ffe8d6', '#f1fa8c', '#ffd6a5', '#caffbf'],
    landmark: 'Kawah Berapi', houses: 8, stalls: 8, npcs: 14, trees: 24,
  },
  {
    id: 'laguna', name: 'LAGUNA KARANG', short: 'Laguna', theme: 'lagoon',
    x: 2920, y: 2340, r: 470, dock: -2.2,
    grass: ['#52d273', '#35a852'], sand: '#fff0c2', plazaColor: '#e6c07a',
    roofs: ['#00b4d8', '#ff6b9d', '#ffd60a', '#06d6a0', '#ef476f'],
    walls: ['#ffffff', '#e0fbfc', '#fff0f6', '#fefae0'],
    landmark: 'Laguna Biru', houses: 7, stalls: 7, npcs: 12, trees: 34,
  },
  {
    id: 'emas', name: 'TAMBANG EMAS', short: 'Tambang Emas', theme: 'mine',
    x: 1780, y: 2440, r: 470, dock: -0.7,
    grass: ['#a7c957', '#6a994e'], sand: '#f4d58d', plazaColor: '#bc8a5f',
    roofs: ['#6a4c93', '#1982c4', '#ff595e', '#ffca3a', '#8ac926'],
    walls: ['#fff3d6', '#e8e8e4', '#faedcd', '#d8f3dc'],
    landmark: 'Tambang Emas', houses: 7, stalls: 6, npcs: 11, trees: 28,
  },
  {
    id: 'pinus', name: 'HUTAN PINUS', short: 'Hutan Pinus', theme: 'pine',
    x: 660, y: 2380, r: 500, dock: -0.35,
    grass: ['#43aa8b', '#27785c'], sand: '#ffe3a1', plazaColor: '#a98467',
    roofs: ['#9c6644', '#7f5539', '#b08968', '#606c38', '#283618'],
    walls: ['#ede0d4', '#e6ccb2', '#fefae0', '#d6ccc2'],
    landmark: 'Pinus Raksasa', houses: 6, stalls: 5, npcs: 10, trees: 52,
  },
];

export const islandById = (id) => ISLANDS.find((i) => i.id === id);

// Titik dermaga di tepi pulau dan titik parkir perahu di air.
export function dockPoint(isl) {
  return { x: isl.x + Math.cos(isl.dock) * isl.r * 0.99, y: isl.y + Math.sin(isl.dock) * isl.r * 0.99 };
}
export function boatPark(isl) {
  return { x: isl.x + Math.cos(isl.dock) * (isl.r + 105), y: isl.y + Math.sin(isl.dock) * (isl.r + 105) };
}

// Enam misi antar barang, dirantai mengelilingi kepulauan.
export const MISSIONS = [
  { cargo: 'Karung Lada Hitam', from: 'kota', to: 'cengkeh', reward: 120, icon: '🌶' },
  { cargo: 'Peti Cengkeh Wangi', from: 'cengkeh', to: 'sawah', reward: 150, icon: '📦' },
  { cargo: 'Beras Pandan Wangi', from: 'sawah', to: 'api', reward: 180, icon: '🌾' },
  { cargo: 'Batu Belerang Kuning', from: 'api', to: 'laguna', reward: 210, icon: '🪨' },
  { cargo: 'Mutiara Laguna', from: 'laguna', to: 'emas', reward: 240, icon: '🦪' },
  { cargo: 'Nugget Emas Murni', from: 'emas', to: 'kota', reward: 320, icon: '🪙' },
];

export const SHOP_NAMES = [
  'TOKO REMPAH', 'PASAR PAGI', 'WARUNG KOPI', 'TOKO SUTRA', 'GUDANG LADA',
  'KEDAI TEH', 'TOKO EMAS', 'PASAR IKAN', 'TOKO ROTI', 'KEDAI MIE',
  'TOKO KAIN', 'GUDANG PALA', 'WARUNG SATE', 'TOKO BUKU', 'KEDAI ES',
  'TOKO PERAHU', 'PASAR BUAH', 'TOKO LENTERA', 'KEDAI JAMU', 'TOKO GARAM',
];

export const NPC_TUNICS = [
  '#e63946', '#4361ee', '#2a9d8f', '#f4841f', '#9b5de5', '#00bbf9',
  '#f15bb5', '#fee440', '#06d6a0', '#ef476f', '#118ab2', '#ff8fa3',
];
export const SKIN_TONES = ['#ffcf9f', '#f1b27a', '#c68642', '#8d5524', '#ffdbac'];
export const FRUIT_COLORS = ['#ff595e', '#ffca3a', '#8ac926', '#ff924c', '#6a4c93', '#1982c4', '#ff70a6'];

export const PLAYER_SPEED = 265;   // px/detik jalan kaki
export const BOAT_SPEED = 330;     // px/detik berlayar
export const INTERACT_DIST = 150;  // jarak tekan E / ambil muatan
