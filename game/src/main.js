// Kota Rempah — titik masuk game: keadaan, putaran utama, gerak,
// naik-turun perahu, misi antar barang, dan render tiap frame.

import {
  ISLANDS, MISSIONS, WORLD_W, WORLD_H, VIEW_W, VIEW_H,
  WALK_SPEED, SAIL_SPEED, TALK_RADIUS, DOCK_RADIUS,
  clamp, lerp, dist, islandById,
} from './config.js';
import { buildWorld, updateWorld, dockPoint, walkable, sailable } from './world.js';
import { drawWorld } from './render.js';
import {
  drawHud, drawBigMap, drawTitle, drawWin,
  MINIMAP, START_BUTTON, AGAIN_BUTTON, inRect,
} from './hud.js';
import { createInput } from './input.js';
import { sfx } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shotName = params.get('shot');

// Posisi NPC misi: di plaza tiap pulau, sedikit bergeser dari landmark.
function missionNpcPos(island) {
  return { x: island.x + 196, y: island.y + 168 };
}

// Perahu parkir di ujung dermaga pulau tertentu.
function parkBoat(island) {
  const d = dockPoint(island);
  return {
    x: d.x + Math.cos(island.dockAngle) * 86,
    y: d.y + Math.sin(island.dockAngle) * 86,
    angle: island.dockAngle + Math.PI / 2,
    hull: '#8a5a2b',
    sail: '#ffe9a8',
    phase: 0.7,
  };
}

function freshGame() {
  const home = islandById('rempah');
  const game = {
    world: buildWorld(seed),
    mode: 'title', // title | play | win
    mapOpen: false,
    time: 0,
    elapsed: 0,
    frozen: false,
    cam: { x: home.x + 170, y: home.y + 30 },
    player: {
      x: home.x - 150, y: home.y + 190,
      dir: 1, phase: 0, moving: false,
      sailing: false, carrying: false,
      cloth: '#0e9594', skin: '#e0a878', hat: 'straw',
    },
    boat: parkBoat(home),
    missionIndex: 0,
    carrying: false,
    coins: 0,
    stars: 0,
    clickTarget: null,
    clickMark: null,
    particles: [],
    toast: '',
    toastT: 0,
    prompt: '',
    stepT: 0,
    interactCooldown: 0,
  };
  refreshMission(game);
  return game;
}

// Menghitung ulang turunan misi: NPC, tujuan rute, pulau asal/tujuan.
function refreshMission(game) {
  const m = MISSIONS[game.missionIndex] || null;
  game.mission = m;
  if (!m) {
    game.missionNpc = null;
    game.routeTarget = null;
    game.fromIsland = null;
    game.destIsland = null;
    return;
  }
  game.fromIsland = islandById(m.from);
  game.destIsland = islandById(m.to);
  const island = game.carrying ? game.destIsland : game.fromIsland;
  const pos = missionNpcPos(island);
  game.routeTarget = pos;
  game.missionNpc = {
    x: pos.x, y: pos.y,
    name: game.carrying ? m.receiver : m.giver,
    symbol: game.carrying ? '?' : '!',
    color: game.carrying ? '#2ea86b' : '#ffb703',
    carry: !game.carrying,
    dir: -1, phase: 1.3,
    cloth: game.carrying ? '#2ea86b' : '#e2483d',
    skin: '#c98a5a', hat: 'band',
  };
}

let game = freshGame();
if (shotName) {
  applyShot(game, shotName, { refreshMission, parkBoat, missionNpcPos });
  game.frozen = true;
}
updateWorld(game.world, 0, game.time);

// ---------- aksi pemain ----------
function startGame() {
  if (game.mode !== 'title') return;
  game.mode = 'play';
  sfx.unlock();
  sfx.sail();
  showToast('Ambil Peti Pala Emas di Kebun Pala! Ikuti rute emas.');
}

function restartGame() {
  const keepFrozen = game.frozen;
  game = freshGame();
  game.frozen = keepFrozen;
  game.mode = 'play';
  updateWorld(game.world, 0, game.time);
  sfx.unlock();
  sfx.click();
  showToast('Petualangan baru dimulai. Selamat berlayar!');
}

function showToast(msg) {
  game.toast = msg;
  game.toastT = 3.4;
}

// Naik perahu dari dermaga / turun perahu di dermaga terdekat.
function toggleBoat() {
  if (game.mode !== 'play' || game.mapOpen) return;
  const p = game.player;
  if (!p.sailing) {
    if (dist(p.x, p.y, game.boat.x, game.boat.y) <= DOCK_RADIUS + 60) {
      p.sailing = true;
      p.x = game.boat.x;
      p.y = game.boat.y;
      game.clickTarget = null;
      game.clickMark = null;
      sfx.splash();
      sfx.sail();
      showToast('Berlayar! Ikuti rute emas dan kompas.');
    } else {
      sfx.deny();
      showToast('Perahumu berlabuh di dermaga. Datangi dulu ya.');
    }
    return;
  }
  // Cari dermaga terdekat untuk turun.
  let best = null;
  let bestD = Infinity;
  for (const isl of ISLANDS) {
    const d = dockPoint(isl);
    const dd = dist(p.x, p.y, d.x, d.y);
    if (dd < bestD) { bestD = dd; best = { isl, d }; }
  }
  if (best && bestD <= DOCK_RADIUS + 130) {
    p.sailing = false;
    p.x = best.d.x - Math.cos(best.isl.dockAngle) * 30;
    p.y = best.d.y - Math.sin(best.isl.dockAngle) * 30;
    game.boat.x = best.d.x + Math.cos(best.isl.dockAngle) * 96;
    game.boat.y = best.d.y + Math.sin(best.isl.dockAngle) * 96;
    game.boat.angle = best.isl.dockAngle + Math.PI / 2;
    game.clickTarget = null;
    game.clickMark = null;
    sfx.splash();
    showToast(`Tiba di ${best.isl.name}!`);
  } else {
    sfx.deny();
    showToast('Dekati dermaga pulau dulu untuk turun.');
  }
}

// Ambil / antar barang saat pemain cukup dekat dengan NPC misi.
function checkMissionContact() {
  if (!game.mission || !game.missionNpc || game.player.sailing) return;
  if (game.interactCooldown > 0) return;
  const npc = game.missionNpc;
  if (dist(game.player.x, game.player.y, npc.x, npc.y) > TALK_RADIUS) return;
  const m = game.mission;
  game.interactCooldown = 1.2;
  if (!game.carrying) {
    game.carrying = true;
    game.player.carrying = true;
    sfx.pickup();
    burst(npc.x, npc.y - 60, '#ffd166', 16, false);
    showToast(`${m.cargo} diambil! Antar ke ${m.receiver} di ${game.destIsland.name}.`);
    refreshMission(game);
  } else {
    game.carrying = false;
    game.player.carrying = false;
    game.coins += m.coins;
    game.stars += m.stars;
    sfx.deliver();
    sfx.coin();
    burst(npc.x, npc.y - 70, '#ffb703', 30, true);
    burst(game.player.x, game.player.y - 80, '#ffd166', 22, false);
    game.missionIndex += 1;
    if (game.missionIndex >= MISSIONS.length) {
      game.mode = 'win';
      sfx.win();
      refreshMission(game);
    } else {
      showToast(`Terkirim! +${m.coins} koin, +${m.stars} bintang. Misi berikutnya menanti!`);
      refreshMission(game);
    }
  }
}

// Ledakan partikel koin/bintang.
function burst(x, y, color, count, stars) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const sp = 90 + Math.random() * 240;
    game.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 190,
      life: 1,
      size: stars ? 13 + Math.random() * 12 : 7 + Math.random() * 7,
      color,
      star: stars && i % 2 === 0,
      rot: Math.random() * Math.PI,
    });
  }
}

// Petunjuk konteks di bawah layar.
function computePrompt() {
  if (game.mode !== 'play' || game.mapOpen) return '';
  const p = game.player;
  if (p.sailing) {
    for (const isl of ISLANDS) {
      const d = dockPoint(isl);
      if (dist(p.x, p.y, d.x, d.y) <= DOCK_RADIUS + 130) {
        return `Tekan E untuk turun di dermaga ${isl.name}`;
      }
    }
    return '';
  }
  if (dist(p.x, p.y, game.boat.x, game.boat.y) <= DOCK_RADIUS + 60) {
    return 'Tekan E untuk naik PERAHU KAMU ⛵';
  }
  if (game.missionNpc
    && dist(p.x, p.y, game.missionNpc.x, game.missionNpc.y) <= TALK_RADIUS + 70) {
    return game.carrying
      ? `Dekati ${game.mission.receiver} untuk menyerahkan ${game.mission.cargo}`
      : `Dekati ${game.mission.giver} untuk mengambil ${game.mission.cargo}`;
  }
  return '';
}

// ---------- masukan ----------
const input = createInput(canvas, {
  onInteract() {
    sfx.unlock();
    if (game.mode === 'title') startGame();
    else toggleBoat();
  },
  onToggleMap() {
    if (game.mode === 'play') {
      game.mapOpen = !game.mapOpen;
      sfx.click();
    }
  },
  onRestart() {
    if (game.mode === 'win' || game.mode === 'play') restartGame();
  },
  onConfirm() {
    sfx.unlock();
    if (game.mode === 'title') startGame();
    else if (game.mode === 'win') restartGame();
  },
  onEscape() {
    if (game.mapOpen) game.mapOpen = false;
  },
  onToggleMute() {
    const muted = sfx.toggleMute();
    showToast(muted ? 'Suara dimatikan (N untuk menyalakan)' : 'Suara dinyalakan');
  },
  onPointerDown(sx, sy) {
    sfx.unlock();
    if (game.mode === 'title') {
      if (inRect(sx, sy, START_BUTTON)) startGame();
      return;
    }
    if (game.mode === 'win') {
      if (inRect(sx, sy, AGAIN_BUTTON)) restartGame();
      return;
    }
    if (game.mapOpen) {
      game.mapOpen = false;
      sfx.click();
      return;
    }
    if (inRect(sx, sy, MINIMAP)) {
      game.mapOpen = true;
      sfx.click();
      return;
    }
    // Klik-untuk-bergerak: konversi layar ke koordinat dunia.
    const wx = game.cam.x + (sx - VIEW_W / 2);
    const wy = game.cam.y + (sy - VIEW_H / 2);
    game.clickTarget = { x: wx, y: wy };
    game.clickMark = { x: wx, y: wy };
    sfx.click();
  },
});

// ---------- pembaruan ----------
function movePlayer(dt) {
  const p = game.player;
  const axis = input.axis();
  let vx = 0;
  let vy = 0;
  if (axis.active) {
    vx = axis.x;
    vy = axis.y;
    game.clickTarget = null;
    game.clickMark = null;
  } else if (game.clickTarget) {
    const dx = game.clickTarget.x - p.x;
    const dy = game.clickTarget.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 16) {
      game.clickTarget = null;
      game.clickMark = null;
    } else {
      vx = dx / d;
      vy = dy / d;
    }
  }
  const speed = p.sailing ? SAIL_SPEED : WALK_SPEED;
  p.moving = vx !== 0 || vy !== 0;
  if (!p.moving) return;
  if (vx !== 0) p.dir = vx > 0 ? 1 : -1;
  p.phase += dt * (p.sailing ? 4 : 11);
  const nx = p.x + vx * speed * dt;
  const ny = p.y + vy * speed * dt;
  const canStand = p.sailing ? sailable : walkable;
  let moved = false;
  if (canStand(nx, p.y)) { p.x = nx; moved = true; }
  if (canStand(p.x, ny)) { p.y = ny; moved = true; }
  if (!moved && game.clickTarget) {
    // Tujuan klik tak terjangkau (mis. seberang air): berhenti dengan sopan.
    game.clickTarget = null;
    game.clickMark = null;
  }
  if (p.sailing) {
    game.boat.x = p.x;
    game.boat.y = p.y;
    const targetAngle = Math.atan2(vy, vx);
    let diff = (targetAngle - game.boat.angle) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    game.boat.angle += diff * Math.min(1, dt * 5);
  } else {
    game.stepT -= dt;
    if (game.stepT <= 0) {
      game.stepT = 0.34;
      sfx.step();
    }
  }
}

function update(dt) {
  game.time += dt;
  if (game.toastT > 0) game.toastT -= dt;
  if (game.interactCooldown > 0) game.interactCooldown -= dt;
  updateWorld(game.world, dt, game.time);
  if (game.mode === 'play' && !game.mapOpen) {
    game.elapsed += dt;
    movePlayer(dt);
    checkMissionContact();
  }
  // Partikel selalu bergerak.
  for (const pt of game.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 420 * dt;
    pt.life -= dt * 0.85;
    pt.rot += dt * 4;
  }
  game.particles = game.particles.filter((pt) => pt.life > 0);
  game.prompt = computePrompt();
  // Kamera mengikuti pemain dengan lembut, dibatasi tepi dunia.
  const tx = clamp(game.player.x, VIEW_W / 2 - 240, WORLD_W - VIEW_W / 2 + 240);
  const ty = clamp(game.player.y, VIEW_H / 2 - 200, WORLD_H - VIEW_H / 2 + 200);
  const k = Math.min(1, dt * 4.2);
  game.cam.x = lerp(game.cam.x, tx, k);
  game.cam.y = lerp(game.cam.y, ty, k);
}

// ---------- render ----------
function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawWorld(ctx, game);
  if (game.mode === 'title') {
    drawTitle(ctx, game);
    drawHud(ctx, game);
  } else if (game.mapOpen) {
    drawBigMap(ctx, game);
  } else {
    drawHud(ctx, game);
    if (game.mode === 'win') drawWin(ctx, game);
  }
}

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts;
  if (game.frozen) {
    // Adegan screenshot: render sekali dengan waktu beku agar hasil
    // selalu identik dan halaman menjadi diam untuk ditangkap.
    game.prompt = computePrompt();
    render();
    return;
  }
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
