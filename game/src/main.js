// DRIFTWARD boot: wires input, audio, rules and renderer together and runs
// the fixed-step loop. With ?shot=title|play|discovery|end it stages one
// frozen frame for screenshots instead of playing.

import { STEP, VIEW } from './config.js';
import { createGame, startGame, stepGame } from './game.js';
import { createInput, thrustFromKeys } from './input.js';
import { createAudio } from './audio.js';
import { cameraFor, createRenderer, render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();

let game = shotName ? stageShot(shotName) : createGame();
let scanQueued = false;
let clickQueued = null;

// A handle for play-testing from the console: read the live game state.
window.__driftward = { get game() { return game; } };

input.onAction = (key) => {
  audio.unlock();
  if (key === 'enter' || key === ' ') {
    if (game.screen === 'title') game = startGame(game);
    else if (key === ' ') scanQueued = true;
    return;
  }
  if (key === 'e') {
    scanQueued = true;
    return;
  }
  if (key === 'p') {
    if (game.screen === 'play') game.screen = 'pause';
    else if (game.screen === 'pause') game.screen = 'play';
    return;
  }
  if (key === 'r') {
    if (game.screen === 'won' || game.screen === 'lost') game = startGame(game);
    return;
  }
  if (key === 'm') {
    const muted = audio.toggleMute();
    game.log.add(game.elapsed, muted ? 'Audio muted.' : 'Audio on.');
  }
};

canvas.addEventListener('pointerdown', () => audio.unlock());

function describeStatus() {
  if (!status) return;
  const screen = game.screen;
  if (screen === 'title') status.textContent = 'DRIFTWARD. Press Enter to launch.';
  else if (screen === 'play') {
    status.textContent =
      `Fuel ${Math.round(game.ship.fuel)}. ` +
      `Time left ${Math.max(0, Math.floor(game.timeLeft))} seconds. ` +
      `Fragments ${game.fragments} of 3. ${game.objective}`;
  } else if (screen === 'won') status.textContent = 'Mission complete. The way home is charted.';
  else if (screen === 'lost') status.textContent = `Mission failed. ${game.loseReason}. Press R to fly again.`;
  else status.textContent = 'Paused.';
}

function onEvent(kind) {
  if (kind === 'scan') audio.scan();
  else if (kind === 'discovery') audio.discovery();
  else if (kind === 'dock') audio.dock();
  else if (kind === 'alarm') audio.alarm();
  else if (kind === 'win') audio.win();
  else if (kind === 'lose') audio.setThrust(false);
}

function canvasScale() {
  const rect = canvas.getBoundingClientRect();
  return rect.width > 0 ? canvas.width / rect.width : 1;
}

// Size the canvas to its logical field; CSS scales it to the window.
canvas.width = VIEW.width;
canvas.height = VIEW.height;

// Shot mode: one frozen frame, drawn at once so a screenshot catches it.
if (shotName) {
  render(renderer, game);
  describeStatus();
} else {
  let last = performance.now();
  let accumulator = 0;
  let statusTimer = 0;

  function frame(now) {
    const frameDt = Math.min(0.1, (now - last) / 1000);
    last = now;
    game.now = now;

    if (game.screen === 'play') {
      accumulator += frameDt;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        // Convert the queued click from canvas pixels to world coordinates.
        let click = null;
        if (input.clicked) {
          const scale = canvasScale();
          const cam = cameraFor(game.ship);
          click = {
            x: cam.x + input.clicked.x * scale,
            y: cam.y + input.clicked.y * scale,
          };
          input.clicked = null;
        }
        stepGame(
          game,
          { thrust: thrustFromKeys(input), scan: scanQueued, click },
          onEvent,
        );
        scanQueued = false;
        audio.setThrust(game.ship.thrusting);
      }
    } else {
      accumulator = 0;
      audio.setThrust(false);
    }

    render(renderer, game);
    statusTimer += frameDt;
    if (statusTimer > 0.5) {
      statusTimer = 0;
      describeStatus();
    }
    requestAnimationFrame(frame);
  }

  // Size the canvas to its logical field; CSS scales it to the window.
  render(renderer, game);
  describeStatus();
  requestAnimationFrame(frame);
}
