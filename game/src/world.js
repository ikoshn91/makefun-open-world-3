// KOTA REMPAH — pembuatan dunia prosedural deterministik + logika permainan.
// State tunggal `S` dibaca render/hud; hanya modul ini yang mengubahnya
// (shots.js mengatur adegan awal untuk screenshot).

import {
  ISLANDS, MISSIONS, WORLD, SHOP_NAMES, NPC_TUNICS, SKIN_TONES, FRUIT_COLORS,
  makeRng, pick, range, clamp, dist, dockPoint, boatPark, islandById,
  PLAYER_SPEED, BOAT_SPEED, INTERACT_DIST, TAU,
} from './config.js';

export function createState(seed = 1) {
  const rng = makeRng(seed * 7919 + 13);
  const S = {
    seed, rng, time: 0, mode: 'title', // title | play | map | done
    frozen: false, coins: 0, stars: 0, toast: '', toastT: 0,
    missionIdx: 0, stage: 'pickup', // pickup -> deliver -> (misi berikut)
    missionStart: 0, lastReward: 0, lastStars: 0, showComplete: 0,
    cam: { x: 900, y: 920, zoom: 1.06 },
    clickTarget: null, shake: 0,
    player: { x: 880, y: 1010, vx: 0, vy: 0, dir: 1, walk: 0, moving: false, carrying: false },
    boat: { x: 0, y: 0, angle: 0.12, speed: 0, aboard: false, dockedAt: 'kota' },
    islands: [], traffic: [], birds: [], particles: [], waves: [],
    events: [], // antrean bunyi untuk audio.js: 'pickup' | 'deliver' | ...
  };
  const park = boatPark(ISLANDS[0]);
  S.boat.x = park.x; S.boat.y = park.y;
  for (const isl of ISLANDS) S.islands.push(buildIsland(isl, rng));
  buildTraffic(S, rng);
  for (let i = 0; i < 26; i++) {
    S.birds.push({
      x: rng() * WORLD.w, y: rng() * WORLD.h, vx: range(rng, 26, 55) * (rng() < 0.5 ? -1 : 1),
      vy: range(rng, -9, 9), flap: rng() * TAU, s: range(rng, 0.8, 1.5),
    });
  }
  for (let i = 0; i < 260; i++) {
    S.waves.push({ x: rng() * WORLD.w, y: rng() * WORLD.h, r: range(rng, 16, 44), ph: rng() * TAU });
  }
  return S;
}

// Satu pulau: bangunan besar mengelilingi plaza, kios pasar, pohon,
// properti (peti/tong/lampion), NPC berjalan, tekstur tanah.
function buildIsland(isl, rng) {
  const out = { ...isl, buildings: [], stalls: [], trees: [], props: [], npcs: [], speckles: [], lamps: [] };
  const dock = dockPoint(isl);
  out.dockPt = dock;
  // Plaza di tengah, sedikit bergeser ke arah dermaga.
  out.plaza = { x: isl.x + Math.cos(isl.dock) * isl.r * 0.16, y: isl.y + Math.sin(isl.dock) * isl.r * 0.16, r: isl.r * 0.34 };
  // Landmark di sisi berlawanan dermaga supaya terlihat saat mendekat.
  const la = isl.dock + Math.PI + range(rng, -0.5, 0.5);
  out.landmarkPt = { x: isl.x + Math.cos(la) * isl.r * 0.52, y: isl.y + Math.sin(la) * isl.r * 0.52 };

  const placed = [{ x: out.plaza.x, y: out.plaza.y, r: out.plaza.r * 0.72 },
                  { x: out.landmarkPt.x, y: out.landmarkPt.y, r: 120 }];
  const free = (x, y, r) => placed.every((p) => dist(x, y, p.x, p.y) > p.r + r * 0.72);

  // Bangunan: cincin rapat di sekitar plaza, ukuran besar agar frame padat.
  for (let i = 0; i < isl.houses; i++) {
    for (let tries = 0; tries < 40; tries++) {
      const a = (i / isl.houses) * TAU + range(rng, -0.22, 0.22);
      const rad = isl.r * range(rng, 0.42, 0.74);
      const x = isl.x + Math.cos(a) * rad, y = isl.y + Math.sin(a) * rad * 0.92;
      const w = range(rng, 168, 238), h = range(rng, 138, 188);
      if (!free(x, y, w * 0.62)) continue;
      placed.push({ x, y, r: w * 0.58 });
      out.buildings.push({
        x, y, w, h, roof: pick(rng, isl.roofs), wall: pick(rng, isl.walls),
        sign: pick(rng, SHOP_NAMES), seed: rng() * 100, awning: rng() < 0.75,
        floors: rng() < 0.45 ? 2 : 1,
      });
      break;
    }
  }
  // Kios pasar: dua baris melengkung menghadap plaza.
  for (let i = 0; i < isl.stalls; i++) {
    const a = (i / isl.stalls) * TAU + range(rng, -0.16, 0.16) + 0.35;
    const rad = out.plaza.r * range(rng, 0.82, 1.02);
    const x = out.plaza.x + Math.cos(a) * rad, y = out.plaza.y + Math.sin(a) * rad * 0.9;
    out.stalls.push({
      x, y, w: range(rng, 118, 152), canopy: pick(rng, isl.roofs),
      canopy2: pick(rng, ['#ffffff', '#fff3d6', '#ffe5ec']),
      fruit: [pick(rng, FRUIT_COLORS), pick(rng, FRUIT_COLORS), pick(rng, FRUIT_COLORS)],
      seed: rng() * 100,
    });
  }
  // Pohon besar tersebar, lebih rapat di tepi pulau.
  for (let i = 0; i < isl.trees; i++) {
    for (let tries = 0; tries < 24; tries++) {
      const a = rng() * TAU, rad = isl.r * Math.sqrt(range(rng, 0.16, 0.86));
      const x = isl.x + Math.cos(a) * rad, y = isl.y + Math.sin(a) * rad * 0.94;
      if (!free(x, y, 34)) continue;
      placed.push({ x, y, r: 30 });
      out.trees.push({ x, y, s: range(rng, 0.85, 1.5), seed: rng() * 100, hue: rng() });
      break;
    }
  }
  // Properti kecil: peti, tong, karung, gerobak — mengisi celah frame.
  for (let i = 0; i < 46; i++) {
    const a = rng() * TAU, rad = isl.r * Math.sqrt(rng()) * 0.88;
    out.props.push({
      x: isl.x + Math.cos(a) * rad, y: isl.y + Math.sin(a) * rad * 0.94,
      kind: pick(rng, ['crate', 'barrel', 'sack', 'crate', 'barrel', 'pot']),
      s: range(rng, 0.8, 1.35), seed: rng() * 100,
      color: pick(rng, FRUIT_COLORS),
    });
  }
  // Tiang lampion + bendera segitiga di sekeliling plaza dan jalan dermaga.
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    out.lamps.push({ x: out.plaza.x + Math.cos(a) * out.plaza.r * 1.12, y: out.plaza.y + Math.sin(a) * out.plaza.r * 1.0 });
  }
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    out.lamps.push({ x: out.plaza.x + (dock.x - out.plaza.x) * t + 46, y: out.plaza.y + (dock.y - out.plaza.y) * t });
    out.lamps.push({ x: out.plaza.x + (dock.x - out.plaza.x) * t - 46, y: out.plaza.y + (dock.y - out.plaza.y) * t });
  }
  // NPC: berjalan antar titik di pulau, sebagian membawa peti di kepala.
  for (let i = 0; i < isl.npcs; i++) {
    const a = rng() * TAU, rad = isl.r * Math.sqrt(rng()) * 0.7;
    out.npcs.push({
      x: isl.x + Math.cos(a) * rad, y: isl.y + Math.sin(a) * rad * 0.92,
      tx: 0, ty: 0, wait: rng() * 2, walk: rng() * TAU, dir: rng() < 0.5 ? -1 : 1,
      tunic: pick(rng, NPC_TUNICS), skin: pick(rng, SKIN_TONES),
      hat: pick(rng, ['cap', 'cone', 'scarf', 'none']), carry: rng() < 0.4,
      speed: range(rng, 52, 92), home: isl.id,
    });
    const n = out.npcs[out.npcs.length - 1];
    n.tx = n.x; n.ty = n.y;
  }
  // Bintik tekstur tanah/rumput.
  for (let i = 0; i < 170; i++) {
    const a = rng() * TAU, rad = isl.r * Math.sqrt(rng()) * 0.96;
    out.speckles.push({
      x: isl.x + Math.cos(a) * rad, y: isl.y + Math.sin(a) * rad * 0.96,
      r: range(rng, 3, 9), light: rng() < 0.5,
    });
  }
  return out;
}

// Perahu lalu lintas: berlayar bolak-balik antar dermaga pulau tetangga.
function buildTraffic(S, rng) {
  const routes = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [0, 5], [1, 4]];
  for (const [a, b] of routes) {
    const pa = boatPark(ISLANDS[a]), pb = boatPark(ISLANDS[b]);
    S.traffic.push({
      ax: pa.x, ay: pa.y, bx: pb.x, by: pb.y, t: rng(), dir: rng() < 0.5 ? 1 : -1,
      speed: range(rng, 0.014, 0.026), sail: pick(rng, ['#ffffff', '#ffe5ec', '#caf0f8', '#fff3b0', '#d8f3dc']),
      hull: pick(rng, ['#9c6644', '#4361ee', '#e63946', '#2a9d8f']), x: pa.x, y: pa.y, angle: 0,
    });
  }
}

export const currentMission = (S) => MISSIONS[Math.min(S.missionIdx, MISSIONS.length - 1)];

// Titik tujuan saat ini: penanda ! di plaza asal / penanda ? di plaza tujuan.
export function missionTarget(S) {
  const m = currentMission(S);
  const isl = S.islands.find((i) => i.id === (S.stage === 'pickup' ? m.from : m.to));
  return { x: isl.plaza.x, y: isl.plaza.y - 30, island: isl, mission: m };
}

function onLand(S, x, y) {
  for (const isl of S.islands) {
    if (dist(x, y, isl.x, isl.y) < isl.r * 0.97) return isl;
    // Dermaga kayu menjorok ke air: boleh diinjak.
    const d = isl.dockPt;
    const ex = isl.x + Math.cos(isl.dock) * (isl.r + 78);
    const ey = isl.y + Math.sin(isl.dock) * (isl.r + 78);
    if (distToSegment(x, y, d.x, d.y, ex, ey) < 44) return isl;
  }
  return null;
}
function inWater(S, x, y) {
  if (x < 60 || y < 60 || x > WORLD.w - 60 || y > WORLD.h - 60) return false;
  for (const isl of S.islands) if (dist(x, y, isl.x, isl.y) < isl.r * 0.94) return false;
  return true;
}
function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return dist(px, py, ax + dx * t, ay + dy * t);
}
function blockedByBuilding(S, x, y) {
  for (const isl of S.islands) {
    if (dist(x, y, isl.x, isl.y) > isl.r + 80) continue;
    for (const b of isl.buildings) {
      if (Math.abs(x - b.x) < b.w * 0.46 && y > b.y - b.h * 0.34 && y < b.y + 26) return true;
    }
  }
  return false;
}

// Pulau terdekat yang dermaganya dalam jangkauan tombol E.
export function nearDock(S) {
  const p = S.boat.aboard ? S.boat : S.player;
  let best = null, bestD = 1e9;
  for (const isl of S.islands) {
    const d = dist(p.x, p.y, isl.dockPt.x, isl.dockPt.y);
    if (d < bestD) { bestD = d; best = isl; }
  }
  return bestD < (S.boat.aboard ? 240 : INTERACT_DIST + 40) ? best : null;
}

export function toast(S, text) { S.toast = text; S.toastT = 3.4; }

export function startGame(S) {
  if (S.mode !== 'title') return;
  S.mode = 'play';
  S.missionStart = S.time;
  toast(S, 'Ambil muatan di pasar — ikuti penanda !');
  S.events.push('start');
}

// Tombol E: naik perahu di dermaga / turun ke dermaga terdekat.
export function interact(S) {
  if (S.mode !== 'play') return;
  const isl = nearDock(S);
  if (!isl) { toast(S, 'Dekati dermaga kayu untuk naik/turun perahu'); return; }
  if (!S.boat.aboard) {
    if (dist(S.player.x, S.player.y, S.boat.x, S.boat.y) > 320) {
      toast(S, 'Perahumu berlabuh di dermaga pulau lain');
      S.events.push('deny');
      return;
    }
    S.boat.aboard = true;
    S.clickTarget = null;
    toast(S, 'Berlayar! Ikuti rute emas dan kompas');
    S.events.push('splash');
  } else {
    S.boat.aboard = false;
    S.boat.dockedAt = isl.id;
    const park = boatPark(isl);
    S.boat.x = park.x; S.boat.y = park.y;
    S.player.x = isl.dockPt.x - Math.cos(isl.dock) * 30;
    S.player.y = isl.dockPt.y - Math.sin(isl.dock) * 30;
    S.clickTarget = null;
    toast(S, `Tiba di ${isl.short}`);
    S.events.push('splash');
  }
}

function burst(S, x, y, colors, n = 42) {
  for (let i = 0; i < n; i++) {
    const a = S.rng() * TAU, sp = 90 + S.rng() * 260;
    S.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 130,
      life: 0, max: 0.8 + S.rng() * 0.7, r: 4 + S.rng() * 6,
      color: colors[i % colors.length],
    });
  }
}

// Ambil / antar muatan otomatis saat pemain jalan kaki menyentuh penanda.
function checkMission(S) {
  if (S.boat.aboard || S.missionIdx >= MISSIONS.length) return;
  const t = missionTarget(S);
  if (dist(S.player.x, S.player.y, t.x, t.y) > 96) return;
  const m = t.mission;
  if (S.stage === 'pickup') {
    S.stage = 'deliver';
    S.player.carrying = true;
    toast(S, `${m.cargo} diambil! Antar ke ${islandById(m.to).short}`);
    S.events.push('pickup');
    burst(S, t.x, t.y, ['#ffd60a', '#ff924c', '#ffffff'], 30);
  } else {
    const elapsed = S.time - S.missionStart;
    S.lastStars = elapsed < 150 ? 3 : elapsed < 280 ? 2 : 1;
    S.lastReward = m.reward;
    S.coins += m.reward;
    S.stars += S.lastStars;
    S.player.carrying = false;
    S.showComplete = 3.6;
    S.events.push('deliver');
    burst(S, S.player.x, S.player.y - 40, ['#ffd60a', '#06d6a0', '#ef476f', '#4cc9f0'], 64);
    S.missionIdx++;
    S.stage = 'pickup';
    S.missionStart = S.time;
    if (S.missionIdx >= MISSIONS.length) {
      S.mode = 'done';
      S.events.push('fanfare');
    }
  }
}

export function update(S, dt, input) {
  if (S.frozen) return;
  S.time += dt;
  if (S.toastT > 0) S.toastT -= dt;
  if (S.showComplete > 0) S.showComplete -= dt;
  if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 2);

  // NPC + lalu lintas + burung selalu hidup, juga di layar judul.
  for (const isl of S.islands) for (const n of isl.npcs) updateNpc(S, isl, n, dt);
  for (const b of S.traffic) {
    b.t += b.dir * b.speed * dt;
    if (b.t > 1) { b.t = 1; b.dir = -1; }
    if (b.t < 0) { b.t = 0; b.dir = 1; }
    const bow = Math.sin(b.t * Math.PI) * 130; // lengkung rute
    const mx = (b.ax + b.bx) / 2, my = (b.ay + b.by) / 2;
    const nx = -(b.by - b.ay), ny = b.bx - b.ax;
    const nl = Math.hypot(nx, ny) || 1;
    const cx = mx + (nx / nl) * bow, cy = my + (ny / nl) * bow;
    const px = b.x, py = b.y;
    b.x = (1 - b.t) * (1 - b.t) * b.ax + 2 * (1 - b.t) * b.t * cx + b.t * b.t * b.bx;
    b.y = (1 - b.t) * (1 - b.t) * b.ay + 2 * (1 - b.t) * b.t * cy + b.t * b.t * b.by;
    if (Math.abs(b.x - px) + Math.abs(b.y - py) > 0.01) b.angle = Math.atan2(b.y - py, b.x - px);
  }
  for (const bird of S.birds) {
    bird.x += bird.vx * dt; bird.y += bird.vy * dt + Math.sin(S.time * 2 + bird.flap) * 14 * dt;
    if (bird.x < -60) bird.x = WORLD.w + 60;
    if (bird.x > WORLD.w + 60) bird.x = -60;
    if (bird.y < 40) bird.vy = Math.abs(bird.vy);
    if (bird.y > WORLD.h - 40) bird.vy = -Math.abs(bird.vy);
  }
  for (const p of S.particles) {
    p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt;
  }
  S.particles = S.particles.filter((p) => p.life < p.max);

  if (S.mode !== 'play') { followCam(S, dt); return; }

  // Arah gerak: keyboard menang atas klik-tujuan.
  let mx = input.x, my = input.y;
  const actor = S.boat.aboard ? S.boat : S.player;
  if (mx === 0 && my === 0 && S.clickTarget) {
    const d = dist(actor.x, actor.y, S.clickTarget.x, S.clickTarget.y);
    if (d < 26) S.clickTarget = null;
    else { mx = (S.clickTarget.x - actor.x) / d; my = (S.clickTarget.y - actor.y) / d; }
  }
  const len = Math.hypot(mx, my);
  if (len > 0) { mx /= len; my /= len; }

  if (S.boat.aboard) {
    const targetAngle = len > 0 ? Math.atan2(my, mx) : S.boat.angle;
    let diff = targetAngle - S.boat.angle;
    while (diff > Math.PI) diff -= TAU;
    while (diff < -Math.PI) diff += TAU;
    S.boat.angle += clamp(diff, -2.4 * dt, 2.4 * dt);
    S.boat.speed += ((len > 0 ? BOAT_SPEED : 0) - S.boat.speed) * Math.min(1, dt * 2.2);
    const nx = S.boat.x + Math.cos(S.boat.angle) * S.boat.speed * dt;
    const ny = S.boat.y + Math.sin(S.boat.angle) * S.boat.speed * dt;
    if (inWater(S, nx, ny)) { S.boat.x = nx; S.boat.y = ny; }
    else if (inWater(S, nx, S.boat.y)) S.boat.x = nx;
    else if (inWater(S, S.boat.x, ny)) S.boat.y = ny;
    else S.boat.speed *= 0.4;
    S.player.x = S.boat.x; S.player.y = S.boat.y;
    S.player.moving = false;
    if (S.boat.speed > 60 && S.rng() < 0.5) {
      S.particles.push({
        x: S.boat.x - Math.cos(S.boat.angle) * 120, y: S.boat.y - Math.sin(S.boat.angle) * 120,
        vx: -Math.cos(S.boat.angle) * 40, vy: -Math.sin(S.boat.angle) * 40,
        life: 0, max: 0.9, r: 5 + S.rng() * 7, color: 'rgba(255,255,255,0.85)',
      });
    }
  } else {
    const p = S.player;
    p.moving = len > 0;
    if (p.moving) {
      p.walk += dt * 11;
      if (Math.abs(mx) > 0.1) p.dir = mx > 0 ? 1 : -1;
      const nx = p.x + mx * PLAYER_SPEED * dt;
      const ny = p.y + my * PLAYER_SPEED * dt;
      if (onLand(S, nx, p.y) && !blockedByBuilding(S, nx, p.y)) p.x = nx;
      if (onLand(S, p.x, ny) && !blockedByBuilding(S, p.x, ny)) p.y = ny;
    }
    checkMission(S);
  }
  followCam(S, dt);
}

function updateNpc(S, isl, n, dt) {
  if (n.wait > 0) { n.wait -= dt; return; }
  const d = dist(n.x, n.y, n.tx, n.ty);
  if (d < 14) {
    n.wait = 0.6 + S.rng() * 2.4;
    const a = S.rng() * TAU, rad = isl.r * Math.sqrt(S.rng()) * 0.72;
    n.tx = isl.x + Math.cos(a) * rad;
    n.ty = isl.y + Math.sin(a) * rad * 0.92;
    return;
  }
  n.walk += dt * 9;
  n.dir = n.tx >= n.x ? 1 : -1;
  n.x += ((n.tx - n.x) / d) * n.speed * dt;
  n.y += ((n.ty - n.y) / d) * n.speed * dt;
}

function followCam(S, dt) {
  if (S.camFixed) return;
  const focus = S.mode === 'title'
    ? { x: 940, y: 920 }
    : S.boat.aboard ? S.boat : S.player;
  const k = Math.min(1, dt * 4.5);
  S.cam.x += (focus.x - S.cam.x) * k;
  S.cam.y += (focus.y - S.cam.y) * k;
  S.cam.zoom += ((S.boat.aboard ? 0.92 : 1.06) - S.cam.zoom) * Math.min(1, dt * 2);
}
