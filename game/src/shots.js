// Screenshot staging: `?shot=title|play|discovery|end` puts the game into a
// fixed, readable state and freezes it, so a headless screenshot is a real
// render of the game's own code, not a mock. Nothing here is used in play.

import { createGame } from './game.js';

function siteById(game, id) {
  if (id === 'terminus') return game.chart.beacon;
  return game.chart.sites.find((s) => s.id === id);
}

function markScanned(game, id, atSeconds) {
  const site = siteById(game, id);
  site.scanned = true;
  return site;
}

/** Build the staged state for one shot name. Returns the game to render. */
export function stageShot(name) {
  const game = createGame();
  game.now = 1200; // fixed, so twinkles and pulses are stable

  if (name === 'title') {
    game.screen = 'title';
    game.now = 150; // the PRESS ENTER blink is on at this moment
    game.ship.x = 280;
    game.ship.y = 820;
    game.ship.angle = -Math.PI / 2;
    return game;
  }

  if (name === 'play') {
    // Mid-flight: burning toward the Whisper Relay with a course plotted,
    // one fragment already banked, two sites charted, fuel and time both
    // pressing on the route decision.
    game.screen = 'play';
    game.elapsed = 168;
    game.timeLeft = 492;
    game.fragments = 1;
    game.ship.x = 980;
    game.ship.y = 640;
    game.ship.vx = 210;
    game.ship.vy = -90;
    game.ship.angle = -Math.PI / 2 + 0.5;
    game.ship.fuel = 64;
    game.ship.thrusting = true;
    game.ship.thrustX = 0.7;
    game.ship.thrustY = -0.7;
    markScanned(game, 'emberfall');
    markScanned(game, 'pale');
    game.iceWells = true;
    game.relayRevealed = true;
    game.targetSite = siteById(game, 'relay');
    game.nearestInRange = null;
    game.log.add(24, 'Emberfall: Vent condensate cache. +25 fuel.');
    game.log.add(24, 'Star-Chart Fragment (1 of 3) secured.');
    game.log.add(96, 'The Pale: Ice Wells. Frozen worlds now refuel you.');
    game.log.add(150, 'Course plotted to Whisper Relay.');
    for (let i = 0; i < 26; i += 1) {
      game.particles.push({
        x: 980 - i * 9 + (Math.random() - 0.5) * 6,
        y: 640 + i * 4 + (Math.random() - 0.5) * 6,
        vx: -60, vy: 30, life: 0.4, maxLife: 0.5,
        size: 2, color: i % 2 ? '#ffb347' : '#59d6c9',
      });
    }
    game.objective = 'Fragments 1/3 — the Relay marks the way. Keep scanning.';
    game.journeyProgress = 0.45;
    return game;
  }

  if (name === 'discovery') {
    // The moment a discovery lands: the Choir Stone sings, the banner is up,
    // the log tells the story, and every site's contents are laid bare.
    game.screen = 'play';
    game.elapsed = 322;
    game.timeLeft = 398;
    game.fragments = 2;
    game.discoveries = 4;
    game.ship.x = 1850;
    game.ship.y = 1210;
    game.ship.vx = 30;
    game.ship.vy = 10;
    game.ship.angle = -Math.PI / 2 + 0.9;
    game.ship.fuel = 52;
    markScanned(game, 'emberfall');
    markScanned(game, 'pale');
    markScanned(game, 'relay');
    markScanned(game, 'choir');
    game.iceWells = true;
    game.relayRevealed = true;
    game.choirRevealed = true;
    for (const s of game.chart.sites) s.revealed = true;
    game.nearestInRange = siteById(game, 'choir');
    game.banner = {
      title: 'THE CHOIR STONE',
      sub: 'Every site’s contents are laid bare.',
      until: game.now + 4000,
    };
    game.log.add(24, 'Emberfall: Vent condensate cache. +25 fuel.');
    game.log.add(96, 'The Pale: Ice Wells. Frozen worlds now refuel you.');
    game.log.add(180, 'Whisper Relay: Fragment sites marked on your chart.');
    game.log.add(322, 'Choir Stone: The Stone sings one clear note.');
    game.log.add(322, 'Star-Chart Fragment (2 of 3) secured.');
    game.objective = 'Fragments 2/3 — one more, then the Beacon.';
    game.journeyProgress = 0.72;
    return game;
  }

  if (name === 'end') {
    // Mission complete: docked at the Terminus Beacon with the chart done.
    game.screen = 'won';
    game.elapsed = 612;
    game.timeLeft = 214;
    game.fragments = 3;
    game.discoveries = 6;
    game.ship.x = 2330;
    game.ship.y = 240;
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.ship.fuel = 34;
    game.chart.beacon.hidden = false;
    for (const id of ['emberfall', 'pale', 'relay', 'choir', 'fossil', 'sailwreck']) {
      markScanned(game, id);
    }
    game.iceWells = true;
    game.relayRevealed = true;
    game.choirRevealed = true;
    game.ship.sailRigged = true;
    game.log.add(24, 'Emberfall: Vent condensate cache. +25 fuel.');
    game.log.add(180, 'Whisper Relay: Fragment sites marked on your chart.');
    game.log.add(322, 'Choir Stone: Fragment (2 of 3) secured.');
    game.log.add(470, 'Sail Wreck: Solar Sail rigged. Fragment (3 of 3).');
    game.log.add(612, 'Docked at the Terminus Beacon. The way home is charted.');
    game.objective = 'All fragments found — fly to the Terminus Beacon and dock.';
    game.journeyProgress = 1;
    return game;
  }

  // Unknown shot name: the title screen.
  game.screen = 'title';
  return game;
}
