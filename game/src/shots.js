// KOTA REMPAH — adegan screenshot deterministik (?shot=cover|sail|port|map).
// Posisi kamera, pemain, perahu, dan tahap misi ditetapkan persis, waktu
// dibekukan, jadi render ulang selalu menghasilkan gambar yang sama.

import { boatPark, islandById } from './config.js';

export function parseShot(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  const seed = Number.parseInt(params.get('seed') || '1', 10);
  return { shot: ['cover', 'sail', 'port', 'map'].includes(shot) ? shot : null, seed: Number.isFinite(seed) ? seed : 1 };
}

export function applyShot(S, shot) {
  if (!shot) return false;
  S.frozen = true;
  S.camFixed = true;
  S.time = 3.7;
  S.toast = '';
  S.toastT = 0;
  S.showComplete = 0;

  if (shot === 'cover') {
    // Kota pelabuhan dari dekat: pasar + mercusuar + kapal raksasa + judul.
    S.mode = 'title';
    S.missionIdx = 0;
    S.stage = 'pickup';
    S.coins = 0;
    S.stars = 0;
    S.player.x = 905;
    S.player.y = 1095;
    S.player.dir = 1;
    S.player.walk = 1.2;
    S.player.moving = true;
    S.boat.aboard = false;
    S.boat.angle = -0.42;
    S.boat.x -= 118;
    S.boat.y += 26;
    S.cam.x = 1040;
    S.cam.y = 858;
    S.cam.zoom = 0.97;
  } else if (shot === 'sail' || shot === 'map') {
    // Berlayar mendekati Gunung Api yang memenuhi separuh frame.
    S.mode = shot === 'map' ? 'map' : 'play';
    S.missionIdx = 2;
    S.stage = 'deliver';
    S.coins = 270;
    S.stars = 6;
    S.player.carrying = true;
    S.boat.aboard = true;
    S.boat.x = 3010;
    S.boat.y = 1635;
    S.boat.angle = -0.98;
    S.boat.speed = 300;
    S.player.x = S.boat.x;
    S.player.y = S.boat.y;
    S.cam.x = 3345;
    S.cam.y = 1415;
    S.cam.zoom = 1.0;
    if (shot === 'sail') {
      // Laut kiri jangan kosong: satu perahu lalu lintas BESAR berlayar
      // sejajar di barat Gunung Api (kapal pemain tidak dikecilkan),
      // kawanan burung, dan buih ombak putih di area laut yang sama.
      const t0 = S.traffic[0];
      if (t0) {
        t0.x = 2865; t0.y = 1335; t0.angle = 0.42; t0.scale = 0.85;
        t0.sail = '#ffe5ec'; t0.hull = '#4361ee';
      }
      const birdSpots = [
        [2760, 1380, 1.45], [2955, 1425, 1.55], [3020, 1320, 1.6],
        [2850, 1475, 1.3], [2980, 1360, 1.25],
      ];
      birdSpots.forEach(([x, y, s], i) => {
        const b = S.birds[i];
        if (b) { b.x = x; b.y = y; b.s = s; b.flap = i * 1.7; }
      });
      const foamSpots = [
        [2760, 1245, 13], [2835, 1290, 9], [2955, 1265, 12], [3045, 1240, 8],
        [2745, 1360, 10], [2805, 1445, 12], [2925, 1465, 9], [3010, 1435, 11],
        [2770, 1520, 8], [3060, 1355, 9], [2890, 1215, 8], [2995, 1525, 10],
      ];
      for (const [x, y, r] of foamSpots) {
        S.particles.push({
          x, y, vx: 0, vy: 0, life: 0, max: 999, r,
          color: 'rgba(255,255,255,0.72)',
        });
      }
    }
  } else if (shot === 'port') {
    // Pasar Gunung Api dari dekat: kawah, kios, NPC, penanda antar.
    S.mode = 'play';
    S.missionIdx = 2;
    S.stage = 'deliver';
    S.coins = 270;
    S.stars = 6;
    S.player.carrying = true;
    const api = islandById('api');
    const park = boatPark(api);
    S.boat.aboard = false;
    S.boat.x = park.x;
    S.boat.y = park.y;
    S.boat.angle = api.dock + 0.5;
    S.player.x = 3595;
    S.player.y = 1675;
    S.player.dir = -1;
    S.player.walk = 2.1;
    S.player.moving = true;
    S.cam.x = 3615;
    S.cam.y = 1388;
    S.cam.zoom = 1.08;
  }
  return true;
}
