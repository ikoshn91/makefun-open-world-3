// KOTA REMPAH — renderer canvas 2D. Prinsip visual: frame selalu padat.
// Bangunan, kios, pohon, kapal, dan karakter digambar BESAR dengan bayangan
// lembut, gradasi, papan nama, dan dekorasi, supaya tidak ada sudut kosong.

import { TAU, clamp, dist } from './config.js';
import { missionTarget } from './world.js';

export function viewScale(S, W, H) {
  return S.cam.zoom * Math.min(W / 1280, H / 800);
}
export function screenToWorld(S, W, H, sx, sy) {
  const sc = viewScale(S, W, H);
  return { x: S.cam.x + (sx - W / 2) / sc, y: S.cam.y + (sy - H / 2) / sc };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function ell(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}
function shadow(ctx, x, y, rx, ry) {
  ell(ctx, x + rx * 0.16, y + ry * 0.5, rx, ry, 'rgba(20,60,30,0.28)');
}
function labelPill(ctx, x, y, text, size, bg, fg) {
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  const w = ctx.measureText(text).width + size * 1.1;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  rr(ctx, x - w / 2 + 3, y - size * 0.78 + 4, w, size * 1.56, size * 0.78);
  ctx.fill();
  ctx.fillStyle = bg;
  rr(ctx, x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
}

export function render(ctx, S, W, H) {
  const sc = viewScale(S, W, H);
  const vw = W / sc, vh = H / sc;
  const left = S.cam.x - vw / 2, top = S.cam.y - vh / 2;
  drawSea(ctx, S, W, H, left, top, vw, vh);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(sc, sc);
  ctx.translate(-S.cam.x, -S.cam.y);
  const visible = S.islands.filter(
    (i) => dist(i.x, i.y, S.cam.x, S.cam.y) < i.r + Math.max(vw, vh) * 0.78,
  );
  for (const isl of visible) drawIslandGround(ctx, S, isl);
  drawRoute(ctx, S);
  for (const isl of visible) drawDock(ctx, S, isl);
  for (const b of S.traffic) {
    if (Math.abs(b.x - S.cam.x) < vw * 0.7 && Math.abs(b.y - S.cam.y) < vh * 0.7) {
      drawShip(ctx, S, b.x, b.y, b.angle, b.scale ?? 0.62, b.sail, b.hull, false);
    }
  }
  // Semua entitas tegak diurutkan per y supaya tumpang-tindih terasa dalam.
  const ents = [];
  for (const isl of visible) {
    ents.push({ y: isl.landmarkPt.y + 60, f: () => drawLandmark(ctx, S, isl) });
    for (const b of isl.buildings) ents.push({ y: b.y + b.h * 0.34, f: () => drawBuilding(ctx, S, b) });
    for (const s of isl.stalls) ents.push({ y: s.y + 44, f: () => drawStall(ctx, S, s) });
    for (const t of isl.trees) ents.push({ y: t.y + 8, f: () => drawTree(ctx, S, isl, t) });
    for (const p of isl.props) ents.push({ y: p.y + 10, f: () => drawProp(ctx, p) });
    for (const l of isl.lamps) ents.push({ y: l.y + 6, f: () => drawLamp(ctx, S, l) });
    for (const n of isl.npcs) ents.push({ y: n.y + 6, f: () => drawPerson(ctx, S, n, 1.0, false) });
  }
  if (!S.boat.aboard) {
    ents.push({ y: S.boat.y + 40, f: () => drawShip(ctx, S, S.boat.x, S.boat.y, S.boat.angle, 1.12, '#fff7e0', '#8a4b2a', true) });
  } else {
    ents.push({ y: S.boat.y + 44, f: () => drawShip(ctx, S, S.boat.x, S.boat.y, S.boat.angle, 1.12, '#fff7e0', '#8a4b2a', true) });
  }
  ents.sort((a, b) => a.y - b.y);
  for (const e of ents) e.f();
  // Pemain selalu paling depan: karakter terbesar, tidak pernah tertutup kios/pohon.
  if (!S.boat.aboard) drawPerson(ctx, S, S.player, 1.42, true);
  for (const isl of visible) drawBunting(ctx, S, isl);
  drawMarker(ctx, S);
  for (const p of S.particles) {
    ctx.globalAlpha = clamp(1 - p.life / p.max, 0, 1);
    ell(ctx, p.x, p.y, p.r, p.r, p.color);
  }
  ctx.globalAlpha = 1;
  for (const bird of S.birds) {
    if (Math.abs(bird.x - S.cam.x) < vw * 0.62 && Math.abs(bird.y - S.cam.y) < vh * 0.62) drawBird(ctx, S, bird);
  }
  for (const isl of visible) {
    if (!(S.mode === 'title' && isl.id === 'kota')) {
      labelPill(ctx, isl.plaza.x, isl.plaza.y - isl.plaza.r - 96, isl.name, 30, 'rgba(122,62,20,0.92)', '#fff7e0');
    }
    labelPill(ctx, isl.landmarkPt.x, isl.landmarkPt.y + 118, isl.landmark, 19, 'rgba(255,247,224,0.92)', '#7a3e14');
  }
  ctx.restore();
  // Vignette hangat tipis di tepi frame.
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
  vg.addColorStop(0, 'rgba(255,190,80,0)');
  vg.addColorStop(1, 'rgba(90,40,0,0.20)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}

function drawSea(ctx, S, W, H, left, top, vw, vh) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#19b8d6');
  g.addColorStop(0.55, '#0e9bc4');
  g.addColorStop(1, '#0777b6');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Petak gelombang + kilau deterministik dari koordinat dunia.
  const sc = W / vw;
  const step = 150;
  ctx.lineWidth = 4;
  for (let gx = Math.floor(left / step) * step; gx < left + vw + step; gx += step) {
    for (let gy = Math.floor(top / step) * step; gy < top + vh + step; gy += step) {
      const h = Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453;
      const frac = h - Math.floor(h);
      if (frac < 0.28) continue;
      const x = (gx + frac * 90 - left) * sc;
      const y = (gy + frac * 70 - top) * sc + Math.sin(S.time * 1.6 + frac * 20) * 3;
      ctx.strokeStyle = frac > 0.8 ? 'rgba(255,255,255,0.5)' : 'rgba(160,235,255,0.42)';
      ctx.beginPath();
      ctx.arc(x, y, (16 + frac * 22) * sc, Math.PI * 1.08, Math.PI * 1.72);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + 34 * sc, y + 12 * sc, (10 + frac * 14) * sc, Math.PI * 1.1, Math.PI * 1.7);
      ctx.stroke();
    }
  }
  // Arus besar lembut.
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 26;
  for (let i = 0; i < 5; i++) {
    const y = ((i * 613 + 200 - top) % (vh + 400)) * sc;
    ctx.beginPath();
    ctx.moveTo(-40, y);
    ctx.bezierCurveTo(W * 0.3, y - 60, W * 0.7, y + 60, W + 40, y - 20);
    ctx.stroke();
  }
}

function drawIslandGround(ctx, S, isl) {
  // Buih tepi air berdenyut.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 9;
  ctx.setLineDash([46, 30]);
  ctx.lineDashOffset = -S.time * 26;
  ctx.beginPath();
  ctx.ellipse(isl.x, isl.y, isl.r * 1.09, isl.r * 1.03, 0, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  // Pasir + rumput bergradasi.
  ell(ctx, isl.x, isl.y + 14, isl.r * 1.05, isl.r * 0.99, 'rgba(0,70,90,0.25)');
  const sand = ctx.createRadialGradient(isl.x, isl.y, isl.r * 0.4, isl.x, isl.y, isl.r * 1.05);
  sand.addColorStop(0, isl.sand);
  sand.addColorStop(1, '#f2c979');
  ell(ctx, isl.x, isl.y, isl.r * 1.05, isl.r * 0.99, sand);
  const grass = ctx.createRadialGradient(isl.x - isl.r * 0.2, isl.y - isl.r * 0.25, isl.r * 0.15, isl.x, isl.y, isl.r);
  grass.addColorStop(0, isl.grass[0]);
  grass.addColorStop(1, isl.grass[1]);
  ell(ctx, isl.x, isl.y, isl.r * 0.94, isl.r * 0.89, grass);
  for (const sp of isl.speckles) {
    ell(ctx, sp.x, sp.y, sp.r, sp.r * 0.62, sp.light ? 'rgba(255,255,190,0.20)' : 'rgba(10,80,30,0.18)');
  }
  drawThemeGround(ctx, S, isl);
  // Jalan batu: plaza -> dermaga, plaza -> landmark, cincin plaza.
  stonePath(ctx, isl.plaza.x, isl.plaza.y, isl.dockPt.x, isl.dockPt.y, 74);
  stonePath(ctx, isl.plaza.x, isl.plaza.y, isl.landmarkPt.x, isl.landmarkPt.y, 56);
  ctx.strokeStyle = 'rgba(214,164,96,0.9)';
  ctx.lineWidth = 44;
  ctx.beginPath();
  ctx.ellipse(isl.plaza.x, isl.plaza.y, isl.plaza.r * 1.06, isl.plaza.r * 0.96, 0, 0, TAU);
  ctx.stroke();
  // Plaza berpola + air mancur / monumen rempah di tengah.
  const pg = ctx.createRadialGradient(isl.plaza.x, isl.plaza.y, 10, isl.plaza.x, isl.plaza.y, isl.plaza.r);
  pg.addColorStop(0, '#f6d29a');
  pg.addColorStop(1, isl.plazaColor);
  ell(ctx, isl.plaza.x, isl.plaza.y, isl.plaza.r, isl.plaza.r * 0.9, pg);
  ctx.strokeStyle = 'rgba(146,90,40,0.45)';
  ctx.lineWidth = 4;
  for (const f of [0.82, 0.58, 0.34]) {
    ctx.beginPath();
    ctx.ellipse(isl.plaza.x, isl.plaza.y, isl.plaza.r * f, isl.plaza.r * f * 0.9, 0, 0, TAU);
    ctx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    ctx.beginPath();
    ctx.moveTo(isl.plaza.x + Math.cos(a) * isl.plaza.r * 0.2, isl.plaza.y + Math.sin(a) * isl.plaza.r * 0.18);
    ctx.lineTo(isl.plaza.x + Math.cos(a) * isl.plaza.r * 0.96, isl.plaza.y + Math.sin(a) * isl.plaza.r * 0.86);
    ctx.stroke();
  }
  // Air mancur plaza.
  ell(ctx, isl.plaza.x, isl.plaza.y + 8, 62, 30, 'rgba(90,50,20,0.3)');
  ell(ctx, isl.plaza.x, isl.plaza.y, 60, 34, '#8d6e63');
  ell(ctx, isl.plaza.x, isl.plaza.y - 4, 50, 27, '#29b6f6');
  ell(ctx, isl.plaza.x, isl.plaza.y - 8, 34, 18, '#81d4fa');
  ctx.fillStyle = '#a1887f';
  ctx.fillRect(isl.plaza.x - 7, isl.plaza.y - 58, 14, 52);
  ell(ctx, isl.plaza.x, isl.plaza.y - 62, 26, 13, '#bcaaa4');
  ctx.strokeStyle = 'rgba(220,245,255,0.9)';
  ctx.lineWidth = 4;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(isl.plaza.x + i * 8, isl.plaza.y - 66);
    ctx.quadraticCurveTo(isl.plaza.x + i * 22, isl.plaza.y - 44, isl.plaza.x + i * 19, isl.plaza.y - 12);
    ctx.stroke();
  }
}

function stonePath(ctx, ax, ay, bx, by, width) {
  ctx.strokeStyle = '#d9a968';
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
  const d = dist(ax, ay, bx, by);
  const n = Math.floor(d / 42);
  for (let i = 0; i <= n; i++) {
    const t = n === 0 ? 0 : i / n;
    const x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
    const off = Math.sin(i * 12.3) * width * 0.28;
    const nx = -(by - ay) / (d || 1), ny = (bx - ax) / (d || 1);
    ell(ctx, x + nx * off, y + ny * off, 15, 10, i % 2 ? 'rgba(255,235,200,0.55)' : 'rgba(160,105,55,0.4)');
  }
}

function drawThemeGround(ctx, S, isl) {
  const { x, y, r } = isl;
  if (isl.theme === 'rice') {
    for (let i = 5; i >= 1; i--) {
      const cols = ['#a8e063', '#7ed321', '#f7d154', '#56ab2f', '#c6e265'];
      ell(ctx, x - r * 0.34, y - r * 0.3, r * 0.16 * i, r * 0.13 * i, cols[i - 1]);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x - r * 0.34, y - r * 0.3, r * 0.16 * i, r * 0.13 * i, 0, 0, TAU);
      ctx.stroke();
    }
  } else if (isl.theme === 'spice') {
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 7; col++) {
        const px = x - r * 0.62 + col * 62, py = y - r * 0.55 + row * 52;
        if (dist(px, py, isl.plaza.x, isl.plaza.y) < isl.plaza.r * 1.15) continue;
        ell(ctx, px, py, 24, 16, row % 2 ? '#3e8e2f' : '#57a639');
        ell(ctx, px - 7, py - 5, 5, 5, '#e63946');
        ell(ctx, px + 8, py + 2, 5, 5, '#ffb703');
        ell(ctx, px + 1, py - 10, 4, 4, '#ff70a6');
      }
    }
  } else if (isl.theme === 'volcano') {
    ell(ctx, x, y, r * 0.8, r * 0.74, 'rgba(70,55,45,0.20)');
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, rad = r * (0.35 + (i % 7) * 0.08);
      ell(ctx, x + Math.cos(a) * rad, y + Math.sin(a) * rad * 0.9, 16 + (i % 4) * 7, 11 + (i % 3) * 5, 'rgba(90,70,60,0.5)');
    }
  } else if (isl.theme === 'lagoon') {
    const lx = isl.landmarkPt.x, ly = isl.landmarkPt.y;
    ell(ctx, lx, ly + 10, 210, 128, 'rgba(0,90,110,0.3)');
    const lg = ctx.createRadialGradient(lx, ly, 20, lx, ly, 210);
    lg.addColorStop(0, '#7ff3e2');
    lg.addColorStop(1, '#00b4d8');
    ell(ctx, lx, ly, 205, 124, lg);
    for (let i = 0; i < 18; i++) {
      const a = i * 2.7, rad = 40 + (i % 5) * 34;
      ell(ctx, lx + Math.cos(a) * rad, ly + Math.sin(a) * rad * 0.55, 13, 9,
        ['#ff70a6', '#ff924c', '#ffd60a', '#c77dff'][i % 4]);
    }
  } else if (isl.theme === 'mine') {
    ell(ctx, isl.landmarkPt.x, isl.landmarkPt.y + 30, 230, 120, 'rgba(150,110,70,0.35)');
    for (let i = 0; i < 30; i++) {
      const a = i * 2.9, rad = 60 + (i % 6) * 36;
      ell(ctx, x + Math.cos(a) * rad, y + Math.sin(a) * rad * 0.85, 7, 5, i % 3 ? '#ffd60a' : '#fff3b0');
    }
  } else if (isl.theme === 'pine') {
    ell(ctx, x, y, r * 0.86, r * 0.8, 'rgba(10,70,45,0.22)');
  }
}

function drawDock(ctx, S, isl) {
  const a = isl.dock;
  const sx = isl.x + Math.cos(a) * isl.r * 0.82;
  const sy = isl.y + Math.sin(a) * isl.r * 0.82;
  const ex = isl.x + Math.cos(a) * (isl.r + 92);
  const ey = isl.y + Math.sin(a) * (isl.r + 92);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(a);
  const len = dist(sx, sy, ex, ey);
  ctx.fillStyle = 'rgba(0,60,80,0.3)';
  ctx.fillRect(4, -34, len, 76);
  ctx.fillStyle = '#a9713f';
  ctx.fillRect(0, -38, len, 76);
  for (let x = 6; x < len; x += 30) {
    ctx.fillStyle = (x / 30) % 2 ? '#bc8148' : '#9c6535';
    ctx.fillRect(x, -38, 24, 76);
    ctx.fillStyle = 'rgba(70,40,15,0.55)';
    ctx.fillRect(x + 24, -38, 3, 76);
  }
  ctx.fillStyle = '#7a4a22';
  ctx.fillRect(0, -42, len, 8);
  ctx.fillRect(0, 34, len, 8);
  for (let x = 24; x < len; x += 74) {
    ell(ctx, x, -46, 10, 10, '#5d3a1a');
    ell(ctx, x, 46, 10, 10, '#5d3a1a');
  }
  ctx.restore();
  // Peti + tong menunggu di dermaga, papan nama.
  drawProp(ctx, { x: isl.dockPt.x - Math.cos(a) * 66 + 40, y: isl.dockPt.y - Math.sin(a) * 66 + 34, kind: 'crate', s: 1.25 });
  drawProp(ctx, { x: isl.dockPt.x - Math.cos(a) * 40 - 44, y: isl.dockPt.y - Math.sin(a) * 40 + 40, kind: 'barrel', s: 1.2 });
  labelPill(ctx, isl.dockPt.x, isl.dockPt.y - 86, '⚓ DERMAGA', 19, 'rgba(38,84,124,0.94)', '#ffffff');
}

function drawRoute(ctx, S) {
  if (S.mode === 'title' || S.missionIdx >= 6) return;
  const t = missionTarget(S);
  const actor = S.boat.aboard ? S.boat : S.player;
  const pts = [{ x: actor.x, y: actor.y }];
  if (S.boat.aboard || dist(actor.x, actor.y, t.x, t.y) > 900) {
    pts.push({ x: t.island.dockPt.x + Math.cos(t.island.dock) * 120, y: t.island.dockPt.y + Math.sin(t.island.dock) * 120 });
  }
  pts.push({ x: t.x, y: t.y });
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [w, style, dash] of [[15, 'rgba(120,70,0,0.35)', []], [9, '#ffd60a', [34, 24]]]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = w;
    ctx.setLineDash(dash);
    ctx.lineDashOffset = -S.time * 90;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Anak panah di tengah segmen terakhir.
  const a = pts[pts.length - 2], b = pts[pts.length - 1];
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  for (const f of [0.38, 0.68]) {
    const x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.moveTo(24, 0); ctx.lineTo(-14, -17); ctx.lineTo(-6, 0); ctx.lineTo(-14, 17);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawMarker(ctx, S) {
  if (S.mode === 'title' || S.missionIdx >= 6) return;
  const t = missionTarget(S);
  const bob = Math.sin(S.time * 3.2) * 12;
  const grad = ctx.createLinearGradient(0, t.y - 280, 0, t.y);
  grad.addColorStop(0, 'rgba(255,214,10,0)');
  grad.addColorStop(1, 'rgba(255,214,10,0.4)');
  ctx.fillStyle = grad;
  ctx.fillRect(t.x - 30, t.y - 280, 60, 280);
  ctx.strokeStyle = 'rgba(255,214,10,0.9)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(t.x, t.y + 26, 52 + Math.sin(S.time * 4) * 9, 24, 0, 0, TAU);
  ctx.stroke();
  shadow(ctx, t.x, t.y - 118 + bob, 40, 14);
  const g = ctx.createRadialGradient(t.x - 14, t.y - 152 + bob, 8, t.x, t.y - 128 + bob, 52);
  g.addColorStop(0, '#ffe66d');
  g.addColorStop(1, S.stage === 'pickup' ? '#f4841f' : '#06d6a0');
  ell(ctx, t.x, t.y - 128 + bob, 48, 48, g);
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(t.x, t.y - 128 + bob, 48, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(S.stage === 'pickup' ? '!' : '?', t.x, t.y - 124 + bob);
  ctx.fillStyle = S.stage === 'pickup' ? '#f4841f' : '#06d6a0';
  ctx.beginPath();
  ctx.moveTo(t.x - 18, t.y - 88 + bob);
  ctx.lineTo(t.x + 18, t.y - 88 + bob);
  ctx.lineTo(t.x, t.y - 52 + bob);
  ctx.closePath();
  ctx.fill();
}

function drawBuilding(ctx, S, b) {
  const { x, y, w, h } = b;
  shadow(ctx, x, y + h * 0.34, w * 0.58, 26);
  // Dinding depan bergradasi.
  const wall = ctx.createLinearGradient(0, y - h * 0.3, 0, y + h * 0.36);
  wall.addColorStop(0, b.wall);
  wall.addColorStop(1, shade(b.wall, -28));
  ctx.fillStyle = wall;
  rr(ctx, x - w / 2, y - h * 0.3, w, h * 0.66, 10);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(90,50,20,0.35)';
  ctx.stroke();
  // Jendela menyala dua lantai.
  const rows = b.floors;
  for (let r = 0; r < rows; r++) {
    const wy = y - h * 0.16 + r * h * 0.3;
    for (let i = -1; i <= 1; i++) {
      if (r === rows - 1 && i === 0) continue; // pintu di tengah bawah
      const wx = x + i * w * 0.3;
      ctx.fillStyle = '#5d3a1a';
      rr(ctx, wx - 21, wy - 24, 42, 48, 7); ctx.fill();
      const lit = Math.sin(b.seed * 7 + i * 3 + r * 5) > -0.35;
      ctx.fillStyle = lit ? '#ffe66d' : '#90e0ef';
      rr(ctx, wx - 16, wy - 19, 32, 38, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(93,58,26,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wx, wy - 19); ctx.lineTo(wx, wy + 19);
      ctx.moveTo(wx - 16, wy); ctx.lineTo(wx + 16, wy);
      ctx.stroke();
      // Kotak bunga di bawah jendela.
      ctx.fillStyle = '#b5651d';
      ctx.fillRect(wx - 19, wy + 22, 38, 9);
      ell(ctx, wx - 10, wy + 21, 7, 6, '#ef476f');
      ell(ctx, wx + 2, wy + 19, 7, 6, '#ffd60a');
      ell(ctx, wx + 12, wy + 21, 7, 6, '#ff70a6');
    }
  }
  // Pintu melengkung + tangga.
  ctx.fillStyle = '#6d3f1d';
  ctx.beginPath();
  ctx.moveTo(x - 27, y + h * 0.36);
  ctx.lineTo(x - 27, y + h * 0.08);
  ctx.arc(x, y + h * 0.08, 27, Math.PI, 0);
  ctx.lineTo(x + 27, y + h * 0.36);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x - 3, y + h * 0.02, 6, h * 0.32);
  ell(ctx, x + 14, y + h * 0.2, 5, 5, '#ffd60a');
  ctx.fillStyle = 'rgba(120,80,45,0.8)';
  ctx.fillRect(x - 38, y + h * 0.36, 76, 9);
  // Atap besar jenuh: trapesium + garis genteng + bubungan + cerobong.
  const roofTop = y - h * (b.floors === 2 ? 0.86 : 0.74);
  const roofBot = y - h * 0.24;
  const rg = ctx.createLinearGradient(0, roofTop, 0, roofBot);
  rg.addColorStop(0, shade(b.roof, 34));
  rg.addColorStop(1, shade(b.roof, -24));
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.62, roofBot);
  ctx.lineTo(x - w * 0.3, roofTop);
  ctx.lineTo(x + w * 0.3, roofTop);
  ctx.lineTo(x + w * 0.62, roofBot);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(60,20,10,0.4)';
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    const yy = roofTop + (roofBot - roofTop) * t;
    const half = w * (0.3 + 0.32 * t);
    ctx.beginPath(); ctx.moveTo(x - half, yy); ctx.lineTo(x + half, yy); ctx.stroke();
  }
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * w * 0.085, roofTop + 4);
    ctx.lineTo(x + i * w * 0.17, roofBot - 4);
    ctx.stroke();
  }
  ctx.fillStyle = shade(b.roof, -44);
  rr(ctx, x - w * 0.34, roofTop - 13, w * 0.68, 17, 8); ctx.fill();
  if (b.seed % 3 > 1) {
    ctx.fillStyle = '#9d6b4f';
    ctx.fillRect(x + w * 0.24, roofTop - 44, 30, 44);
    ctx.fillStyle = '#7a4a2b';
    ctx.fillRect(x + w * 0.24 - 4, roofTop - 50, 38, 10);
    for (let i = 0; i < 3; i++) {
      const ph = (S.time * 0.35 + i / 3 + b.seed) % 1;
      ctx.globalAlpha = 0.5 * (1 - ph);
      ell(ctx, x + w * 0.24 + 15 + ph * 26, roofTop - 58 - ph * 52, 10 + ph * 16, 8 + ph * 12, '#ffffff');
    }
    ctx.globalAlpha = 1;
  }
  // Papan nama toko.
  ctx.font = '900 25px system-ui, sans-serif';
  const sw = Math.max(120, ctx.measureText(b.sign).width + 34);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  rr(ctx, x - sw / 2 + 3, roofBot + 8, sw, 38, 9); ctx.fill();
  ctx.fillStyle = '#7a3e14';
  rr(ctx, x - sw / 2, roofBot + 4, sw, 38, 9); ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffd60a';
  ctx.stroke();
  ctx.fillStyle = '#fff7e0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.sign, x, roofBot + 24);
  // Awning bergaris bergerigi di atas pintu/jendela bawah.
  if (b.awning) {
    const ay = y + h * (b.floors === 2 ? 0.02 : -0.02);
    const aw = w * 0.92;
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : b.roof;
      const ax = x - aw / 2 + (aw / 9) * i;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + aw / 9, ay);
      ctx.lineTo(ax + aw / 9 - 5, ay + 30);
      ctx.arc(ax + aw / 18, ay + 30, aw / 18, 0, Math.PI);
      ctx.lineTo(ax + 5, ay + 30);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(90,40,10,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - aw / 2, ay, aw, 3);
  }
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255);
  const g = clamp(((n >> 8) & 255) + amt, 0, 255);
  const b = clamp((n & 255) + amt, 0, 255);
  return `rgb(${r},${g},${b})`;
}

function drawStall(ctx, S, s) {
  const { x, y, w } = s;
  shadow(ctx, x, y + 42, w * 0.56, 20);
  // Meja + peti dagangan berwarna.
  ctx.fillStyle = '#8a5a2b';
  rr(ctx, x - w / 2, y - 6, w, 48, 6); ctx.fill();
  ctx.fillStyle = '#a9713f';
  ctx.fillRect(x - w / 2, y - 6, w, 12);
  for (let i = 0; i < 3; i++) {
    const cx = x - w * 0.32 + i * w * 0.32;
    ctx.fillStyle = '#c68b4e';
    rr(ctx, cx - 27, y - 34, 54, 32, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(90,50,20,0.6)';
    ctx.lineWidth = 3;
    ctx.stroke();
    for (let j = 0; j < 7; j++) {
      const fx = cx - 18 + (j % 4) * 12, fy = y - 38 - Math.floor(j / 4) * 11;
      ell(ctx, fx, fy, 9, 9, s.fruit[i]);
      ell(ctx, fx - 3, fy - 3, 3, 3, 'rgba(255,255,255,0.65)');
    }
  }
  // Tiang + kanopi bergaris besar bergerigi.
  ctx.fillStyle = '#6d3f1d';
  ctx.fillRect(x - w / 2 - 4, y - 96, 9, 100);
  ctx.fillRect(x + w / 2 - 5, y - 96, 9, 100);
  const top = y - 138, bot = y - 84;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? s.canopy2 : s.canopy;
    const x0 = x - w * 0.62 + (w * 1.24 / 8) * i;
    const x1 = x - w * 0.62 + (w * 1.24 / 8) * (i + 1);
    const tx0 = x - w * 0.34 + (w * 0.68 / 8) * i;
    const tx1 = x - w * 0.34 + (w * 0.68 / 8) * (i + 1);
    ctx.beginPath();
    ctx.moveTo(tx0, top); ctx.lineTo(tx1, top); ctx.lineTo(x1, bot);
    ctx.arc((x0 + x1) / 2, bot, (x1 - x0) / 2, 0, Math.PI);
    ctx.lineTo(x0, bot);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(90,40,10,0.3)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.62, bot); ctx.lineTo(x - w * 0.34, top);
  ctx.lineTo(x + w * 0.34, top); ctx.lineTo(x + w * 0.62, bot);
  ctx.stroke();
  // Lampion gantung di sudut kios.
  for (const dx of [-w * 0.5, w * 0.5]) {
    const sway = Math.sin(S.time * 2 + s.seed + dx) * 4;
    ctx.strokeStyle = 'rgba(60,30,10,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + dx, bot + 6); ctx.lineTo(x + dx + sway, bot + 30); ctx.stroke();
    ell(ctx, x + dx + sway, bot + 44, 13, 16, '#ff5964');
    ell(ctx, x + dx + sway - 4, bot + 38, 4, 6, 'rgba(255,255,255,0.7)');
  }
}

function drawTree(ctx, S, isl, t) {
  const s = t.s;
  const sway = Math.sin(S.time * 1.3 + t.seed) * 3;
  shadow(ctx, t.x, t.y + 6, 44 * s, 15 * s);
  if (isl.theme === 'pine' || isl.theme === 'volcano') {
    ctx.fillStyle = '#6d3f1d';
    ctx.fillRect(t.x - 8 * s, t.y - 34 * s, 16 * s, 40 * s);
    const greens = ['#14532d', '#1b6e3c', '#22884a', '#2fae5f'];
    for (let i = 0; i < 4; i++) {
      const wdt = (86 - i * 17) * s, yy = t.y - (26 + i * 40) * s;
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      ctx.moveTo(t.x - wdt / 2 + sway * i * 0.4, yy);
      ctx.lineTo(t.x + sway * (i + 1) * 0.5, yy - 62 * s);
      ctx.lineTo(t.x + wdt / 2 + sway * i * 0.4, yy);
      ctx.closePath(); ctx.fill();
    }
    return;
  }
  if (isl.theme === 'lagoon' || isl.theme === 'port') {
    // Palem melengkung.
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 13 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(t.x, t.y + 4);
    ctx.quadraticCurveTo(t.x + 14 * s, t.y - 62 * s, t.x + 34 * s + sway, t.y - 112 * s);
    ctx.stroke();
    const cx = t.x + 34 * s + sway, cy = t.y - 112 * s;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + t.seed;
      ctx.strokeStyle = i % 2 ? '#1f9d4d' : '#35c759';
      ctx.lineWidth = 9 * s;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.quadraticCurveTo(
        cx + Math.cos(a) * 52 * s, cy + Math.sin(a) * 30 * s - 22 * s,
        cx + Math.cos(a) * 82 * s, cy + Math.sin(a) * 44 * s + 16 * s,
      );
      ctx.stroke();
    }
    ell(ctx, cx - 9 * s, cy + 9 * s, 10 * s, 10 * s, '#a9713f');
    ell(ctx, cx + 10 * s, cy + 11 * s, 10 * s, 10 * s, '#bc8148');
    return;
  }
  // Pohon kanopi bulat berlapis + buah.
  ctx.fillStyle = '#6d3f1d';
  ctx.fillRect(t.x - 9 * s, t.y - 44 * s, 18 * s, 50 * s);
  ctx.strokeStyle = '#6d3f1d';
  ctx.lineWidth = 8 * s;
  ctx.beginPath();
  ctx.moveTo(t.x, t.y - 36 * s); ctx.lineTo(t.x - 30 * s, t.y - 72 * s);
  ctx.moveTo(t.x, t.y - 40 * s); ctx.lineTo(t.x + 32 * s, t.y - 78 * s);
  ctx.stroke();
  const greens = t.hue > 0.5 ? ['#2e8b3a', '#3fae4a', '#5cc75e'] : ['#1f7a3d', '#2e9e4f', '#47c266'];
  ell(ctx, t.x - 34 * s + sway, t.y - 78 * s, 42 * s, 36 * s, greens[0]);
  ell(ctx, t.x + 36 * s + sway, t.y - 82 * s, 44 * s, 38 * s, greens[0]);
  ell(ctx, t.x + sway, t.y - 116 * s, 54 * s, 47 * s, greens[1]);
  ell(ctx, t.x - 16 * s + sway, t.y - 130 * s, 34 * s, 28 * s, greens[2]);
  for (let i = 0; i < 6; i++) {
    const a = t.seed + i * 1.7;
    ell(ctx, t.x + Math.cos(a) * 42 * s + sway, t.y - 104 * s + Math.sin(a) * 30 * s, 6 * s, 6 * s,
      isl.theme === 'spice' ? '#e63946' : '#ffb703');
  }
}

function drawProp(ctx, p) {
  const s = p.s || 1;
  shadow(ctx, p.x, p.y + 14 * s, 26 * s, 9 * s);
  if (p.kind === 'crate') {
    ctx.fillStyle = '#c68b4e';
    rr(ctx, p.x - 24 * s, p.y - 34 * s, 48 * s, 48 * s, 4); ctx.fill();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 4 * s;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x - 24 * s, p.y - 34 * s); ctx.lineTo(p.x + 24 * s, p.y + 14 * s);
    ctx.moveTo(p.x + 24 * s, p.y - 34 * s); ctx.lineTo(p.x - 24 * s, p.y + 14 * s);
    ctx.stroke();
    ell(ctx, p.x - 8 * s, p.y - 38 * s, 9 * s, 8 * s, p.color || '#ff595e');
    ell(ctx, p.x + 8 * s, p.y - 40 * s, 9 * s, 8 * s, p.color || '#ffca3a');
  } else if (p.kind === 'barrel') {
    ctx.fillStyle = '#9c6535';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - 12 * s, 21 * s, 27 * s, 0, 0, TAU); ctx.fill();
    ell(ctx, p.x, p.y - 37 * s, 19 * s, 8 * s, '#c68b4e');
    ctx.strokeStyle = '#5d3a1a';
    ctx.lineWidth = 4 * s;
    for (const dy of [-28, -12, 4]) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + dy * s, 21 * s, 8 * s, 0, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
  } else if (p.kind === 'sack') {
    ctx.fillStyle = '#d9b380';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - 14 * s, 24 * s, 26 * s, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#b98d55';
    ctx.beginPath();
    ctx.moveTo(p.x - 9 * s, p.y - 36 * s); ctx.lineTo(p.x + 9 * s, p.y - 36 * s);
    ctx.lineTo(p.x + 4 * s, p.y - 48 * s); ctx.lineTo(p.x - 4 * s, p.y - 48 * s);
    ctx.closePath(); ctx.fill();
    ell(ctx, p.x, p.y - 16 * s, 11 * s, 9 * s, p.color || '#e63946');
  } else {
    ctx.fillStyle = '#c1443c';
    ctx.beginPath();
    ctx.moveTo(p.x - 20 * s, p.y - 30 * s); ctx.lineTo(p.x + 20 * s, p.y - 30 * s);
    ctx.lineTo(p.x + 14 * s, p.y + 12 * s); ctx.lineTo(p.x - 14 * s, p.y + 12 * s);
    ctx.closePath(); ctx.fill();
    ell(ctx, p.x, p.y - 42 * s, 22 * s, 18 * s, '#2e9e4f');
    ell(ctx, p.x - 9 * s, p.y - 50 * s, 6 * s, 6 * s, '#ff70a6');
    ell(ctx, p.x + 10 * s, p.y - 46 * s, 6 * s, 6 * s, '#ffd60a');
  }
}

function drawLamp(ctx, S, l) {
  shadow(ctx, l.x, l.y + 4, 16, 6);
  ctx.fillStyle = '#4a2f18';
  ctx.fillRect(l.x - 4, l.y - 104, 8, 108);
  ctx.fillRect(l.x - 22, l.y - 108, 44, 7);
  for (const dx of [-17, 17]) {
    const sway = Math.sin(S.time * 2.2 + l.x * 0.01 + dx) * 4;
    ctx.strokeStyle = 'rgba(60,30,10,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(l.x + dx, l.y - 102); ctx.lineTo(l.x + dx + sway, l.y - 82); ctx.stroke();
    const glow = ctx.createRadialGradient(l.x + dx + sway, l.y - 66, 2, l.x + dx + sway, l.y - 66, 30);
    glow.addColorStop(0, 'rgba(255,220,120,0.75)');
    glow.addColorStop(1, 'rgba(255,220,120,0)');
    ell(ctx, l.x + dx + sway, l.y - 66, 30, 30, glow);
    ell(ctx, l.x + dx + sway, l.y - 66, 13, 17, dx < 0 ? '#ff5964' : '#ffb703');
    ctx.strokeStyle = 'rgba(120,40,20,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(l.x + dx + sway, l.y - 66, 7, 17, 0, 0, TAU); ctx.stroke();
  }
}

function drawBunting(ctx, S, isl) {
  const cols = ['#e63946', '#ffd60a', '#06d6a0', '#4361ee', '#ff70a6', '#f4841f'];
  const lamps = isl.lamps.slice(0, 10);
  for (let i = 0; i < lamps.length; i++) {
    const a = lamps[i], b = lamps[(i + 1) % lamps.length];
    if (dist(a.x, a.y, b.x, b.y) > 420) continue;
    ctx.strokeStyle = 'rgba(70,40,15,0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - 106);
    ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 62, b.x, b.y - 106);
    ctx.stroke();
    for (let j = 1; j < 9; j++) {
      const t = j / 9;
      const x = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * ((a.x + b.x) / 2) + t * t * b.x;
      const y = (1 - t) * (1 - t) * (a.y - 106) + 2 * (1 - t) * t * ((a.y + b.y) / 2 - 62) + t * t * (b.y - 106);
      const wave = Math.sin(S.time * 4 + j + i * 3) * 3;
      ctx.fillStyle = cols[(i + j) % cols.length];
      ctx.beginPath();
      ctx.moveTo(x - 13, y);
      ctx.lineTo(x + 13, y);
      ctx.lineTo(x + wave, y + 30);
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawLandmark(ctx, S, isl) {
  const { x, y } = isl.landmarkPt;
  if (isl.theme === 'port') {
    // Mercusuar utuh: menara belang merah-putih 330px + cahaya berputar.
    shadow(ctx, x, y + 46, 92, 26);
    ell(ctx, x - 78, y + 40, 52, 30, '#8d99ae');
    ell(ctx, x + 82, y + 44, 58, 32, '#77879c');
    ell(ctx, x + 30, y + 58, 44, 24, '#9fb2c8');
    const beamA = S.time * 0.55;
    const beam = ctx.createLinearGradient(x, y - 300, x + Math.cos(beamA) * 430, y - 300 + Math.sin(beamA) * 120);
    beam.addColorStop(0, 'rgba(255,240,170,0.5)');
    beam.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x, y - 300);
    ctx.lineTo(x + Math.cos(beamA) * 440, y - 300 + Math.sin(beamA) * 130 - 52);
    ctx.lineTo(x + Math.cos(beamA) * 440, y - 300 + Math.sin(beamA) * 130 + 52);
    ctx.closePath(); ctx.fill();
    for (let i = 0; i < 6; i++) {
      const t0 = i / 6, t1 = (i + 1) / 6;
      const w0 = 118 - t0 * 44, w1 = 118 - t1 * 44;
      const y0 = y + 48 - t0 * 322, y1 = y + 48 - t1 * 322;
      ctx.fillStyle = i % 2 ? '#ffffff' : '#e63946';
      ctx.beginPath();
      ctx.moveTo(x - w0 / 2, y0); ctx.lineTo(x + w0 / 2, y0);
      ctx.lineTo(x + w1 / 2, y1); ctx.lineTo(x - w1 / 2, y1);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(90,30,30,0.25)';
      ctx.lineWidth = 2; ctx.stroke();
    }
    for (let i = 0; i < 3; i++) {
      const wy = y - 52 - i * 86;
      ctx.fillStyle = '#264653';
      rr(ctx, x - 15, wy - 20, 30, 40, 12); ctx.fill();
      ctx.fillStyle = '#ffe66d';
      rr(ctx, x - 10, wy - 15, 20, 30, 9); ctx.fill();
    }
    ctx.fillStyle = '#264653';
    ctx.beginPath();
    ctx.moveTo(x - 24, y + 48); ctx.lineTo(x - 24, y - 6);
    ctx.arc(x, y - 6, 24, Math.PI, 0); ctx.lineTo(x + 24, y + 48);
    ctx.closePath(); ctx.fill();
    // Galeri + ruang lampu + atap kerucut.
    ctx.fillStyle = '#264653';
    ctx.fillRect(x - 62, y - 292, 124, 16);
    for (let i = -5; i <= 5; i++) ctx.fillRect(x + i * 12 - 2, y - 316, 4, 26);
    ctx.fillRect(x - 62, y - 320, 124, 7);
    const lampG = ctx.createRadialGradient(x, y - 338, 4, x, y - 338, 44);
    lampG.addColorStop(0, '#fff9c4');
    lampG.addColorStop(1, '#ffb703');
    ctx.fillStyle = lampG;
    rr(ctx, x - 34, y - 366, 68, 52, 8); ctx.fill();
    ctx.strokeStyle = '#264653';
    ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.moveTo(x - 52, y - 366); ctx.lineTo(x, y - 428); ctx.lineTo(x + 52, y - 366);
    ctx.closePath(); ctx.fill();
    ell(ctx, x, y - 432, 10, 10, '#ffd60a');
  } else if (isl.theme === 'volcano') {
    shadow(ctx, x, y + 92, 250, 46);
    const cg = ctx.createLinearGradient(0, y - 330, 0, y + 110);
    cg.addColorStop(0, '#6d4c41');
    cg.addColorStop(0.55, '#8d6e63');
    cg.addColorStop(1, '#5d4037');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(x - 262, y + 104);
    ctx.quadraticCurveTo(x - 120, y - 190, x - 66, y - 308);
    ctx.lineTo(x + 66, y - 308);
    ctx.quadraticCurveTo(x + 130, y - 180, x + 262, y + 104);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(40,20,10,0.35)';
    ctx.lineWidth = 5; ctx.stroke();
    // Aliran lava bercahaya.
    for (const dx of [-38, 6, 44]) {
      ctx.strokeStyle = '#ff6d00';
      ctx.lineWidth = 17;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + dx, y - 300);
      ctx.quadraticCurveTo(x + dx * 2.2, y - 140, x + dx * 3.4, y + 66);
      ctx.stroke();
      ctx.strokeStyle = '#ffd60a';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x + dx, y - 300);
      ctx.quadraticCurveTo(x + dx * 2.2, y - 140, x + dx * 3.4, y + 66);
      ctx.stroke();
    }
    ell(ctx, x, y - 308, 74, 30, '#4e342e');
    const lava = ctx.createRadialGradient(x, y - 310, 4, x, y - 310, 62);
    lava.addColorStop(0, '#fff176');
    lava.addColorStop(0.55, '#ff9100');
    lava.addColorStop(1, '#d84315');
    ell(ctx, x, y - 310, 60, 23, lava);
    for (let i = 0; i < 5; i++) {
      const ph = (S.time * 0.22 + i / 5) % 1;
      ctx.globalAlpha = 0.55 * (1 - ph);
      ell(ctx, x + ph * 90 - 20, y - 348 - ph * 130, 26 + ph * 44, 20 + ph * 32, '#eceff1');
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 9; i++) {
      const a = i * 1.35;
      ell(ctx, x + Math.cos(a) * 218, y + 84 + Math.sin(a) * 26, 30, 20, '#795548');
    }
  } else if (isl.theme === 'mine') {
    shadow(ctx, x, y + 84, 220, 40);
    const hg = ctx.createLinearGradient(0, y - 230, 0, y + 100);
    hg.addColorStop(0, '#b08968');
    hg.addColorStop(1, '#7f5539');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(x - 240, y + 96);
    ctx.quadraticCurveTo(x - 150, y - 210, x, y - 228);
    ctx.quadraticCurveTo(x + 160, y - 205, x + 240, y + 96);
    ctx.closePath(); ctx.fill();
    for (let i = 0; i < 22; i++) {
      const a = i * 2.3, rad = 60 + (i % 5) * 34;
      ell(ctx, x + Math.cos(a) * rad, y - 60 + Math.sin(a) * rad * 0.55, 8, 6, '#ffd60a');
    }
    // Mulut tambang + rangka kayu + rel + gerobak emas.
    ctx.fillStyle = '#2b1a10';
    ctx.beginPath();
    ctx.moveTo(x - 72, y + 96); ctx.lineTo(x - 72, y - 30);
    ctx.arc(x, y - 30, 72, Math.PI, 0); ctx.lineTo(x + 72, y + 96);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6d3f1d';
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(x - 82, y + 96); ctx.lineTo(x - 82, y - 30);
    ctx.arc(x, y - 30, 82, Math.PI, 0); ctx.lineTo(x + 82, y + 96);
    ctx.stroke();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x - 96, y - 122, 192, 24);
    ctx.strokeStyle = '#9e9e9e';
    ctx.lineWidth = 6;
    for (const dx of [-30, 30]) {
      ctx.beginPath(); ctx.moveTo(x + dx, y + 92); ctx.lineTo(x + dx * 1.7, y + 196); ctx.stroke();
    }
    ctx.strokeStyle = '#6d3f1d';
    ctx.lineWidth = 7;
    for (let i = 0; i < 5; i++) {
      const yy = y + 108 + i * 22, spread = 38 + i * 5;
      ctx.beginPath(); ctx.moveTo(x - spread, yy); ctx.lineTo(x + spread, yy); ctx.stroke();
    }
    drawProp(ctx, { x: x + 128, y: y + 92, kind: 'crate', s: 1.5, color: '#ffd60a' });
    drawProp(ctx, { x: x - 140, y: y + 98, kind: 'barrel', s: 1.4 });
  } else if (isl.theme === 'pine') {
    drawTree(ctx, S, isl, { x, y: y + 70, s: 3.1, seed: 4, hue: 0.2 });
    ell(ctx, x - 120, y + 88, 46, 20, '#a9713f');
    ell(ctx, x - 120, y + 80, 40, 17, '#e6ccb2');
    ctx.strokeStyle = '#b08968';
    ctx.lineWidth = 3;
    for (const f of [0.7, 0.45, 0.22]) {
      ctx.beginPath(); ctx.ellipse(x - 120, y + 80, 40 * f, 17 * f, 0, 0, TAU); ctx.stroke();
    }
  } else if (isl.theme === 'lagoon') {
    // Perahu kecil + karang di laguna (kolamnya digambar di tanah).
    drawShip(ctx, S, x - 40, y + 6, 0.5, 0.42, '#ff70a6', '#6a4c93', false);
    for (let i = 0; i < 7; i++) {
      const px = x - 150 + i * 48, py = y + 92 + Math.sin(i * 2.1) * 16;
      ctx.strokeStyle = '#ff70a6';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px, py); ctx.lineTo(px - 12, py - 34);
      ctx.moveTo(px, py); ctx.lineTo(px + 4, py - 44);
      ctx.moveTo(px, py); ctx.lineTo(px + 16, py - 30);
      ctx.stroke();
    }
  } else if (isl.theme === 'spice') {
    // Rak penjemur rempah: tikar merah/cokelat penuh hasil kebun.
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const px = x - 150 + c * 150, py = y - 60 + r * 92;
        shadow(ctx, px, py + 34, 66, 14);
        ctx.fillStyle = '#8a5a2b';
        ctx.fillRect(px - 68, py - 6, 136, 42);
        ctx.fillStyle = ['#c1121f', '#e85d04', '#9d0208'][(r + c) % 3];
        ctx.fillRect(px - 60, py - 14, 120, 38);
        for (let i = 0; i < 16; i++) {
          ell(ctx, px - 48 + (i % 8) * 14, py - 6 + Math.floor(i / 8) * 16, 5, 4,
            i % 2 ? '#ffd60a' : '#fff3b0');
        }
      }
    }
    drawProp(ctx, { x: x + 190, y: y + 90, kind: 'sack', s: 1.5, color: '#c1121f' });
    drawProp(ctx, { x: x - 196, y: y + 96, kind: 'sack', s: 1.4, color: '#e85d04' });
  } else {
    // Sawah: gubuk + orang-orangan sawah di tengah terasering.
    drawBuilding(ctx, S, {
      x, y: y + 40, w: 190, h: 160, roof: '#f4a259', wall: '#fff3d6',
      sign: 'LUMBUNG PADI', seed: 5, awning: true, floors: 1,
    });
    const sx = x - 190, sy = y + 96;
    ctx.strokeStyle = '#6d3f1d';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - 130);
    ctx.moveTo(sx - 56, sy - 96); ctx.lineTo(sx + 56, sy - 96);
    ctx.stroke();
    ctx.fillStyle = '#4361ee';
    ctx.beginPath();
    ctx.moveTo(sx - 34, sy - 58); ctx.lineTo(sx + 34, sy - 58);
    ctx.lineTo(sx + 24, sy - 124); ctx.lineTo(sx - 24, sy - 124);
    ctx.closePath(); ctx.fill();
    ell(ctx, sx, sy - 142, 24, 24, '#ffcf9f');
    ell(ctx, sx, sy - 158, 44, 11, '#f4d35e');
    ctx.fillStyle = '#e9c46a';
    ctx.beginPath();
    ctx.moveTo(sx - 26, sy - 158); ctx.lineTo(sx, sy - 196); ctx.lineTo(sx + 26, sy - 158);
    ctx.closePath(); ctx.fill();
  }
}

function drawPerson(ctx, S, p, scale, isPlayer) {
  const s = scale;
  const moving = isPlayer ? p.moving : p.wait <= 0;
  const bob = moving ? Math.abs(Math.sin(p.walk)) * 5 * s : Math.sin(S.time * 2 + p.x * 0.01) * 1.6 * s;
  const swing = moving ? Math.sin(p.walk) * 13 * s : 0;
  shadow(ctx, p.x, p.y + 4, 26 * s, 10 * s);
  if (isPlayer) {
    ctx.strokeStyle = 'rgba(255,214,10,0.95)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 5, 38 + Math.sin(S.time * 5) * 4, 16, 0, 0, TAU);
    ctx.stroke();
  }
  const baseY = p.y - bob;
  // Kaki + sepatu.
  ctx.strokeStyle = '#3d405b';
  ctx.lineWidth = 11 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x - 8 * s, baseY - 26 * s);
  ctx.lineTo(p.x - 8 * s + swing, baseY - 2);
  ctx.moveTo(p.x + 8 * s, baseY - 26 * s);
  ctx.lineTo(p.x + 8 * s - swing, baseY - 2);
  ctx.stroke();
  ell(ctx, p.x - 8 * s + swing, baseY - 1, 10 * s, 6 * s, '#5d3a1a');
  ell(ctx, p.x + 8 * s - swing, baseY - 1, 10 * s, 6 * s, '#5d3a1a');
  // Badan tunik + sabuk + lengan.
  const tunic = isPlayer ? '#e63946' : p.tunic;
  ctx.fillStyle = tunic;
  ctx.beginPath();
  ctx.moveTo(p.x - 21 * s, baseY - 24 * s);
  ctx.lineTo(p.x - 16 * s, baseY - 66 * s);
  ctx.lineTo(p.x + 16 * s, baseY - 66 * s);
  ctx.lineTo(p.x + 21 * s, baseY - 24 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(p.x - 17 * s, baseY - 40 * s, 34 * s, 7 * s);
  ctx.fillStyle = '#ffd60a';
  ctx.fillRect(p.x - 6 * s, baseY - 41 * s, 12 * s, 9 * s);
  ctx.strokeStyle = isPlayer ? '#ffcf9f' : p.skin;
  ctx.lineWidth = 10 * s;
  const carry = isPlayer ? p.carrying : p.carry;
  ctx.beginPath();
  if (carry) {
    ctx.moveTo(p.x - 16 * s, baseY - 60 * s); ctx.lineTo(p.x - 24 * s, baseY - 96 * s);
    ctx.moveTo(p.x + 16 * s, baseY - 60 * s); ctx.lineTo(p.x + 24 * s, baseY - 96 * s);
  } else {
    ctx.moveTo(p.x - 16 * s, baseY - 60 * s); ctx.lineTo(p.x - 25 * s - swing * 0.7, baseY - 30 * s);
    ctx.moveTo(p.x + 16 * s, baseY - 60 * s); ctx.lineTo(p.x + 25 * s + swing * 0.7, baseY - 30 * s);
  }
  ctx.stroke();
  // Kepala + wajah + topi.
  ell(ctx, p.x, baseY - 84 * s, 19 * s, 20 * s, isPlayer ? '#ffcf9f' : p.skin);
  ctx.fillStyle = '#2b2118';
  ell(ctx, p.x - 7 * s, baseY - 86 * s, 2.6 * s, 3.4 * s, '#2b2118');
  ell(ctx, p.x + 7 * s, baseY - 86 * s, 2.6 * s, 3.4 * s, '#2b2118');
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.arc(p.x, baseY - 79 * s, 7 * s, 0.25, Math.PI - 0.25);
  ctx.stroke();
  ell(ctx, p.x - 13 * s, baseY - 78 * s, 5 * s, 4 * s, 'rgba(255,120,130,0.55)');
  ell(ctx, p.x + 13 * s, baseY - 78 * s, 5 * s, 4 * s, 'rgba(255,120,130,0.55)');
  const hat = isPlayer ? 'bandana' : p.hat;
  if (hat === 'cone') {
    ctx.fillStyle = '#f4d35e';
    ctx.beginPath();
    ctx.moveTo(p.x - 30 * s, baseY - 96 * s);
    ctx.lineTo(p.x, baseY - 132 * s);
    ctx.lineTo(p.x + 30 * s, baseY - 96 * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(160,110,30,0.6)';
    ctx.lineWidth = 2 * s; ctx.stroke();
  } else if (hat === 'cap') {
    ctx.fillStyle = tunic;
    ctx.beginPath();
    ctx.arc(p.x, baseY - 94 * s, 20 * s, Math.PI, 0);
    ctx.closePath(); ctx.fill();
    ell(ctx, p.x + (p.dir || 1) * 20 * s, baseY - 94 * s, 13 * s, 5 * s, shade(tunic, -30));
  } else if (hat === 'scarf' || hat === 'bandana') {
    ctx.fillStyle = hat === 'bandana' ? '#ffd60a' : '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, baseY - 92 * s, 20 * s, Math.PI * 1.02, -Math.PI * 0.02);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(p.x - 20 * s, baseY - 98 * s, 40 * s, 9 * s);
    const flutter = Math.sin(S.time * 6 + p.x) * 5 * s;
    ctx.beginPath();
    ctx.moveTo(p.x - 18 * s, baseY - 94 * s);
    ctx.lineTo(p.x - 34 * s, baseY - 78 * s + flutter);
    ctx.lineTo(p.x - 16 * s, baseY - 76 * s);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#2b2118';
    ctx.beginPath();
    ctx.arc(p.x, baseY - 90 * s, 19 * s, Math.PI * 1.05, -Math.PI * 0.05);
    ctx.closePath(); ctx.fill();
  }
  if (carry) {
    drawProp(ctx, { x: p.x, y: baseY - 104 * s, kind: 'crate', s: 0.95 * s, color: '#ffd60a' });
  }
  if (isPlayer) {
    labelPill(ctx, p.x, baseY - (carry ? 196 : 150) * s, '★ KAMU', 26, '#e63946', '#ffffff');
  }
}

function drawShip(ctx, S, x, y, angle, scale, sailColor, hullColor, isPlayer) {
  const s = scale;
  const bobY = Math.sin(S.time * 1.8 + x * 0.01) * 5;
  // Buih haluan + jejak air.
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 6 * s;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(x - Math.cos(angle) * (120 + i * 52) * s, y - Math.sin(angle) * (120 + i * 52) * s + bobY,
      (44 + i * 26) * s, (18 + i * 9) * s, angle, 0, TAU);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(x, y + bobY);
  ctx.rotate(angle);
  ctx.scale(s, s);
  ell(ctx, 6, 34, 178, 40, 'rgba(0,60,90,0.32)');
  // Lambung melengkung besar.
  const hg = ctx.createLinearGradient(0, -52, 0, 58);
  hg.addColorStop(0, shade(hullColor, 36));
  hg.addColorStop(1, shade(hullColor, -36));
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.moveTo(-168, -34);
  ctx.quadraticCurveTo(-186, 22, -118, 44);
  ctx.quadraticCurveTo(30, 66, 148, 30);
  ctx.quadraticCurveTo(196, 12, 188, -18);
  ctx.quadraticCurveTo(120, -46, -40, -48);
  ctx.quadraticCurveTo(-140, -48, -168, -34);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(50,25,8,0.55)';
  ctx.stroke();
  // Garis papan + hiasan emas.
  ctx.strokeStyle = 'rgba(255,214,10,0.9)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-160, -22);
  ctx.quadraticCurveTo(0, -38, 182, -10);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(60,30,10,0.35)';
  ctx.lineWidth = 3;
  for (const dy of [2, 22]) {
    ctx.beginPath();
    ctx.moveTo(-150, dy);
    ctx.quadraticCurveTo(10, dy + 18, 158, dy - 6);
    ctx.stroke();
  }
  for (let i = 0; i < 6; i++) ell(ctx, -110 + i * 44, 14, 11, 11, '#264653');
  for (let i = 0; i < 6; i++) ell(ctx, -110 + i * 44, 14, 6, 6, '#ffe66d');
  // Dek + kabin buritan + peti muatan.
  ctx.fillStyle = '#d9a968';
  ctx.beginPath();
  ctx.ellipse(2, -30, 152, 30, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(120,75,35,0.5)';
  ctx.lineWidth = 3;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath(); ctx.moveTo(i * 34, -56); ctx.lineTo(i * 34, -6); ctx.stroke();
  }
  ctx.fillStyle = '#7a3e14';
  rr(ctx, -168, -86, 76, 58, 8); ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.moveTo(-178, -84); ctx.lineTo(-130, -118); ctx.lineTo(-82, -84);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe66d';
  rr(ctx, -150, -72, 24, 26, 5); ctx.fill();
  rr(ctx, -116, -72, 24, 26, 5); ctx.fill();
  drawProp(ctx, { x: 96, y: -22, kind: 'crate', s: 1.05, color: '#ff595e' });
  drawProp(ctx, { x: 140, y: -16, kind: 'barrel', s: 1.0 });
  drawProp(ctx, { x: -58, y: -18, kind: 'sack', s: 1.05, color: '#06d6a0' });
  // Tiang utama + layar raksasa beremblem matahari rempah.
  ctx.strokeStyle = '#5d3a1a';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(18, -34); ctx.lineTo(18, -268); ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-74, -238); ctx.lineTo(112, -238); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-58, -160); ctx.lineTo(96, -160); ctx.stroke();
  const billow = Math.sin(S.time * 2.1 + x * 0.01) * 10;
  const sail = (x0, y0, x1, y1, drop) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1 + drop);
    g.addColorStop(0, sailColor);
    g.addColorStop(1, shade(sailColor === '#ffffff' ? '#f1faee' : sailColor, -26));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.quadraticCurveTo((x0 + x1) / 2 + billow, y1 + drop + 26, x0 + 8, y0 + drop);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(120,90,60,0.45)';
    ctx.lineWidth = 3; ctx.stroke();
  };
  sail(-70, -234, 108, -234, 70);
  sail(-54, -156, 92, -156, 104);
  // Emblem matahari di layar bawah.
  ctx.save();
  ctx.translate(20, -104);
  ctx.fillStyle = '#f4841f';
  for (let i = 0; i < 8; i++) {
    ctx.rotate(TAU / 8);
    ctx.beginPath();
    ctx.moveTo(0, -46); ctx.lineTo(10, -20); ctx.lineTo(-10, -20);
    ctx.closePath(); ctx.fill();
  }
  ell(ctx, 0, 0, 27, 27, '#ffd60a');
  ell(ctx, -8, -4, 4, 5, '#7a3e14');
  ell(ctx, 8, -4, 4, 5, '#7a3e14');
  ctx.strokeStyle = '#7a3e14';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 4, 12, 0.3, Math.PI - 0.3); ctx.stroke();
  ctx.restore();
  // Layar segitiga depan + tali-temali.
  ctx.fillStyle = sailColor;
  ctx.beginPath();
  ctx.moveTo(30, -256);
  ctx.lineTo(182, -44);
  ctx.quadraticCurveTo(96, -92 + billow, 34, -66);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,45,20,0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(18, -266); ctx.lineTo(186, -36);
  ctx.moveTo(18, -266); ctx.lineTo(-166, -80);
  ctx.moveTo(112, -238); ctx.lineTo(150, -30);
  ctx.stroke();
  // Bendera berkibar.
  const fl = Math.sin(S.time * 7 + x) * 8;
  ctx.fillStyle = isPlayer ? '#e63946' : '#4361ee';
  ctx.beginPath();
  ctx.moveTo(18, -268);
  ctx.quadraticCurveTo(52, -276 + fl, 88, -262 + fl);
  ctx.quadraticCurveTo(52, -252 + fl, 18, -244);
  ctx.closePath(); ctx.fill();
  ell(ctx, 46, -259 + fl * 0.7, 8, 8, '#ffd60a');
  if (isPlayer) {
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff7e0';
    ctx.fillText('PERAHU KAMU', 6, 44);
  }
  ctx.restore();
}

function drawBird(ctx, S, bird) {
  const flap = Math.sin(S.time * 11 + bird.flap) * 13 * bird.s;
  ctx.strokeStyle = 'rgba(38,70,83,0.85)';
  ctx.lineWidth = 4.5 * bird.s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bird.x - 24 * bird.s, bird.y - flap);
  ctx.quadraticCurveTo(bird.x - 8 * bird.s, bird.y + 6, bird.x, bird.y);
  ctx.quadraticCurveTo(bird.x + 8 * bird.s, bird.y + 6, bird.x + 24 * bird.s, bird.y - flap);
  ctx.stroke();
  ell(ctx, bird.x, bird.y + 30, 16 * bird.s, 6 * bird.s, 'rgba(0,60,80,0.18)');
}
