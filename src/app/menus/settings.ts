// Einstellungsmenü: Seite, Steuerungsart und markierte Zeile, das Öffnen und Schließen und was Tasten, Klicks und
// Berührungen darin bewirken. Die Werte selbst liegen in ../settings.ts, gezeichnet wird es in hud.ts.
import { DEV_MOUSE, DEV_PAD, DEV_TOUCH, PAGES, PAGE_CONTROLS, SLIDERS, settingRows, settingsHit, type SetRow, type SliderId } from '../../hud';
import type { App } from '../app';

export class SettingsMenu {
  /** markierte Zeile */
  sel = 0;
  /** Zustand, aus dem das Menü geöffnet wurde */
  from: 'title' | 'paused' = 'title';
  /** Steuerungsart, deren Regler das Einstellungsmenü zeigt – beim Öffnen die, mit der man gerade spielt */
  dev = DEV_MOUSE;
  /** Seite des Einstellungsmenüs (Steuerung, Bild, Shader) – bleibt beim nächsten Öffnen dieselbe */
  page = PAGE_CONTROLS;

  constructor(private readonly app: App) {}

  /** Öffnet das Einstellungsmenü aus dem Titel oder der Pause (aus dem Spiel heraus wird erst pausiert). */
  open(): void {
    const { app } = this;
    const { audio, input } = app;
    if (app.mode === 'playing') app.pause();
    if (app.mode !== 'title' && app.mode !== 'paused') return;
    this.from = app.mode;
    app.mode = 'settings';
    this.sel = 0;
    this.dev = input.touch ? DEV_TOUCH : input.pad ? DEV_PAD : DEV_MOUSE;
    audio.click();
    if (document.pointerLockElement) document.exitPointerLock();
  }

  /** Schließt es und kehrt dorthin zurück, wo es geöffnet wurde. */
  close(): void {
    this.app.mode = this.from;
    this.app.audio.click();
  }

  /** Ändert die Einstellung in Zeile row: dir = -1/1 (bei Auto-Feuer und Helm-Visier schaltet jede Richtung um). */
  change(row: SetRow, dir: number): void {
    if (row === 'page') {
      this.page = (this.page + dir + PAGES.length) % PAGES.length;
      this.app.audio.click();
    } else if (row === 'dev') {
      this.dev = (this.dev + dir + 3) % 3;
      this.app.audio.click();
    } else this.app.settings.change(row, dir);
  }

  /** Ein Bild lang: Eingaben lesen und anwenden. */
  update(): void {
    const { app } = this;
    const { audio, input, r } = app;
    // die Zeilen hängen von der Seite und der gewählten Steuerungsart ab; die erste ist die Reiterleiste
    const rows = settingRows(this.page, this.dev);
    const last = rows.length - 1;
    this.sel = Math.min(this.sel, last);
    // markieren: W/S bzw. Pfeiltasten (Steuerkreuz) oder der freie Mauszeiger
    let step = 0;
    if (input.pressed.has('ArrowUp') || input.pressed.has('KeyW')) step = -1;
    if (input.pressed.has('ArrowDown') || input.pressed.has('KeyS')) step = 1;
    if (step) {
      this.sel = (this.sel + step + rows.length) % rows.length;
      audio.click();
    }
    if (input.ptrMoved && input.ptrX >= 0) {
      const h = settingsHit(r.W, r.H, input.ptrX, input.ptrY, rows);
      if (h.row >= 0) this.sel = h.row;
    }
    // ändern: A/D bzw. links/rechts; Bestätigen schaltet um bzw. führt zurück (bei Reglern nichts)
    let dir = 0;
    if (input.pressed.has('ArrowLeft') || input.pressed.has('KeyA')) dir = -1;
    if (input.pressed.has('ArrowRight') || input.pressed.has('KeyD')) dir = 1;
    if (dir && this.sel < last) this.change(rows[this.sel], dir);
    const back = input.pressed.has('Escape') || input.pressed.has('KeyO') || input.pressed.has('KeyP') || input.altPressed;
    const confirm = (row: SetRow): void => {
      if (row === 'back') this.close();
      else if (!(row in SLIDERS)) this.change(row, 1);
    };
    if (input.clicked && input.clickFree) {
      const h = settingsHit(r.W, r.H, input.clickX, input.clickY, rows);
      if (h.row >= 0) {
        this.sel = h.row;
        const row = rows[h.row];
        if (row === 'page') {
          if (h.tab >= 0 && h.tab !== this.page) {
            this.page = h.tab;
            audio.click();
          }
        } else if (h.bar >= 0 && row in SLIDERS) {
          const S = SLIDERS[row as SliderId];
          app.settings.setSlider(row as SliderId, S.min + h.bar * (S.max - S.min));
          audio.click();
        } else if (h.dir) this.change(row, h.dir);
        else confirm(row);
      }
    } else if (back) this.close();
    else if (input.pressed.has('Enter') || input.pressed.has('Space')) confirm(rows[this.sel]);
  }
}
