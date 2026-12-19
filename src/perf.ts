import type { Renderer } from './gfx/renderer';

// aus EXT_disjoint_timer_query_webgl2 (die Konstanten stehen nicht in den Typen von WebGL2)
const TIME_ELAPSED = 0x88bf;
const GPU_DISJOINT = 0x8fbb;

/**
 * Bildzeit-Anzeige: ein kleiner Kasten links am Rand mit Bildern je Sekunde, Bildzeit (Schnitt und
 * längstes Bild der letzten Sekunde), CPU-Zeit je Bild, GPU-Zeit je Bild (wo der Browser sie misst),
 * Auflösung, Lichtern und Dreiecken des Levels. Zum Messen auf echten Geräten (Konsole, Handy).
 * Liegt als HTML über dem Bild, damit sie nichts am Bild selbst ändert.
 */
export class Perf {
  /** an/aus – aus kostet nichts */
  on = false;
  private el: HTMLDivElement | null = null;
  private readonly gl: WebGL2RenderingContext;
  private readonly timer: boolean;
  private pool: WebGLQuery[] = [];
  /** abgeschickte Zeitmessungen der GPU, älteste zuerst – ihre Ergebnisse kommen ein paar Bilder später */
  private pending: WebGLQuery[] = [];
  private running: WebGLQuery | null = null;
  private lastNow = -1;
  private cpu0 = 0;
  // Summen über das laufende Fenster (gut eine Viertelsekunde für die Anzeige, eine Sekunde für FPS)
  private win0 = 0;
  private frames = 0;
  private sumDt = 0;
  private maxDt = 0;
  private sumCpu = 0;
  private sumGpu = 0;
  private nGpu = 0;
  private shown = { fps: 0, dt: 0, max: 0, cpu: 0, gpu: -1 };

  constructor(private readonly r: Renderer) {
    this.gl = r.gl;
    this.timer = r.gl.getExtension('EXT_disjoint_timer_query_webgl2') !== null;
  }

  /** Zu Beginn jedes Bildes: now = Zeitstempel von requestAnimationFrame. */
  begin(now: number): void {
    if (!this.on) {
      this.lastNow = -1;
      if (this.el) this.el.style.display = 'none';
      return;
    }
    this.cpu0 = performance.now();
    if (this.lastNow >= 0) {
      const dt = now - this.lastNow;
      this.frames++;
      this.sumDt += dt;
      this.maxDt = Math.max(this.maxDt, dt);
    } else {
      this.win0 = now;
    }
    this.lastNow = now;
    this.collect();
  }

  /** Klammert die Befehle an die GPU, deren Zeit gemessen wird. */
  gpuBegin(): void {
    if (!this.on || !this.timer || this.running) return;
    const q = this.pool.pop() ?? this.gl.createQuery();
    if (!q) return;
    this.gl.beginQuery(TIME_ELAPSED, q);
    this.running = q;
  }

  gpuEnd(): void {
    if (!this.running) return;
    this.gl.endQuery(TIME_ELAPSED);
    this.pending.push(this.running);
    this.running = null;
  }

  /** Am Ende jedes Bildes: zählt die CPU-Zeit und schreibt die Anzeige neu, wenn das Fenster voll ist. */
  end(): void {
    if (!this.on) return;
    const t = performance.now();
    this.sumCpu += t - this.cpu0;
    // die Werte wechseln viermal je Sekunde – öfter ist nicht zu lesen
    if (this.frames > 0 && this.lastNow - this.win0 >= 250) {
      const n = this.frames;
      this.shown.fps = (1000 * n) / this.sumDt;
      this.shown.dt = this.sumDt / n;
      this.shown.max = this.maxDt;
      this.shown.cpu = this.sumCpu / n;
      this.shown.gpu = this.nGpu > 0 ? this.sumGpu / this.nGpu : this.timer ? this.shown.gpu : -1;
      this.win0 = this.lastNow;
      this.frames = 0;
      this.sumDt = this.maxDt = this.sumCpu = this.sumGpu = this.nGpu = 0;
      this.draw();
    }
  }

  /** holt fertige Messungen der GPU ab (verworfen, wenn die GPU zwischendurch getaktet hat) */
  private collect(): void {
    const gl = this.gl;
    if (!this.pending.length) return;
    const disjoint = gl.getParameter(GPU_DISJOINT) as boolean;
    while (this.pending.length) {
      const q = this.pending[0];
      if (!disjoint && !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
      this.pending.shift();
      if (!disjoint) {
        this.sumGpu += (gl.getQueryParameter(q, gl.QUERY_RESULT) as number) / 1e6;
        this.nGpu++;
      }
      this.pool.push(q);
    }
  }

  private draw(): void {
    if (!this.el) {
      const el = document.createElement('div');
      el.id = 'bildzeit';
      el.style.cssText =
        'position:fixed;left:4px;top:50%;transform:translateY(-50%);z-index:5;pointer-events:none;' +
        'white-space:pre;font:11px/1.35 ui-monospace,Menlo,Consolas,monospace;color:#b6ffcf;' +
        'background:rgba(7,4,15,0.72);border:1px solid rgba(182,255,207,0.25);padding:4px 6px;';
      document.body.appendChild(el);
      this.el = el;
    }
    const s = this.shown,
      r = this.r;
    const f = (v: number): string => v.toFixed(1).padStart(5);
    const k = r.resScale;
    const rows: [string, string][] = [
      ['FPS', Math.round(s.fps).toString().padStart(5)],
      ['Bild', f(s.dt) + ' ms'],
      ['max', f(s.max) + ' ms'],
      ['CPU', f(s.cpu) + ' ms'],
      ['GPU', s.gpu < 0 ? '    –' : f(s.gpu) + ' ms'],
      ['Welt', r.W * k + '×' + r.H * k],
      ['Lichter', r.stats.lights + '/' + r.stats.lightsAll],
      ['Dreiecke', r.stats.tris >= 10000 ? Math.round(r.stats.tris / 1000) + 'k' : String(r.stats.tris)],
    ];
    const lines = rows.map(([a, b]) => a.padEnd(9) + b);
    if (!r.depthPrepass) lines.push('Vorab    AUS');
    if (!r.cullLights) lines.push('Culling  AUS');
    this.el.textContent = lines.join('\n');
    this.el.style.display = '';
  }
}
