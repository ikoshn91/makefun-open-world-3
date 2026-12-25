// Kota Rempah — pembangkit dunia: bangunan, kios, pohon, properti,
// NPC, perahu lalu lintas, burung, dermaga, dan landmark tiap pulau.
// Semua deterministik dari seed supaya screenshot selalu padat dan sama.

import {
  ISLANDS, WORLD_W, WORLD_H, ROOF_COLORS, WALL_COLORS, AWNING_COLORS,
  CLOTH_COLORS, SKIN_COLORS, SHOP_SIGNS, makeRng, pick, clamp,
} from './config.js';

// Titik dermaga: ujung papan kayu yang menjorok ke laut.
export function dockPoint(island) {
  const dx = Math.cos(island.dockAngle);
  const dy = Math.sin(island.dockAngle);
  return {
    x: island.x + dx * (island.rx * 0.92 + 130),
    y: island.y + dy * (island.ry * 0.92 + 130),
    angle: island.dockAngle,
  };
}

// Apakah titik berada di daratan pulau mana pun (elips, margin 0..1).
export function islandAt(x, y, margin = 1) {
  for (const isl of ISLANDS) {
    const nx = (x - isl.x) / (isl.rx * margin);
    const ny = (y - isl.y) / (isl.ry * margin);
    if (nx * nx + ny * ny <= 1) return isl;
  }
  return null;
}

// Apakah titik berada di atas papan dermaga pulau mana pun.
export function onDock(x, y) {
  for (const isl of ISLANDS) {
    const d = dockPoint(isl);
    const sx = isl.x + Math.cos(isl.dockAngle) * isl.rx * 0.55;
    const sy = isl.y + Math.sin(isl.dockAngle) * isl.ry * 0.55;
    // jarak titik ke segmen dermaga
    const vx = d.x - sx;
    const vy = d.y - sy;
    const len2 = vx * vx + vy * vy;
    let t = ((x - sx) * vx + (y - sy) * vy) / len2;
    t = clamp(t, 0, 1);
    const px = sx + vx * t;
    const py = sy + vy * t;
    if (Math.hypot(x - px, y - py) < 58) return isl;
  }
  return null;
}

export function walkable(x, y) {
  if (x < 30 || y < 30 || x > WORLD_W - 30 || y > WORLD_H - 30) return false;
  return islandAt(x, y, 0.99) !== null || onDock(x, y) !== null;
}

export function sailable(x, y) {
  if (x < 60 || y < 60 || x > WORLD_W - 60 || y > WORLD_H - 60) return false;
  // Perahu boleh mendekat sampai perairan dangkal di tepi pulau.
  return islandAt(x, y, 0.9) === null;
}

// Titik acak di dalam pulau dengan batas elips tertentu.
function pointInIsland(rng, isl, maxR) {
  const a = rng() * Math.PI * 2;
  const r = Math.sqrt(rng()) * maxR;
  return {
    x: isl.x + Math.cos(a) * isl.rx * r,
    y: isl.y + Math.sin(a) * isl.ry * r,
    r,
  };
}

function tooClose(list, x, y, gap) {
  for (const o of list) {
    const dx = o.x - x;
    const dy = o.y - y;
    if (dx * dx + dy * dy < gap * gap) return true;
  }
  return false;
}

// Bangunan kota besar: atap jenuh, papan nama, awning, jendela menyala.
function genBuildings(rng, isl) {
  const out = [];
  const want = Math.round(26 * isl.density);
  let guard = 0;
  while (out.length < want && guard < 900) {
    guard += 1;
    const p = pointInIsland(rng, isl, 0.8);
    if (p.r < 0.16) continue; // sisakan plaza tengah untuk landmark/pasar
    if (tooClose(out, p.x, p.y, 150)) continue;
    const w = 104 + rng() * 74;
    const h = 86 + rng() * 64;
    out.push({
      kind: 'building',
      x: p.x, y: p.y, w, h,
      roof: pick(rng, ROOF_COLORS),
      wall: pick(rng, WALL_COLORS),
      awning: pick(rng, AWNING_COLORS),
      sign: rng() < 0.72 ? pick(rng, SHOP_SIGNS) : '',
      floors: rng() < 0.45 ? 2 : 1,
      chimney: rng() < 0.4,
      seed: rng() * 1000,
    });
  }
  return out;
}

// Kios pasar: tenda bergaris, lampion, peti dagangan di depan.
function genStalls(rng, isl) {
  const out = [];
  const want = Math.round(20 * isl.density);
  let guard = 0;
  while (out.length < want && guard < 700) {
    guard += 1;
    const p = pointInIsland(rng, isl, 0.72);
    if (tooClose(out, p.x, p.y, 118)) continue;
    out.push({
      kind: 'stall',
      x: p.x, y: p.y,
      w: 86 + rng() * 40,
      stripe: pick(rng, AWNING_COLORS),
      goods: pick(rng, ['#f2762e', '#e2483d', '#f5b921', '#2ea86b', '#d94f8e']),
      seed: rng() * 1000,
    });
  }
  return out;
}

// Pohon besar berkanopi lebar + pohon palem di tepi pantai.
function genTrees(rng, isl) {
  const out = [];
  const want = Math.round(46 * isl.density);
  for (let i = 0; i < want; i += 1) {
    const p = pointInIsland(rng, isl, 0.94);
    const palm = p.r > 0.78 && rng() < 0.75;
    out.push({
      kind: palm ? 'palm' : 'tree',
      x: p.x, y: p.y,
      s: 0.85 + rng() * 0.75,
      hue: pick(rng, ['#2e9e57', '#37b24d', '#2f9e44', '#40c057', '#27965a']),
      seed: rng() * 1000,
    });
  }
  return out;
}

// Properti kecil pengisi kota: peti, tong, lampion tiang, bendera, sumur.
function genProps(rng, isl) {
  const out = [];
  const kinds = ['crate', 'barrel', 'lamp', 'flag', 'crate', 'barrel', 'sack', 'lamp'];
  const want = Math.round(64 * isl.density);
  for (let i = 0; i < want; i += 1) {
    const p = pointInIsland(rng, isl, 0.88);
    out.push({
      kind: pick(rng, kinds),
      x: p.x, y: p.y,
      color: pick(rng, AWNING_COLORS),
      seed: rng() * 1000,
    });
  }
  // Peti & tong ekstra berjejer di sekitar dermaga.
  const d = dockPoint(isl);
  for (let i = 0; i < 16; i += 1) {
    const back = rng() * 260;
    const side = (rng() - 0.5) * 190;
    const ca = Math.cos(isl.dockAngle);
    const sa = Math.sin(isl.dockAngle);
    out.push({
      kind: rng() < 0.55 ? 'crate' : 'barrel',
      x: d.x - ca * back - sa * side,
      y: d.y - sa * back + ca * side,
      color: pick(rng, AWNING_COLORS),
      seed: rng() * 1000,
    });
  }
  return out;
}

// Batu karang dan gugusan koral di perairan dangkal sekeliling pulau.
function genRocks(rng, isl) {
  const out = [];
  for (let i = 0; i < 14; i += 1) {
    const a = rng() * Math.PI * 2;
    const rr = 1.08 + rng() * 0.35;
    out.push({
      kind: 'rock',
      x: isl.x + Math.cos(a) * isl.rx * rr,
      y: isl.y + Math.sin(a) * isl.ry * rr,
      s: 0.6 + rng() * 1.1,
      seed: rng() * 1000,
    });
  }
  return out;
}

// NPC pejalan kaki; sebagian membawa peti di atas kepala.
function genNpcs(rng, isl, count) {
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const p = pointInIsland(rng, isl, 0.62);
    out.push({
      island: isl.id,
      x: p.x, y: p.y,
      tx: p.x, ty: p.y,
      wait: rng() * 2,
      phase: rng() * Math.PI * 2,
      cloth: pick(rng, CLOTH_COLORS),
      skin: pick(rng, SKIN_COLORS),
      hat: pick(rng, ['cap', 'straw', 'band', 'none']),
      carry: rng() < 0.42,
      dir: 1,
      speed: 0.8 + rng() * 0.5,
    });
  }
  return out;
}

// Perahu lalu lintas yang berlayar antar pulau.
function genTraffic(rng) {
  const out = [];
  const routes = [
    ['rempah', 'pala'], ['pala', 'api'], ['api', 'pasar'],
    ['pasar', 'karang'], ['karang', 'cengkeh'], ['cengkeh', 'lada'],
    ['lada', 'rempah'], ['rempah', 'cengkeh'], ['api', 'cengkeh'],
    ['pasar', 'api'],
  ];
  for (const [a, b] of routes) {
    const ia = ISLANDS.find((i) => i.id === a);
    const ib = ISLANDS.find((i) => i.id === b);
    const da = dockPoint(ia);
    const db = dockPoint(ib);
    out.push({
      ax: da.x + (rng() - 0.5) * 160, ay: da.y + (rng() - 0.5) * 160,
      bx: db.x + (rng() - 0.5) * 160, by: db.y + (rng() - 0.5) * 160,
      t: rng(), dir: rng() < 0.5 ? 1 : -1,
      sail: pick(rng, ['#ffffff', '#ffe9a8', '#ffd9d2', '#d6ecff', '#ffe3f0']),
      hull: pick(rng, ['#8a5a2b', '#a9713a', '#7c4a21', '#96613a']),
      phase: rng() * Math.PI * 2,
    });
  }
  return out;
}

// Kawanan burung yang berputar di atas pulau dan laut.
function genBirds(rng) {
  const out = [];
  for (let i = 0; i < 42; i += 1) {
    const isl = pick(rng, ISLANDS);
    out.push({
      cx: isl.x + (rng() - 0.5) * 900,
      cy: isl.y + (rng() - 0.5) * 700,
      radius: 120 + rng() * 340,
      speed: (0.12 + rng() * 0.22) * (rng() < 0.5 ? 1 : -1),
      phase: rng() * Math.PI * 2,
      s: 0.8 + rng() * 0.7,
    });
  }
  return out;
}

// Awan bayangan lembut yang melayang di atas dunia.
function genClouds(rng) {
  const out = [];
  for (let i = 0; i < 26; i += 1) {
    out.push({
      x: rng() * WORLD_W,
      y: rng() * WORLD_H,
      s: 0.7 + rng() * 1.5,
      speed: 6 + rng() * 10,
    });
  }
  return out;
}

// Membangun seluruh dunia dari satu seed.
export function buildWorld(seed) {
  const rng = makeRng(seed * 7919 + 17);
  const world = {
    buildings: [], stalls: [], trees: [], props: [], rocks: [],
    npcs: [], traffic: [], birds: [], clouds: [],
  };
  for (const isl of ISLANDS) {
    world.buildings.push(...genBuildings(rng, isl));
    world.stalls.push(...genStalls(rng, isl));
    world.trees.push(...genTrees(rng, isl));
    world.props.push(...genProps(rng, isl));
    world.rocks.push(...genRocks(rng, isl));
    world.npcs.push(...genNpcs(rng, isl, Math.round(13 * isl.density)));
  }
  world.traffic = genTraffic(rng);
  world.birds = genBirds(rng);
  world.clouds = genClouds(rng);
  // Urutkan objek darat menurut y agar tumpang-tindih terasa berdimensi.
  const byY = (a, b) => a.y - b.y;
  world.buildings.sort(byY);
  world.stalls.sort(byY);
  world.trees.sort(byY);
  world.props.sort(byY);
  return world;
}

// Memajukan NPC, perahu lalu lintas, burung, dan awan.
export function updateWorld(world, dt, time) {
  const rng = Math.random;
  for (const npc of world.npcs) {
    const isl = ISLANDS.find((i) => i.id === npc.island);
    const dx = npc.tx - npc.x;
    const dy = npc.ty - npc.y;
    const d = Math.hypot(dx, dy);
    if (d < 14) {
      npc.wait -= dt;
      if (npc.wait <= 0) {
        const a = rng() * Math.PI * 2;
        const r = Math.sqrt(rng()) * 0.68;
        npc.tx = isl.x + Math.cos(a) * isl.rx * r;
        npc.ty = isl.y + Math.sin(a) * isl.ry * r;
        npc.wait = 0.6 + rng() * 2.4;
      }
    } else {
      const sp = 62 * npc.speed;
      npc.x += (dx / d) * sp * dt;
      npc.y += (dy / d) * sp * dt;
      npc.dir = dx >= 0 ? 1 : -1;
      npc.phase += dt * 9;
    }
  }
  for (const boat of world.traffic) {
    const len = Math.hypot(boat.bx - boat.ax, boat.by - boat.ay) || 1;
    boat.t += (boat.dir * 95 * dt) / len;
    if (boat.t > 1) { boat.t = 1; boat.dir = -1; }
    if (boat.t < 0) { boat.t = 0; boat.dir = 1; }
    boat.x = boat.ax + (boat.bx - boat.ax) * boat.t;
    boat.y = boat.ay + (boat.by - boat.ay) * boat.t;
    boat.angle = Math.atan2(
      (boat.by - boat.ay) * boat.dir,
      (boat.bx - boat.ax) * boat.dir,
    );
    boat.bob = Math.sin(time * 1.7 + boat.phase) * 3;
  }
  for (const bird of world.birds) {
    const a = bird.phase + time * bird.speed;
    bird.x = bird.cx + Math.cos(a) * bird.radius;
    bird.y = bird.cy + Math.sin(a) * bird.radius * 0.62;
    bird.flap = Math.sin(time * 9 + bird.phase * 7);
    bird.dir = bird.speed >= 0 ? 1 : -1;
  }
  for (const cloud of world.clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x > WORLD_W + 320) cloud.x = -320;
  }
}
