// Zeichnet ein Bild: Kamera, Welt, Helm-Visier, HUD, Touch-Ebene und die Nachbearbeitung.
import { buildVisor } from '../art/visor';
import { clamp } from '../core/util';
import { type Camera, FOV_DEFAULT, type RGB } from '../gfx/renderer';
import { EYE } from '../game/common';
import { drawHud } from '../hud';
import { introFlash } from '../hud/logo';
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
    const live = app.mode === 'playing' || app.mode === 'dead' || app.mode === 'brut';
    // was der Spieler spürt (Treffer, Rückstoß, Explosionen), rüttelt an der Kamera – im Titel und in den Menüs nicht.
    // Der Helm bekommt die ruhige: er misst an ihr, wie sich der Kopf bewegt
    const { feel, gore, fumes } = app.game;
    feel.amount = settings.sliders.shake;
    if (live) feel.update(dt);
    gore.amount = settings.sliders.gore;
    if (live) gore.update(dt);
    if (live) fumes.update(dt);
    const still = this.camera();
    const cam = app.inTitle ? still : feel.view(still);
    // im Titel steht die Arena in ihrem eigenen Licht, im Spiel färbt der Blutmond mit
    const inTitle = app.inTitle;
    const theme = inTitle || app.show ? app.game.arena.def.theme : app.game.theme();
    if (app.game.stations) app.sky(app.game.stations.himmel);
    r.contrast = settings.contrast;
    app.game.draw(r, cam, app.clock, theme);
    // Helm-Visier: im Titel (Kamerafahrt um den Altar) trägt niemand einen Helm. Rahmen und Glas werden
    // für das Bildformat gebaut, sobald man ihn zum ersten Mal braucht – und neu, wenn es sich ändert.
    const worn = settings.visor && !inTitle && !app.show;
    if (worn && helm.width !== r.W) {
      const art = buildVisor(r.W, r.H);
      r.setVisor(art);
      helm.fit(art);
    }
    // Detail, Sichtfeld und Bewegungsunschärfe aus den Einstellungen – für die Welt, das Visier und die Unschärfe
    r.setScale(settings.detail ? 2 : 1);
    // (im Schub reißt das Sichtfeld kurz auf)
    const rush = app.mode === 'playing' ? app.game.dash.rush : 0;
    // (im Raum der Brut steht der Ausschnitt fest: Links der Tafel soll jeder ganz ins Bild passen)
    r.fovY = ((app.show ? FOV_DEFAULT : settings.sliders.fov) * (1 + RUSH_FOV * rush * (2 - rush)) * (inTitle ? 1 : feel.zoom * app.game.zoom) * Math.PI) / 180;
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
      altName: app.game.rules.arsenal ? (app.game.rules.arsenal.zweit?.name ?? '') : 'NOVA',
      altReady: app.game.rules.arsenal?.zweitBereit ?? app.game.discharge.ready,
      arsenal: app.game.rules.arsenal !== null,
      canLoad: app.game.rules.arsenal?.canLoad ?? false,
      sorten: (app.game.rules.arsenal?.sorten().length ?? 0) > 1,
    });

    const rage = inTitle ? 0 : clamp((app.game.heat - 0.4) / 0.6, 0, 1);
    this.rageSmooth += (rage - this.rageSmooth) * Math.min(1, dt * 4);
    this.perf.gpuBegin();
    const nass = app.game.turm?.sprinkler.nass(cam.x, cam.z) ?? null;
    r.render(cam, theme, app.clock, {
      hurt: inTitle ? 0 : feel.hurt,
      hurtSide: feel.side,
      low: inTitle ? 0 : feel.low,
      pulse: feel.pulse,
      // im Schub reißen die Farbsäume kurz auf, wie im Rausch
      rage: this.rageSmooth * (app.game.overdrive > 0 ? 0.8 + 0.2 * Math.sin(app.clock * 12) : 0.75) + (app.mode === 'playing' ? 0.9 * app.game.dash.rush : 0),
      dead: app.mode === 'dead' && !app.game.match ? Math.min(1, app.game.deadT * 1.5) : live ? 0.85 * app.game.leere.deep : 0,
      flash: inTitle ? introFlash(app.intro) : app.game.screenFlash,
      ...settings.fx,
      // ohne Helm verwischt ein eigener Durchgang die Welt (mit Helm tut es der Visier-Shader)
      blur: !helmOn && live && settings.sliders.blur > 0 ? helm.blur(r.H) : null,
      mirror: app.game.arena.mirrorAt(cam.x, cam.z) ?? (nass ? { y: 0, k: 0.02, sky: false } : null),
      nass,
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
      const al = app.game.arena.def.altar;
      return { x: al.x + Math.cos(a) * 4.2, y: app.game.arena.baseAt(al.x, al.z) + EYE + 0.1, z: al.z + Math.sin(a) * 4.2, yaw: a + Math.PI + 0.35, roll: 0 };
    }
    if (app.show) return app.show.camera(app.r.W / app.r.H, Math.tan((FOV_DEFAULT * Math.PI) / 360));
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
