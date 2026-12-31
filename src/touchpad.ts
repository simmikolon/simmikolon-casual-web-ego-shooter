// Touch-Steuerung für Handys und Tablets: eine HTML-Ebene über dem Spielbild mit zwei Flächen –
// links der Stick zum Laufen, rechts die Zielfläche (zielen + Dauerfeuer) mit den Knöpfen für
// Entladung und Sprung – dazu Pause und Vollbild. Sie entsteht erst, wenn das Spiel ein Mobilgerät
// erkennt oder jemand den Bildschirm berührt (Input.touch), und verschwindet, sobald Tastatur,
// Maus oder Gamepad übernehmen.
//
// Stick und Zielfläche sind reine Anzeige (pointer-events: none): die Finger landen weiter auf dem
// Canvas, wo Input sie auswertet – so funktionieren auch die Menüs mit denselben Berührungen. Nur
// die Knöpfe fangen ihre Berührungen selbst ab.
import { toggleFullscreen } from './app/vollbild';
import type { Input } from './input';

/** Was die Ebene je Bild vom Spiel wissen muss. */
export interface PadState {
  /** im laufenden Spiel: Stick, Zielfläche und Knöpfe zeigen */
  playing: boolean;
  /** Sprung bereit bzw. wie weit er wieder aufgeladen ist (0..1) */
  dashReady: boolean;
  dashK: number;
  /** ... und mit Doppelschub: so viele Ladungen sind da, von so vielen */
  dashN: number;
  dashMax: number;
  /** Die zweite Taste: So heißt, was sie gerade tut ('' = nichts, dann fehlt der Knopf), und ob sie es könnte */
  altName: string;
  altReady: boolean;
  /** Er trägt die klassischen Waffen: Dann gibt es Knöpfe zum Laden und Wechseln */
  arsenal: boolean;
  canLoad: boolean;
  /** ... und hat für die in der Hand mehr als eine Sorte Munition: Dann auch einen dafür */
  sorten: boolean;
}

const CSS = `
#pad { position: fixed; inset: 0; pointer-events: none; z-index: 2; font: bold 11px/1 monospace;
  color: #f2ead3; letter-spacing: 1px; -webkit-user-select: none; user-select: none;
  -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }
#pad .area { position: absolute; transition: opacity .25s; }
#pad.off .area, #pad.off .btn.play { opacity: 0; visibility: hidden; }

/* linke Fläche: Stick, ruht unten links und springt dorthin, wo der Daumen aufsetzt */
#pad .stick { --r: 62px; width: calc(var(--r) * 2); height: calc(var(--r) * 2);
  margin: calc(var(--r) * -1) 0 0 calc(var(--r) * -1); border-radius: 50%;
  border: 2px solid rgba(110, 240, 255, .55); box-sizing: border-box;
  background: radial-gradient(circle, rgba(110, 240, 255, .14) 0 38%, rgba(7, 4, 15, .35) 39% 100%);
  box-shadow: 0 0 12px rgba(110, 240, 255, .35), inset 0 0 14px rgba(110, 240, 255, .2); opacity: .55; }
#pad .stick.on { opacity: .9; transition: none; }
#pad .knob { position: absolute; left: 50%; top: 50%; width: 46px; height: 46px; margin: -23px 0 0 -23px;
  border-radius: 50%; background: radial-gradient(circle at 40% 35%, #c9fbff, #3fb8d0 60%, #1b4f66);
  box-shadow: 0 0 14px rgba(110, 240, 255, .8); }
#pad .lbl { position: absolute; left: 0; right: 0; text-align: center; font-size: 10px; opacity: .7;
  text-shadow: 0 0 4px #000, 0 0 2px #000; white-space: nowrap; }
#pad .stick .lbl { top: calc(100% + 6px); }
#pad .stick.on .lbl { opacity: 0; }

/* rechte Fläche: zum Zielen waagerecht wischen, solange der Finger liegt, wird gefeuert */
#pad .aim { width: 150px; height: 74px; margin: -37px 0 0 -75px; border-radius: 37px; box-sizing: border-box;
  border: 2px solid rgba(255, 92, 140, .5); background: rgba(7, 4, 15, .3);
  box-shadow: 0 0 12px rgba(214, 59, 107, .35), inset 0 0 14px rgba(214, 59, 107, .2); opacity: .55; }
#pad .aim.on { opacity: .9; border-color: rgba(255, 120, 150, .9); background: rgba(214, 59, 107, .18); }
#pad .aim .arr { position: absolute; top: 50%; margin-top: -8px; width: 0; height: 0;
  border: 8px solid transparent; }
#pad .aim .arr.l { left: 12px; border-right: 11px solid rgba(255, 150, 175, .8); border-left: 0; }
#pad .aim .arr.r { right: 12px; border-left: 11px solid rgba(255, 150, 175, .8); border-right: 0; }
#pad .aim .cross { position: absolute; left: 50%; top: 50%; width: 22px; height: 22px; margin: -11px 0 0 -11px;
  border: 2px solid rgba(255, 233, 77, .85); border-radius: 50%; box-sizing: border-box; }
#pad .aim .cross::after { content: ''; position: absolute; left: 50%; top: 50%; width: 4px; height: 4px;
  margin: -2px 0 0 -2px; background: #ffe94d; }
#pad .aim .lbl { top: calc(100% + 6px); }
#pad .aim.on .lbl { opacity: 0; }
#pad .aim.on .cross { box-shadow: 0 0 10px rgba(255, 233, 77, .9); }

/* Pause und Vollbild */
#pad .top { position: absolute; display: flex; gap: 8px; }
#pad .top .btn { position: relative; color: #f2ead3; }

/* Knöpfe */
#pad .btn { position: absolute; pointer-events: auto; touch-action: none; border-radius: 50%;
  box-sizing: border-box; display: flex; align-items: center; justify-content: center;
  border: 2px solid rgba(242, 234, 211, .35); background: rgba(7, 4, 15, .45); transition: opacity .25s; }
#pad .btn svg { width: 55%; height: 55%; overflow: visible; }
#pad .btn.big { width: 70px; height: 70px; }
#pad .btn.mid { width: 50px; height: 50px; }
#pad .btn.mid.dim { opacity: .4; }
#pad .btn.mid .lbl { font-size: 9px; }
#pad .btn.small { width: 40px; height: 40px; }
#pad .btn.small svg { width: 50%; height: 50%; }
#pad .btn.down { transform: scale(.92); }
#pad .btn .lbl { top: calc(100% + 4px); }
#pad .alt { --c: 255, 92, 140; }
#pad .dash { --c: 110, 240, 255; }
#pad .big.ready { border-color: rgba(var(--c), .95); background: rgba(var(--c), .2);
  box-shadow: 0 0 14px rgba(var(--c), .6), inset 0 0 12px rgba(var(--c), .35); }
#pad .big:not(.ready) { opacity: .45; }
#pad .dash .ring { position: absolute; inset: -6px; border-radius: 50%; pointer-events: none;
  background: conic-gradient(rgba(110, 240, 255, .8) calc(var(--k, 1) * 360deg), transparent 0);
  -webkit-mask: radial-gradient(circle, transparent 0 calc(50% - 3px), #000 calc(50% - 2px));
          mask: radial-gradient(circle, transparent 0 calc(50% - 3px), #000 calc(50% - 2px)); }
#pad .dash.ready .ring { display: none; }

/* hochkant ist das Bild zu klein – Hinweis zum Drehen */
#pad .turn { position: absolute; left: 0; right: 0; bottom: calc(12px + env(safe-area-inset-bottom));
  text-align: center; font-size: 13px; color: #ffe94d; text-shadow: 0 0 6px #000; display: none; }
@media (orientation: portrait) { #pad .turn { display: block; } }
`;

/** so weit wandert das Visier in der Zielfläche zur Seite (Pixel) */
const AIM_SWING = 50;

const ICON = {
  // Entladung: Schockwelle (Ringe um einen Kern)
  alt: '<svg viewBox="-10 -10 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><circle r="2.2" fill="currentColor"/><circle r="5.5"/><circle r="9" stroke-dasharray="3 2"/></svg>',
  // Sprung: Doppelpfeil nach vorn
  dash: '<svg viewBox="-10 -10 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M-8 6 L0 -2 L8 6"/><path d="M-8 -1 L0 -9 L8 -1"/></svg>',
  // Laden: eine Patrone und ein Pfeil im Kreis
  laden: '<svg viewBox="-10 -10 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M7.6 -4 A8.6 8.6 0 1 0 8.6 1.5"/><path d="M8.6 -9 V-3.4 H3"/><path d="M-2 4.5 V-1.5 Q0 -6 2 -1.5 V4.5 Z" fill="currentColor" stroke="none"/></svg>',
  // Wechseln: zwei Pfeile
  waffe: '<svg viewBox="-10 -10 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M-8 -4 H7 M3 -8 L7 -4 L3 0"/><path d="M8 5 H-7 M-3 1 L-7 5 L-3 9"/></svg>',
  // Munition: zwei Patronen, die sich abwechseln
  sorte: '<svg viewBox="-10 -10 20 20" fill="currentColor"><path d="M-7 8 V-3 Q-4.5 -9 -2 -3 V8 Z"/><path d="M2 8 V-3 Q4.5 -9 7 -3 V8 Z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  pause: '<svg viewBox="-10 -10 20 20" fill="currentColor"><rect x="-7" y="-8" width="5" height="16"/><rect x="2" y="-8" width="5" height="16"/></svg>',
  full: '<svg viewBox="-10 -10 20 20" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M-9 -3 V-9 H-3 M3 -9 H9 V-3 M9 3 V9 H3 M-3 9 H-9 V3"/></svg>',
};

export class TouchLayer {
  private root: HTMLDivElement | null = null;
  private stick!: HTMLDivElement;
  private knob!: HTMLDivElement;
  private aim!: HTMLDivElement;
  private cross!: HTMLDivElement;
  private top!: HTMLDivElement;
  private alt!: HTMLDivElement;
  private dash!: HTMLDivElement;
  private laden!: HTMLDivElement;
  private waffe!: HTMLDivElement;
  private sorte!: HTMLDivElement;
  /** wo der Finger auf der zweiten Taste zuletzt lag, und ob er die klassischen Waffen trägt */
  private zieht: number | null = null;
  private klassisch = false;

  constructor(
    private input: Input,
    private canvas: HTMLCanvasElement,
  ) {}

  /** Jedes Bild aufrufen: blendet die Ebene ein oder aus und zieht Stick, Zielpunkt und Knöpfe nach. */
  update(s: PadState): void {
    const want = this.input.touch && !this.input.pad;
    if (!want) {
      if (this.root) this.root.style.display = 'none';
      return;
    }
    const root = this.root ?? this.build();
    root.style.display = '';
    root.classList.toggle('off', !s.playing);
    // Pause und Vollbild stehen oben rechts neben dem Radar (das sitzt 52 von 240 Bildzeilen vom rechten Rand)
    const c = this.canvas.getBoundingClientRect();
    const k = c.height / 240;
    this.top.style.right = Math.round(window.innerWidth - c.right + 58 * k) + 'px';
    this.top.style.top = Math.round(c.top + 8 * k) + 'px';
    if (!s.playing) return;

    const inp = this.input;
    const W = window.innerWidth,
      H = window.innerHeight;
    // Ruhelage der beiden Flächen: unten links bzw. unten rechts, über dem HUD am Bildrand
    const restY = H * 0.62;
    const sx = inp.moving ? inp.moveOX : Math.max(90, W * 0.15);
    const sy = inp.moving ? inp.moveOY : restY;
    this.place(this.stick, sx, sy);
    this.stick.classList.toggle('on', inp.moving);
    // der Ring zeigt, wie weit der Daumen bis zum vollen Tempo wandern muss (Einstellung „Laufen“)
    const R = inp.stickRadius;
    this.stick.style.setProperty('--r', Math.round(R + 14) + 'px');
    let kx = inp.moving ? inp.moveX - inp.moveOX : 0,
      ky = inp.moving ? inp.moveY - inp.moveOY : 0;
    const d = Math.hypot(kx, ky);
    if (d > R) {
      kx *= R / d;
      ky *= R / d;
    }
    this.knob.style.transform = `translate(${kx}px, ${ky}px)`;

    // die Zielfläche springt wie der Stick unter den Finger; das Visier darin folgt ihm seitlich
    // (in Ruhe links neben Feuerrate und Kern, die unten rechts 104 Bildzeilen breit stehen)
    const aimX = W - Math.max(130 + Math.max(80, W * 0.1), W - c.right + 104 * k + 85);
    this.place(this.aim, inp.looking ? inp.lookOX : aimX, inp.looking ? inp.lookOY : H * 0.78);
    this.aim.classList.toggle('on', inp.looking);
    const cx = inp.looking ? Math.max(-AIM_SWING, Math.min(AIM_SWING, inp.lookX - inp.lookOX)) : 0;
    this.cross.style.transform = `translateX(${cx}px)`;

    this.klassisch = s.arsenal;
    this.alt.classList.toggle('ready', s.altReady);
    this.alt.style.display = s.altName ? '' : 'none';
    const says = this.alt.querySelector('.lbl')!;
    if (s.altName && says.textContent !== s.altName) says.textContent = s.altName;
    this.dash.classList.toggle('ready', s.dashReady);
    for (const b of [this.laden, this.waffe]) b.style.display = s.arsenal ? '' : 'none';
    this.laden.classList.toggle('dim', !s.canLoad);
    this.sorte.style.display = s.arsenal && s.sorten ? '' : 'none';
    this.dash.style.setProperty('--k', String(Math.max(0, Math.min(1, s.dashK))));
    const says2 = s.dashMax > 1 ? 'SCHUB ' + s.dashN + '/' + s.dashMax : 'SCHUB',
      lbl2 = this.dash.querySelector('.lbl')!;
    if (lbl2.textContent !== says2) lbl2.textContent = says2;
  }

  private place(el: HTMLElement, x: number, y: number): void {
    el.style.left = Math.round(x) + 'px';
    el.style.top = Math.round(y) + 'px';
  }

  private build(): HTMLDivElement {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    const root = document.createElement('div');
    root.id = 'pad';
    const el = (cls: string, html = '', parent: HTMLElement = root): HTMLDivElement => {
      const e = document.createElement('div');
      e.className = cls;
      e.innerHTML = html;
      parent.appendChild(e);
      return e;
    };

    this.stick = el('area stick', '<div class="lbl">LAUFEN</div>');
    this.knob = el('knob', '', this.stick);
    this.aim = el('area aim', '<div class="arr l"></div><div class="arr r"></div><div class="lbl">ZIELEN + FEUERN</div>');
    this.cross = el('cross', '', this.aim);
    this.top = el('top');

    const btn = (cls: string, icon: string, label: string, what: Parameters<Input['press']>[0] | null, pos: Partial<CSSStyleDeclaration>, parent = root): HTMLDivElement => {
      const b = el('btn ' + cls, icon + (label ? '<div class="lbl">' + label + '</div>' : ''), parent);
      Object.assign(b.style, pos);
      const down = (e: Event): void => {
        e.preventDefault();
        e.stopPropagation();
        b.classList.add('down');
        if (what) this.input.press(what);
        else toggleFullscreen({ turn: true });
        if (what !== 'alt') return;
        this.input.altHeld = true;
        this.zieht = 'changedTouches' in e ? (e as TouchEvent).changedTouches[0].clientX : null;
      };
      const up = (): void => {
        b.classList.remove('down');
        if (what === 'alt') this.input.altHeld = false;
      };
      b.addEventListener('touchstart', down, { passive: false });
      // (mancher Zweitschuss wird gehalten, und dabei muss man zielen können: Der Finger zieht den Blick mit, auch wenn er den Knopf verlässt)
      if (what === 'alt') b.addEventListener('touchmove', (e) => {
        e.preventDefault();
        const { clientX } = e.changedTouches[0];
        if (this.klassisch && this.zieht !== null) this.input.touchDX += clientX - this.zieht;
        this.zieht = clientX;
      }, { passive: false });
      b.addEventListener('touchend', up);
      b.addEventListener('touchcancel', up);
      // falls doch eine Maus (oder ein Stift ohne Touch-Ereignisse) tippt
      b.addEventListener('mousedown', down);
      b.addEventListener('mouseup', up);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      return b;
    };
    // zwischen Radar und Kern-Anzeige: auf niedrigen Bildschirmen rücken beide Knöpfe hoch, damit sie diese nicht verdecken
    const right = 'calc(14px + env(safe-area-inset-right))';
    this.alt = btn('big alt play', ICON.alt, 'ENTLADUNG', 'alt', { right, top: 'calc(min(43%, 76.5% - 135px) - 35px)', color: 'rgb(255, 170, 190)' });
    this.dash = btn('big dash play', '<div class="ring"></div>' + ICON.dash, 'SCHUB', 'dash', { right, top: 'calc(min(71%, 76.5% - 49px) - 35px)', color: 'rgb(190, 250, 255)' });
    // (nur mit den klassischen Waffen: links neben der zweiten Taste)
    const beside = 'calc(100px + env(safe-area-inset-right))';
    this.waffe = btn('mid play', ICON.waffe, 'WAFFE', 'waffe', { right: beside, top: 'calc(min(43%, 76.5% - 135px) - 25px)' });
    this.laden = btn('mid play', ICON.laden, 'LADEN', 'laden', { right: beside, top: 'calc(min(43%, 76.5% - 135px) - 97px)' });
    this.sorte = btn('mid play', ICON.sorte, 'MUNITION', 'sorte', { right: 'calc(166px + env(safe-area-inset-right))', top: 'calc(min(43%, 76.5% - 135px) - 25px)' });
    btn('small play', ICON.pause, '', 'pause', {}, this.top);
    if (document.fullscreenEnabled) btn('small', ICON.full, '', null, {}, this.top);
    el('turn', 'GERÄT QUER HALTEN');

    document.body.appendChild(root);
    this.root = root;
    return root;
  }
}
