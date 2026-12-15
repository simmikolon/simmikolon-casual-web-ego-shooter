// Einstieg: baut die Grafiken, startet die Hauptschleife und verwaltet die
// Spielzustände (Titel -> Spiel -> Pause/Tod -> Neustart).
import { Renderer, type Camera } from './gfx/renderer';
import { buildAtlas, type Atlas } from './gfx/atlas';
import type { Pix } from './gfx/pix';
import { buildTiles, T, TILE } from './art/tiles';
import { buildSprites } from './art/sprites';
import { buildFont } from './art/font';
import { ARENAS } from './game/arena';
import { EYE, Game, type Controls } from './game/game';
import { Audio } from './audio';
import { Input } from './input';
import { drawHud, type Mode, type Ui } from './hud';
import { angDiff, clamp } from './core/util';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game') as HTMLCanvasElement;

const store = {
  get(key: string, fallback: number): number {
    try {
      const v = localStorage.getItem('neongruft.' + key);
      return v === null || isNaN(Number(v)) ? fallback : Number(v);
    } catch {
      return fallback;
    }
  },
  set(key: string, v: number): void {
    try {
      localStorage.setItem('neongruft.' + key, String(v));
    } catch {
      /* privater Modus o. Ä. – dann wird eben nichts gemerkt */
    }
  },
};

/** Zeigt alle erzeugten Grafiken vergrößert an (?debug=art) – nur zum Entwickeln. */
function showArt(tiles: Pix[], atlas: Atlas): void {
  canvas.style.display = 'none';
  document.body.style.overflow = 'auto';
  document.documentElement.style.overflow = 'auto';
  document.body.style.background = '#241b33';
  const put = (data: Uint8Array, w: number, h: number, scale: number): void => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const a = data[i * 4 + 3];
      img.data[i * 4] = data[i * 4];
      img.data[i * 4 + 1] = data[i * 4 + 1];
      img.data[i * 4 + 2] = data[i * 4 + 2];
      img.data[i * 4 + 3] = a === 0 ? 0 : 255;
    }
    ctx.putImageData(img, 0, 0);
    c.style.cssText = `width:${w * scale}px;height:${h * scale}px;image-rendering:pixelated;margin:6px;vertical-align:top`;
    document.body.appendChild(c);
  };
  const strip = new Uint8Array(TILE * tiles.length * TILE * 4);
  tiles.forEach((t, k) => {
    for (let y = 0; y < TILE; y++) strip.set(t.d.subarray(y * TILE * 4, (y + 1) * TILE * 4), (y * TILE * tiles.length + k * TILE) * 4);
  });
  const zoom = Number(params.get('zoom') ?? 4);
  put(strip, TILE * tiles.length, TILE, zoom);
  put(atlas.data, atlas.size, atlas.size, zoom);
}

function boot(): void {
  let r: Renderer;
  try {
    r = new Renderer(canvas);
  } catch (e) {
    console.error(e);
    canvas.style.display = 'none';
    document.getElementById('fail')!.style.display = 'flex';
    return;
  }

  const tiles = buildTiles();
  const atlas = buildAtlas({ ...buildSprites(), ...buildFont() });
  if (params.get('debug') === 'art') {
    showArt(tiles.list, atlas);
    return;
  }
  r.setTiles(tiles.data, T.COUNT);
  r.setAtlas(atlas);

  const audio = new Audio();
  const input = new Input(canvas);
  const bot = params.has('bot');

  let mode: Mode = 'title';
  let game = new Game(ARENAS[0], audio);
  r.setLevel(game.arena.mesh, game.arena.occ, game.arena.w, game.arena.h);

  let best = store.get('best', 0);
  let sens = store.get('sens', 1);
  let crt = store.get('crt', 1) !== 0;
  let newBest = false;
  let hadLock = false;
  let clock = 0;
  let last = performance.now();
  let rageSmooth = 0;

  const start = (): void => {
    game = new Game(ARENAS[0], audio);
    mode = 'playing';
    newBest = false;
    hadLock = input.locked;
    audio.playing = true;
    audio.intensity = 0;
    input.requestLock();
  };

  const pause = (): void => {
    if (mode !== 'playing') return;
    mode = 'paused';
    audio.suspend();
    if (document.pointerLockElement) document.exitPointerLock();
  };

  // Audio und Vollbild dürfen nur direkt aus einer Nutzergeste heraus starten
  input.onGesture = () => audio.init();
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyF' || e.repeat) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  });
  if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__neongruft = { audio, game: () => game };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  window.addEventListener('blur', pause);

  /** Autopilot (?bot) – hält das Spiel für Tests und Screenshots am Laufen. */
  const botSkill = { turn: 6, noise: 0, cores: true, alt: true };
  let botNoise = 0,
    botNoiseT = 0;
  const botControls = (g: Game, dt: number): Controls => {
    botNoiseT -= dt;
    if (botNoiseT <= 0) {
      botNoiseT = 0.35;
      botNoise = (Math.random() - 0.5) * 2 * botSkill.noise;
    }
    let target = null;
    let bd = 1e9;
    for (const e of g.enemies) {
      if (e.state === 4 || e.state === 0) continue;
      const d = Math.hypot(e.x - g.x, e.z - g.z);
      if (d < bd && g.arena.los(g.x, g.z, e.x, e.z, g.arena.shot)) {
        bd = d;
        target = e;
      }
    }
    // Kerne einsammeln, solange kein Monster direkt vor der Nase steht
    let gmx = 0,
      gmz = 0,
      seek = false;
    if (botSkill.cores && bd > 2.6) {
      for (const p of g.pickups) {
        if (p.kind !== 'core') continue;
        const goal = p.orbit ? g.arena.def.altar : p;
        const gx = goal.x - g.x,
          gz = goal.z - g.z;
        const gl = Math.hypot(gx, gz) || 1;
        const fx = Math.cos(g.yaw),
          fz = Math.sin(g.yaw);
        gmz = (gx * fx + gz * fz) / gl;
        gmx = (-gx * fz + gz * fx) / gl;
        seek = true;
      }
    }
    // Entladung, wenn es eng wird
    let near = 0,
      close = 0;
    for (const e of g.enemies) {
      if (e.state === 4) continue;
      const d = Math.hypot(e.x - g.x, e.z - g.z);
      if (d < 3.2) near++;
      if (d < 2) close++;
    }
    const alt = botSkill.alt && g.canDischarge && (near >= 5 || (g.hp < 45 && close >= 2));
    if (!target) return { mx: seek ? gmx : 0, mz: seek ? gmz : 0.6, turn: 1.8 * dt, fire: false, alt };
    const diff = angDiff(Math.atan2(target.z - g.z, target.x - g.x) + botNoise, g.yaw);
    return {
      mx: seek ? gmx : Math.sin(g.time * 0.6) > 0 ? 1 : -1,
      mz: seek ? gmz : bd < 4 ? -1 : bd > 9 ? 0.7 : 0,
      turn: clamp(diff, -botSkill.turn * dt, botSkill.turn * dt),
      fire: Math.abs(diff) < 0.1 + botSkill.noise * 1.5,
      alt,
    };
  };

  const humanControls = (dt: number): Controls => {
    let mx = 0,
      mz = 0;
    if (input.down('KeyW', 'ArrowUp')) mz += 1;
    if (input.down('KeyS', 'ArrowDown')) mz -= 1;
    if (input.down('KeyD')) mx += 1;
    if (input.down('KeyA')) mx -= 1;
    mx += input.stickX;
    mz -= input.stickY;
    let turn = input.lookDX * 0.0022 * sens;
    if (input.down('ArrowRight', 'KeyE')) turn += 2.8 * dt;
    if (input.down('ArrowLeft', 'KeyQ')) turn -= 2.8 * dt;
    return {
      mx: clamp(mx, -1, 1),
      mz: clamp(mz, -1, 1),
      turn,
      fire: input.mouseFire || input.touchFire || input.down('KeyJ', 'Enter'),
      alt: input.altPressed || input.pressed.has('Space') || input.pressed.has('KeyK'),
    };
  };

  const IDLE: Controls = { mx: 0, mz: 0, turn: 0, fire: false, alt: false };

  // Für die Balance: ?sim=N spielt N Partien im Zeitraffer und meldet die Ergebnisse
  if (params.has('sim')) {
    botSkill.turn = Number(params.get('turn') ?? 3.5);
    botSkill.noise = Number(params.get('noise') ?? 0.07);
    botSkill.cores = params.get('cores') !== '0';
    botSkill.alt = params.get('alt') !== '0';
    const runs = Number(params.get('sim') || 5);
    const out: string[] = [];
    for (let k = 0; k < runs; k++) {
      game = new Game(ARENAS[0], audio);
      const lv = [0, 0, 0, 0, 0, 0, 0];
      const marks: string[] = [];
      let steps = 0;
      while (!game.dead && game.time < 900) {
        game.update(1 / 60, botControls(game, 1 / 60));
        lv[game.level]++;
        if (++steps % 1800 === 0) marks.push(`${Math.round(game.time)}s:hp${Math.round(game.hp)}/n${game.alive}/x${game.level}`);
      }
      const tot = lv.reduce((a, b) => a + b, 0);
      out.push(
        `run ${k}: t=${game.time.toFixed(0)}s kills=${game.kills} score=${game.score} wave=${game.wave} cores=${game.corePicks} entl=${game.discharges} lv%=${lv
          .slice(1)
          .map((v) => Math.round((v / tot) * 100))
          .join('/')} | ${marks.join(' ')}`,
      );
    }
    console.log('SIM\n' + out.join('\n'));
    document.title = 'SIMDONE';
    game = new Game(ARENAS[0], audio);
  }

  // Für Tests: ?bot&t=45 spult 45 Spielsekunden vor
  if (bot) {
    start();
    const ff = Number(params.get('t') ?? 0);
    for (let i = 0; i < ff * 60 && !game.dead; i++) game.update(1 / 60, botControls(game, 1 / 60));
    if (params.has('hurt')) game.hurt(20, game.x + 1, game.z);
  }

  // Für Sichtprüfungen: ?zoo stellt je ein Monster vor den Spieler
  const zoo = params.has('zoo');
  if (zoo) {
    start();
    (['grunt', 'spitter', 'brute', 'bloater', 'skull'] as const).forEach((t, i) => game.spawn(t, 10.6 + i * 1.7, 16.2 - (i === 2 ? 0.6 : 0)));
    game.drop('heart', 13, 18);
    game.drop('over', 15, 18);
    (['split', 'arc', 'burn'] as const).forEach((k, i) => game.drop('core', 12.2 + i * 0.9, 17.1, k));
    for (let i = 0; i < 40; i++) game.update(1 / 60, IDLE);
    game.time = 0;
  }

  const frame = (now: number): void => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0.0001, (now - last) / 1000));
    last = now;
    clock += dt;
    r.resize();

    // ---- globale Tasten
    if (input.pressed.has('KeyM')) audio.toggleMute();
    if (input.pressed.has('KeyC')) {
      crt = !crt;
      store.set('crt', crt ? 1 : 0);
    }
    for (const [codes, d] of [
      [['Equal', 'NumpadAdd', 'BracketRight'], 0.1],
      [['Minus', 'NumpadSubtract', 'BracketLeft', 'Slash'], -0.1],
    ] as [string[], number][]) {
      if (codes.some((c) => input.pressed.has(c))) {
        sens = clamp(Math.round((sens + d) * 10) / 10, 0.2, 3);
        store.set('sens', sens);
      }
    }

    const go = input.clicked || input.pressed.has('Enter') || input.pressed.has('Space');

    // ---- Zustände
    switch (mode) {
      case 'title':
        if (go) {
          audio.init();
          audio.click();
          start();
        }
        break;

      case 'playing': {
        if (input.locked) hadLock = true;
        else if (hadLock && !bot && !zoo && !input.touch) {
          pause();
          break;
        } else if (input.clicked) input.requestLock();
        if (input.pressed.has('KeyP') || input.pressed.has('Escape')) {
          pause();
          break;
        }
        if (zoo) break;
        game.update(dt, bot ? botControls(game, dt) : humanControls(dt));
        audio.intensity = game.level - 1 + (game.overdrive > 0 ? 1 : 0);
        if (game.dead) {
          mode = 'dead';
          audio.playing = false;
          if (game.score > best) {
            best = game.score;
            newBest = true;
            store.set('best', best);
          }
        }
        break;
      }

      case 'paused':
        if (go || input.pressed.has('KeyP')) {
          mode = 'playing';
          hadLock = false;
          audio.init();
          audio.resume();
          input.requestLock();
        }
        break;

      case 'dead':
        game.update(dt, IDLE);
        if (game.deadT > 1.1 && (go || input.pressed.has('KeyR') || (bot && game.deadT > 4))) start();
        break;
    }

    // ---- Zeichnen
    r.begin();
    let cam: Camera;
    if (mode === 'title') {
      // Kamerafahrt um den Altar
      const a = clock * 0.12;
      cam = { x: 14 + Math.cos(a) * 4.2, y: EYE + 0.1, z: 14 + Math.sin(a) * 4.2, yaw: a + Math.PI + 0.35, roll: 0 };
    } else {
      cam = game.camera();
    }
    game.draw(r, cam, clock);
    const ui: Ui = { mode, clock, best, newBest, muted: audio.muted, crt, sens, touch: input.touch };
    drawHud(r, game, ui);

    const rage = mode === 'title' ? 0 : clamp((game.heat - 0.4) / 0.6, 0, 1);
    rageSmooth += (rage - rageSmooth) * Math.min(1, dt * 4);
    const sh = mode === 'playing' || mode === 'dead' ? game.shake : 0;
    r.render(cam, game.arena.def.theme, clock, {
      hurt: mode === 'title' ? 0 : game.hurtFlash,
      rage: rageSmooth * (game.overdrive > 0 ? 0.8 + 0.2 * Math.sin(clock * 12) : 0.75),
      dead: mode === 'dead' ? Math.min(1, game.deadT * 1.5) : 0,
      flash: mode === 'title' ? 0 : game.screenFlash,
      shakeX: (Math.random() - 0.5) * sh * 2.6,
      shakeY: (Math.random() - 0.5) * sh * 2.6,
      crt,
    });

    input.endFrame();
  };
  requestAnimationFrame(frame);
}

boot();
