// Eingabe: Tastatur + Maus (Pointer Lock), Berührungen (Anzeige und Knöpfe dazu: touchpad.ts) und Gamepad.
import { clamp } from './core/util';

export class Input {
  keys = new Set<string>();
  /** aufgelaufene Mausbewegung in Pixeln seit dem letzten Frame */
  lookDX = 0;
  /** aufgelaufene Wischstrecke auf der rechten Touch-Seite in Pixeln seit dem letzten Frame */
  touchDX = 0;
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
  /** Stelle des freien Mauszeigers in Anteilen der Spielfläche (-1 = keiner, z. B. bei eingefangener Maus) */
  ptrX = -1;
  ptrY = -1;
  /** der freie Zeiger hat sich seit dem letzten Frame bewegt */
  ptrMoved = false;
  /**
   * Liefert true, wenn ein Klick an dieser Stelle die Maus nicht einfangen soll – für
   * Schaltflächen im Menü, die man danach noch einmal treffen können muss.
   */
  keepCursor: ((x: number, y: number) => boolean) | null = null;
  /** Rechtsklick bzw. Tap auf den Entladungs-Knopf der Touch-Steuerung seit dem letzten Frame */
  altPressed = false;
  /** mittlere Maustaste bzw. Tap auf den Sprung-Knopf seit dem letzten Frame (Shift läuft über `pressed`) */
  dashPressed = false;
  /** Mausrad, Stick-Klick bzw. Tap auf das Waffenbild seit dem letzten Frame: Waffenwechsel */
  swapPressed = false;
  /** Fläche um Bild und Vorrat der Sonderwaffe (unten, links der Mitte) – zählt nur, solange es dort etwas zu wechseln gibt (`swapZone`) */
  static readonly SWAP_ZONE = [0.26, 0.8, 0.47, 1] as const;
  swapZone = false;

  /** wird bei jeder echten Nutzergeste aufgerufen (z. B. um Audio freizuschalten) */
  onGesture: (() => void) | null = null;

  /**
   * true auf Mobilgeräten (von Anfang an) und sobald jemand den Bildschirm berührt; dann blendet
   * die Touch-Steuerung (src/touchpad.ts) ihre beiden Flächen ein und das HUD nennt Knöpfe statt Tasten.
   */
  touch = Input.isMobile();
  /** so weit (in CSS-Pixeln) muss der Daumen links wandern, bis der virtuelle Stick am Anschlag ist */
  stickRadius = 48;
  /** Totzone beider Gamepad-Sticks (Anteil des Ausschlags) */
  deadZone = 0.18;
  stickX = 0;
  stickY = 0;
  touchFire = false;
  /** true, solange zuletzt ein Gamepad benutzt wurde – dann nennt das HUD dessen Knöpfe */
  pad = false;
  /** linker Stick des Gamepads (-1..1), rechter Stick waagerecht, Feuer (RT oder X) */
  padX = 0;
  padY = 0;
  padLook = 0;
  padFire = false;
  private padPrev: boolean[] = [];
  private moveId = -1;
  private lookId = -1;
  /** Stick: wo der Daumen aufgesetzt hat und wo er gerade ist (Fensterpixel) – für die Anzeige */
  moveOX = 0;
  moveOY = 0;
  moveX = 0;
  moveY = 0;
  /** Zielfläche: wo der Finger aufgesetzt hat und wo er gerade ist */
  lookOX = 0;
  lookOY = 0;
  lookX = 0;
  lookY = 0;

  get moving(): boolean {
    return this.moveId >= 0;
  }
  get looking(): boolean {
    return this.lookId >= 0;
  }

  /**
   * Läuft das Spiel auf einem Handy oder Tablet? Grober Zeiger (Finger) plus Touchscreen, oder ein
   * mobiler User-Agent mit Touchscreen. `?touch` und `?touch=0` überstimmen die Erkennung; danach
   * zählt wie immer, was zuletzt benutzt wurde.
   */
  static isMobile(): boolean {
    const q = new URLSearchParams(location.search).get('touch');
    if (q !== null) return q !== '0';
    const touchScreen = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
    const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    const ua = /Android|iPhone|iPad|iPod|Mobile|Silk|Kindle/i.test(navigator.userAgent);
    return touchScreen && (coarse || ua);
  }

  private wheelHeld = false;
  private wheelTimer = 0;

  constructor(private canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
      this.pad = false;
      // wer eine Tastatur benutzt, braucht keine Knöpfe auf dem Bildschirm (bis zur nächsten Berührung)
      this.touch = false;
      this.onGesture?.();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseFire = false;
    });

    canvas.addEventListener('mousedown', (e) => {
      this.pad = false;
      this.touch = false;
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
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (!this.wheelHeld) this.swapPressed = true;
        // ein Dreh am Rad ist ein Wechsel, egal wie viele Rasten er hat
        this.wheelHeld = true;
        window.clearTimeout(this.wheelTimer);
        this.wheelTimer = window.setTimeout(() => (this.wheelHeld = false), 160);
      },
      { passive: false },
    );
    window.addEventListener('mousemove', (e) => {
      // auch ohne Pointer Lock nutzbar (z. B. in eingebetteten Vorschauen)
      this.lookDX += clamp(e.movementX || 0, -250, 250);
      this.lookDY += clamp(e.movementY || 0, -250, 250);
      if (this.locked) {
        this.ptrX = this.ptrY = -1;
      } else {
        const b = this.canvas.getBoundingClientRect();
        this.ptrX = (e.clientX - b.left) / Math.max(1, b.width);
        this.ptrY = (e.clientY - b.top) / Math.max(1, b.height);
        this.ptrMoved = true;
      }
    });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === canvas;
      if (!this.locked) this.mouseFire = false;
      else this.ptrX = this.ptrY = -1;
    });

    // Touch: linke Bildschirmhälfte = Stick, rechte = Zielen + Dauerfeuer, Tipp auf die Munitionsanzeige
    // = Waffenwechsel. Die Knöpfe (Entladung, Sprung, Pause) sind eigene Elemente der Touch-Steuerung und melden
    // sich über press().
    canvas.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        this.touch = true;
        this.clicked = true;
        this.onGesture?.();
        const [sx0, sy0, sx1, sy1] = Input.SWAP_ZONE;
        if (e.changedTouches.length > 0) {
          this.clickFree = true;
          this.setClick(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
        }
        for (const t of Array.from(e.changedTouches)) {
          const u = t.clientX / window.innerWidth,
            v = t.clientY / window.innerHeight;
          if (this.swapZone && u >= sx0 && u <= sx1 && v >= sy0 && v <= sy1) {
            this.swapPressed = true;
          } else if (t.clientX < window.innerWidth * 0.45 && this.moveId < 0) {
            this.moveId = t.identifier;
            this.moveOX = this.moveX = t.clientX;
            this.moveOY = this.moveY = t.clientY;
          } else if (this.lookId < 0) {
            this.lookId = t.identifier;
            this.lookOX = this.lookX = t.clientX;
            this.lookOY = this.lookY = t.clientY;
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
            this.moveX = t.clientX;
            this.moveY = t.clientY;
            this.stickX = clamp((t.clientX - this.moveOX) / this.stickRadius, -1, 1);
            this.stickY = clamp((t.clientY - this.moveOY) / this.stickRadius, -1, 1);
          } else if (t.identifier === this.lookId) {
            this.touchDX += t.clientX - this.lookX;
            this.lookX = t.clientX;
            this.lookY = t.clientY;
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

  /** Ein Knopf der Touch-Steuerung wurde angetippt. */
  press(what: 'alt' | 'dash' | 'pause'): void {
    this.touch = true;
    this.onGesture?.();
    if (what === 'alt') this.altPressed = true;
    else if (what === 'dash') this.dashPressed = true;
    else this.pressed.add('KeyP');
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

  private findPad(): Gamepad | null {
    if (typeof navigator.getGamepads !== 'function') return null;
    for (const p of navigator.getGamepads()) if (p && p.connected && p.buttons.length >= 10) return p;
    return null;
  }

  /**
   * Am Frame-Anfang aufrufen: liest das erste Gamepad aus (Standardbelegung). Die Sticks liegen
   * danach in padX/padY/padLook; Knöpfe lösen dieselben Signale aus wie Tasten, damit Spiel und
   * Menüs nichts davon wissen müssen: A = Sprung bzw. Bestätigen, B/RB/LT = Entladung, LB =
   * Sprung, Stick-Klick = Waffenwechsel, Start = Pause, Y/Select = Einstellungen, Steuerkreuz und Stick-Ausschläge = Pfeiltasten.
   */
  pollPad(): void {
    const gp = this.findPad();
    if (!gp) {
      this.padX = this.padY = this.padLook = 0;
      this.padFire = false;
      return;
    }
    const dz = this.deadZone;
    const dead = (v: number): number => (Math.abs(v) < dz ? 0 : (v - Math.sign(v) * dz) / (1 - dz));
    this.padX = dead(gp.axes[0] ?? 0);
    this.padY = dead(gp.axes[1] ?? 0);
    // um die Mitte feinfühlig, am Anschlag schnell
    const lx = dead(gp.axes[2] ?? 0);
    this.padLook = lx * Math.abs(lx);
    const b = (i: number): boolean => {
      const x = gp.buttons[i];
      return !!x && (x.pressed || x.value > 0.35);
    };
    this.padFire = b(7) || b(2);
    const now = [b(0), b(1), b(4), b(5), b(6), b(9), b(12) || this.padY < -0.6, b(13) || this.padY > 0.6, b(14) || this.padX < -0.6, b(15) || this.padX > 0.6, b(3) || b(8), b(10) || b(11)];
    const hit = (i: number): boolean => now[i] && !this.padPrev[i];
    if (hit(0)) {
      this.dashPressed = true;
      this.pressed.add('Enter');
    }
    if (hit(1) || hit(3) || hit(4)) this.altPressed = true;
    if (hit(2)) this.dashPressed = true;
    if (hit(11)) this.swapPressed = true;
    if (hit(5)) this.pressed.add('KeyP');
    if (hit(10)) this.pressed.add('KeyO');
    ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].forEach((code, i) => {
      if (hit(6 + i)) this.pressed.add(code);
    });
    if (now.some(Boolean) || this.padFire || this.padLook !== 0) {
      if (!this.pad) this.onGesture?.();
      this.pad = true;
    }
    this.padPrev = now;
  }

  /** Lässt das Gamepad kurz rumpeln, wenn es das kann. */
  rumble(strong: number, weak: number, ms: number): void {
    if (!this.pad) return;
    const act = (this.findPad() as { vibrationActuator?: { playEffect?: (type: string, params: object) => Promise<unknown> } } | null)?.vibrationActuator;
    try {
      void act?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak })?.catch(() => undefined);
    } catch {
      /* kein Rumble – dann eben ohne */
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
    this.touchDX = 0;
    this.pressed.clear();
    this.clicked = false;
    this.ptrMoved = false;
    this.altPressed = false;
    this.dashPressed = false;
    this.swapPressed = false;
  }
}
