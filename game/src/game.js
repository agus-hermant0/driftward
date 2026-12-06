// The rules of DRIFTWARD, with no drawing and no browser in it: the mission
// clock, the fuel, the scan, the discoveries and what they unlock, the
// fragments and the Beacon, and how the game ends. step() advances one fixed
// step; the caller renders the state and plays the sounds.

import { MISSION, SCAN, SHIP, WORLD } from './config.js';
import { createChart, visibleSites } from './chart.js';
import { createShip, distanceTo, stepShip } from './ship.js';
import { createLog } from './log.js';

export const BEST_KEY = 'driftward.best';

export function createGame() {
  const chart = createChart();
  const game = {
    screen: 'title',
    now: 0, // ms, for animation only
    elapsed: 0, // s of play
    timeLeft: MISSION.startTime,
    fragments: 0,
    discoveries: 0,
    chart,
    ship: createShip(280, 820),
    log: createLog(),
    targetSite: null,
    nearestInRange: null,
    scan: { active: false, progress: 0, site: null },
    scanCooldown: 0,
    banner: null,
    particles: [],
    objective: 'Scan the chart. Find the three Star-Chart Fragments.',
    journeyProgress: 0,
    loseReason: '',
    relayRevealed: false,
    choirRevealed: false,
    iceWells: false,
    dockedAt: null, // site id currently docked at, so refuel logs once
    driftTimer: 0, // seconds left coasting after fuel hits zero
    lastAlarm: 0,
    best: null,
  };
  try {
    game.best = window.localStorage.getItem(BEST_KEY);
  } catch {
    game.best = null;
  }
  game.log.add(0, 'Launched from Halcyon Gate. The far reaches are waiting.');
  return game;
}

function setBanner(game, title, sub, seconds) {
  game.banner = { title, sub, until: game.now + seconds * 1000 };
}

function updateObjective(game) {
  if (game.fragments >= MISSION.fragmentsToWin) {
    game.objective = 'All fragments found — fly to the Terminus Beacon and dock.';
  } else if (game.fragments > 0) {
    game.objective = `Fragments ${game.fragments}/3 — the Relay marks the way. Keep scanning.`;
  } else {
    game.objective = 'Scan the chart. Find the three Star-Chart Fragments.';
  }
  const charted = game.chart.sites.filter((s) => s.scanned).length;
  game.journeyProgress = Math.min(
    1,
    (game.fragments / MISSION.fragmentsToWin) * 0.6 + (charted / game.chart.sites.length) * 0.4,
  );
}

function applyDiscovery(game, site) {
  const secret = site.secret;
  game.discoveries += 1;
  game.log.add(game.elapsed, `${site.name}: ${secret.title}.`);
  game.log.add(game.elapsed, secret.blurb);
  if (secret.effect === 'cache') {
    const gain = site.id === 'emberfall' ? 25 : 15;
    game.ship.fuel = Math.min(MISSION.maxFuel, game.ship.fuel + gain);
  } else if (secret.effect === 'icewells') {
    game.iceWells = true;
    setBanner(game, 'ICE WELLS FOUND', 'Frozen worlds now refuel you — +40 a visit.', 4);
  } else if (secret.effect === 'relay') {
    game.relayRevealed = true;
    setBanner(game, 'WHISPER RELAY', 'Fragment sites are marked on your chart.', 4);
  } else if (secret.effect === 'choir') {
    game.choirRevealed = true;
    for (const s of game.chart.sites) s.revealed = true;
    setBanner(game, 'THE CHOIR STONE', 'Every site’s contents are laid bare.', 4);
  } else if (secret.effect === 'time') {
    game.timeLeft += 90;
    setBanner(game, 'FOSSIL SEA', 'Mission Control extends your window: +90 seconds.', 4);
  } else if (secret.effect === 'sail') {
    game.ship.sailRigged = true;
    setBanner(game, 'SOLAR SAIL RIGGED', 'Your fuel burn is halved from here on.', 4);
  }
  if (secret.fragment) {
    game.fragments += 1;
    game.log.add(game.elapsed, secret.fragmentBlurb);
    if (game.fragments >= MISSION.fragmentsToWin) {
      game.chart.beacon.hidden = false;
      setBanner(game, 'THE TERMINUS BEACON', 'All three fragments found. The way home is open.', 5);
      game.log.add(game.elapsed, 'The Terminus Beacon burns bright on the far edge of the chart.');
    } else {
      setBanner(game, 'STAR-CHART FRAGMENT', `Fragment ${game.fragments} of 3 secured.`, 4);
    }
  }
  updateObjective(game);
}

function nearestSiteInRange(game) {
  let best = null;
  let bestDist = SHIP.scanRange;
  for (const site of visibleSites(game.chart)) {
    if (site.id === 'halcyon') continue; // home needs no scan
    const d = distanceTo(game.ship, site);
    if (d < bestDist + site.radius && d <= SHIP.scanRange + site.radius) {
      best = site;
      bestDist = d;
    }
  }
  return best;
}

function tryRefuel(game, onEvent) {
  const ship = game.ship;
  for (const site of visibleSites(game.chart)) {
    const d = distanceTo(ship, site);
    if (d > SHIP.dockRange + site.radius * 0.4) continue;
    if (site.id === 'halcyon') {
      if (game.dockedAt !== 'halcyon' && ship.fuel < MISSION.maxFuel) {
        ship.fuel = MISSION.maxFuel;
        game.log.add(game.elapsed, 'Docked at Halcyon Gate. Tanks full.');
        onEvent('dock');
      }
      game.dockedAt = 'halcyon';
      return;
    }
    if (game.iceWells && site.kind === 'ice') {
      if (game.dockedAt !== site.id) {
        ship.fuel = Math.min(MISSION.maxFuel, ship.fuel + 40);
        game.log.add(game.elapsed, `Drew from the Ice Wells at ${site.name}. +40 fuel.`);
        onEvent('dock');
      }
      game.dockedAt = site.id;
      return;
    }
  }
  game.dockedAt = null;
}

function spawnThrustParticles(game) {
  const ship = game.ship;
  if (!ship.thrusting) return;
  const backX = ship.x - Math.sin(ship.angle) * 16;
  const backY = ship.y + Math.cos(ship.angle) * 16;
  for (let i = 0; i < 2; i += 1) {
    game.particles.push({
      x: backX + (Math.random() - 0.5) * 8,
      y: backY + (Math.random() - 0.5) * 8,
      vx: -ship.thrustX * 60 + (Math.random() - 0.5) * 30,
      vy: -ship.thrustY * 60 + (Math.random() - 0.5) * 30,
      life: 0.5, maxLife: 0.5,
      size: 2 + Math.random() * 2,
      color: Math.random() < 0.5 ? '#ffb347' : '#59d6c9',
    });
  }
  if (game.particles.length > 140) game.particles.splice(0, game.particles.length - 140);
}

function stepParticles(game, dt) {
  for (let i = game.particles.length - 1; i >= 0; i -= 1) {
    const p = game.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) game.particles.splice(i, 1);
  }
}

export function startGame(game) {
  const fresh = createGame();
  fresh.screen = 'play';
  fresh.best = game.best;
  return fresh;
}

function endGame(game, won, reason) {
  game.screen = won ? 'won' : 'lost';
  game.loseReason = reason || '';
  if (won) {
    const summary = `${game.fragments}/3 fragments · ${game.chart.sites.filter((s) => s.scanned).length} sites · ${Math.round(game.ship.fuel)} fuel`;
    try {
      window.localStorage.setItem(BEST_KEY, summary);
      game.best = summary;
    } catch {
      // storage unavailable; the result still stands
    }
  }
}

/**
 * One fixed step of play. `actions` is { thrust, scan, click, now } and
 * `onEvent` is called with 'scan' | 'discovery' | 'dock' | 'alarm' | 'win'
 * | 'lose' so the caller can play sounds.
 */
export function stepGame(game, actions, onEvent) {
  if (game.screen !== 'play') return;
  const dt = 1 / 60;
  game.elapsed += dt;
  game.timeLeft -= dt;
  if (game.scanCooldown > 0) game.scanCooldown -= dt;

  // The clock is a decision: out of time, out of mission.
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    endGame(game, false, 'WINDOW CLOSED');
    game.log.add(game.elapsed, 'The window closed. The Beacon goes dark.');
    onEvent('lose');
    return;
  }

  stepShip(game.ship, actions.thrust, dt);
  spawnThrustParticles(game);
  stepParticles(game, dt);

  // Out of fuel: coast on, with a short drift window to reach a refuel.
  if (game.ship.fuel <= 0) {
    if (game.driftTimer <= 0) {
      game.driftTimer = 10;
      game.log.add(game.elapsed, 'Tanks dry. Drifting — reach a refuel within 10 seconds.');
      onEvent('alarm');
    }
    game.driftTimer -= dt;
    if (game.driftTimer <= 0) {
      endGame(game, false, 'OUT OF FUEL');
      game.log.add(game.elapsed, 'Adrift, out of fuel, among the stars.');
      onEvent('lose');
      return;
    }
  } else {
    game.driftTimer = 0;
  }

  tryRefuel(game, onEvent);
  // An emergency reserve on a refuel dock saves a drifting ship.
  if (game.ship.fuel <= 0 && game.dockedAt) {
    game.ship.fuel = 20;
    game.driftTimer = 0;
    game.log.add(game.elapsed, 'Emergency reserve tapped. +20 fuel — fly careful.');
  }

  // Low fuel / low time alarm, at most once every two seconds.
  if ((game.ship.fuel <= 20 || game.timeLeft <= 120) && game.elapsed - game.lastAlarm > 2) {
    game.lastAlarm = game.elapsed;
    onEvent('alarm');
  }

  // Nearest site in scan range, for the ring and the E key.
  game.nearestInRange = nearestSiteInRange(game);

  // Click: plot a course to the site clicked, or clear the course.
  if (actions.click) {
    const { x, y } = actions.click;
    let picked = null;
    let bestDist = 70;
    for (const site of visibleSites(game.chart)) {
      const d = Math.hypot(site.x - x, site.y - y);
      if (d < bestDist) {
        bestDist = d;
        picked = site;
      }
    }
    game.targetSite = picked;
    if (picked) game.log.add(game.elapsed, `Course plotted to ${picked.name}.`);
  }

  // Scan: E near a site, with a sweep that answers.
  if (actions.scan && !game.scan.active && game.scanCooldown <= 0 && game.nearestInRange) {
    const site = game.nearestInRange;
    if (site.scanned) {
      game.log.add(game.elapsed, `${site.name} is already charted. Nothing new here.`);
      game.scanCooldown = SCAN.cooldownSeconds;
    } else {
      game.scan = { active: true, progress: 0, site };
      game.ship.fuel = Math.max(0, game.ship.fuel - SHIP.scanCost);
      onEvent('scan');
    }
  }
  if (game.scan.active) {
    game.scan.progress += dt / SCAN.sweepSeconds;
    if (game.scan.progress >= 1) {
      const site = game.scan.site;
      game.scan = { active: false, progress: 0, site: null };
      game.scanCooldown = SCAN.cooldownSeconds;
      site.scanned = true;
      applyDiscovery(game, site);
      onEvent('discovery');
    }
  }

  // Docking at the revealed Beacon with all three fragments wins.
  if (!game.chart.beacon.hidden && game.fragments >= 3) {
    const beacon = game.chart.beacon;
    if (distanceTo(game.ship, beacon) <= SHIP.dockRange + beacon.radius * 0.4) {
      game.log.add(game.elapsed, 'Docked at the Terminus Beacon. The way home is charted.');
      endGame(game, true);
      onEvent('win');
    }
  }

  updateObjective(game);
}

export { WORLD };
