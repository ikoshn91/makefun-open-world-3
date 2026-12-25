// Kota Rempah — penggambar dunia di canvas 2D.
// Gaya: top-down 3/4 cerah super padat; bangunan besar beratap jenuh,
// pasar bergaris berlampion, landmark berlabel, kapal layar raksasa,
// rute emas tebal, bayangan lembut, dan buih di tepi air.

import { ISLANDS, SEA, VIEW_W, VIEW_H, clamp } from './config.js';
import { dockPoint } from './world.js';

// ---------- pembantu bentuk ----------
export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function shadow(ctx, x, y, rx, ry, alpha = 0.22) {
  ctx.save();
  ctx.fillStyle = `rgba(20,50,40,${alpha})`;
  ellipse(ctx, x + rx * 0.18, y + ry * 0.35, rx, ry);
  ctx.fill();
  ctx.restore();
}

// Label pil dengan teks tebal beroutline — dipakai di mana-mana.
export function label(ctx, x, y, text, opts = {}) {
  const size = opts.size || 20;
  ctx.save();
  ctx.font = `900 ${size}px "Trebuchet MS", Verdana, sans-serif`;
  const w = ctx.measureText(text).width + size * 1.1;
  const h = size * 1.55;
  ctx.fillStyle = 'rgba(30,45,60,0.28)';
  rr(ctx, x - w / 2 + 3, y - h / 2 + 4, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = opts.bg || '#fff8e6';
  rr(ctx, x - w / 2, y - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = opts.border || '#8a5a2b';
  ctx.stroke();
  ctx.fillStyle = opts.fg || '#5b3a17';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  ctx.restore();
  return w;
}

// Hash deterministik untuk tekstur prosedural yang stabil antar frame.
function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// ---------- laut ----------
function drawSea(ctx, cam, time) {
  const g = ctx.createLinearGradient(0, 0, VIEW_W, VIEW_H);
  g.addColorStop(0, SEA.shallow);
  g.addColorStop(0.45, SEA.mid);
  g.addColorStop(1, SEA.deep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Gelombang busur kecil yang bergeser pelan.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const step = 118;
  const ox = -((cam.x % step) + step) % step;
  const oy = -((cam.y % step) + step) % step;
  for (let gx = -1; gx < VIEW_W / step + 1; gx += 1) {
    for (let gy = -1; gy < VIEW_H / step + 1; gy += 1) {
      const wx = cam.x + gx * step;
      const wy = cam.y + gy * step;
      const h1 = hash(Math.floor(wx / step) * 31 + Math.floor(wy / step) * 57);
      if (h1 < 0.35) continue;
      const x = ox + gx * step + h1 * 46;
      const y = oy + gy * step + hash(h1 * 91) * 40;
      const wob = Math.sin(time * 1.6 + h1 * 20) * 5;
      ctx.beginPath();
      ctx.arc(x + wob, y, 16 + h1 * 14, Math.PI * 1.08, Math.PI * 1.72);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + 26 + wob, y + 12, 11 + h1 * 8, Math.PI * 1.1, Math.PI * 1.7);
      ctx.stroke();
    }
  }
  // Kilau matahari di air.
  ctx.fillStyle = SEA.sparkle;
  for (let i = 0; i < 46; i += 1) {
    const h1 = hash(i * 17.3 + Math.floor(cam.x / 400));
    const h2 = hash(i * 29.7 + Math.floor(cam.y / 400));
    const x = h1 * VIEW_W;
    const y = h2 * VIEW_H;
    const tw = 0.5 + 0.5 * Math.sin(time * 2.4 + i * 1.7);
    ctx.globalAlpha = 0.16 + tw * 0.3;
    ellipse(ctx, x, y, 12 + tw * 10, 3);
    ctx.fill();
  }
  ctx.restore();
}

// ---------- pulau ----------
function drawIslandBase(ctx, isl, time) {
  // Perairan dangkal toska mengelilingi pulau.
  ctx.save();
  ctx.fillStyle = 'rgba(94,220,214,0.55)';
  ellipse(ctx, isl.x, isl.y + 14, isl.rx * 1.14, isl.ry * 1.16);
  ctx.fill();
  ctx.fillStyle = 'rgba(140,235,225,0.5)';
  ellipse(ctx, isl.x, isl.y + 8, isl.rx * 1.06, isl.ry * 1.08);
  ctx.fill();

  // Buih tepi air: cincin putih berdenyut.
  const pulse = 1 + Math.sin(time * 1.8 + isl.x) * 0.008;
  ctx.strokeStyle = SEA.foam;
  ctx.lineWidth = 9;
  ctx.setLineDash([46, 30]);
  ctx.lineDashOffset = -time * 26;
  ellipse(ctx, isl.x, isl.y + 6, isl.rx * 1.03 * pulse, isl.ry * 1.05 * pulse);
  ctx.stroke();
  ctx.setLineDash([]);

  // Pasir pantai bergradasi.
  const sand = ctx.createRadialGradient(
    isl.x - isl.rx * 0.3, isl.y - isl.ry * 0.4, isl.rx * 0.2,
    isl.x, isl.y, isl.rx * 1.05,
  );
  sand.addColorStop(0, '#fdf0bc');
  sand.addColorStop(1, isl.sand);
  ctx.fillStyle = sand;
  ellipse(ctx, isl.x, isl.y, isl.rx, isl.ry);
  ctx.fill();

  // Rumput bergradasi.
  const grass = ctx.createRadialGradient(
    isl.x - isl.rx * 0.35, isl.y - isl.ry * 0.45, isl.rx * 0.15,
    isl.x, isl.y, isl.rx * 0.95,
  );
  grass.addColorStop(0, isl.grass);
  grass.addColorStop(1, isl.grassDark);
  ctx.fillStyle = grass;
  ellipse(ctx, isl.x, isl.y - 6, isl.rx * 0.9, isl.ry * 0.88);
  ctx.fill();

  // Bintik rumput & bunga deterministik.
  for (let i = 0; i < 90; i += 1) {
    const h1 = hash(isl.x * 0.01 + i * 3.7);
    const h2 = hash(isl.y * 0.01 + i * 9.1);
    const a = h1 * Math.PI * 2;
    const r = Math.sqrt(h2) * 0.84;
    const x = isl.x + Math.cos(a) * isl.rx * r;
    const y = isl.y + Math.sin(a) * isl.ry * r - 6;
    if (i % 5 === 0) {
      ctx.fillStyle = ['#ff8fab', '#ffd166', '#ffffff', '#ff6b6b'][i % 4];
      ellipse(ctx, x, y, 5, 5);
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.20)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 3, y - 9);
      ctx.moveTo(x + 7, y);
      ctx.lineTo(x + 11, y - 8);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Jalan batu: cincin keliling kota + jalan lurus ke dermaga + plaza.
function drawRoads(ctx, isl) {
  const d = dockPoint(isl);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#d9c49a';
  ctx.lineWidth = 64;
  ctx.beginPath();
  ctx.moveTo(isl.x, isl.y);
  ctx.lineTo(d.x, d.y);
  ctx.stroke();
  ctx.strokeStyle = '#e8d7ae';
  ctx.lineWidth = 50;
  ctx.beginPath();
  ctx.moveTo(isl.x, isl.y);
  ctx.lineTo(d.x, d.y);
  ctx.stroke();
  // Cincin jalan kota.
  ctx.strokeStyle = '#d9c49a';
  ctx.lineWidth = 56;
  ellipse(ctx, isl.x, isl.y - 4, isl.rx * 0.58, isl.ry * 0.56);
  ctx.stroke();
  ctx.strokeStyle = '#e8d7ae';
  ctx.lineWidth = 42;
  ellipse(ctx, isl.x, isl.y - 4, isl.rx * 0.58, isl.ry * 0.56);
  ctx.stroke();
  // Batu-batu jalan (pola putus-putus terang).
  ctx.strokeStyle = 'rgba(160,130,90,0.55)';
  ctx.lineWidth = 42;
  ctx.setLineDash([4, 34]);
  ellipse(ctx, isl.x, isl.y - 4, isl.rx * 0.58, isl.ry * 0.56);
  ctx.stroke();
  ctx.setLineDash([]);
  // Plaza tengah berubin.
  ctx.fillStyle = '#e6cf9f';
  ellipse(ctx, isl.x, isl.y - 4, 150, 108);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 5;
  ellipse(ctx, isl.x, isl.y - 4, 150, 108);
  ctx.stroke();
  ellipse(ctx, isl.x, isl.y - 4, 96, 66);
  ctx.stroke();
  ellipse(ctx, isl.x, isl.y - 4, 46, 32);
  ctx.stroke();
  ctx.restore();
}

// Dermaga papan kayu dengan tiang, tali, dan lentera ujung.
function drawDock(ctx, isl, time) {
  const d = dockPoint(isl);
  const sx = isl.x + Math.cos(isl.dockAngle) * isl.rx * 0.5;
  const sy = isl.y + Math.sin(isl.dockAngle) * isl.ry * 0.5;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(30,70,90,0.35)';
  ctx.lineWidth = 76;
  ctx.beginPath();
  ctx.moveTo(sx, sy + 12);
  ctx.lineTo(d.x, d.y + 12);
  ctx.stroke();
  ctx.strokeStyle = '#a9713a';
  ctx.lineWidth = 68;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(d.x, d.y);
  ctx.stroke();
  ctx.strokeStyle = '#c08547';
  ctx.lineWidth = 54;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(d.x, d.y);
  ctx.stroke();
  // Garis papan melintang.
  ctx.strokeStyle = 'rgba(90,55,25,0.6)';
  ctx.lineWidth = 4;
  const len = Math.hypot(d.x - sx, d.y - sy);
  const ux = (d.x - sx) / len;
  const uy = (d.y - sy) / len;
  for (let t = 24; t < len; t += 34) {
    const px = sx + ux * t;
    const py = sy + uy * t;
    ctx.beginPath();
    ctx.moveTo(px - uy * 30, py + ux * 30);
    ctx.lineTo(px + uy * 30, py - ux * 30);
    ctx.stroke();
  }
  // Tiang pancang + lentera di ujung dermaga.
  for (const side of [-1, 1]) {
    const px = d.x - uy * 34 * side;
    const py = d.y + ux * 34 * side;
    ctx.fillStyle = '#7c4a21';
    ellipse(ctx, px, py, 11, 11);
    ctx.fill();
    ctx.fillStyle = '#96613a';
    ellipse(ctx, px - 2, py - 3, 7, 7);
    ctx.fill();
  }
  const glow = 0.6 + 0.4 * Math.sin(time * 3 + isl.x);
  ctx.fillStyle = `rgba(255,205,80,${0.35 * glow})`;
  ellipse(ctx, d.x, d.y - 46, 34, 34);
  ctx.fill();
  ctx.fillStyle = '#5b3a17';
  ctx.fillRect(d.x - 3, d.y - 44, 6, 44);
  ctx.fillStyle = '#ffd166';
  rr(ctx, d.x - 11, d.y - 66, 22, 26, 6);
  ctx.fill();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

// ---------- bangunan kota ----------
function stripedAwning(ctx, x, y, w, h, color) {
  ctx.save();
  rr(ctx, x, y, w, h, 6);
  ctx.clip();
  const stripeW = 16;
  for (let i = 0; i * stripeW < w + stripeW; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? color : '#fff8e6';
    ctx.beginPath();
    ctx.moveTo(x + i * stripeW, y);
    ctx.lineTo(x + (i + 1) * stripeW, y);
    ctx.lineTo(x + (i + 1) * stripeW - 5, y + h);
    ctx.lineTo(x + i * stripeW - 5, y + h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(90,55,25,0.55)';
  ctx.lineWidth = 2.5;
  rr(ctx, x, y, w, h, 6);
  ctx.stroke();
  // Renda scallop di tepi bawah awning.
  ctx.fillStyle = color;
  for (let cx = x + 9; cx < x + w - 4; cx += 18) {
    ellipse(ctx, cx, y + h, 9, 7);
    ctx.fill();
  }
  ctx.restore();
}

function drawBuilding(ctx, b, time) {
  const { x, y, w, h } = b;
  shadow(ctx, x, y + h * 0.34, w * 0.58, h * 0.3, 0.26);
  ctx.save();
  // Dinding depan.
  const wallG = ctx.createLinearGradient(x, y - h * 0.2, x, y + h * 0.5);
  wallG.addColorStop(0, b.wall);
  wallG.addColorStop(1, '#e8d3ae');
  ctx.fillStyle = wallG;
  rr(ctx, x - w / 2, y - h * 0.18, w, h * 0.68, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,85,45,0.5)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Atap trapesium jenuh dengan bubungan dan garis genting.
  const roofTop = y - h * 0.86;
  const roofBot = y - h * 0.1;
  const roofG = ctx.createLinearGradient(x, roofTop, x, roofBot);
  roofG.addColorStop(0, b.roof);
  roofG.addColorStop(1, shade(b.roof, -38));
  ctx.fillStyle = roofG;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.34, roofTop);
  ctx.lineTo(x + w * 0.34, roofTop);
  ctx.lineTo(x + w * 0.6, roofBot);
  ctx.lineTo(x - w * 0.6, roofBot);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,40,20,0.55)';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  // Garis genting horizontal.
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i += 1) {
    const t = i / 4;
    const ly = roofTop + (roofBot - roofTop) * t;
    const half = w * (0.34 + 0.26 * t);
    ctx.beginPath();
    ctx.moveTo(x - half + 6, ly);
    ctx.lineTo(x + half - 6, ly);
    ctx.stroke();
  }
  // Bubungan atap.
  ctx.fillStyle = shade(b.roof, 34);
  rr(ctx, x - w * 0.37, roofTop - 9, w * 0.74, 16, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,40,20,0.5)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Cerobong + asap melayang.
  if (b.chimney) {
    const cx = x + w * 0.26;
    ctx.fillStyle = '#b08968';
    ctx.fillRect(cx - 10, roofTop - 30, 20, 34);
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(cx - 13, roofTop - 36, 26, 9);
    for (let i = 0; i < 3; i += 1) {
      const ph = (time * 0.35 + b.seed * 0.01 + i / 3) % 1;
      ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - ph)})`;
      ellipse(ctx, cx + ph * 26, roofTop - 44 - ph * 44, 8 + ph * 13, 7 + ph * 10);
      ctx.fill();
    }
  }

  // Papan nama toko besar di bawah atap.
  if (b.sign) {
    const sw = Math.min(w * 0.92, 30 + b.sign.length * 17);
    ctx.fillStyle = '#7c4a21';
    rr(ctx, x - sw / 2, y - h * 0.16, sw, 30, 7);
    ctx.fill();
    ctx.fillStyle = '#96613a';
    rr(ctx, x - sw / 2 + 3, y - h * 0.16 + 3, sw - 6, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '900 19px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.sign, x, y - h * 0.16 + 16);
  }

  // Jendela menyala berbingkai.
  const winY = y + h * 0.06;
  const cols = b.floors > 1 ? [-0.32, 0, 0.32] : [-0.3, 0.3];
  for (const c of cols) {
    const wx = x + w * c;
    ctx.fillStyle = '#8a5a2b';
    rr(ctx, wx - 15, winY - 17, 30, 36, 5);
    ctx.fill();
    const wg = ctx.createLinearGradient(wx, winY - 14, wx, winY + 16);
    wg.addColorStop(0, '#fff3b0');
    wg.addColorStop(1, '#ffb703');
    ctx.fillStyle = wg;
    rr(ctx, wx - 11, winY - 13, 22, 28, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(138,90,43,0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(wx, winY - 13);
    ctx.lineTo(wx, winY + 15);
    ctx.moveTo(wx - 11, winY + 1);
    ctx.lineTo(wx + 11, winY + 1);
    ctx.stroke();
  }

  // Pintu + awning bergaris di depan toko.
  ctx.fillStyle = '#7c4a21';
  rr(ctx, x - 17, y + h * 0.16, 34, h * 0.34, 6);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ellipse(ctx, x + 9, y + h * 0.33, 4, 4);
  ctx.fill();
  stripedAwning(ctx, x - w * 0.44, y + h * 0.12, w * 0.88, 26, b.awning);
  ctx.restore();
}

// Menggelapkan/menerangkan warna hex.
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255);
  const g = clamp(((n >> 8) & 0xff) + amt, 0, 255);
  const b = clamp((n & 0xff) + amt, 0, 255);
  return `rgb(${r},${g},${b})`;
}

// ---------- kios pasar ----------
function drawStall(ctx, s, time) {
  const { x, y, w } = s;
  shadow(ctx, x, y + 34, w * 0.58, 20, 0.24);
  ctx.save();
  // Tiang kios.
  ctx.strokeStyle = '#7c4a21';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + side * w * 0.46, y + 38);
    ctx.lineTo(x + side * w * 0.46, y - 44);
    ctx.stroke();
  }
  // Meja dagangan + tumpukan barang warna-warni.
  ctx.fillStyle = '#a9713a';
  rr(ctx, x - w / 2, y + 2, w, 40, 6);
  ctx.fill();
  ctx.fillStyle = '#c08547';
  rr(ctx, x - w / 2, y + 2, w, 14, 6);
  ctx.fill();
  for (let i = 0; i < 7; i += 1) {
    const gx = x - w * 0.4 + i * (w * 0.8 / 6);
    const gy = y - 4 - (i % 2) * 9;
    ctx.fillStyle = i % 3 === 0 ? '#ffd166' : s.goods;
    ellipse(ctx, gx, gy, 13, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ellipse(ctx, gx - 4, gy - 4, 5, 4);
    ctx.fill();
  }
  // Kanopi bergaris besar.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - w * 0.62, y - 34);
  ctx.lineTo(x - w * 0.4, y - 78);
  ctx.lineTo(x + w * 0.4, y - 78);
  ctx.lineTo(x + w * 0.62, y - 34);
  ctx.closePath();
  ctx.clip();
  const stripeW = 20;
  for (let i = -4; i < 8; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? s.stripe : '#fff8e6';
    ctx.fillRect(x + i * stripeW, y - 84, stripeW, 56);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(90,55,25,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.62, y - 34);
  ctx.lineTo(x - w * 0.4, y - 78);
  ctx.lineTo(x + w * 0.4, y - 78);
  ctx.lineTo(x + w * 0.62, y - 34);
  ctx.closePath();
  ctx.stroke();
  // Renda + lampion gantung bergoyang.
  ctx.fillStyle = s.stripe;
  for (let cx = x - w * 0.55; cx < x + w * 0.58; cx += 19) {
    ellipse(ctx, cx, y - 32, 10, 8);
    ctx.fill();
  }
  for (const side of [-1, 0, 1]) {
    const lx = x + side * w * 0.34 + Math.sin(time * 2 + s.seed + side) * 3;
    ctx.strokeStyle = 'rgba(90,55,25,0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(lx, y - 32);
    ctx.lineTo(lx, y - 16);
    ctx.stroke();
    ctx.fillStyle = side === 0 ? '#ffd166' : '#ff6b6b';
    ellipse(ctx, lx, y - 6, 10, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ellipse(ctx, lx - 3, y - 10, 4, 5);
    ctx.fill();
  }
  // Peti di depan kios.
  drawCrate(ctx, x - w * 0.52, y + 52, 30);
  drawCrate(ctx, x + w * 0.5, y + 54, 26);
  ctx.restore();
}

function drawCrate(ctx, x, y, s) {
  ctx.save();
  shadow(ctx, x, y + s * 0.42, s * 0.55, s * 0.22, 0.22);
  ctx.fillStyle = '#c08547';
  rr(ctx, x - s / 2, y - s / 2, s, s, 4);
  ctx.fill();
  ctx.fillStyle = '#d99a58';
  rr(ctx, x - s / 2, y - s / 2, s, s * 0.34, 4);
  ctx.fill();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 3;
  rr(ctx, x - s / 2, y - s / 2, s, s, 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - s / 2, y - s / 2);
  ctx.lineTo(x + s / 2, y + s / 2);
  ctx.moveTo(x + s / 2, y - s / 2);
  ctx.lineTo(x - s / 2, y + s / 2);
  ctx.stroke();
  ctx.restore();
}

function drawBarrel(ctx, x, y, s = 30) {
  ctx.save();
  shadow(ctx, x, y + s * 0.5, s * 0.5, s * 0.2, 0.22);
  const g = ctx.createLinearGradient(x - s / 2, y, x + s / 2, y);
  g.addColorStop(0, '#8a5a2b');
  g.addColorStop(0.5, '#c08547');
  g.addColorStop(1, '#7c4a21');
  ctx.fillStyle = g;
  rr(ctx, x - s / 2, y - s * 0.62, s, s * 1.24, s * 0.32);
  ctx.fill();
  ctx.fillStyle = '#d99a58';
  ellipse(ctx, x, y - s * 0.62, s / 2, s * 0.18);
  ctx.fill();
  ctx.strokeStyle = '#5b3a17';
  ctx.lineWidth = 3.5;
  for (const t of [-0.32, 0.05, 0.42]) {
    ctx.beginPath();
    ctx.moveTo(x - s / 2 + 2, y + s * t);
    ctx.lineTo(x + s / 2 - 2, y + s * t);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------- pohon ----------
function drawTree(ctx, t, time) {
  const s = t.s;
  shadow(ctx, t.x, t.y + 10 * s, 44 * s, 16 * s, 0.24);
  ctx.save();
  if (t.kind === 'palm') {
    // Batang melengkung + pelepah besar.
    ctx.strokeStyle = '#96613a';
    ctx.lineWidth = 11 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(t.x, t.y + 14 * s);
    ctx.quadraticCurveTo(t.x + 14 * s, t.y - 40 * s, t.x + 30 * s, t.y - 82 * s);
    ctx.stroke();
    const topX = t.x + 30 * s;
    const topY = t.y - 82 * s;
    ctx.strokeStyle = '#2e9e57';
    ctx.lineWidth = 8 * s;
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2 + Math.sin(time * 1.3 + t.seed) * 0.05;
      const ex = topX + Math.cos(a) * 62 * s;
      const ey = topY + Math.sin(a) * 26 * s + 20 * s;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(
        topX + Math.cos(a) * 40 * s, topY + Math.sin(a) * 16 * s - 16 * s,
        ex, ey,
      );
      ctx.stroke();
    }
    ctx.fillStyle = '#7c4a21';
    for (const dx of [-9, 2, 12]) {
      ellipse(ctx, topX + dx * s, topY + 10 * s, 8 * s, 8 * s);
      ctx.fill();
    }
  } else {
    // Batang + kanopi berlapis dengan buah.
    ctx.fillStyle = '#7c4a21';
    rr(ctx, t.x - 8 * s, t.y - 34 * s, 16 * s, 48 * s, 6 * s);
    ctx.fill();
    const sway = Math.sin(time * 1.1 + t.seed) * 3;
    const blobs = [
      [0, -78, 52], [-38, -58, 38], [38, -58, 38],
      [-20, -96, 36], [22, -98, 36], [0, -112, 34],
    ];
    for (const [bx, by, br] of blobs) {
      const g = ctx.createRadialGradient(
        t.x + (bx - 12) * s + sway, t.y + (by - 12) * s, 6,
        t.x + bx * s + sway, t.y + by * s, br * s,
      );
      g.addColorStop(0, shade(t.hue, 42));
      g.addColorStop(1, t.hue);
      ctx.fillStyle = g;
      ellipse(ctx, t.x + bx * s + sway, t.y + by * s, br * s, br * 0.86 * s);
      ctx.fill();
    }
    ctx.fillStyle = '#ff8c42';
    for (let i = 0; i < 8; i += 1) {
      const a = hash(t.seed + i * 7) * Math.PI * 2;
      const r = 26 + hash(t.seed + i * 13) * 34;
      ellipse(
        ctx,
        t.x + Math.cos(a) * r * s + sway,
        t.y - 78 * s + Math.sin(a) * r * 0.7 * s,
        6 * s, 6 * s,
      );
      ctx.fill();
    }
  }
  ctx.restore();
}

// ---------- properti kecil ----------
function drawProp(ctx, p, time) {
  ctx.save();
  if (p.kind === 'crate') {
    drawCrate(ctx, p.x, p.y, 34);
    if (hash(p.seed) < 0.4) drawCrate(ctx, p.x + 6, p.y - 30, 28);
  } else if (p.kind === 'barrel') {
    drawBarrel(ctx, p.x, p.y, 32);
    if (hash(p.seed) < 0.35) drawBarrel(ctx, p.x + 34, p.y + 6, 27);
  } else if (p.kind === 'sack') {
    shadow(ctx, p.x, p.y + 14, 24, 9, 0.22);
    ctx.fillStyle = '#e0c08a';
    ellipse(ctx, p.x, p.y, 24, 27);
    ctx.fill();
    ctx.fillStyle = '#c9a86a';
    ellipse(ctx, p.x, p.y - 26, 11, 9);
    ctx.fill();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x - 12, p.y - 18);
    ctx.lineTo(p.x + 12, p.y - 18);
    ctx.stroke();
  } else if (p.kind === 'lamp') {
    shadow(ctx, p.x, p.y + 4, 16, 7, 0.2);
    ctx.strokeStyle = '#4a3721';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + 4);
    ctx.lineTo(p.x, p.y - 74);
    ctx.stroke();
    const glow = 0.55 + 0.45 * Math.sin(time * 2.6 + p.seed);
    ctx.fillStyle = `rgba(255,205,80,${0.3 * glow})`;
    ellipse(ctx, p.x, p.y - 86, 36, 36);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ellipse(ctx, p.x, p.y - 86, 14, 17);
    ctx.fill();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 3;
    ellipse(ctx, p.x, p.y - 86, 14, 17);
    ctx.stroke();
    ctx.fillStyle = '#e2483d';
    ctx.beginPath();
    ctx.moveTo(p.x - 17, p.y - 98);
    ctx.lineTo(p.x + 17, p.y - 98);
    ctx.lineTo(p.x, p.y - 116);
    ctx.closePath();
    ctx.fill();
  } else if (p.kind === 'flag') {
    // Tiang bendera segitiga warna-warni (umbul-umbul festival).
    ctx.strokeStyle = '#7c4a21';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + 6);
    ctx.lineTo(p.x, p.y - 96);
    ctx.stroke();
    const wave = Math.sin(time * 4 + p.seed) * 5;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 96);
    ctx.quadraticCurveTo(p.x + 30, p.y - 90 + wave, p.x + 56, p.y - 80 + wave);
    ctx.quadraticCurveTo(p.x + 28, p.y - 72 + wave, p.x, p.y - 62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ellipse(ctx, p.x, p.y - 100, 6, 6);
    ctx.fill();
  }
  ctx.restore();
}

function drawRock(ctx, r, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 5;
  ctx.setLineDash([22, 16]);
  ctx.lineDashOffset = -time * 18;
  ellipse(ctx, r.x, r.y + 8, 46 * r.s, 20 * r.s);
  ctx.stroke();
  ctx.setLineDash([]);
  const g = ctx.createLinearGradient(r.x, r.y - 40 * r.s, r.x, r.y + 16 * r.s);
  g.addColorStop(0, '#b8c4cc');
  g.addColorStop(1, '#7d8f99');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(r.x - 42 * r.s, r.y + 14 * r.s);
  ctx.lineTo(r.x - 22 * r.s, r.y - 26 * r.s);
  ctx.lineTo(r.x + 4 * r.s, r.y - 42 * r.s);
  ctx.lineTo(r.x + 30 * r.s, r.y - 18 * r.s);
  ctx.lineTo(r.x + 44 * r.s, r.y + 14 * r.s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.moveTo(r.x - 22 * r.s, r.y - 26 * r.s);
  ctx.lineTo(r.x + 4 * r.s, r.y - 42 * r.s);
  ctx.lineTo(r.x + 12 * r.s, r.y - 10 * r.s);
  ctx.lineTo(r.x - 8 * r.s, r.y - 8 * r.s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---------- landmark tiap pulau ----------
function drawLandmark(ctx, isl, time) {
  const x = isl.x;
  const y = isl.y - 10;
  ctx.save();
  if (isl.landmark === 'lighthouse') {
    shadow(ctx, x, y + 66, 78, 26, 0.26);
    // Menara belang merah-putih utuh menjulang.
    const topY = y - 300;
    for (let i = 0; i < 6; i += 1) {
      const t0 = i / 6;
      const t1 = (i + 1) / 6;
      const w0 = 62 - t0 * 26;
      const w1 = 62 - t1 * 26;
      const y0 = y + 64 - t0 * 330;
      const y1 = y + 64 - t1 * 330;
      ctx.fillStyle = i % 2 === 0 ? '#e2483d' : '#fff8e6';
      ctx.beginPath();
      ctx.moveTo(x - w0, y0);
      ctx.lineTo(x + w0, y0);
      ctx.lineTo(x + w1, y1);
      ctx.lineTo(x - w1, y1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(90,40,30,0.35)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    // Jendela menara.
    ctx.fillStyle = '#264653';
    for (const wy of [y - 60, y - 140, y - 215]) {
      rr(ctx, x - 11, wy, 22, 30, 9);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      rr(ctx, x - 7, wy + 4, 14, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#264653';
    }
    // Ruang lampu + kubah + berkas cahaya berputar.
    const beam = Math.sin(time * 0.7) * 0.5;
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(x, topY - 34);
    ctx.lineTo(x + Math.cos(beam) * 460, topY - 34 + Math.sin(beam) * 150 - 60);
    ctx.lineTo(x + Math.cos(beam) * 460, topY - 34 + Math.sin(beam) * 150 + 60);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#264653';
    rr(ctx, x - 48, topY - 8, 96, 20, 8);
    ctx.fill();
    const lampG = ctx.createRadialGradient(x, topY - 38, 4, x, topY - 38, 44);
    lampG.addColorStop(0, '#fffbe6');
    lampG.addColorStop(1, '#ffb703');
    ctx.fillStyle = lampG;
    rr(ctx, x - 34, topY - 66, 68, 58, 10);
    ctx.fill();
    ctx.strokeStyle = '#264653';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, topY - 66);
    ctx.lineTo(x, topY - 8);
    ctx.stroke();
    ctx.fillStyle = '#e2483d';
    ctx.beginPath();
    ctx.moveTo(x - 46, topY - 66);
    ctx.lineTo(x + 46, topY - 66);
    ctx.lineTo(x, topY - 122);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ellipse(ctx, x, topY - 128, 9, 9);
    ctx.fill();
    // Pintu dasar + bendera.
    ctx.fillStyle = '#7c4a21';
    rr(ctx, x - 18, y + 14, 36, 52, 14);
    ctx.fill();
  } else if (isl.landmark === 'volcano') {
    shadow(ctx, x, y + 120, 300, 70, 0.28);
    // Kerucut gunung besar dengan aliran lava menyala.
    const cone = ctx.createLinearGradient(x - 300, y, x + 300, y);
    cone.addColorStop(0, '#8d6e63');
    cone.addColorStop(0.5, '#a1887f');
    cone.addColorStop(1, '#6d4c41');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(x - 320, y + 130);
    ctx.quadraticCurveTo(x - 150, y - 150, x - 78, y - 252);
    ctx.lineTo(x + 78, y - 252);
    ctx.quadraticCurveTo(x + 170, y - 140, x + 320, y + 130);
    ctx.closePath();
    ctx.fill();
    // Hutan di kaki gunung.
    ctx.fillStyle = '#3f9950';
    ctx.beginPath();
    ctx.moveTo(x - 320, y + 130);
    ctx.quadraticCurveTo(x - 210, y - 30, x - 120, y + 44);
    ctx.quadraticCurveTo(x, y + 96, x + 130, y + 40);
    ctx.quadraticCurveTo(x + 230, y - 24, x + 320, y + 130);
    ctx.closePath();
    ctx.fill();
    // Kawah + lava.
    ctx.fillStyle = '#5d4037';
    ellipse(ctx, x, y - 252, 86, 30);
    ctx.fill();
    const lava = ctx.createRadialGradient(x, y - 254, 4, x, y - 254, 76);
    lava.addColorStop(0, '#fff3b0');
    lava.addColorStop(0.45, '#fb8500');
    lava.addColorStop(1, '#d00000');
    ctx.fillStyle = lava;
    ellipse(ctx, x, y - 254, 70, 23);
    ctx.fill();
    // Aliran lava menuruni lereng.
    ctx.strokeStyle = '#fb8500';
    ctx.lineWidth = 17;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 18, y - 238);
    ctx.quadraticCurveTo(x - 66, y - 120, x - 44, y + 30);
    ctx.stroke();
    ctx.strokeStyle = '#ffb703';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x - 18, y - 238);
    ctx.quadraticCurveTo(x - 62, y - 120, x - 42, y + 24);
    ctx.stroke();
    ctx.strokeStyle = '#fb8500';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(x + 34, y - 240);
    ctx.quadraticCurveTo(x + 96, y - 130, x + 82, y - 6);
    ctx.stroke();
    // Asap kawah.
    for (let i = 0; i < 5; i += 1) {
      const ph = (time * 0.22 + i / 5) % 1;
      ctx.fillStyle = `rgba(240,240,240,${0.55 * (1 - ph)})`;
      ellipse(ctx, x + ph * 90, y - 286 - ph * 130, 26 + ph * 44, 20 + ph * 32);
      ctx.fill();
    }
    // Batu bara menyala di kaki gunung.
    ctx.fillStyle = '#fb8500';
    for (let i = 0; i < 9; i += 1) {
      const bx = x - 240 + hash(i * 3.3) * 480;
      const by = y + 92 + hash(i * 7.7) * 44;
      ellipse(ctx, bx, by, 10, 8);
      ctx.fill();
    }
  } else if (isl.landmark === 'market') {
    shadow(ctx, x, y + 84, 210, 40, 0.26);
    // Gerbang pasar raksasa dua tiang + atap bertingkat.
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#c93b2e';
      rr(ctx, x + side * 168 - 26, y - 150, 52, 236, 10);
      ctx.fill();
      ctx.fillStyle = '#e2483d';
      rr(ctx, x + side * 168 - 26, y - 150, 20, 236, 10);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ellipse(ctx, x + side * 168, y - 96, 17, 17);
      ctx.fill();
      ellipse(ctx, x + side * 168, y - 16, 17, 17);
      ctx.fill();
    }
    // Atap gerbang melengkung.
    const roofG = ctx.createLinearGradient(x, y - 268, x, y - 170);
    roofG.addColorStop(0, '#0e9594');
    roofG.addColorStop(1, '#0b6e6d');
    ctx.fillStyle = roofG;
    ctx.beginPath();
    ctx.moveTo(x - 268, y - 168);
    ctx.quadraticCurveTo(x, y - 286, x + 268, y - 168);
    ctx.lineTo(x + 228, y - 140);
    ctx.quadraticCurveTo(x, y - 232, x - 228, y - 140);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,70,70,0.6)';
    ctx.lineWidth = 4;
    ctx.stroke();
    // Papan nama gerbang.
    ctx.fillStyle = '#7c4a21';
    rr(ctx, x - 168, y - 196, 336, 58, 12);
    ctx.fill();
    ctx.fillStyle = '#96613a';
    rr(ctx, x - 160, y - 188, 320, 42, 9);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '900 34px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PASAR APUNG', x, y - 166);
    // Rentengan lampion + bendera segitiga di bawah gerbang.
    for (let row = 0; row < 2; row += 1) {
      const ly = y - 118 + row * 44;
      ctx.strokeStyle = 'rgba(90,55,25,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 168, ly);
      ctx.quadraticCurveTo(x, ly + 40, x + 168, ly);
      ctx.stroke();
      for (let i = 0; i <= 8; i += 1) {
        const t = i / 8;
        const lx = x - 168 + t * 336;
        const sag = Math.sin(t * Math.PI) * 20;
        const sway = Math.sin(time * 2.4 + i + row * 3) * 3;
        if (row === 0) {
          ctx.fillStyle = ['#ff6b6b', '#ffd166', '#ff8fab'][i % 3];
          ellipse(ctx, lx + sway, ly + sag + 16, 13, 16);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ellipse(ctx, lx + sway - 4, ly + sag + 10, 5, 6);
          ctx.fill();
        } else {
          ctx.fillStyle = ['#e2483d', '#f5b921', '#2ea86b', '#1f9db4', '#d94f8e'][i % 5];
          ctx.beginPath();
          ctx.moveTo(lx - 15, ly + sag);
          ctx.lineTo(lx + 15, ly + sag);
          ctx.lineTo(lx + sway, ly + sag + 30);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    drawCrate(ctx, x - 120, y + 74, 44);
    drawCrate(ctx, x - 66, y + 80, 38);
    drawBarrel(ctx, x + 104, y + 72, 42);
    drawBarrel(ctx, x + 152, y + 80, 36);
  } else if (isl.landmark === 'windmill') {
    shadow(ctx, x, y + 84, 110, 30, 0.26);
    // Menara kincir batu + baling-baling berputar.
    ctx.fillStyle = '#e3d3ae';
    ctx.beginPath();
    ctx.moveTo(x - 76, y + 88);
    ctx.lineTo(x - 44, y - 190);
    ctx.lineTo(x + 44, y - 190);
    ctx.lineTo(x + 76, y + 88);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,90,50,0.5)';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.fillStyle = '#2ea86b';
    ctx.beginPath();
    ctx.moveTo(x - 62, y - 188);
    ctx.lineTo(x + 62, y - 188);
    ctx.lineTo(x, y - 268);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7c4a21';
    rr(ctx, x - 20, y + 26, 40, 62, 16);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    rr(ctx, x - 13, y - 120, 26, 34, 8);
    ctx.fill();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Baling-baling.
    const hubY = y - 196;
    ctx.save();
    ctx.translate(x, hubY);
    ctx.rotate(time * 0.55);
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#fff8e6';
      rr(ctx, 12, -17, 148, 34, 8);
      ctx.fill();
      ctx.strokeStyle = '#8a5a2b';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.fillStyle = '#e2483d';
      rr(ctx, 118, -17, 42, 34, 8);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#8a5a2b';
    ellipse(ctx, x, hubY, 17, 17);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ellipse(ctx, x, hubY, 9, 9);
    ctx.fill();
  } else if (isl.landmark === 'tower') {
    shadow(ctx, x, y + 78, 96, 28, 0.26);
    // Menara batu nelayan dengan jaring dan pelampung.
    const stone = ctx.createLinearGradient(x - 66, y, x + 66, y);
    stone.addColorStop(0, '#cfd8dc');
    stone.addColorStop(1, '#90a4ae');
    ctx.fillStyle = stone;
    rr(ctx, x - 64, y - 236, 128, 316, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(70,90,100,0.55)';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(70,90,100,0.35)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i += 1) {
      const ly = y - 190 + i * 48;
      ctx.beginPath();
      ctx.moveTo(x - 64, ly);
      ctx.lineTo(x + 64, ly);
      ctx.stroke();
    }
    // Mahkota menara + atap kerucut biru.
    ctx.fillStyle = '#78909c';
    rr(ctx, x - 80, y - 262, 160, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#1f6fb4';
    ctx.beginPath();
    ctx.moveTo(x - 72, y - 262);
    ctx.lineTo(x + 72, y - 262);
    ctx.lineTo(x, y - 356);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ellipse(ctx, x, y - 362, 10, 10);
    ctx.fill();
    // Jendela lengkung menyala + pintu.
    for (const wy of [y - 200, y - 120]) {
      ctx.fillStyle = '#264653';
      rr(ctx, x - 17, wy, 34, 48, 15);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      rr(ctx, x - 12, wy + 5, 24, 38, 11);
      ctx.fill();
    }
    ctx.fillStyle = '#5d4037';
    rr(ctx, x - 21, y + 16, 42, 64, 18);
    ctx.fill();
    // Pelampung penyelamat tergantung.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 13;
    ellipse(ctx, x + 84, y - 60, 24, 24);
    ctx.stroke();
    ctx.strokeStyle = '#e2483d';
    ctx.lineWidth = 13;
    for (const a of [0.4, 1.97, 3.54, 5.11]) {
      ctx.beginPath();
      ctx.arc(x + 84, y - 60, 24, a, a + 0.8);
      ctx.stroke();
    }
  } else if (isl.landmark === 'pagoda') {
    shadow(ctx, x, y + 88, 140, 34, 0.26);
    // Pagoda tiga tingkat beratap melengkung.
    const tiers = [
      { w: 196, top: y - 66, h: 150 },
      { w: 156, top: y - 196, h: 118 },
      { w: 116, top: y - 308, h: 100 },
    ];
    for (const tier of tiers) {
      ctx.fillStyle = '#fff3d6';
      rr(ctx, x - tier.w / 2 + 22, tier.top, tier.w - 44, tier.h, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(140,90,40,0.5)';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Jendela kisi merah.
      ctx.fillStyle = '#c93b2e';
      rr(ctx, x - 24, tier.top + 26, 48, 52, 6);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      rr(ctx, x - 18, tier.top + 32, 36, 40, 4);
      ctx.fill();
      // Atap melengkung ke atas di ujung.
      const roofG = ctx.createLinearGradient(x, tier.top - 62, x, tier.top + 8);
      roofG.addColorStop(0, '#2ea86b');
      roofG.addColorStop(1, '#1e7a4a');
      ctx.fillStyle = roofG;
      ctx.beginPath();
      ctx.moveTo(x - tier.w / 2 - 26, tier.top - 26);
      ctx.quadraticCurveTo(x, tier.top + 26, x + tier.w / 2 + 26, tier.top - 26);
      ctx.lineTo(x + tier.w / 2 - 6, tier.top - 58);
      ctx.quadraticCurveTo(x, tier.top - 18, x - tier.w / 2 + 6, tier.top - 58);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(20,90,55,0.6)';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      // Lonceng kecil di ujung atap.
      ctx.fillStyle = '#ffd166';
      ellipse(ctx, x - tier.w / 2 - 24, tier.top - 14, 8, 10);
      ctx.fill();
      ellipse(ctx, x + tier.w / 2 + 24, tier.top - 14, 8, 10);
      ctx.fill();
    }
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, y - 360);
    ctx.lineTo(x, y - 404);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ellipse(ctx, x, y - 412, 12, 12);
    ctx.fill();
    ctx.fillStyle = '#7c4a21';
    rr(ctx, x - 24, y + 22, 48, 64, 8);
    ctx.fill();
  } else if (isl.landmark === 'fort') {
    shadow(ctx, x, y + 92, 220, 44, 0.26);
    // Benteng batu dua menara + gerbang + bendera besar.
    ctx.fillStyle = '#b8a88e';
    rr(ctx, x - 190, y - 120, 380, 206, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(100,85,60,0.55)';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    // Celah benteng (merlon).
    ctx.fillStyle = '#a8977a';
    for (let mx = x - 190; mx < x + 170; mx += 42) {
      ctx.fillRect(mx, y - 148, 26, 32);
    }
    for (const side of [-1, 1]) {
      const tx = x + side * 176;
      const tg = ctx.createLinearGradient(tx - 54, y, tx + 54, y);
      tg.addColorStop(0, '#cfc0a4');
      tg.addColorStop(1, '#a8977a');
      ctx.fillStyle = tg;
      rr(ctx, tx - 54, y - 216, 108, 302, 14);
      ctx.fill();
      ctx.strokeStyle = 'rgba(100,85,60,0.55)';
      ctx.stroke();
      ctx.fillStyle = '#c93b2e';
      ctx.beginPath();
      ctx.moveTo(tx - 66, y - 212);
      ctx.lineTo(tx + 66, y - 212);
      ctx.lineTo(tx, y - 300);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#264653';
      rr(ctx, tx - 13, y - 168, 26, 40, 12);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      rr(ctx, tx - 8, y - 162, 16, 28, 8);
      ctx.fill();
    }
    // Gerbang lengkung + papan nama.
    ctx.fillStyle = '#5d4037';
    ctx.beginPath();
    ctx.moveTo(x - 52, y + 86);
    ctx.lineTo(x - 52, y - 16);
    ctx.quadraticCurveTo(x, y - 76, x + 52, y - 16);
    ctx.lineTo(x + 52, y + 86);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3e2723';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#7c4a21';
    rr(ctx, x - 104, y - 118, 208, 42, 9);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '900 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BENTENG LADA', x, y - 96);
    // Tiang bendera raksasa di tengah benteng.
    ctx.strokeStyle = '#5b3a17';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x, y - 120);
    ctx.lineTo(x, y - 330);
    ctx.stroke();
    const wave = Math.sin(time * 3.4) * 8;
    ctx.fillStyle = '#e2483d';
    ctx.beginPath();
    ctx.moveTo(x, y - 330);
    ctx.quadraticCurveTo(x + 62, y - 322 + wave, x + 124, y - 306 + wave);
    ctx.quadraticCurveTo(x + 60, y - 288 + wave, x, y - 272);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ellipse(ctx, x + 44, y - 302 + wave * 0.5, 15, 15);
    ctx.fill();
    // Meriam di depan gerbang.
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(x + side * 108, y + 84);
      ctx.fillStyle = '#37474f';
      rr(ctx, -34, -13, 68, 26, 12);
      ctx.fill();
      ctx.fillStyle = '#263238';
      ellipse(ctx, side * 34, 0, 13, 13);
      ctx.fill();
      ctx.fillStyle = '#7c4a21';
      ellipse(ctx, -16, 18, 15, 15);
      ctx.fill();
      ellipse(ctx, 18, 18, 15, 15);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
  // Label nama landmark + nama pulau.
  label(ctx, x, y + 128, isl.landmarkName, { size: 21 });
}

// ---------- perahu layar ----------
export function drawBoat(ctx, boat, time, opts = {}) {
  const scale = opts.scale || 1;
  const bob = Math.sin(time * 1.8 + (boat.phase || 0)) * 4;
  const x = boat.x;
  const y = boat.y + bob;
  ctx.save();
  // Jejak busa di buritan.
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 6 * scale;
  ctx.lineCap = 'round';
  const backX = x - Math.cos(boat.angle) * 150 * scale;
  const backY = y - Math.sin(boat.angle) * 150 * scale;
  ctx.beginPath();
  ctx.arc(backX, backY + 16 * scale, 44 * scale, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(backX, backY + 30 * scale, 70 * scale, Math.PI * 0.2, Math.PI * 0.8);
  ctx.stroke();
  shadow(ctx, x, y + 40 * scale, 150 * scale, 40 * scale, 0.28);

  // Lambung kayu besar searah hadap.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(boat.angle);
  ctx.scale(scale, scale);
  const hull = ctx.createLinearGradient(0, -52, 0, 52);
  hull.addColorStop(0, shade(boat.hull || '#8a5a2b', 34));
  hull.addColorStop(0.5, boat.hull || '#8a5a2b');
  hull.addColorStop(1, shade(boat.hull || '#8a5a2b', -34));
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(168, 0);
  ctx.quadraticCurveTo(96, -58, -70, -52);
  ctx.quadraticCurveTo(-152, -44, -164, 0);
  ctx.quadraticCurveTo(-152, 44, -70, 52);
  ctx.quadraticCurveTo(96, 58, 168, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5b3a17';
  ctx.lineWidth = 5;
  ctx.stroke();
  // Garis air emas + geladak.
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(158, 0);
  ctx.quadraticCurveTo(92, -50, -68, -44);
  ctx.quadraticCurveTo(-142, -38, -152, 0);
  ctx.quadraticCurveTo(-142, 38, -68, 44);
  ctx.quadraticCurveTo(92, 50, 158, 0);
  ctx.stroke();
  ctx.fillStyle = '#e0b978';
  ctx.beginPath();
  ctx.moveTo(138, 0);
  ctx.quadraticCurveTo(80, -40, -62, -36);
  ctx.quadraticCurveTo(-128, -30, -136, 0);
  ctx.quadraticCurveTo(-128, 30, -62, 36);
  ctx.quadraticCurveTo(80, 40, 138, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(138,90,43,0.55)';
  ctx.lineWidth = 3;
  for (let i = -3; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-120, i * 11);
    ctx.lineTo(120 - Math.abs(i) * 16, i * 11);
    ctx.stroke();
  }
  // Peti muatan + tong di geladak.
  ctx.fillStyle = '#c08547';
  rr(ctx, -118, -26, 42, 42, 5);
  ctx.fill();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-118, -26);
  ctx.lineTo(-76, 16);
  ctx.moveTo(-76, -26);
  ctx.lineTo(-118, 16);
  ctx.stroke();
  ctx.fillStyle = '#a9713a';
  ellipse(ctx, -52, 20, 19, 19);
  ctx.fill();
  ctx.strokeStyle = '#5b3a17';
  ctx.stroke();
  ellipse(ctx, -52, 20, 11, 11);
  ctx.stroke();
  // Haluan melengkung + lentera depan.
  ctx.strokeStyle = '#7c4a21';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(150, 0);
  ctx.quadraticCurveTo(186, -6, 192, -44);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ellipse(ctx, 192, -54, 12, 15);
  ctx.fill();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Tiang + layar segitiga raksasa tegak (gaya sampul).
  const mastX = x + Math.cos(boat.angle) * 18 * scale;
  const mastBase = y + Math.sin(boat.angle) * 18 * scale;
  const mastTop = mastBase - 300 * scale;
  const sailDir = Math.cos(boat.angle) >= 0 ? 1 : -1;
  ctx.save();
  // Layar utama membengkak tertiup angin.
  const sailG = ctx.createLinearGradient(mastX, mastTop, mastX + sailDir * 190 * scale, mastBase);
  sailG.addColorStop(0, '#ffffff');
  sailG.addColorStop(1, boat.sail || '#ffe9a8');
  ctx.fillStyle = sailG;
  ctx.beginPath();
  ctx.moveTo(mastX, mastTop + 12 * scale);
  ctx.quadraticCurveTo(
    mastX + sailDir * 196 * scale, mastBase - 150 * scale,
    mastX + sailDir * 168 * scale, mastBase - 26 * scale,
  );
  ctx.lineTo(mastX, mastBase - 26 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(138,90,43,0.65)';
  ctx.lineWidth = 4 * scale;
  ctx.stroke();
  // Garis jahitan layar + lambang matahari rempah.
  ctx.strokeStyle = 'rgba(180,140,90,0.5)';
  ctx.lineWidth = 2.5 * scale;
  for (let i = 1; i <= 3; i += 1) {
    const t = i / 4;
    const ly = mastTop + (mastBase - mastTop) * t;
    ctx.beginPath();
    ctx.moveTo(mastX, ly);
    ctx.quadraticCurveTo(
      mastX + sailDir * (60 + t * 110) * scale, ly + 16 * scale,
      mastX + sailDir * (40 + t * 128) * scale, ly + 30 * scale,
    );
    ctx.stroke();
  }
  const embX = mastX + sailDir * 66 * scale;
  const embY = mastBase - 150 * scale;
  ctx.fillStyle = '#f2762e';
  ellipse(ctx, embX, embY, 34 * scale, 34 * scale);
  ctx.fill();
  ctx.strokeStyle = '#e2483d';
  ctx.lineWidth = 5 * scale;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + time * 0.2;
    ctx.beginPath();
    ctx.moveTo(embX + Math.cos(a) * 40 * scale, embY + Math.sin(a) * 40 * scale);
    ctx.lineTo(embX + Math.cos(a) * 54 * scale, embY + Math.sin(a) * 54 * scale);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd166';
  ellipse(ctx, embX, embY, 20 * scale, 20 * scale);
  ctx.fill();
  // Layar depan kecil.
  ctx.fillStyle = 'rgba(255,248,230,0.96)';
  ctx.beginPath();
  ctx.moveTo(mastX, mastTop + 44 * scale);
  ctx.quadraticCurveTo(
    mastX - sailDir * 118 * scale, mastBase - 120 * scale,
    mastX - sailDir * 104 * scale, mastBase - 30 * scale,
  );
  ctx.lineTo(mastX, mastBase - 30 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(138,90,43,0.55)';
  ctx.lineWidth = 3.5 * scale;
  ctx.stroke();
  // Tiang, palang, tali-temali, bendera puncak.
  ctx.strokeStyle = '#7c4a21';
  ctx.lineWidth = 10 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(mastX, mastBase + 8 * scale);
  ctx.lineTo(mastX, mastTop);
  ctx.stroke();
  ctx.lineWidth = 6 * scale;
  ctx.beginPath();
  ctx.moveTo(mastX - 64 * scale, mastBase - 238 * scale);
  ctx.lineTo(mastX + 64 * scale, mastBase - 238 * scale);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(90,60,30,0.65)';
  ctx.lineWidth = 2.5 * scale;
  ctx.beginPath();
  ctx.moveTo(mastX, mastTop);
  ctx.lineTo(x + Math.cos(boat.angle) * 168 * scale, y + Math.sin(boat.angle) * 168 * scale);
  ctx.moveTo(mastX, mastTop);
  ctx.lineTo(x - Math.cos(boat.angle) * 158 * scale, y - Math.sin(boat.angle) * 158 * scale);
  ctx.stroke();
  const wave = Math.sin(time * 5 + (boat.phase || 0)) * 6 * scale;
  ctx.fillStyle = '#e2483d';
  ctx.beginPath();
  ctx.moveTo(mastX, mastTop);
  ctx.quadraticCurveTo(mastX + sailDir * 44 * scale, mastTop + 6 * scale + wave, mastX + sailDir * 82 * scale, mastTop + 20 * scale + wave);
  ctx.quadraticCurveTo(mastX + sailDir * 40 * scale, mastTop + 30 * scale + wave, mastX, mastTop + 38 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (opts.label) {
    label(ctx, x, y + 92 * scale, opts.label, {
      size: 23, bg: '#264653', fg: '#ffe9a8', border: '#ffd166',
    });
  }
  ctx.restore();
}

// ---------- karakter ----------
export function drawPerson(ctx, p, time, opts = {}) {
  const s = opts.scale || 1;
  const moving = opts.moving;
  const phase = p.phase || 0;
  const bob = moving ? Math.abs(Math.sin(phase)) * 6 * s : Math.sin(time * 2 + phase) * 2;
  const x = p.x;
  const y = p.y - bob;
  ctx.save();
  shadow(ctx, p.x, p.y + 26 * s, 30 * s, 11 * s, 0.3);
  if (opts.ring) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 5;
    ctx.setLineDash([14, 10]);
    ctx.lineDashOffset = -time * 30;
    ellipse(ctx, p.x, p.y + 26 * s, 44 * s, 17 * s);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const dir = p.dir || 1;
  // Kaki melangkah.
  const step = moving ? Math.sin(phase) * 15 * s : 0;
  ctx.strokeStyle = '#5b3a17';
  ctx.lineWidth = 11 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 8 * s, y + 8 * s);
  ctx.lineTo(x - 8 * s + step, y + 30 * s);
  ctx.moveTo(x + 8 * s, y + 8 * s);
  ctx.lineTo(x + 8 * s - step, y + 30 * s);
  ctx.stroke();
  // Sepatu.
  ctx.fillStyle = '#3e2723';
  ellipse(ctx, x - 8 * s + step + 4 * s, y + 32 * s, 10 * s, 6 * s);
  ctx.fill();
  ellipse(ctx, x + 8 * s - step + 4 * s, y + 32 * s, 10 * s, 6 * s);
  ctx.fill();
  // Badan tunik + sabuk + selempang.
  const bodyG = ctx.createLinearGradient(x, y - 44 * s, x, y + 14 * s);
  bodyG.addColorStop(0, shade(p.cloth, 26));
  bodyG.addColorStop(1, p.cloth);
  ctx.fillStyle = bodyG;
  rr(ctx, x - 24 * s, y - 46 * s, 48 * s, 60 * s, 16 * s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,35,15,0.45)';
  ctx.lineWidth = 3 * s;
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(x - 24 * s, y - 2 * s, 48 * s, 9 * s);
  ctx.strokeStyle = opts.sash || '#fff8e6';
  ctx.lineWidth = 9 * s;
  ctx.beginPath();
  ctx.moveTo(x - 18 * s, y - 42 * s);
  ctx.lineTo(x + 18 * s, y - 6 * s);
  ctx.stroke();
  // Lengan mengayun (atau mengangkat peti).
  ctx.strokeStyle = p.skin;
  ctx.lineWidth = 10 * s;
  const armSwing = moving ? Math.sin(phase) * 13 * s : 0;
  ctx.beginPath();
  if (opts.carry) {
    ctx.moveTo(x - 22 * s, y - 36 * s);
    ctx.lineTo(x - 26 * s, y - 78 * s);
    ctx.moveTo(x + 22 * s, y - 36 * s);
    ctx.lineTo(x + 26 * s, y - 78 * s);
  } else {
    ctx.moveTo(x - 22 * s, y - 36 * s);
    ctx.lineTo(x - 30 * s - armSwing * 0.4, y - 2 * s + armSwing);
    ctx.moveTo(x + 22 * s, y - 36 * s);
    ctx.lineTo(x + 30 * s + armSwing * 0.4, y - 2 * s - armSwing);
  }
  ctx.stroke();
  // Kepala + wajah ceria.
  ctx.fillStyle = p.skin;
  ellipse(ctx, x, y - 66 * s, 21 * s, 23 * s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,55,25,0.4)';
  ctx.lineWidth = 2.5 * s;
  ctx.stroke();
  ctx.fillStyle = '#33302e';
  ellipse(ctx, x - 7 * s + dir * 3 * s, y - 68 * s, 3 * s, 4.4 * s);
  ctx.fill();
  ellipse(ctx, x + 7 * s + dir * 3 * s, y - 68 * s, 3 * s, 4.4 * s);
  ctx.fill();
  ctx.strokeStyle = '#8a4b2a';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.arc(x + dir * 3 * s, y - 58 * s, 7 * s, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,130,130,0.55)';
  ellipse(ctx, x - 13 * s, y - 59 * s, 5 * s, 3.6 * s);
  ctx.fill();
  ellipse(ctx, x + 13 * s, y - 59 * s, 5 * s, 3.6 * s);
  ctx.fill();
  // Topi: caping lebar / topi jerami / ikat kepala.
  if (p.hat === 'straw' || opts.bigHat) {
    ctx.fillStyle = '#f2d894';
    ellipse(ctx, x, y - 84 * s, 38 * s, 13 * s);
    ctx.fill();
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 3 * s;
    ctx.stroke();
    ctx.fillStyle = '#e8c87a';
    ctx.beginPath();
    ctx.arc(x, y - 84 * s, 20 * s, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e2483d';
    ctx.fillRect(x - 20 * s, y - 90 * s, 40 * s, 8 * s);
  } else if (p.hat === 'cap') {
    ctx.fillStyle = p.cloth;
    ctx.beginPath();
    ctx.arc(x, y - 76 * s, 21 * s, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x + (dir > 0 ? 8 : -34) * s, y - 80 * s, 26 * s, 7 * s);
  } else if (p.hat === 'band') {
    ctx.fillStyle = '#e2483d';
    ctx.fillRect(x - 21 * s, y - 86 * s, 42 * s, 11 * s);
    ctx.beginPath();
    ctx.moveTo(x + 20 * s, y - 82 * s);
    ctx.lineTo(x + 36 * s, y - 66 * s);
    ctx.lineTo(x + 20 * s, y - 64 * s);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#3e2723';
    ctx.beginPath();
    ctx.arc(x, y - 72 * s, 21 * s, Math.PI * 1.02, Math.PI * 1.98);
    ctx.closePath();
    ctx.fill();
  }
  // Peti yang dibawa di atas kepala.
  if (opts.carry) {
    drawCrate(ctx, x, y - 108 * s, 44 * s);
  }
  ctx.restore();
  if (opts.label) {
    label(ctx, x, y - (opts.carry ? 152 : 122) * s, opts.label, {
      size: opts.labelSize || 22,
      bg: opts.labelBg || '#ffd166',
      fg: opts.labelFg || '#5b3a17',
      border: '#8a5a2b',
    });
  }
}

// Penanda misi besar ! / ? yang memantul dengan cincin denyut.
export function drawMarker(ctx, x, y, symbol, time, color) {
  const bounce = Math.abs(Math.sin(time * 3.2)) * 16;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  const ringR = 44 + Math.sin(time * 4) * 8;
  ellipse(ctx, x, y + 30, ringR, ringR * 0.36);
  ctx.stroke();
  ctx.fillStyle = 'rgba(30,45,60,0.3)';
  ellipse(ctx, x + 4, y - 78 - bounce + 6, 34, 34);
  ctx.fill();
  const g = ctx.createRadialGradient(x - 10, y - 92 - bounce, 6, x, y - 78 - bounce, 38);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, color);
  g.addColorStop(1, shade(color, -42));
  ctx.fillStyle = g;
  ellipse(ctx, x, y - 78 - bounce, 34, 34);
  ctx.fill();
  ctx.strokeStyle = '#fff8e6';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 50 - bounce);
  ctx.lineTo(x + 12, y - 50 - bounce);
  ctx.lineTo(x, y - 26 - bounce);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 46px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, x, y - 76 - bounce);
  ctx.restore();
}

// Rute emas tebal beranimasi dari pemain ke tujuan misi.
export function drawRoute(ctx, fromX, fromY, toX, toY, time) {
  ctx.save();
  ctx.lineCap = 'round';
  // Lengkung rute agar tidak menembus lurus membosankan.
  const mx = (fromX + toX) / 2;
  const my = (fromY + toY) / 2;
  const dx = toX - fromX;
  const dy = toY - fromY;
  const len = Math.hypot(dx, dy) || 1;
  const bend = Math.min(190, len * 0.16);
  const cx = mx - (dy / len) * bend;
  const cy = my + (dx / len) * bend;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.quadraticCurveTo(cx, cy, toX, toY);
  };
  ctx.strokeStyle = 'rgba(120,70,0,0.75)';
  ctx.lineWidth = 17;
  path();
  ctx.stroke();
  ctx.strokeStyle = '#ffb703';
  ctx.lineWidth = 12;
  path();
  ctx.stroke();
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 12;
  ctx.setLineDash([30, 34]);
  ctx.lineDashOffset = -time * 90;
  path();
  ctx.stroke();
  ctx.setLineDash([]);
  // Panah-panah arah di sepanjang rute.
  ctx.fillStyle = '#fff3b0';
  ctx.strokeStyle = 'rgba(120,70,0,0.8)';
  ctx.lineWidth = 2.5;
  for (let i = 1; i <= 5; i += 1) {
    const t = ((i / 6) + (time * 0.045) % (1 / 6)) % 1;
    const px = (1 - t) * (1 - t) * fromX + 2 * (1 - t) * t * cx + t * t * toX;
    const py = (1 - t) * (1 - t) * fromY + 2 * (1 - t) * t * cy + t * t * toY;
    const tx = 2 * (1 - t) * (cx - fromX) + 2 * t * (toX - cx);
    const ty = 2 * (1 - t) * (cy - fromY) + 2 * t * (toY - cy);
    const a = Math.atan2(ty, tx);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(17, 0);
    ctx.lineTo(-11, -12);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-11, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

// Burung camar kecil mengepak.
function drawBird(ctx, bird) {
  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.scale(bird.dir * bird.s, bird.s);
  ctx.strokeStyle = 'rgba(38,70,83,0.85)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const flap = bird.flap * 9;
  ctx.beginPath();
  ctx.moveTo(-20, flap);
  ctx.quadraticCurveTo(-8, -6 - flap, 0, 0);
  ctx.quadraticCurveTo(9, -6 - flap, 21, flap - 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ellipse(ctx, 0, 1, 9, 5.5);
  ctx.fill();
  ctx.fillStyle = '#fb8500';
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(16, 2);
  ctx.lineTo(8, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---------- komposisi satu frame dunia ----------
export function drawWorld(ctx, game) {
  const { world, cam, time, player, boat } = game;
  drawSea(ctx, cam, time);
  ctx.save();
  ctx.translate(VIEW_W / 2 - cam.x, VIEW_H / 2 - cam.y);

  const viewL = cam.x - VIEW_W / 2 - 420;
  const viewR = cam.x + VIEW_W / 2 + 420;
  const viewT = cam.y - VIEW_H / 2 - 520;
  const viewB = cam.y + VIEW_H / 2 + 320;
  const visible = (o) => o.x > viewL && o.x < viewR && o.y > viewT && o.y < viewB;

  for (const isl of ISLANDS) {
    if (isl.x + isl.rx * 1.3 < viewL || isl.x - isl.rx * 1.3 > viewR) continue;
    if (isl.y + isl.ry * 1.3 < viewT || isl.y - isl.ry * 1.3 > viewB) continue;
    drawIslandBase(ctx, isl, time);
  }
  for (const isl of ISLANDS) {
    if (!visible(isl) && Math.abs(isl.x - cam.x) > VIEW_W) continue;
    drawRoads(ctx, isl);
    drawDock(ctx, isl, time);
  }
  for (const rock of world.rocks) {
    if (visible(rock)) drawRock(ctx, rock, time);
  }

  // Penanda klik-untuk-bergerak.
  if (game.clickMark) {
    const m = game.clickMark;
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ellipse(ctx, m.x, m.y, 26 + Math.sin(time * 6) * 5, 12 + Math.sin(time * 6) * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ellipse(ctx, m.x, m.y, 7, 7);
    ctx.fill();
    ctx.restore();
  }

  // Objek darat digambar berurutan menurut y (kedalaman).
  const ground = [];
  for (const b of world.buildings) if (visible(b)) ground.push(['b', b]);
  for (const s of world.stalls) if (visible(s)) ground.push(['s', s]);
  for (const t of world.trees) if (visible(t)) ground.push(['t', t]);
  for (const p of world.props) if (visible(p)) ground.push(['p', p]);
  ground.sort((a, b) => a[1].y - b[1].y);
  for (const [kind, o] of ground) {
    if (kind === 'b') drawBuilding(ctx, o, time);
    else if (kind === 's') drawStall(ctx, o, time);
    else if (kind === 't') drawTree(ctx, o, time);
    else drawProp(ctx, o, time);
  }

  // Rute emas tebal di atas tanah, laut, dan atap kota agar selalu
  // terbaca jelas menuju tujuan misi.
  if (game.routeTarget) {
    drawRoute(
      ctx, player.x, player.y,
      game.routeTarget.x, game.routeTarget.y, time,
    );
  }

  // Landmark + papan nama pulau di dermaga.
  for (const isl of ISLANDS) {
    if (Math.abs(isl.x - cam.x) > VIEW_W * 0.95) continue;
    if (Math.abs(isl.y - cam.y) > VIEW_H * 0.95) continue;
    drawLandmark(ctx, isl, time);
    const d = dockPoint(isl);
    label(ctx, d.x, d.y - 96, isl.name, {
      size: 20, bg: '#264653', fg: '#ffe9a8', border: '#ffd166',
    });
  }

  // Perahu lalu lintas.
  for (const tb of world.traffic) {
    if (tb.x === undefined || !visible(tb)) continue;
    drawBoat(ctx, tb, time, { scale: 0.62 });
  }

  // Perahu pemain (selalu besar dan berlabel).
  drawBoat(ctx, boat, time, { scale: 1, label: 'PERAHU KAMU' });

  // NPC berjalan.
  for (const npc of world.npcs) {
    if (!visible(npc)) continue;
    const moving = Math.hypot(npc.tx - npc.x, npc.ty - npc.y) > 14;
    drawPerson(ctx, npc, time, {
      scale: 0.82, moving, carry: npc.carry,
    });
  }

  // Pemberi/penerima misi berdiri tetap dengan penanda besar.
  if (game.missionNpc) {
    const m = game.missionNpc;
    drawPerson(ctx, m, time, {
      scale: 1.02, moving: false, carry: m.carry,
      label: m.name, labelSize: 20, labelBg: '#fff8e6',
    });
    drawMarker(ctx, m.x, m.y - 40, m.symbol, time, m.color);
  }

  // Pemain paling depan, paling besar, berlabel bintang.
  if (!player.sailing) {
    drawPerson(ctx, player, time, {
      scale: 1.18,
      moving: player.moving,
      carry: player.carrying,
      ring: true,
      bigHat: true,
      sash: '#ffd166',
      label: '★ KAMU',
      labelSize: 24,
    });
  } else {
    // Pemain berdiri di geladak mengemudi perahu.
    const deck = {
      ...player,
      x: boat.x - Math.cos(boat.angle) * 52,
      y: boat.y - Math.sin(boat.angle) * 52 - 26,
    };
    drawPerson(ctx, deck, time, {
      scale: 1.05,
      moving: false,
      carry: player.carrying,
      bigHat: true,
      sash: '#ffd166',
      label: '★ KAMU',
      labelSize: 24,
    });
  }

  // Burung + bayangan awan melayang.
  for (const bird of world.birds) {
    if (bird.x !== undefined && visible(bird)) drawBird(ctx, bird);
  }
  ctx.fillStyle = 'rgba(30,70,90,0.13)';
  for (const cloud of world.clouds) {
    if (!visible(cloud)) continue;
    ellipse(ctx, cloud.x, cloud.y, 190 * cloud.s, 52 * cloud.s);
    ctx.fill();
    ellipse(ctx, cloud.x + 110 * cloud.s, cloud.y + 18 * cloud.s, 130 * cloud.s, 40 * cloud.s);
    ctx.fill();
    ellipse(ctx, cloud.x - 120 * cloud.s, cloud.y + 14 * cloud.s, 110 * cloud.s, 36 * cloud.s);
    ctx.fill();
  }

  // Partikel perayaan (koin/bintang beterbangan saat antar barang).
  if (game.particles) {
    for (const pt of game.particles) {
      ctx.save();
      ctx.globalAlpha = clamp(pt.life, 0, 1);
      ctx.fillStyle = pt.color;
      if (pt.star) {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.beginPath();
        for (let i = 0; i < 10; i += 1) {
          const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
          const r = i % 2 === 0 ? pt.size : pt.size * 0.45;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ellipse(ctx, pt.x, pt.y, pt.size, pt.size);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ellipse(ctx, pt.x - pt.size * 0.3, pt.y - pt.size * 0.3, pt.size * 0.35, pt.size * 0.35);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}
