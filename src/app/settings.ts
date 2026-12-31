// Einstellungen: Schieberegler und Schalter. Jede Änderung landet gleich im Speicher; was Stick und Finger brauchen
// (Totzone, Daumenweg), geht dazu an die Eingabe. Das Menü dazu zeichnet hud/einstellungen.ts.
import type { Audio } from '../audio';
import { clamp } from '../core/util';
import { CONTRASTS, SLIDERS, type FlagId, type SetRow, type SliderId } from '../hud/einstellungen';
import type { Input } from '../input';
import { params } from '../params';
import { store } from './store';
import { toggleFullscreen } from './vollbild';

export class Settings {
  /** Werte der Schieberegler */
  readonly sliders: Record<SliderId, number>;
  autoFire: boolean;
  /** Auflösung der Welt: true = HIGH (480p), false = LOW (240p) */
  detail: boolean;
  /** Shader: Wölbung der Bildröhre, Bildzeilen (Interlaced), Leuchten, Farbsäume, Körnung, Vignette */
  readonly fx: { curve: boolean; lines: boolean; bloom: boolean; fringe: boolean; grain: boolean; vignette: boolean };
  /** Bildzeit-Anzeige */
  showFps: boolean;
  /** Helm-Visier */
  visor: boolean;
  /** Gegnerkontrast: Saum und Mindestlicht auf den Monstern – 0 aus, 1 normal, 2 stark (siehe game/draw/kontrast.ts) */
  contrast: number;
  /** Die klassischen Waffen mit Magazin und Munition statt des Relikts (game/weapons/arsenal.ts); gilt ab der nächsten Partie */
  klassisch: boolean;

  constructor(
    private readonly input: Input,
    private readonly audio: Audio,
  ) {
    // Schieberegler je Steuerungsart. Früher galt die Maus-Empfindlichkeit auch für Stick und Touch –
    // wer sie verstellt hatte, behält sie dort als Ausgangswert.
    const oldSens = store.get('sens', 1);
    this.sliders = {
      sens: oldSens,
      padLook: store.get('padLook', oldSens),
      padDead: store.get('padDead', SLIDERS.padDead.def),
      touchMove: store.get('touchMove', SLIDERS.touchMove.def),
      touchLook: store.get('touchLook', oldSens),
      fov: store.get('fov', SLIDERS.fov.def),
      blur: store.get('blur', SLIDERS.blur.def),
      shake: store.get('wackeln', SLIDERS.shake.def),
      gore: store.get('blut', SLIDERS.gore.def),
    };
    for (const id of Object.keys(this.sliders) as SliderId[]) this.sliders[id] = clamp(this.sliders[id], SLIDERS[id].min, SLIDERS[id].max);
    input.deadZone = this.sliders.padDead;
    input.stickRadius = 48 / this.sliders.touchMove;
    audio.muted = store.get('ton', 1) === 0;
    this.autoFire = store.get('auto', 0) !== 0;
    // Detail: HIGH = Welt in 480p (Standard), LOW = 240p. Gemerkt unter 'res' als Vielfaches von 240 Zeilen –
    // wer früher noch feiner gestellt hatte (3, 4), bekommt HIGH: mehr sieht man nicht
    this.detail = store.get('res', 2) >= 2;
    // Shader: alle an, nur die Wölbung der Röhre nicht. (Früher schaltete 'crt' Wölbung und Bildzeilen
    // gemeinsam – der alte Wert zählt nicht mehr, für beide gilt die neue Grundeinstellung)
    this.fx = {
      curve: store.get('curve', 0) !== 0,
      lines: store.get('lines', 1) !== 0,
      bloom: store.get('bloom', 1) !== 0,
      fringe: store.get('fringe', 1) !== 0,
      grain: store.get('grain', 1) !== 0,
      vignette: store.get('vignette', 1) !== 0,
    };
    // Bildzeit-Anzeige links am Rand (Einstellung; ?fps bzw. ?fps=0 erzwingt sie)
    this.showFps = params.has('fps') ? params.get('fps') !== '0' : store.get('fps', 0) !== 0;
    // Helm-Visier (Einstellung; ?visier bzw. ?visier=0 erzwingt es für Bilder)
    this.visor = params.has('visier') ? params.get('visier') !== '0' : store.get('visier', 0) !== 0;
    this.contrast = clamp(Math.round(store.get('kontrast', 1)), 0, CONTRASTS.length - 1);
    // (?waffen=klassisch und ?waffen=relikt wählen für diesen Besuch, und ?arsenal=… geht ohne Arsenal nicht)
    const waffen = params.get('waffen');
    this.klassisch = params.has('arsenal') || (waffen === 'klassisch' ? true : waffen === 'relikt' ? false : store.get('waffen', 0) !== 0);
  }

  /** Stand aller Schalter des Einstellungsmenüs */
  flags(): Record<FlagId, boolean> {
    return { sound: !this.audio.muted, full: !!document.fullscreenElement, auto: this.autoFire, detail: this.detail, waffen: this.klassisch, visor: this.visor, fps: this.showFps, ...this.fx };
  }

  /** Setzt einen Schieberegler (gerundet auf seine Schrittweite, in seinen Grenzen), merkt ihn und gibt ihn an die Eingabe weiter. */
  setSlider(id: SliderId, v: number): void {
    const S = SLIDERS[id];
    this.sliders[id] = Number(clamp(Math.round((v - S.min) / S.step) * S.step + S.min, S.min, S.max).toFixed(2));
    store.set(id === 'shake' ? 'wackeln' : id === 'gore' ? 'blut' : id, this.sliders[id]);
    this.input.deadZone = this.sliders.padDead;
    this.input.stickRadius = 48 / this.sliders.touchMove;
  }

  /** Ändert die Einstellung in Zeile row: dir = -1/1 (bei Auto-Feuer und Helm-Visier schaltet jede Richtung um). */
  change(row: SetRow, dir: number): void {
    if (row in SLIDERS) {
      const id = row as SliderId;
      const was = this.sliders[id];
      this.setSlider(id, this.sliders[id] + dir * SLIDERS[id].step);
      if (this.sliders[id] !== was) this.audio.click();
    } else if (row === 'sound') {
      store.set('ton', this.audio.toggleMute() ? 0 : 1);
      this.audio.click();
    } else if (row === 'full') {
      this.audio.click();
      toggleFullscreen({ later: true, turn: this.input.touch });
    } else if (row === 'auto') {
      this.autoFire = !this.autoFire;
      store.set('auto', this.autoFire ? 1 : 0);
      this.audio.click();
    } else if (row === 'waffen') {
      this.klassisch = !this.klassisch;
      store.set('waffen', this.klassisch ? 1 : 0);
      this.audio.click();
    } else if (row === 'visor') {
      this.visor = !this.visor;
      store.set('visier', this.visor ? 1 : 0);
      this.audio.click();
    } else if (row === 'detail') {
      this.detail = !this.detail;
      store.set('res', this.detail ? 2 : 1);
      this.audio.click();
    } else if (row === 'contrast') {
      this.contrast = (this.contrast + dir + CONTRASTS.length) % CONTRASTS.length;
      store.set('kontrast', this.contrast);
      this.audio.click();
    } else if (row === 'fps') {
      this.showFps = !this.showFps;
      store.set('fps', this.showFps ? 1 : 0);
      this.audio.click();
    } else if (row in this.fx) {
      const id = row as keyof typeof this.fx;
      this.fx[id] = !this.fx[id];
      store.set(id, this.fx[id] ? 1 : 0);
      this.audio.click();
    }
  }
}
