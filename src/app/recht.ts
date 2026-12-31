// Impressum und Datenschutz: Gezeichnet sind die beiden Worte wie alles andere (hud/pforte.ts), darüber liegen echte Links
// aus index.html – die kann man anklicken, vorlesen lassen und finden.
import { LEGAL, legalBox } from '../hud/pforte';
import { params } from '../params';
import type { App } from './app';

export class LegalLinks {
  private readonly links = [...document.querySelectorAll<HTMLAnchorElement>('#recht a')];
  private shown = false;
  private size = '';

  /** Ein Bild lang: Sind sie zu sehen, liegen sie dort, wo die Worte stehen */
  update(app: App): void {
    const on = params.has('nohud') ? false : app.gate ? app.gate.state !== 'open' : app.mode === 'title' && app.intro < 0 && app.page === 'start';
    if (on !== this.shown) {
      this.shown = on;
      for (const a of this.links) a.style.display = on ? 'block' : 'none';
    }
    if (!on) return;
    const { canvas, W, H } = app.r;
    const size = [canvas.style.width, canvas.style.height, innerWidth, innerHeight].join();
    if (size === this.size) return;
    this.size = size;
    const b = canvas.getBoundingClientRect();
    const k = b.height / H;
    this.links.forEach((a, i) => {
      const [x, y, w, h] = legalBox(W, H, i);
      // (rundum etwas mehr: Man trifft sie auch mit dem Daumen)
      Object.assign(a.style, { left: b.left + (x - 7) * k + 'px', top: b.top + (y - 6) * k + 'px', width: (w + 14) * k + 'px', height: (h + 11) * k + 'px' });
    });
  }

  /** Über welchem steht der Zeiger (oder welcher ist mit Tab gewählt)? -1: keinem */
  get hover(): number {
    if (!this.shown) return -1;
    const i = this.links.findIndex((a) => a.matches(':hover, :focus-visible'));
    return i < LEGAL.length ? i : -1;
  }
}
