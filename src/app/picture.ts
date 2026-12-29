// Zeichnet ein Bild: Kamera, Welt, Helm-Visier, HUD, Touch-Ebene und die Nachbearbeitung.
import { buildVisor } from '../art/visor';
import { clamp } from '../core/util';
import type { Camera, RGB } from '../gfx/renderer';
import { EYE } from '../game/common';
import { drawHud } from '../hud';
import { params } from '../params';
import type { Perf } from '../perf';
import type { TouchLayer } from '../touchpad';
import type { App } from './app';
import { uiState } from './ui';

/** So viel weiter (Anteil) wird das Sichtfeld im Schub */
const RUSH_FOV = 0.12;

export class Picture {
  private readonly helmLight: [number, number, number] = [1, 1, 1];
  private rageSmooth = 0;
  private readonly noHud = params.has('nohud');

  constructor(
    private readonly app: App,
    private readonly touchPad: TouchLayer,
    private readonly perf: Perf,
  ) {}

  draw(dt: number): void {
    const { app } = this;
    const { audio, helm, r, settings } = app;
    r.begin();
    const live = app.mode === 'playing' || app.mode === 'dead';
    // was der Spieler spürt (Treffer, Rückstoß, Explosionen), rüttelt an der Kamera – im Titel und in den Menüs nicht.
    // Der Helm bekommt die ruhige: er misst an ihr, wie sich der Kopf bewegt
    const { feel, gore, rules } = app.game;
    feel.amount = settings.sliders.shake;
    if (live) feel.update(dt);
    gore.amount = settings.sliders.gore;
    if (live) gore.update(dt);
    const still = this.camera();
    const cam = app.inTitle ? still : feel.view(still);
    // im Titel steht die Arena in ihrem eigenen Licht, im Spiel färbt der Blutmond mit
    const inTitle = app.inTitle;
    const theme = inTitle ? app.game.arena.def.theme : app.game.theme();
    r.contrast = settings.contrast;
    app.game.draw(r, cam, app.clock, theme);
    // Helm-Visier: im Titel (Kamerafahrt um den Altar) trägt niemand einen Helm. Rahmen und Glas werden
    // für das Bildformat gebaut, sobald man ihn zum ersten Mal braucht – und neu, wenn es sich ändert.
    const worn = settings.visor && !inTitle;
    if (worn && helm.width !== r.W) {
      const art = buildVisor(r.W, r.H);
      r.setVisor(art);
      helm.fit(art);
    }
    // Detail, Sichtfeld und Bewegungsunschärfe aus den Einstellungen – für die Welt, das Visier und die Unschärfe
    r.setScale(settings.detail ? 2 : 1);
    // (im Schub reißt das Sichtfeld kurz auf)
    const rush = app.mode === 'playing' ? app.game.dash.rush : 0;
    r.fovY = (settings.sliders.fov * (1 + RUSH_FOV * rush * (2 - rush)) * (inTitle ? 1 : feel.zoom) * Math.PI) / 180;
    helm.tanY = Math.tan(r.fovY / 2);
    helm.blurAmt = settings.sliders.blur;
    helm.joltAmt = settings.sliders.shake;
    helm.rushBlur = live ? feel.blur : 0;
    const seated = helm.update(dt, app.game, still, worn, live);
    if (seated) audio.helm(seated > 0);
    if (helm.dirty) {
      r.setGlass(helm.glass);
      helm.dirty = false;
    }
    const helmOn = (worn || helm.seat > 0) && helm.width === r.W;
    // &nohud: nur die Welt, für Bilder
    if (!this.noHud) drawHud(r, app.game, uiState(app, helmOn));
    this.touchPad.update({
      playing: app.mode === 'playing' && !app.bot && !app.zoo && !this.noHud,
      dashReady: app.game.dash.ready,
      dashK: 1 - app.game.dash.cool / app.game.dash.wait,
      dashN: app.game.dash.charges,
      dashMax: app.game.dash.max,
      altReady: app.game.rules.altReady,
      ...(app.game.rules.rage ? null : { altName: 'LADEN' }),
    });

    const rage = inTitle ? 0 : clamp((app.game.heat - 0.4) / 0.6, 0, 1);
    this.rageSmooth += (rage - this.rageSmooth) * Math.min(1, dt * 4);
    // (wo man nichts spürt, ruckelt wenigstens das Bild)
    const sh = live && !rules.feel ? app.game.shake * settings.sliders.shake : 0;
    this.perf.gpuBegin();
    r.render(cam, theme, app.clock, {
      hurt: inTitle ? 0 : rules.feel ? feel.hurt : app.game.hurtFlash,
      hurtSide: feel.side,
      low: inTitle ? 0 : feel.low,
      pulse: feel.pulse,
      // im Schub reißen die Farbsäume kurz auf, wie im Rausch
      rage: this.rageSmooth * (app.game.overdrive > 0 ? 0.8 + 0.2 * Math.sin(app.clock * 12) : 0.75) + (app.mode === 'playing' ? 0.9 * app.game.dash.rush : 0),
      dead: app.mode === 'dead' ? Math.min(1, app.game.deadT * 1.5) : 0,
      flash: inTitle ? 0 : app.game.screenFlash,
      shakeX: (Math.random() - 0.5) * sh * 2.6,
      shakeY: (Math.random() - 0.5) * sh * 2.6,
      ...settings.fx,
      // ohne Helm verwischt ein eigener Durchgang die Welt (mit Helm tut es der Visier-Shader)
      blur: !helmOn && live && settings.sliders.blur > 0 ? helm.blur(r.H) : null,
      flood: inTitle ? 0 : app.game.flood.level,
      outage: app.game.rules.outage,
      mirror: app.game.arena.mirrorAt(cam.x, cam.z),
      bake: 1 - 0.85 * app.game.dark,
      visor: helmOn ? helm.params(app.mode !== 'playing', this.helmTint(cam), clamp(app.game.gun.muzzle * 0.5 + app.game.screenFlash, 0, 1)) : null,
    });
    this.perf.gpuEnd();
  }

  /** Blick des Spielers – im Titel eine Kamerafahrt um den Altar */
  private camera(): Camera {
    const { app } = this;
    if (app.inTitle) {
      const a = app.clock * 0.12;
      const al = app.game.rules.view;
      if (al.deg !== undefined) {
        // (eine Kamera auf dem Stativ: sie schwenkt und rollt dabei ein Stück zur Seite)
        const yaw = (al.deg * Math.PI) / 180,
          sway = Math.sin(app.clock * 0.17);
        return { x: al.x - Math.sin(yaw) * sway * 0.5, y: app.game.arena.baseAt(al.x, al.z) + EYE + (al.up ?? 0), z: al.z + Math.cos(yaw) * sway * 0.5, yaw: yaw + sway * 0.3, roll: 0 };
      }
      return { x: al.x + Math.cos(a) * 4.2, y: app.game.arena.baseAt(al.x, al.z) + EYE + 0.1, z: al.z + Math.sin(a) * 4.2, yaw: a + Math.PI + 0.35, roll: 0 };
    }
    return app.game.camera();
  }

  /** auf Rahmen und Glas fällt das Licht, in dem man steht */
  private helmTint(cam: Camera): RGB {
    const { r } = this.app;
    r.lights.sample(cam.x, cam.y, cam.z, this.helmLight, 0.3);
    for (let i = 0; i < 3; i++) this.helmLight[i] = Math.min(1.25, this.helmLight[i]);
    return this.helmLight;
  }
}
