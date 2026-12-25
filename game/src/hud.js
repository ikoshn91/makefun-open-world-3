// Kota Rempah — antarmuka: panel misi besar, panel koin/bintang,
// minimap berute emas, kompas, peta besar, layar judul, dan layar tamat.

import { ISLANDS, WORLD_W, WORLD_H, VIEW_W, VIEW_H, clamp } from './config.js';
import { dockPoint } from './world.js';
import { rr, ellipse, label, shade } from './render.js';

export const MINIMAP = { x: VIEW_W - 316, y: VIEW_H - 252, w: 292, h: 228 };
export const START_BUTTON = { x: VIEW_W / 2 - 230, y: 596, w: 460, h: 92 };
export const AGAIN_BUTTON = { x: VIEW_W / 2 - 210, y: 588, w: 420, h: 84 };

export function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function panel(ctx, x, y, w, h, fill = 'rgba(255,248,230,0.96)') {
  ctx.save();
  ctx.fillStyle = 'rgba(30,45,60,0.35)';
  rr(ctx, x + 5, y + 7, w, h, 20);
  ctx.fill();
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#8a5a2b';
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 900) {
  ctx.save();
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  ctx.restore();
}

// Ikon koin emas kecil.
function coinIcon(ctx, x, y, r) {
  ctx.save();
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 2, x, y, r);
  g.addColorStop(0, '#fff3b0');
  g.addColorStop(1, '#f5b921');
  ctx.fillStyle = g;
  ellipse(ctx, x, y, r, r);
  ctx.fill();
  ctx.strokeStyle = '#b97e10';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(185,126,16,0.7)';
  ctx.lineWidth = 2.5;
  ellipse(ctx, x, y, r * 0.62, r * 0.62);
  ctx.stroke();
  text(ctx, 'Rp', x, y + 1, r * 0.95, '#8a5a00', 'center');
  ctx.restore();
}

// Ikon bintang emas.
function starIcon(ctx, x, y, r, filled = true) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.46;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? '#ffb703' : 'rgba(180,160,130,0.45)';
  ctx.fill();
  ctx.strokeStyle = filled ? '#b97e10' : 'rgba(140,120,95,0.7)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

// Panel misi besar di kiri atas: tujuan, kargo, jarak, hadiah.
function drawMissionPanel(ctx, game, panelY = 22) {
  const m = game.mission;
  const x = 22;
  const y = panelY;
  const w = 452;
  const h = 168;
  panel(ctx, x, y, w, h);
  // Pita judul panel.
  ctx.save();
  ctx.fillStyle = '#e2483d';
  rr(ctx, x, y, w, 52, 20);
  ctx.fill();
  ctx.fillRect(x, y + 32, w, 20);
  ctx.restore();
  const stage = game.carrying ? 'ANTAR' : 'AMBIL';
  text(ctx, `MISI ${game.missionIndex + 1}/6 • ${stage}`, x + 24, y + 27, 25, '#ffffff');
  const symbol = game.carrying ? '?' : '!';
  ctx.save();
  ctx.fillStyle = game.carrying ? '#2ea86b' : '#ffb703';
  ellipse(ctx, x + w - 40, y + 26, 21, 21);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  text(ctx, symbol, x + w - 40, y + 28, 28, '#ffffff', 'center');
  ctx.restore();

  if (!m) return;
  const target = game.routeTarget;
  const distM = target
    ? Math.round(Math.hypot(target.x - game.player.x, target.y - game.player.y) / 10)
    : 0;
  text(ctx, m.cargo, x + 24, y + 82, 31, '#5b3a17');
  const destName = game.carrying ? game.destIsland.name : game.fromIsland.name;
  const person = game.carrying ? m.receiver : m.giver;
  text(
    ctx,
    `${game.carrying ? 'Antar ke' : 'Ambil dari'} ${person} • ${destName}`,
    x + 24, y + 116, 21, '#7a5a33', 'left', 700,
  );
  // Baris jarak + hadiah.
  text(ctx, `Jarak ${distM} m`, x + 24, y + 148, 21, '#1f6fb4');
  coinIcon(ctx, x + 196, y + 148, 14);
  text(ctx, `${m.coins}`, x + 218, y + 149, 21, '#8a5a00');
  starIcon(ctx, x + 292, y + 148, 15);
  text(ctx, `x${m.stars}`, x + 314, y + 149, 21, '#8a5a00');
  // Titik progres enam misi di pita judul panel.
  for (let i = 0; i < 6; i += 1) {
    const done = i < game.missionIndex;
    const current = i === game.missionIndex;
    ctx.save();
    ctx.fillStyle = done ? '#3ecf6e' : current ? '#ffd166' : 'rgba(255,255,255,0.45)';
    ellipse(ctx, x + w - 196 + i * 23, y + 26, current ? 9 : 7, current ? 9 : 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

// Panel koin + bintang di kanan atas.
function drawWallet(ctx, game) {
  const w = 300;
  const h = 86;
  const x = VIEW_W - w - 22;
  const y = 22;
  panel(ctx, x, y, w, h, 'rgba(38,70,83,0.94)');
  coinIcon(ctx, x + 44, y + 43, 24);
  text(ctx, `${game.coins}`, x + 80, y + 44, 34, '#ffe9a8');
  ctx.save();
  ctx.strokeStyle = 'rgba(255,233,168,0.4)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 172, y + 16);
  ctx.lineTo(x + 172, y + h - 16);
  ctx.stroke();
  ctx.restore();
  starIcon(ctx, x + 206, y + 43, 24);
  text(ctx, `${game.stars}`, x + 240, y + 44, 34, '#ffe9a8');
}

// Kompas bundar dengan jarum emas menunjuk tujuan.
function drawCompass(ctx, game) {
  if (!game.routeTarget) return;
  const cx = 92;
  const cy = VIEW_H - 104;
  const r = 66;
  ctx.save();
  ctx.fillStyle = 'rgba(30,45,60,0.35)';
  ellipse(ctx, cx + 4, cy + 6, r, r);
  ctx.fill();
  const g = ctx.createRadialGradient(cx - 18, cy - 20, 8, cx, cy, r);
  g.addColorStop(0, '#fffdf4');
  g.addColorStop(1, '#f2dfae');
  ctx.fillStyle = g;
  ellipse(ctx, cx, cy, r, r);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#8a5a2b';
  ctx.stroke();
  // Huruf mata angin.
  text(ctx, 'U', cx, cy - r + 20, 22, '#e2483d', 'center');
  text(ctx, 'S', cx, cy + r - 20, 19, '#7a5a33', 'center');
  text(ctx, 'B', cx - r + 20, cy, 19, '#7a5a33', 'center');
  text(ctx, 'T', cx + r - 20, cy, 19, '#7a5a33', 'center');
  // Jarum menuju tujuan misi.
  const a = Math.atan2(
    game.routeTarget.y - game.player.y,
    game.routeTarget.x - game.player.x,
  );
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(a);
  ctx.fillStyle = '#ffb703';
  ctx.strokeStyle = '#8a5a00';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(46, 0);
  ctx.lineTo(-14, -13);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-14, 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#e2483d';
  ellipse(ctx, cx, cy, 9, 9);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  label(ctx, cx, cy - r - 24, 'TUJUAN', { size: 16 });
}

// Menggambar peta (dipakai minimap dan peta besar) ke dalam rect.
function drawMapInto(ctx, game, rect, opts = {}) {
  const sx = rect.w / WORLD_W;
  const sy = rect.h / WORLD_H;
  const px = (wx) => rect.x + wx * sx;
  const py = (wy) => rect.y + wy * sy;
  ctx.save();
  rr(ctx, rect.x, rect.y, rect.w, rect.h, opts.radius || 18);
  ctx.clip();
  const sea = ctx.createLinearGradient(rect.x, rect.y, rect.x + rect.w, rect.y + rect.h);
  sea.addColorStop(0, '#3fc1d4');
  sea.addColorStop(1, '#0b6fa8');
  ctx.fillStyle = sea;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  // Gelombang peta.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = opts.big ? 4 : 2.5;
  for (let i = 0; i < (opts.big ? 60 : 22); i += 1) {
    const wx = ((i * 733) % WORLD_W);
    const wy = ((i * 1049) % WORLD_H);
    ctx.beginPath();
    ctx.arc(px(wx), py(wy), opts.big ? 20 : 9, Math.PI * 1.1, Math.PI * 1.75);
    ctx.stroke();
  }
  // Pulau-pulau di peta.
  for (const isl of ISLANDS) {
    ctx.fillStyle = 'rgba(140,235,225,0.65)';
    ellipse(ctx, px(isl.x), py(isl.y), isl.rx * sx * 1.12, isl.ry * sy * 1.14);
    ctx.fill();
    ctx.fillStyle = isl.sand;
    ellipse(ctx, px(isl.x), py(isl.y), isl.rx * sx, isl.ry * sy);
    ctx.fill();
    const g = ctx.createRadialGradient(
      px(isl.x) - isl.rx * sx * 0.3, py(isl.y) - isl.ry * sy * 0.3, 4,
      px(isl.x), py(isl.y), isl.rx * sx,
    );
    g.addColorStop(0, isl.grass);
    g.addColorStop(1, isl.grassDark);
    ctx.fillStyle = g;
    ellipse(ctx, px(isl.x), py(isl.y), isl.rx * sx * 0.88, isl.ry * sy * 0.86);
    ctx.fill();
    // Bintik kota & pepohonan agar pulau peta tidak kosong.
    if (opts.big) {
      const roofDots = ['#e2483d', '#f2762e', '#f5b921', '#fff8e6', '#d94f8e'];
      for (let i = 0; i < 34; i += 1) {
        const h1 = Math.abs(Math.sin(isl.x * 0.013 + i * 12.9898)) % 1;
        const h2 = Math.abs(Math.sin(isl.y * 0.017 + i * 78.233)) % 1;
        const a = h1 * Math.PI * 2;
        const r = Math.sqrt(h2) * 0.78;
        const dx = px(isl.x) + Math.cos(a) * isl.rx * sx * r;
        const dy = py(isl.y) + Math.sin(a) * isl.ry * sy * r;
        if (i % 3 === 0) {
          ctx.fillStyle = 'rgba(24,110,60,0.75)';
          ellipse(ctx, dx, dy, 9, 7);
          ctx.fill();
        } else {
          ctx.fillStyle = roofDots[i % roofDots.length];
          rr(ctx, dx - 7, dy - 5, 14, 10, 3);
          ctx.fill();
        }
      }
    }
    // Titik kota & dermaga.
    ctx.fillStyle = '#e2483d';
    ellipse(ctx, px(isl.x), py(isl.y), opts.big ? 9 : 5, opts.big ? 9 : 5);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    const d = dockPoint(isl);
    ctx.fillStyle = '#8a5a2b';
    ellipse(ctx, px(d.x), py(d.y), opts.big ? 7 : 4, opts.big ? 7 : 4);
    ctx.fill();
    if (opts.big) {
      label(ctx, px(isl.x), py(isl.y) - isl.ry * sy - 26, isl.name, { size: 24 });
      text(
        ctx, isl.theme, px(isl.x), py(isl.y) + isl.ry * sy * 0.48,
        20, '#ffffff', 'center',
      );
    }
  }
  // Rute emas tebal di atas pulau & laut agar selalu terbaca.
  if (game.routeTarget) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(120,70,0,0.85)';
    ctx.lineWidth = opts.big ? 17 : 9;
    ctx.beginPath();
    ctx.moveTo(px(game.player.x), py(game.player.y));
    ctx.lineTo(px(game.routeTarget.x), py(game.routeTarget.y));
    ctx.stroke();
    ctx.strokeStyle = '#ffb703';
    ctx.lineWidth = opts.big ? 12 : 6;
    ctx.beginPath();
    ctx.moveTo(px(game.player.x), py(game.player.y));
    ctx.lineTo(px(game.routeTarget.x), py(game.routeTarget.y));
    ctx.stroke();
    ctx.strokeStyle = '#ffe9a8';
    ctx.setLineDash(opts.big ? [26, 30] : [12, 14]);
    ctx.lineDashOffset = -game.time * (opts.big ? 80 : 40);
    ctx.beginPath();
    ctx.moveTo(px(game.player.x), py(game.player.y));
    ctx.lineTo(px(game.routeTarget.x), py(game.routeTarget.y));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Penanda tujuan misi ! / ?
  if (game.routeTarget) {
    const tx = px(game.routeTarget.x);
    const ty = py(game.routeTarget.y);
    const bounce = Math.abs(Math.sin(game.time * 3.2)) * (opts.big ? 14 : 7);
    const r = opts.big ? 30 : 17;
    ctx.fillStyle = game.carrying ? '#2ea86b' : '#ffb703';
    ellipse(ctx, tx, ty - r - bounce, r, r);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();
    text(ctx, game.carrying ? '?' : '!', tx, ty - r - bounce + 2, r * 1.25, '#ffffff', 'center');
  }
  // Posisi pemain: bintang berdenyut + label.
  const plx = px(game.player.x);
  const ply = py(game.player.y);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.5;
  ellipse(ctx, plx, ply, (opts.big ? 30 : 16) + Math.sin(game.time * 4) * 4,
    (opts.big ? 30 : 16) + Math.sin(game.time * 4) * 4);
  ctx.stroke();
  starIcon(ctx, plx, ply, opts.big ? 24 : 14);
  if (opts.big) {
    label(ctx, plx, ply + 48, '★ KAMU', { size: 22 });
  }
  ctx.restore();
  // Bingkai peta.
  ctx.save();
  ctx.lineWidth = opts.big ? 7 : 5;
  ctx.strokeStyle = '#8a5a2b';
  rr(ctx, rect.x, rect.y, rect.w, rect.h, opts.radius || 18);
  ctx.stroke();
  ctx.restore();
}

function drawMinimap(ctx, game) {
  panel(ctx, MINIMAP.x - 10, MINIMAP.y - 44, MINIMAP.w + 20, MINIMAP.h + 58);
  text(ctx, 'PETA KEPULAUAN', MINIMAP.x + 6, MINIMAP.y - 22, 20, '#5b3a17');
  text(ctx, 'M / klik', MINIMAP.x + MINIMAP.w - 6, MINIMAP.y - 22, 17, '#7a5a33', 'right', 700);
  drawMapInto(ctx, game, MINIMAP, { big: false });
}

// Petunjuk konteks besar di bawah tengah layar.
function drawPrompt(ctx, game) {
  if (!game.prompt) return;
  const w = Math.min(760, 90 + game.prompt.length * 15.5);
  const x = VIEW_W / 2 - w / 2;
  const y = VIEW_H - 86;
  panel(ctx, x, y, w, 62, 'rgba(38,70,83,0.95)');
  text(ctx, game.prompt, VIEW_W / 2, y + 32, 25, '#ffe9a8', 'center');
}

// Toast pesan melayang (mis. "Peti Pala Emas diambil!").
function drawToast(ctx, game) {
  if (!game.toast || game.toastT <= 0) return;
  const alpha = clamp(game.toastT, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  const w = Math.min(860, 110 + game.toast.length * 17);
  const x = VIEW_W / 2 - w / 2;
  const y = 214;
  panel(ctx, x, y, w, 68, 'rgba(255,214,102,0.97)');
  text(ctx, game.toast, VIEW_W / 2, y + 35, 28, '#5b3a17', 'center');
  ctx.restore();
}

// Baris kontrol kecil di kiri bawah.
function drawControlsHint(ctx, game) {
  const str = game.player.sailing
    ? 'WASD / klik: berlayar • E: turun di dermaga • M: peta'
    : 'WASD / klik: jalan • E: naik perahu • M: peta • N: suara';
  ctx.save();
  ctx.font = '700 17px "Trebuchet MS", Verdana, sans-serif';
  const w = ctx.measureText(str).width + 36;
  ctx.fillStyle = 'rgba(38,70,83,0.78)';
  rr(ctx, 22, VIEW_H - 52, w, 36, 18);
  ctx.fill();
  text(ctx, str, 40, VIEW_H - 33, 17, '#ffffff', 'left', 700);
  ctx.restore();
}

export function drawHud(ctx, game) {
  if (game.mode === 'title') {
    // Di layar judul: panel misi di kiri tengah + minimap, tanpa
    // menutupi judul raksasa di atas.
    drawMissionPanel(ctx, game, 262);
    drawMinimap(ctx, game);
    return;
  }
  drawMissionPanel(ctx, game);
  drawWallet(ctx, game);
  drawCompass(ctx, game);
  drawMinimap(ctx, game);
  drawPrompt(ctx, game);
  drawToast(ctx, game);
  if (!game.prompt) drawControlsHint(ctx, game);
}

// ---------- peta besar memenuhi frame ----------
export function drawBigMap(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,42,60,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const rect = { x: 44, y: 108, w: VIEW_W - 88, h: VIEW_H - 176 };
  // Judul peta.
  ctx.fillStyle = 'rgba(30,45,60,0.4)';
  rr(ctx, VIEW_W / 2 - 330 + 4, 22 + 5, 660, 70, 22);
  ctx.fill();
  ctx.fillStyle = '#fff8e6';
  rr(ctx, VIEW_W / 2 - 330, 22, 660, 70, 22);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#8a5a2b';
  ctx.stroke();
  text(ctx, 'PETA KEPULAUAN REMPAH', VIEW_W / 2, 58, 36, '#5b3a17', 'center');
  drawMapInto(ctx, game, rect, { big: true, radius: 24 });
  // Legenda bawah.
  const ly = VIEW_H - 38;
  text(ctx, '★ posisi kamu', 70, ly, 21, '#ffe9a8');
  text(ctx, game.carrying ? '? antar barang ke sini' : '! ambil barang di sini', 300, ly, 21, '#ffe9a8');
  text(ctx, '— rute emas', 640, ly, 21, '#ffb703');
  text(ctx, 'M / Esc / klik: tutup peta', VIEW_W - 70, ly, 21, '#ffffff', 'right');
  ctx.restore();
}

// ---------- layar judul ----------
export function drawTitle(ctx, game) {
  const t = game.time;
  ctx.save();
  // Selubung gradasi agar kota tetap terlihat padat di belakang judul.
  const veil = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  veil.addColorStop(0, 'rgba(16,58,86,0.55)');
  veil.addColorStop(0.42, 'rgba(16,58,86,0.12)');
  veil.addColorStop(0.72, 'rgba(16,58,86,0.05)');
  veil.addColorStop(1, 'rgba(16,58,86,0.45)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Judul raksasa berlapis bayangan.
  const title = 'KOTA REMPAH';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 138px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(70,35,5,0.85)';
  ctx.fillText(title, VIEW_W / 2 + 7, 128 + 8);
  ctx.fillStyle = '#7c2d12';
  ctx.fillText(title, VIEW_W / 2 + 3, 128 + 4);
  const titleG = ctx.createLinearGradient(0, 58, 0, 196);
  titleG.addColorStop(0, '#fff3b0');
  titleG.addColorStop(0.55, '#ffb703');
  titleG.addColorStop(1, '#fb8500');
  ctx.fillStyle = titleG;
  ctx.fillText(title, VIEW_W / 2, 128);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(124,45,18,0.9)';
  ctx.strokeText(title, VIEW_W / 2, 128);

  // Subjudul pil.
  label(ctx, VIEW_W / 2, 226, 'Jelajahi 7 pulau • Antar 6 kargo rempah • Berlayar bebas!', {
    size: 24, bg: '#264653', fg: '#ffe9a8', border: '#ffd166',
  });

  // Bendera segitiga festival melintang di atas tombol.
  for (let row = 0; row < 1; row += 1) {
    const y0 = 520;
    ctx.strokeStyle = 'rgba(90,55,25,0.85)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(90, y0);
    ctx.quadraticCurveTo(VIEW_W / 2, y0 + 64, VIEW_W - 90, y0);
    ctx.stroke();
    const colors = ['#e2483d', '#f5b921', '#2ea86b', '#1f9db4', '#d94f8e', '#f2762e'];
    for (let i = 0; i <= 16; i += 1) {
      const tt = i / 16;
      const fx = 90 + tt * (VIEW_W - 180);
      const sag = Math.sin(tt * Math.PI) * 32;
      const sway = Math.sin(t * 3 + i * 1.3) * 4;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.moveTo(fx - 21, y0 + sag);
      ctx.lineTo(fx + 21, y0 + sag);
      ctx.lineTo(fx + sway, y0 + sag + 44);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Tombol MULAI BERLAYAR besar berdenyut.
  const b = START_BUTTON;
  const pulse = 1 + Math.sin(t * 3.4) * 0.018;
  ctx.save();
  ctx.translate(VIEW_W / 2, b.y + b.h / 2);
  ctx.scale(pulse, pulse);
  ctx.translate(-VIEW_W / 2, -(b.y + b.h / 2));
  ctx.fillStyle = 'rgba(30,45,60,0.45)';
  rr(ctx, b.x + 6, b.y + 9, b.w, b.h, 30);
  ctx.fill();
  const btnG = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
  btnG.addColorStop(0, '#3ecf6e');
  btnG.addColorStop(1, '#1e9e4a');
  ctx.fillStyle = btnG;
  rr(ctx, b.x, b.y, b.w, b.h, 30);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  rr(ctx, b.x + 14, b.y + 10, b.w - 28, 34, 18);
  ctx.fill();
  text(ctx, '⛵  MULAI BERLAYAR', VIEW_W / 2, b.y + b.h / 2 + 2, 42, '#ffffff', 'center');
  ctx.restore();

  text(
    ctx,
    'WASD / klik bergerak • E naik-turun perahu • M peta',
    560, 736, 23, '#ffffff', 'center', 700,
  );
  ctx.restore();
}

// ---------- layar tamat ----------
export function drawWin(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,42,60,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 760;
  const h = 520;
  const x = VIEW_W / 2 - w / 2;
  const y = 96;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = '#ffb703';
  rr(ctx, x, y, w, 104, 20);
  ctx.fill();
  ctx.fillRect(x, y + 72, w, 32);
  text(ctx, '★ FESTIVAL REMPAH SUKSES! ★', VIEW_W / 2, y + 54, 42, '#5b3a17', 'center');
  text(
    ctx,
    'Keenam kargo terkirim. Kamu nakhoda rempah sejati!',
    VIEW_W / 2, y + 150, 26, '#7a5a33', 'center', 700,
  );
  // Baris bintang besar.
  for (let i = 0; i < 5; i += 1) {
    const bounce = Math.abs(Math.sin(game.time * 3 + i * 0.7)) * 10;
    starIcon(ctx, VIEW_W / 2 - 176 + i * 88, y + 232 - bounce, 40);
  }
  // Ringkasan koin & bintang.
  coinIcon(ctx, VIEW_W / 2 - 190, y + 330, 30);
  text(ctx, `${game.coins} koin`, VIEW_W / 2 - 146, y + 332, 36, '#8a5a00');
  starIcon(ctx, VIEW_W / 2 + 70, y + 330, 30);
  text(ctx, `${game.stars} bintang`, VIEW_W / 2 + 112, y + 332, 36, '#8a5a00');
  text(
    ctx,
    `Waktu berlayar: ${Math.floor(game.elapsed / 60)} menit ${Math.floor(game.elapsed % 60)} detik`,
    VIEW_W / 2, y + 398, 25, '#1f6fb4', 'center', 700,
  );
  // Tombol main lagi.
  const b = AGAIN_BUTTON;
  const pulse = 1 + Math.sin(game.time * 3.4) * 0.018;
  ctx.save();
  ctx.translate(VIEW_W / 2, b.y + b.h / 2);
  ctx.scale(pulse, pulse);
  ctx.translate(-VIEW_W / 2, -(b.y + b.h / 2));
  ctx.fillStyle = 'rgba(30,45,60,0.45)';
  rr(ctx, b.x + 6, b.y + 9, b.w, b.h, 28);
  ctx.fill();
  const btnG = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
  btnG.addColorStop(0, '#3ecf6e');
  btnG.addColorStop(1, '#1e9e4a');
  ctx.fillStyle = btnG;
  rr(ctx, b.x, b.y, b.w, b.h, 28);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  text(ctx, '↻  MAIN LAGI (R)', VIEW_W / 2, b.y + b.h / 2 + 2, 38, '#ffffff', 'center');
  ctx.restore();
  ctx.restore();
}
