// Kota Rempah — adegan screenshot deterministik (?shot=cover|sail|port|map).
// Setiap adegan menata kamera, pemain, perahu, dan misi agar frame
// 1280x800 penuh sesak: kota, pasar, kapal raksasa, dan rute emas.

import { islandById } from './config.js';
import { updateWorld } from './world.js';

// Waktu beku yang sama untuk semua adegan (animasi di posisi bagus).
const SHOT_TIME = 12.34;

function settle(game) {
  game.time = SHOT_TIME;
  // Majukan dunia sekali agar NPC/perahu/burung punya posisi final.
  updateWorld(game.world, 0, game.time);
  // Sebar NPC sedikit dari titik awal agar kota terasa hidup.
  for (let i = 0; i < 90; i += 1) {
    updateWorld(game.world, 1 / 30, game.time + i / 30);
  }
  updateWorld(game.world, 0, game.time);
}

export function applyShot(game, name, helpers) {
  const { refreshMission, parkBoat } = helpers;
  const rempah = islandById('rempah');
  const api = islandById('api');
  const pasar = islandById('pasar');

  if (name === 'cover') {
    // Kota pelabuhan Kota Rempah memenuhi frame: judul raksasa,
    // panel misi, minimap, mercusuar, dan perahu di dermaga kanan.
    game.mode = 'title';
    game.missionIndex = 0;
    game.carrying = false;
    game.coins = 0;
    game.stars = 0;
    game.player.x = rempah.x + 230;
    game.player.y = rempah.y + 165;
    game.player.dir = 1;
    game.player.sailing = false;
    game.player.carrying = false;
    game.player.moving = true;
    game.player.phase = 0.9;
    game.boat = parkBoat(rempah);
    game.boat.x -= 150; // label PERAHU KAMU tetap masuk frame
    game.boat.y -= 76;
    game.cam.x = rempah.x + 300;
    game.cam.y = rempah.y + 40;
    refreshMission(game);
  } else if (name === 'sail') {
    // Berlayar membawa Lada Hitam menuju Pulau Api: kapal raksasa
    // di kiri bawah, gunung berapi + kota memenuhi kanan atas,
    // Kebun Pala mengisi kiri atas, rute emas membelah frame.
    game.mode = 'play';
    game.missionIndex = 3;
    game.carrying = true;
    game.coins = 480;
    game.stars = 4;
    game.player.sailing = true;
    game.player.carrying = true;
    game.player.x = api.x - 560;
    game.player.y = api.y + 340;
    game.player.dir = 1;
    game.player.moving = true;
    game.player.phase = 1.4;
    game.boat = {
      x: game.player.x,
      y: game.player.y,
      angle: -0.62,
      hull: '#8a5a2b',
      sail: '#ffe9a8',
      phase: 0.7,
    };
    game.cam.x = api.x - 170;
    game.cam.y = api.y + 150;
    refreshMission(game);
  } else if (name === 'port') {
    // Pasar Apung dari dekat: gerbang pasar, kios bergaris,
    // lampion, NPC membawa peti, pemain membawa karung cengkeh.
    game.mode = 'play';
    game.missionIndex = 1;
    game.carrying = true;
    game.coins = 120;
    game.stars = 1;
    game.player.x = pasar.x + 66;
    game.player.y = pasar.y + 262;
    game.player.dir = 1;
    game.player.sailing = false;
    game.player.carrying = true;
    game.player.moving = true;
    game.player.phase = 2.1;
    game.boat = parkBoat(pasar);
    game.cam.x = pasar.x - 30;
    game.cam.y = pasar.y + 84;
    refreshMission(game);
  } else if (name === 'map') {
    // Peta besar memenuhi frame dengan rute emas tebal dari posisi
    // pemain di tengah laut menuju Pasar Apung.
    game.mode = 'play';
    game.mapOpen = true;
    game.missionIndex = 5;
    game.carrying = true;
    game.coins = 940;
    game.stars = 8;
    game.player.sailing = true;
    game.player.carrying = true;
    game.player.x = 1900;
    game.player.y = 1700;
    game.player.dir = 1;
    game.boat = {
      x: game.player.x,
      y: game.player.y,
      angle: -0.42,
      hull: '#8a5a2b',
      sail: '#ffe9a8',
      phase: 0.7,
    };
    game.cam.x = game.player.x;
    game.cam.y = game.player.y;
    refreshMission(game);
  } else {
    game.mode = 'title';
    refreshMission(game);
  }
  settle(game);
}
