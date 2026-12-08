// Everything the eye sees, drawn on one canvas: the starfield and nebulae,
// each site as a place of its own, the skiff with its flame and drift, the
// nav line, the scan sweep, the minimap, and the whole interface. The
// renderer reads the game state and draws it; it never changes the state.

import { FONT, FONT_MONO, PALETTE, VIEW, WORLD } from './config.js';
import { mulberry32 } from './random.js';
import { visibleSites } from './chart.js';

const TAU = Math.PI * 2;

function makeStars(seed, count, width, height) {
  const random = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: random() * width,
      y: random() * height,
      r: 0.7 + random() * 1.6,
      warm: random() < 0.25,
      twinkle: random() * TAU,
    });
  }
  return stars;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const layers = [
    { stars: makeStars(11, 300, WORLD.width, WORLD.height), factor: 0.25 },
    { stars: makeStars(23, 220, WORLD.width, WORLD.height), factor: 0.5 },
    { stars: makeStars(47, 130, WORLD.width, WORLD.height), factor: 0.8 },
  ];
  // A few big, bright hero stars with a visible glow.
  const heroStars = makeStars(91, 26, WORLD.width, WORLD.height).map((s) => ({
    ...s, r: 2.2 + (s.r % 1.6),
  }));
  const nebulae = [
    { x: 500, y: 300, r: 620, color: PALETTE.nebulaViolet },
    { x: 1900, y: 1100, r: 700, color: PALETTE.nebulaTeal },
    { x: 1300, y: 1400, r: 520, color: PALETTE.nebulaAmber },
    { x: 2200, y: 300, r: 480, color: PALETTE.nebulaRose },
    { x: 900, y: 900, r: 560, color: PALETTE.nebulaGold },
    { x: 2400, y: 1400, r: 460, color: PALETTE.nebulaViolet },
  ];
  return { canvas, ctx, layers, heroStars, nebulae };
}

export function cameraFor(ship) {
  const x = Math.max(0, Math.min(WORLD.width - VIEW.width, ship.x - VIEW.width / 2));
  const y = Math.max(0, Math.min(WORLD.height - VIEW.height, ship.y - VIEW.height / 2));
  return { x, y };
}

function drawBackground(renderer, cam, now) {
  const { ctx } = renderer;
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, PALETTE.space0);
  grad.addColorStop(1, PALETTE.space1);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  for (const neb of renderer.nebulae) {
    const sx = neb.x - cam.x * 0.6;
    const sy = neb.y - cam.y * 0.6;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, neb.r);
    g.addColorStop(0, neb.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = g;
    ctx.fillRect(sx - neb.r, sy - neb.r, neb.r * 2, neb.r * 2);
  }
  ctx.globalAlpha = 1;

  for (const layer of renderer.layers) {
    for (const star of layer.stars) {
      const sx = star.x - cam.x * layer.factor;
      const sy = star.y - cam.y * layer.factor;
      if (sx < -4 || sx > VIEW.width + 4 || sy < -4 || sy > VIEW.height + 4) continue;
      const tw = 0.65 + 0.35 * Math.sin(now / 700 + star.twinkle);
      ctx.globalAlpha = tw;
      ctx.fillStyle = star.warm ? PALETTE.starWarm : PALETTE.star;
      ctx.beginPath();
      ctx.arc(sx, sy, star.r, 0, TAU);
      ctx.fill();
    }
  }
  // Bright hero stars: a soft halo plus a crisp core.
  for (const star of renderer.heroStars) {
    const sx = star.x - cam.x * 0.6;
    const sy = star.y - cam.y * 0.6;
    if (sx < -12 || sx > VIEW.width + 12 || sy < -12 || sy > VIEW.height + 12) continue;
    const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, star.r * 4);
    halo.addColorStop(0, star.warm ? 'rgba(255, 233, 184, 0.9)' : 'rgba(223, 232, 255, 0.9)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sx, sy, star.r * 4, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(sx, sy, star.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Chart edge, so the player can see the map ends.
  ctx.strokeStyle = 'rgba(120, 150, 210, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(4 - cam.x, 4 - cam.y, WORLD.width - 8, WORLD.height - 8);
}

function drawSite(ctx, site, cam, now, game) {
  const sx = site.x - cam.x;
  const sy = site.y - cam.y;
  if (sx < -160 || sx > VIEW.width + 160 || sy < -160 || sy > VIEW.height + 160) return;
  const r = site.radius;

  // Glow.
  const glow = ctx.createRadialGradient(sx, sy, r * 0.4, sx, sy, r * 2.1);
  glow.addColorStop(0, site.glow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, r * 2.1, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(sx, sy);
  if (site.kind === 'station') {
    const disc = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
    disc.addColorStop(0, 'rgba(127, 212, 255, 0.55)');
    disc.addColorStop(1, 'rgba(47, 127, 184, 0.25)');
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = site.color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.55, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    const blink = Math.sin(now / 300) > 0 ? 1 : 0.25;
    ctx.globalAlpha = blink;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (site.kind === 'lava') {
    const body = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    body.addColorStop(0, '#ff9a4d');
    body.addColorStop(0.55, '#c33d0e');
    body.addColorStop(1, '#5a1503');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = site.color;
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i += 1) {
      const a0 = i * 1.3 + 0.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * (0.35 + i * 0.12), a0, a0 + 1.1);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 180, 90, 0.9)';
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.2, 5, 0, TAU);
    ctx.arc(r * 0.35, r * 0.3, 4, 0, TAU);
    ctx.fill();
  } else if (site.kind === 'ice') {
    const body = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    body.addColorStop(0, '#ffffff');
    body.addColorStop(0.6, '#d6ecff');
    body.addColorStop(1, '#8fbde8');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#9dc6ea';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, -r * 0.1);
    ctx.quadraticCurveTo(0, r * 0.35, r * 0.7, -r * 0.2);
    ctx.moveTo(-r * 0.5, r * 0.45);
    ctx.quadraticCurveTo(0, r * 0.1, r * 0.6, r * 0.5);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.82, r * 0.55, r * 0.2, 0, 0, TAU);
    ctx.fill();
  } else if (site.kind === 'derelict') {
    ctx.strokeStyle = site.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.8, 0.3, Math.PI * 1.4);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeRect(-r * 0.5, -r * 0.2, r, r * 0.4);
    ctx.beginPath();
    ctx.moveTo(r * 0.5, -r * 0.2);
    ctx.lineTo(r * 0.9, -r * 0.6);
    ctx.stroke();
    ctx.fillStyle = site.color;
    ctx.beginPath();
    ctx.arc(-r * 0.6, r * 0.5, 3, 0, TAU);
    ctx.fill();
  } else if (site.kind === 'artifact') {
    const body = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    body.addColorStop(0, '#2fae8d');
    body.addColorStop(0.6, '#14604c');
    body.addColorStop(1, '#082a22');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = site.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.8, 0, TAU);
    ctx.stroke();
    // The standing stone.
    ctx.fillStyle = '#123f36';
    ctx.strokeStyle = site.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, r * 0.5);
    ctx.lineTo(-7, -r * 0.7);
    ctx.lineTo(8, -r * 0.55);
    ctx.lineTo(10, r * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const pulse = 0.5 + 0.5 * Math.sin(now / 500);
    ctx.globalAlpha = 0.4 + 0.6 * pulse;
    ctx.fillStyle = site.color;
    ctx.beginPath();
    ctx.arc(0, -r * 0.15, 3, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (site.kind === 'ocean') {
    const body = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    body.addColorStop(0, '#5db4ff');
    body.addColorStop(0.55, '#2a6fd0');
    body.addColorStop(1, '#123a7a');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#7fc0ff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(-r * 0.2 + i * 8, -r * 0.3 + i * 14, r * (0.5 - i * 0.1), 0.4, 2.4);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.3, -r * 0.55, r * 0.4, r * 0.12, -0.3, 0, TAU);
    ctx.ellipse(r * 0.35, r * 0.4, r * 0.35, r * 0.1, 0.2, 0, TAU);
    ctx.fill();
  } else if (site.kind === 'debris') {
    ctx.save();
    ctx.rotate(0.5);
    ctx.fillStyle = '#8a6a34';
    ctx.fillRect(-r * 0.7, -6, r * 1.4, 12);
    ctx.fillStyle = site.color;
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, -6);
    ctx.lineTo(-r * 1.1, -r * 0.9);
    ctx.lineTo(-r * 0.2, -6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#5d5a52';
    for (let i = 0; i < 5; i += 1) {
      const a = i * 1.25;
      ctx.save();
      ctx.translate(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7);
      ctx.rotate(a);
      ctx.fillRect(-5, -2, 10, 4);
      ctx.restore();
    }
  } else if (site.kind === 'moon') {
    const body = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    body.addColorStop(0, '#f2f5f8');
    body.addColorStop(0.6, '#b9c2cc');
    body.addColorStop(1, '#767f8a');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#7d8590';
    for (const [cx, cy, cr] of [[-0.3, -0.2, 0.22], [0.3, 0.25, 0.16], [0.1, -0.5, 0.12]]) {
      ctx.beginPath();
      ctx.arc(cx * r, cy * r, cr * r, 0, TAU);
      ctx.fill();
    }
  } else if (site.kind === 'beacon') {
    const pulse = 0.6 + 0.4 * Math.sin(now / 400);
    ctx.globalAlpha = 0.5 * pulse;
    ctx.strokeStyle = site.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * (1.4 + 0.3 * pulse), 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = site.color;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = site.color;
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * TAU + Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.lineTo(Math.cos(a) * (r + 8), Math.sin(a) * (r + 8));
      ctx.stroke();
    }
  }
  ctx.restore();

  // Name label.
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = site.scanned ? PALETTE.teal : PALETTE.text;
  ctx.fillText(site.name.toUpperCase(), sx, sy + r + 20);
  if (site.scanned) {
    ctx.fillStyle = PALETTE.teal;
    ctx.font = `11px ${FONT_MONO}`;
    ctx.fillText('CHARTED', sx, sy + r + 35);
  }
  // Fragment marker, once the Relay has marked the sites.
  if (site.secret && site.secret.fragment && game.relayRevealed && !site.scanned) {
    const bob = Math.sin(now / 350) * 4;
    ctx.fillStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.moveTo(sx, sy - r - 26 + bob);
    ctx.lineTo(sx + 7, sy - r - 14 + bob);
    ctx.lineTo(sx - 7, sy - r - 14 + bob);
    ctx.closePath();
    ctx.fill();
  }
  // Scan-range ring for the nearest site in range.
  if (game.nearestInRange === site) {
    ctx.strokeStyle = 'rgba(242, 181, 68, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(sx, sy, site.radius + 14, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawShip(ctx, ship, cam, now) {
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  ctx.save();
  ctx.translate(sx, sy);
  // Soft glow around the ship so it reads against the nebulae.
  const shipGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, 46);
  shipGlow.addColorStop(0, 'rgba(255, 240, 200, 0.35)');
  shipGlow.addColorStop(1, 'rgba(255, 240, 200, 0)');
  ctx.fillStyle = shipGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, TAU);
  ctx.fill();
  ctx.rotate(ship.angle);
  // Engine flame, flickering while thrusting.
  if (ship.thrusting) {
    const flick = 22 + Math.random() * 12;
    const grad = ctx.createLinearGradient(0, 12, 0, 12 + flick + 14);
    grad.addColorStop(0, PALETTE.flameCore);
    grad.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 12 + flick + 14);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a slim dart with swept wings.
  ctx.fillStyle = PALETTE.hull;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(6, 6);
  ctx.lineTo(16, 14);
  ctx.lineTo(5, 10);
  ctx.lineTo(-5, 10);
  ctx.lineTo(-16, 14);
  ctx.lineTo(-6, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.hullShade;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(6, 6);
  ctx.lineTo(0, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#123';
  ctx.beginPath();
  ctx.arc(0, -6, 3.2, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawNavLine(ctx, ship, target, cam) {
  if (!target) return;
  const x0 = ship.x - cam.x;
  const y0 = ship.y - cam.y;
  const x1 = target.x - cam.x;
  const y1 = target.y - cam.y;
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.setLineDash([]);
  const dist = Math.hypot(target.x - ship.x, target.y - ship.y);
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  ctx.font = `12px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.teal;
  ctx.fillText(`${Math.round(dist)} km`, mx, my - 8);
}

function drawScan(ctx, scan, cam) {
  if (!scan || !scan.active) return;
  const sx = scan.site.x - cam.x;
  const sy = scan.site.y - cam.y;
  const p = scan.progress; // 0..1
  const radius = 20 + p * (scan.site.radius + 90);
  ctx.strokeStyle = `rgba(89, 214, 201, ${1 - p})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(sx, sy, radius, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(242, 181, 68, 0.9)';
  ctx.beginPath();
  ctx.arc(sx, sy, scan.site.radius + 8, 0, TAU);
  ctx.stroke();
}

function drawParticles(ctx, particles, cam) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, p.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, dangerAt) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  const low = dangerAt !== undefined && frac <= dangerAt;
  ctx.fillStyle = low ? PALETTE.danger : color;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, w * frac), h, 4);
  ctx.fill();
}

function drawHud(ctx, game) {
  const { ship, timeLeft, fragments, chart } = game;
  // Top-left status panel.
  panel(ctx, 14, 14, 250, 118);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 11px ${FONT_MONO}`;
  ctx.fillText('FUEL', 28, 36);
  bar(ctx, 28, 44, 200, 12, ship.fuel / 100, PALETTE.amber, 0.2);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `13px ${FONT_MONO}`;
  ctx.fillText(`${Math.round(ship.fuel)}`, 232, 55);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 11px ${FONT_MONO}`;
  ctx.fillText('TIME', 28, 78);
  const t = Math.max(0, timeLeft);
  const mm = String(Math.floor(t / 60)).padStart(2, '0');
  const ss = String(Math.floor(t % 60)).padStart(2, '0');
  ctx.fillStyle = t <= 120 ? PALETTE.danger : PALETTE.text;
  ctx.font = `16px ${FONT_MONO}`;
  ctx.fillText(`${mm}:${ss}`, 28, 96);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 11px ${FONT_MONO}`;
  ctx.fillText(`FRAGMENTS  ${fragments}/3`, 140, 78);
  ctx.fillStyle = PALETTE.amber;
  for (let i = 0; i < 3; i += 1) {
    const cx = 148 + i * 18;
    const cy = 90;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6);
    ctx.lineTo(cx + 5, cy);
    ctx.lineTo(cx, cy + 6);
    ctx.lineTo(cx - 5, cy);
    ctx.closePath();
    if (i < fragments) ctx.fill();
    else ctx.stroke();
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 11px ${FONT_MONO}`;
  ctx.fillText(`CHARTED  ${chart.sites.filter((s) => s.scanned).length}/${chart.sites.length}`, 140, 122);
  ctx.fillStyle = PALETTE.teal;
  ctx.fillText(`SPEED ${Math.round(Math.hypot(ship.vx, ship.vy))}`, 28, 122);

  // Objective line, top centre (the bottom row is the controls hint).
  ctx.textAlign = 'center';
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(game.objective, VIEW.width / 2, 30);

  // Controls hint, bottom left.
  ctx.textAlign = 'left';
  ctx.font = `11px ${FONT_MONO}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('WASD / ARROWS thrust   ·   E scan   ·   CLICK a site to plot a course   ·   P pause   ·   M mute', 16, VIEW.height - 18);

  // Mission log, right side. Long entries are cut to the panel, with … .
  const recent = game.log.recent(5);
  panel(ctx, VIEW.width - 316, 14, 302, 30 + recent.length * 20);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 11px ${FONT_MONO}`;
  ctx.fillText('MISSION LOG', VIEW.width - 302, 34);
  ctx.font = `12px ${FONT}`;
  recent.forEach((entry, i) => {
    const y = 56 + i * 20;
    ctx.fillStyle = PALETTE.teal;
    ctx.fillText(entry.at, VIEW.width - 302, y);
    ctx.fillStyle = PALETTE.text;
    let text = entry.text;
    const maxWidth = 238;
    while (text.length > 1 && ctx.measureText(text).width > maxWidth) {
      text = text.slice(0, -1);
    }
    if (text.length < entry.text.length) text = `${text.slice(0, -1)}…`;
    ctx.fillText(text, VIEW.width - 252, y);
  });

  // Minimap, bottom right.
  const mw = 200;
  const mh = 126;
  const mx = VIEW.width - mw - 14;
  const my = VIEW.height - mh - 44;
  panel(ctx, mx, my, mw, mh);
  const kx = mw / WORLD.width;
  const ky = mh / WORLD.height;
  for (const site of visibleSites(chart)) {
    ctx.fillStyle = site.scanned ? PALETTE.teal : site.color;
    ctx.beginPath();
    ctx.arc(mx + site.x * kx, my + site.y * ky, site.kind === 'beacon' ? 5 : 3.5, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(mx + ship.x * kx, my + ship.y * ky, 3, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(mx + ship.x * kx, my + ship.y * ky, 5.5, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 10px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText('CHART', mx + 8, my + 14);

  // Journey progress: how far along the route to the Beacon.
  const progress = game.journeyProgress;
  panel(ctx, 14, VIEW.height - 64, 250, 34);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 10px ${FONT_MONO}`;
  ctx.fillText('JOURNEY TO TERMINUS', 28, VIEW.height - 50);
  bar(ctx, 28, VIEW.height - 44, 200, 8, progress, PALETTE.teal);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `11px ${FONT_MONO}`;
  ctx.fillText(`${Math.round(progress * 100)}%`, 232, VIEW.height - 36);

  // Discovery banner.
  if (game.banner && game.banner.until > game.now) {
    const alpha = Math.min(1, (game.banner.until - game.now) / 0.8);
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.amber;
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText(game.banner.title, VIEW.width / 2, 170);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `15px ${FONT}`;
    ctx.fillText(game.banner.sub, VIEW.width / 2, 196);
    ctx.globalAlpha = 1;
  }
}

function overlay(ctx) {
  ctx.fillStyle = 'rgba(6, 10, 28, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawTitle(ctx, game) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `700 64px ${FONT}`;
  ctx.fillText('DRIFTWARD', VIEW.width / 2, 190);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('A survey of the far reaches', VIEW.width / 2, 226);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `15px ${FONT}`;
  ctx.fillText('Pilot the survey skiff SSV Kestrel across a charted nowhere.', VIEW.width / 2, 280);
  ctx.fillText('Find the three Star-Chart Fragments, then dock at the Terminus Beacon', VIEW.width / 2, 304);
  ctx.fillText('before your fuel or your window runs out.', VIEW.width / 2, 328);
  ctx.fillStyle = PALETTE.teal;
  ctx.font = `14px ${FONT_MONO}`;
  ctx.fillText('WASD / ARROWS — thrust      E — scan a site in range      CLICK — plot a course', VIEW.width / 2, 392);
  ctx.fillText('Dock at Halcyon Gate to refuel  ·  Ice Wells refuel frozen worlds  ·  P — pause', VIEW.width / 2, 418);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `700 20px ${FONT}`;
  const blink = Math.sin(game.now / 300) > -0.2;
  if (blink) ctx.fillText('PRESS ENTER TO LAUNCH', VIEW.width / 2, 486);
  if (game.best) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT_MONO}`;
    ctx.fillText(`BEST SURVEY: ${game.best}`, VIEW.width / 2, 522);
  }
}

function drawEnd(ctx, game) {
  overlay(ctx);
  ctx.textAlign = 'center';
  const won = game.screen === 'won';
  ctx.fillStyle = won ? PALETTE.amber : PALETTE.danger;
  ctx.font = `700 44px ${FONT}`;
  ctx.fillText(won ? 'MISSION COMPLETE' : game.loseReason, VIEW.width / 2, 210);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `17px ${FONT}`;
  ctx.fillText(
    won
      ? 'The Kestrel docks at the Terminus Beacon. The way home is charted.'
      : 'The Kestrel drifts on, silent, among the stars she came to chart.',
    VIEW.width / 2,
    252,
  );
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `15px ${FONT_MONO}`;
  const stats = [
    `FRAGMENTS  ${game.fragments}/3`,
    `SITES CHARTED  ${game.chart.sites.filter((s) => s.scanned).length}/${game.chart.sites.length}`,
    `DISCOVERIES  ${game.discoveries}`,
    `FUEL LEFT  ${Math.round(game.ship.fuel)}`,
    `TIME LEFT  ${Math.max(0, Math.floor(game.timeLeft))}s`,
  ];
  stats.forEach((line, i) => {
    ctx.fillText(line, VIEW.width / 2, 310 + i * 28);
  });
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText('PRESS R TO FLY AGAIN', VIEW.width / 2, 500);
}

export function render(renderer, game) {
  const { ctx } = renderer;
  const cam = cameraFor(game.ship);
  const now = game.now;
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawBackground(renderer, cam, now);
  for (const site of visibleSites(game.chart)) drawSite(ctx, site, cam, now, game);
  drawNavLine(ctx, game.ship, game.targetSite, cam);
  drawScan(ctx, game.scan, cam);
  drawParticles(ctx, game.particles, cam);
  drawShip(ctx, game.ship, cam, now);
  if (game.screen === 'play' || game.screen === 'pause') drawHud(ctx, game);
  if (game.screen === 'title') {
    // Title over the scene only: no HUD, so nothing fights the title text.
    drawTitle(ctx, game);
  }
  if (game.screen === 'pause') {
    overlay(ctx);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 36px ${FONT}`;
    ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT}`;
    ctx.fillText('Press P to keep flying', VIEW.width / 2, VIEW.height / 2 + 26);
  }
  if (game.screen === 'won' || game.screen === 'lost') drawEnd(ctx, game);
}
