// The survey skiff: Newtonian thrust with a whisper of drag, so the drift
// is felt but the ship stays controllable. No drawing here, only numbers.

import { SHIP, WORLD } from './config.js';

export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2, // nose points up at launch
    thrusting: false,
    thrustX: 0, thrustY: 0, // last thrust direction, for the flame
    fuel: 100,
    sailRigged: false,
  };
}

/**
 * One fixed step. `input` is {x, y} thrust in [-1, 1] per axis.
 * Returns the fuel burned this step, so the caller can log it.
 */
export function stepShip(ship, input, dt) {
  const mag = Math.hypot(input.x, input.y);
  ship.thrusting = mag > 0.05 && ship.fuel > 0;
  let burned = 0;
  if (ship.thrusting) {
    const nx = input.x / (mag || 1);
    const ny = input.y / (mag || 1);
    ship.vx += nx * SHIP.accel * dt;
    ship.vy += ny * SHIP.accel * dt;
    ship.thrustX = nx;
    ship.thrustY = ny;
    const rate = SHIP.thrustBurn * (ship.sailRigged ? 0.5 : 1);
    burned = Math.min(ship.fuel, rate * dt);
    ship.fuel -= burned;
    // Never leave a hair of fuel behind: a dry tank reads exactly zero.
    if (ship.fuel < 1e-9) ship.fuel = 0;
  }
  // Gentle drag: the ship keeps most of its drift, but never runs away.
  const drag = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The chart has edges: bounce softly, don't leave the map.
  if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.width - 20) { ship.x = WORLD.width - 20; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.height - 20) { ship.y = WORLD.height - 20; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // The nose chases the velocity when moving, so the drift reads on screen.
  if (speed > 40) {
    const target = Math.atan2(ship.vy, ship.vx) + Math.PI / 2;
    let diff = target - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const turn = SHIP.turnRate * dt;
    ship.angle += Math.max(-turn, Math.min(turn, diff));
  }
  return burned;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

/** Distance from the ship to a site's centre. */
export function distanceTo(ship, site) {
  return Math.hypot(site.x - ship.x, site.y - ship.y);
}
