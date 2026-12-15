// Eingabe: Tastatur + Maus (Pointer Lock) und einfache Touch-Steuerung.
import { clamp } from './core/util';

export class Input {
  keys = new Set<string>();
  /** aufgelaufene Maus-/Touch-Drehung in Pixeln seit dem letzten Frame */
  lookDX = 0;
  /** aufgelaufene Mausbewegung nach unten – nur für Menüs, gezielt wird allein waagerecht */
  lookDY = 0;
  mouseFire = false;
  locked = false;
  /** einmalige Tastendrücke seit dem letzten Frame */
  pressed = new Set<string>();
  /** Klick/Tap seit dem letzten Frame */
  clicked = false;
  /** Stelle des letzten Klicks/Taps in Anteilen der Spielfläche (0..1) */
  clickX = 0;
  clickY = 0;
  /** true, wenn dieser Klick eine echte Stelle auf dem Bild hat (bei eingefangener Maus gibt es keinen Zeiger) */
  clickFree = false;
  /**
   * Liefert true, wenn ein Klick an dieser Stelle die Maus nicht einfangen soll – für
   * Schaltflächen im Menü, die man danach noch einmal treffen können muss.
   */
  keepCursor: ((x: number, y: number) => boolean) | null = null;
  /** Rechtsklick bzw. Tap auf den Entladungs-Knopf seit dem letzten Frame */
  altPressed = false;
  /** Fläche des Entladungs-Knopfs auf Touch-Geräten, in Anteilen des Fensters: x0, y0, x1, y1 */
  static readonly ALT_ZONE = [0.82, 0.26, 1, 0.6] as const;
  /** mittlere Maustaste bzw. Tap auf den Sprung-Knopf seit dem letzten Frame (Shift läuft über `pressed`) */
  dashPressed = false;
  /** Fläche des Sprung-Knopfs, direkt unter dem der Entladung */
  static readonly DASH_ZONE = [0.82, 0.6, 1, 0.82] as const;

  /** wird bei jeder echten Nutzergeste aufgerufen (z. B. um Audio freizuschalten) */
  onGesture: (() => void) | null = null;

  touch = false;
  stickX = 0;
  stickY = 0;
  touchFire = false;
  private moveId = -1;
  private lookId = -1;
  private moveOX = 0;
  private moveOY = 0;
  private lookX = 0;

  constructor(private canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
      this.onGesture?.();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseFire = false;
    });

    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) {
        this.mouseFire = true;
        this.clicked = true;
        this.clickFree = !this.locked;
        this.setClick(e.clientX, e.clientY);
        // Pointer Lock muss direkt in der Nutzergeste angefordert werden
        if (!(this.clickFree && this.keepCursor?.(this.clickX, this.clickY))) this.requestLock();
      } else if (e.button === 2) {
        this.altPressed = true;
      } else if (e.button === 1) {
        // sonst schaltet die mittlere Taste den Bildlauf des Browsers ein
        e.preventDefault();
        this.dashPressed = true;
      }
      this.onGesture?.();
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseFire = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('mousemove', (e) => {
      // auch ohne Pointer Lock nutzbar (z. B. in eingebetteten Vorschauen)
      this.lookDX += clamp(e.movementX || 0, -250, 250);
      this.lookDY += clamp(e.movementY || 0, -250, 250);
    });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === canvas;
      if (!this.locked) this.mouseFire = false;
    });

    // Touch: linke Bildschirmhälfte = Stick, rechte = Zielen + Dauerfeuer, Knöpfe am rechten Rand = Entladung und Sprung
    canvas.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        this.touch = true;
        this.clicked = true;
        this.onGesture?.();
        const [zx0, zy0, zx1, zy1] = Input.ALT_ZONE;
        const [dx0, dy0, dx1, dy1] = Input.DASH_ZONE;
        if (e.changedTouches.length > 0) {
          this.clickFree = true;
          this.setClick(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
        }
        for (const t of Array.from(e.changedTouches)) {
          const u = t.clientX / window.innerWidth,
            v = t.clientY / window.innerHeight;
          if (u >= zx0 && u <= zx1 && v >= zy0 && v <= zy1) {
            this.altPressed = true;
          } else if (u >= dx0 && u <= dx1 && v > dy0 && v <= dy1) {
            this.dashPressed = true;
          } else if (t.clientX < window.innerWidth * 0.45 && this.moveId < 0) {
            this.moveId = t.identifier;
            this.moveOX = t.clientX;
            this.moveOY = t.clientY;
          } else if (this.lookId < 0) {
            this.lookId = t.identifier;
            this.lookX = t.clientX;
            this.touchFire = true;
          }
        }
      },
      { passive: false },
    );
    canvas.addEventListener(
      'touchmove',
      (e) => {
        e.preventDefault();
        for (const t of Array.from(e.changedTouches)) {
          if (t.identifier === this.moveId) {
            this.stickX = clamp((t.clientX - this.moveOX) / 48, -1, 1);
            this.stickY = clamp((t.clientY - this.moveOY) / 48, -1, 1);
          } else if (t.identifier === this.lookId) {
            this.lookDX += (t.clientX - this.lookX) * 2.4;
            this.lookX = t.clientX;
          }
        }
      },
      { passive: false },
    );
    const end = (e: TouchEvent): void => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === this.moveId) {
          this.moveId = -1;
          this.stickX = this.stickY = 0;
        } else if (t.identifier === this.lookId) {
          this.lookId = -1;
          this.touchFire = false;
        }
      }
    };
    canvas.addEventListener('touchend', (e) => {
      end(e);
      this.onGesture?.();
    });
    canvas.addEventListener('touchcancel', end);
  }

  private setClick(clientX: number, clientY: number): void {
    const b = this.canvas.getBoundingClientRect();
    this.clickX = (clientX - b.left) / Math.max(1, b.width);
    this.clickY = (clientY - b.top) / Math.max(1, b.height);
  }

  requestLock(): void {
    if (this.touch || this.locked) return;
    try {
      const p = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      if (p && typeof p.catch === 'function') p.catch(() => undefined);
    } catch {
      /* Pointer Lock nicht verfügbar – dann eben ohne */
    }
  }

  down(...codes: string[]): boolean {
    for (const c of codes) if (this.keys.has(c)) return true;
    return false;
  }

  /** Am Frame-Ende aufrufen. */
  endFrame(): void {
    this.lookDX = 0;
    this.lookDY = 0;
    this.pressed.clear();
    this.clicked = false;
    this.altPressed = false;
    this.dashPressed = false;
  }
}
