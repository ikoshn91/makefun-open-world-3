// KOTA REMPAH — HUD: panel misi besar, minimap + rute, kompas, layar judul,
// peta besar, panel selesai. Semua digambar di canvas yang sama.

import { ISLANDS, MISSIONS, WORLD, TAU, clamp, dist, islandById } from './config.js';
import { currentMission, missionTarget, nearDock } from './world.js';

export const minimapRect = (W) => ({ x: W - 296, y: 16, w: 280, h: 202 });
export const startButtonRect = (W, H) => ({ x: W / 2 - 150, y: H - 128, w: 300, h: 82 });

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h, fill = 'rgba(255,248,231,0.96)') {
  ctx.fillStyle = 'rgba(60,30,5,0.35)';
  rr(ctx, x + 5, y + 7, w, h, 20); ctx.fill();
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 20); ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#7a3e14';
  ctx.stroke();
}
function text(ctx, str, x, y, size, color, align = 'left', weight = 900) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, S, W, H) {
  if (S.mode === 'map') { drawBigMap(ctx, S, W, H); return; }
  drawMinimap(ctx, S, W, H);
  if (S.mode === 'title') {
    drawMissionPanel(ctx, S, 18, H - 238);
    drawTitle(ctx, S, W, H);
    return;
  }
  drawMissionPanel(ctx, S, 18, 16);
  drawCompass(ctx, S, W);
  drawWallet(ctx, S, W);
  drawHint(ctx, S, W, H);
  if (S.toastT > 0 && S.toast) {
    ctx.font = '900 27px system-ui, sans-serif';
    const w = ctx.measureText(S.toast).width + 56;
    panel(ctx, W / 2 - w / 2, 108, w, 56, 'rgba(38,70,83,0.95)');
    text(ctx, S.toast, W / 2, 137, 27, '#ffffff', 'center');
  }
  const dock = nearDock(S);
  if (dock && S.mode === 'play') {
    const label = S.boat.aboard ? `E — Turun di ${dock.short}` : 'E — Naik Perahu';
    ctx.font = '900 30px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 64;
    panel(ctx, W / 2 - w / 2, H - 148, w, 62, 'rgba(255,214,10,0.97)');
    text(ctx, label, W / 2, H - 116, 30, '#5d3a00', 'center');
  }
  if (S.showComplete > 0 && S.mode === 'play') drawComplete(ctx, S, W, H);
  if (S.mode === 'done') drawDone(ctx, S, W, H);
}

function drawMissionPanel(ctx, S, x, y) {
  const w = 474, h = 178;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = '#e63946';
  rr(ctx, x, y, w, 52, 20); ctx.fill();
  ctx.fillRect(x, y + 32, w, 20);
  const done = S.missionIdx >= MISSIONS.length;
  text(ctx, done ? '★ SEMUA MISI SELESAI' : `MISI ${S.missionIdx + 1} / ${MISSIONS.length}`, x + 22, y + 27, 30, '#ffffff');
  text(ctx, `🪙 ${S.coins}`, x + w - 22, y + 27, 29, '#ffe66d', 'right');
  if (done) {
    text(ctx, 'Kamu juragan rempah sejati!', x + 22, y + 92, 27, '#5d3a1a');
    text(ctx, `Total bintang: ${S.stars} / 18`, x + 22, y + 136, 27, '#b7791f');
    return;
  }
  const m = currentMission(S);
  const from = islandById(m.from), to = islandById(m.to);
  let cargoSize = 28;
  ctx.font = `900 ${cargoSize}px system-ui, sans-serif`;
  while (ctx.measureText(`${m.icon} ${m.cargo}`).width > w - 158 && cargoSize > 19) {
    cargoSize -= 1;
    ctx.font = `900 ${cargoSize}px system-ui, sans-serif`;
  }
  text(ctx, `${m.icon} ${m.cargo}`, x + 22, y + 84, cargoSize, '#3d2408');
  text(ctx, `${from.short}  ➜  ${to.short}`, x + 22, y + 122, 26, '#7a3e14');
  const instruction = S.stage === 'pickup'
    ? 'Ambil muatan — penanda ! di pasar'
    : S.boat.aboard
      ? `Berlayar ke ${to.short} — rute emas`
      : 'Antar ke penerima — penanda ?';
  text(ctx, instruction, x + 22, y + 156, 20, '#4361ee', 'left', 800);
  // Lencana tahap.
  const stageTxt = S.stage === 'pickup' ? '! AMBIL' : '? ANTAR';
  ctx.font = '900 21px system-ui, sans-serif';
  const sw = ctx.measureText(stageTxt).width + 30;
  ctx.fillStyle = S.stage === 'pickup' ? '#f4841f' : '#06d6a0';
  rr(ctx, x + w - sw - 16, y + 64, sw, 40, 20); ctx.fill();
  text(ctx, stageTxt, x + w - sw / 2 - 16, y + 85, 21, '#ffffff', 'center');
}

function mapProject(rect, x, y) {
  return {
    x: rect.x + 14 + (x / WORLD.w) * (rect.w - 28),
    y: rect.y + 14 + (y / WORLD.h) * (rect.h - 28),
  };
}

function drawMinimap(ctx, S, W, H) {
  const r = minimapRect(W);
  panel(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, '#7a3e14');
  const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  g.addColorStop(0, '#19b8d6');
  g.addColorStop(1, '#0777b6');
  ctx.fillStyle = g;
  rr(ctx, r.x, r.y, r.w, r.h, 14); ctx.fill();
  ctx.save();
  rr(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.clip();
  drawMapIslands(ctx, S, r, false);
  ctx.restore();
  text(ctx, 'PETA  (M)', r.x + 14, r.y + 22, 20, '#ffffff');
}

function drawMapIslands(ctx, S, r, big) {
  const sx = (r.w - 28) / WORLD.w, sy = (r.h - 28) / WORLD.h;
  for (const isl of ISLANDS) {
    const p = mapProject(r, isl.x, isl.y);
    const rx = isl.r * sx * 0.9, ry = isl.r * sy * 0.9;
    ctx.fillStyle = 'rgba(0,70,100,0.35)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + ry * 0.14, rx * 1.1, ry * 1.1, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = isl.sand;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * 1.1, ry * 1.1, 0, 0, TAU); ctx.fill();
    const gg = ctx.createRadialGradient(p.x - rx * 0.3, p.y - ry * 0.3, 6, p.x, p.y, rx);
    gg.addColorStop(0, isl.grass[0]);
    gg.addColorStop(1, isl.grass[1]);
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, TAU); ctx.fill();
    // Detail isi pulau: rumah beratap warna, pohon, dermaga.
    const detail = S.islands.find((i) => i.id === isl.id);
    if (detail) {
      for (const t of detail.trees) {
        const tp = mapProject(r, t.x, t.y);
        ctx.fillStyle = isl.theme === 'pine' ? '#14532d' : '#1f7a3d';
        ctx.beginPath(); ctx.arc(tp.x, tp.y, big ? 9 : 4, 0, TAU); ctx.fill();
      }
      for (const b of detail.buildings) {
        const bp = mapProject(r, b.x, b.y);
        const bw = big ? 30 : 13, bh = big ? 22 : 10;
        ctx.fillStyle = b.roof;
        ctx.beginPath();
        ctx.moveTo(bp.x - bw / 2, bp.y + bh / 2);
        ctx.lineTo(bp.x, bp.y - bh / 2);
        ctx.lineTo(bp.x + bw / 2, bp.y + bh / 2);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(90,45,10,0.6)';
        ctx.lineWidth = 2; ctx.stroke();
      }
      const dp = mapProject(r, detail.dockPt.x, detail.dockPt.y);
      ctx.fillStyle = '#7a3e14';
      ctx.beginPath(); ctx.arc(dp.x, dp.y, big ? 9 : 4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffd60a';
      ctx.beginPath(); ctx.arc(dp.x, dp.y, big ? 4.5 : 2, 0, TAU); ctx.fill();
    }
    // Ikon landmark per tema.
    const u = big ? 1 : 0.45;
    if (isl.theme === 'volcano') {
      ctx.fillStyle = '#8d6e63';
      ctx.beginPath();
      ctx.moveTo(p.x - 58 * u, p.y + 34 * u);
      ctx.lineTo(p.x, p.y - 62 * u);
      ctx.lineTo(p.x + 58 * u, p.y + 34 * u);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff6d00';
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 58 * u, 17 * u, 9 * u, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#ffd60a';
      ctx.lineWidth = 6 * u;
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 50 * u); ctx.lineTo(p.x + 14 * u, p.y + 26 * u); ctx.stroke();
    } else if (isl.theme === 'port') {
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 ? '#ffffff' : '#e63946';
        ctx.fillRect(p.x - 13 * u, p.y - 74 * u + i * 24 * u, 26 * u, 24 * u);
      }
      ctx.fillStyle = '#264653';
      ctx.beginPath();
      ctx.moveTo(p.x - 20 * u, p.y - 74 * u);
      ctx.lineTo(p.x, p.y - 104 * u);
      ctx.lineTo(p.x + 20 * u, p.y - 74 * u);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe66d';
      ctx.beginPath(); ctx.arc(p.x, p.y - 80 * u, 8 * u, 0, TAU); ctx.fill();
    } else if (isl.theme === 'rice') {
      for (let i = 3; i >= 1; i--) {
        ctx.fillStyle = ['#56ab2f', '#a8e063', '#f7d154'][i - 1];
        ctx.beginPath();
        ctx.ellipse(p.x - 26 * u, p.y - 16 * u, 30 * i * u, 17 * i * u, 0, 0, TAU);
        ctx.fill();
      }
    } else if (isl.theme === 'lagoon') {
      ctx.fillStyle = '#00b4d8';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 62 * u, 38 * u, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7ff3e2';
      ctx.beginPath(); ctx.ellipse(p.x - 14 * u, p.y - 8 * u, 36 * u, 20 * u, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ff70a6';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(p.x - 40 * u + i * 20 * u, p.y + 22 * u, 7 * u, 0, TAU);
        ctx.fill();
      }
    } else if (isl.theme === 'mine') {
      ctx.fillStyle = '#b08968';
      ctx.beginPath();
      ctx.moveTo(p.x - 62 * u, p.y + 36 * u);
      ctx.quadraticCurveTo(p.x, p.y - 78 * u, p.x + 62 * u, p.y + 36 * u);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2b1a10';
      ctx.beginPath();
      ctx.moveTo(p.x - 20 * u, p.y + 36 * u);
      ctx.lineTo(p.x - 20 * u, p.y - 8 * u);
      ctx.arc(p.x, p.y - 8 * u, 20 * u, Math.PI, 0);
      ctx.lineTo(p.x + 20 * u, p.y + 36 * u);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd60a';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(p.x - 44 * u + i * 17 * u, p.y - 26 * u + (i % 2) * 16 * u, 5 * u, 0, TAU);
        ctx.fill();
      }
    } else if (isl.theme === 'pine') {
      for (let i = 0; i < 5; i++) {
        const px = p.x - 56 * u + i * 28 * u, py = p.y + 30 * u - (i % 2) * 22 * u;
        ctx.fillStyle = i % 2 ? '#14532d' : '#1b6e3c';
        ctx.beginPath();
        ctx.moveTo(px - 20 * u, py);
        ctx.lineTo(px, py - 62 * u);
        ctx.lineTo(px + 20 * u, py);
        ctx.closePath(); ctx.fill();
      }
    } else if (isl.theme === 'spice') {
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4; col++) {
          ctx.fillStyle = (row + col) % 2 ? '#c1121f' : '#e85d04';
          ctx.fillRect(p.x - 62 * u + col * 32 * u, p.y - 34 * u + row * 26 * u, 26 * u, 18 * u);
        }
      }
    }
  }
  if (big) {
    for (const isl of ISLANDS) {
      const p = mapProject(r, isl.x, isl.y);
      const ly = p.y + isl.r * sy * 0.9 + 30;
      ctx.font = '900 27px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(90,45,10,0.9)';
      ctx.strokeText(isl.name, p.x, ly);
      text(ctx, isl.name, p.x, ly, 27, '#fff7e0', 'center');
      ctx.font = '800 20px system-ui, sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeText(isl.landmark, p.x, ly + 30);
      text(ctx, isl.landmark, p.x, ly + 30, 20, '#ffe9b0', 'center', 800);
    }
  }
  // Rute emas misi: garis putus-putus TEBAL berhalo cokelat dari pulau
  // asal ke pulau tujuan (bukan dari posisi aktor, yang bisa sudah dekat
  // tujuan sehingga rutenya pendek dan tenggelam). Digambar paling atas,
  // juga di minimap layar judul, supaya rute antar pulau selalu terbaca.
  if (S.missionIdx < MISSIONS.length) {
    const m = currentMission(S);
    const from = islandById(m.from), to = islandById(m.to);
    const a = mapProject(r, from.x, from.y);
    const b = mapProject(r, to.x, to.y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const layers = big
      ? [[24, 'rgba(90,45,10,0.88)'], [15, '#ffd60a'], [6, '#fff3b0']]
      : [[12.5, 'rgba(90,45,10,0.88)'], [8, '#ffd60a'], [3.5, '#fff3b0']];
    for (const [w, style] of layers) {
      ctx.strokeStyle = style;
      ctx.lineWidth = w;
      ctx.setLineDash(big ? [30, 18] : [13, 8]);
      ctx.lineDashOffset = -S.time * (big ? 55 : 30);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.setLineDash([]);
    // Anak panah arah di sepanjang rute.
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    const cs = big ? 24 : 12;
    for (const f of [0.34, 0.56, 0.78]) {
      ctx.save();
      ctx.translate(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f);
      ctx.rotate(ang);
      ctx.fillStyle = '#fff3b0';
      ctx.strokeStyle = 'rgba(90,45,10,0.9)';
      ctx.lineWidth = big ? 4 : 2.5;
      ctx.beginPath();
      ctx.moveTo(cs, 0); ctx.lineTo(-cs * 0.7, -cs * 0.72); ctx.lineTo(-cs * 0.25, 0); ctx.lineTo(-cs * 0.7, cs * 0.72);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    // Cincin ujung rute di pulau asal dan tujuan.
    for (const pt of [a, b]) {
      ctx.fillStyle = '#ffd60a';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, big ? 15 : 8, 0, TAU); ctx.fill();
      ctx.lineWidth = big ? 6 : 3.5;
      ctx.strokeStyle = '#ffffff'; ctx.stroke();
      ctx.fillStyle = '#7a3e14';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, big ? 5.5 : 3, 0, TAU); ctx.fill();
    }
    // Penanda tujuan berdenyut (! ambil / ? antar) di plaza target.
    const t = missionTarget(S);
    const tp = mapProject(r, t.x, t.y);
    const pulse = (big ? 22 : 12) + Math.sin(S.time * 5) * 4;
    ctx.fillStyle = S.stage === 'pickup' ? '#f4841f' : '#06d6a0';
    ctx.beginPath(); ctx.arc(tp.x, tp.y, pulse, 0, TAU); ctx.fill();
    ctx.lineWidth = big ? 5 : 4;
    ctx.strokeStyle = '#ffffff'; ctx.stroke();
    text(ctx, S.stage === 'pickup' ? '!' : '?', tp.x, tp.y + 1, big ? 32 : 18, '#ffffff', 'center');
  }
  // Penanda perahu KAMU: panah merah besar berhalo putih + label beroutline.
  const actor = S.boat.aboard ? S.boat : S.player;
  const p = mapProject(r, actor.x, actor.y);
  ctx.fillStyle = 'rgba(255,255,255,0.38)';
  ctx.beginPath(); ctx.arc(p.x, p.y, big ? 36 : 21, 0, TAU); ctx.fill();
  ctx.lineWidth = big ? 5 : 3.5;
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.stroke();
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(S.boat.aboard ? S.boat.angle : -Math.PI / 2);
  ctx.fillStyle = '#e63946';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = big ? 6 : 4;
  const s = big ? 34 : 17;
  ctx.beginPath();
  ctx.moveTo(s, 0); ctx.lineTo(-s * 0.75, -s * 0.62); ctx.lineTo(-s * 0.35, 0); ctx.lineTo(-s * 0.75, s * 0.62);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  const kamuSize = big ? 27 : 15;
  // Peta besar: label di kiri penanda supaya tidak menimpa nama pulau
  // di atasnya; minimap: label di atas penanda seperti semula.
  const labelX = big ? Math.max(r.x + 52, p.x - 86) : p.x;
  const labelY = big ? p.y : p.y - 34;
  ctx.font = `900 ${kamuSize}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = big ? 8 : 5;
  ctx.strokeStyle = 'rgba(90,45,10,0.95)';
  ctx.strokeText('KAMU', labelX, labelY);
  text(ctx, 'KAMU', labelX, labelY, kamuSize, '#ffffff', 'center');
}

function drawCompass(ctx, S, W) {
  if (S.missionIdx >= MISSIONS.length) return;
  const t = missionTarget(S);
  const actor = S.boat.aboard ? S.boat : S.player;
  const ang = Math.atan2(t.y - actor.y, t.x - actor.x);
  const d = Math.round(dist(actor.x, actor.y, t.x, t.y) / 10);
  const cx = W / 2, cy = 58;
  panel(ctx, cx - 168, 14, 336, 88, 'rgba(38,70,83,0.94)');
  ctx.save();
  ctx.translate(cx - 112, cy + 12);
  ctx.rotate(ang);
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath();
  ctx.moveTo(34, 0); ctx.lineTo(-18, -15); ctx.lineTo(-8, 0); ctx.lineTo(-18, 15);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  text(ctx, `${t.island.short} • ${d} m`, cx + 38, cy + 13, 27, '#ffffff', 'center');
  text(ctx, 'TUJUAN', cx + 38, cy - 22, 16, '#ffe66d', 'center', 800);
}

function drawWallet(ctx, S, W) {
  const r = minimapRect(W);
  panel(ctx, r.x, r.y + r.h + 22, r.w, 54, 'rgba(255,248,231,0.96)');
  text(ctx, `🪙 ${S.coins} koin`, r.x + 18, r.y + r.h + 50, 26, '#b7791f');
  text(ctx, `★ ${S.stars}`, r.x + r.w - 18, r.y + r.h + 50, 28, '#f4841f', 'right');
}

function drawHint(ctx, S, W, H) {
  const label = 'WASD / Panah: bergerak   •   E: naik/turun perahu   •   M: peta   •   Klik: tuju titik';
  ctx.font = '800 20px system-ui, sans-serif';
  const w = ctx.measureText(label).width + 48;
  ctx.fillStyle = 'rgba(30,45,55,0.82)';
  rr(ctx, W / 2 - w / 2, H - 54, w, 42, 21); ctx.fill();
  text(ctx, label, W / 2, H - 32, 20, '#ffffff', 'center', 800);
}

function drawTitle(ctx, S, W, H) {
  // Judul dua kata sangat besar di atas kota yang hidup.
  const title = 'KOTA REMPAH';
  let size = 118;
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  while (ctx.measureText(title).width > W * 0.60 && size > 40) {
    size -= 6;
    ctx.font = `900 ${size}px system-ui, sans-serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = size * 0.16;
  ctx.strokeStyle = '#5d2c05';
  ctx.strokeText(title, W / 2 - 86, 92);
  const g = ctx.createLinearGradient(0, 92 - size / 2, 0, 92 + size / 2);
  g.addColorStop(0, '#fff7ae');
  g.addColorStop(0.55, '#ffd60a');
  g.addColorStop(1, '#f4841f');
  ctx.fillStyle = g;
  ctx.fillText(title, W / 2 - 86, 92);
  const sub = '⛵ 7 pulau • 6 misi antar rempah • 1 perahu layar ⛵';
  ctx.font = '900 28px system-ui, sans-serif';
  const sw = ctx.measureText(sub).width + 54;
  panel(ctx, W / 2 - 86 - sw / 2, 92 + size * 0.52, sw, 54, 'rgba(38,70,83,0.94)');
  text(ctx, sub, W / 2 - 86, 92 + size * 0.52 + 28, 28, '#ffffff', 'center');
  // Tombol MULAI besar berdenyut.
  const b = startButtonRect(W, H);
  const pulse = 1 + Math.sin(S.time * 4) * 0.025;
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = 'rgba(60,30,5,0.4)';
  rr(ctx, -b.w / 2 + 5, -b.h / 2 + 8, b.w, b.h, 26); ctx.fill();
  const bg = ctx.createLinearGradient(0, -b.h / 2, 0, b.h / 2);
  bg.addColorStop(0, '#38d977');
  bg.addColorStop(1, '#149a4c');
  ctx.fillStyle = bg;
  rr(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 26); ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  text(ctx, '▶  MULAI BERLAYAR', 0, 2, 30, '#ffffff', 'center');
  ctx.restore();
  drawHint(ctx, S, W, H);
}

function drawBigMap(ctx, S, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#19b8d6');
  g.addColorStop(1, '#0668a8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Gelombang latar peta.
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 60; i++) {
    const x = ((i * 271) % W) + Math.sin(S.time + i) * 8;
    const y = (i * 173) % H;
    ctx.beginPath();
    ctx.arc(x, y, 20 + (i % 4) * 8, Math.PI * 1.1, Math.PI * 1.7);
    ctx.stroke();
  }
  const r = { x: 36, y: 92, w: W - 72, h: H - 196 };
  panel(ctx, r.x - 8, r.y - 8, r.w + 16, r.h + 16, 'rgba(255,248,231,0.22)');
  drawMapIslands(ctx, S, r, true);
  text(ctx, '🗺 PETA KEPULAUAN REMPAH', W / 2, 46, 44, '#ffffff', 'center');
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(90,45,10,0.8)';
  ctx.strokeText('🗺 PETA KEPULAUAN REMPAH', W / 2, 46);
  text(ctx, '🗺 PETA KEPULAUAN REMPAH', W / 2, 46, 44, '#fff7e0', 'center');
  const m = currentMission(S);
  const legend = S.missionIdx >= MISSIONS.length
    ? 'Semua misi selesai — jelajahi kepulauan sesukamu!'
    : `Misi ${S.missionIdx + 1}: ${m.cargo} — ${islandById(m.from).short} ➜ ${islandById(m.to).short}   •   garis emas = rute   •   M / klik untuk menutup`;
  ctx.font = '800 23px system-ui, sans-serif';
  const w = Math.min(W - 40, ctx.measureText(legend).width + 52);
  panel(ctx, W / 2 - w / 2, H - 78, w, 56, 'rgba(38,70,83,0.95)');
  text(ctx, legend, W / 2, H - 49, 23, '#ffffff', 'center', 800);
}

function drawComplete(ctx, S, W, H) {
  const w = 520, h = 252, x = W / 2 - w / 2, y = H / 2 - h / 2 - 40;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = '#06d6a0';
  rr(ctx, x, y, w, 66, 20); ctx.fill();
  ctx.fillRect(x, y + 40, w, 26);
  text(ctx, '🎉 MISI SELESAI!', W / 2, y + 34, 38, '#ffffff', 'center');
  const stars = '★'.repeat(S.lastStars) + '☆'.repeat(3 - S.lastStars);
  text(ctx, stars, W / 2, y + 118, 64, '#ffb703', 'center');
  text(ctx, `+${S.lastReward} koin emas`, W / 2, y + 172, 34, '#b7791f', 'center');
  if (S.missionIdx < MISSIONS.length) {
    const m = currentMission(S);
    text(ctx, `Berikutnya: ${m.cargo} di ${islandById(m.from).short}`, W / 2, y + 216, 24, '#5d3a1a', 'center', 800);
  }
}

function drawDone(ctx, S, W, H) {
  ctx.fillStyle = 'rgba(20,40,60,0.45)';
  ctx.fillRect(0, 0, W, H);
  const w = 640, h = 400, x = W / 2 - w / 2, y = H / 2 - h / 2;
  panel(ctx, x, y, w, h);
  text(ctx, '🏆', W / 2, y + 76, 76, '#ffb703', 'center');
  text(ctx, 'JURAGAN REMPAH!', W / 2, y + 152, 46, '#e63946', 'center');
  text(ctx, 'Keenam misi antar barang selesai.', W / 2, y + 202, 27, '#5d3a1a', 'center', 800);
  text(ctx, `🪙 ${S.coins} koin    ★ ${S.stars} / 18 bintang`, W / 2, y + 254, 34, '#b7791f', 'center');
  text(ctx, 'Tekan R untuk bermain lagi dari awal', W / 2, y + 322, 25, '#4361ee', 'center', 800);
}
