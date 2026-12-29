// Die Totenuhr (ArenaDef.watch): alles, was in ihr geht und schlägt – die Finsternis, mit der ihr Kristall weiterzieht (eclipse.ts),
// das Beil im Pendelhaus (pendulum.ts), Uhr, Tod, Gehängte und Räder (works.ts) und das Wetter der Stunden (autumn.ts).
//
// Von außen: Game ruft update, lights, draw, theme und end; wer etwas wissen will, fragt den Teil, der es weiß.
import type { Game } from '../game';
import type { Camera, Renderer, Theme } from '../../gfx/renderer';
import { Autumn } from './autumn';
import { Eclipse } from './eclipse';
import { Pendulum } from './pendulum';
import { Works } from './works';

export class Watch {
  readonly eclipse: Eclipse;
  readonly pendulum: Pendulum;
  readonly works: Works;
  readonly autumn: Autumn;

  constructor(private readonly g: Game) {
    this.eclipse = new Eclipse(g);
    this.pendulum = new Pendulum(g);
    this.works = new Works(g);
    this.autumn = new Autumn(g);
  }

  update(dt: number): void {
    this.autumn.update(dt);
    this.eclipse.update(dt);
    this.pendulum.update(dt);
    this.works.update(dt);
  }

  /** Die Welle ist geschafft oder der Fürst gefallen */
  end(): void {
    this.eclipse.end();
  }

  theme(t: Theme): Theme {
    return this.g.arena.def.watch ? this.eclipse.theme(this.autumn.theme(t)) : t;
  }

  lights(r: Renderer, _cam: Camera, time: number): void {
    this.eclipse.lights(r.lights, time);
    this.pendulum.lights(r.lights, time);
  }

  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    this.works.draw(r, cam, time, rx, rz);
    this.pendulum.draw(r, cam, time, rx, rz);
    this.autumn.draw(r, cam, time, rx, rz);
    this.eclipse.draw(r, cam, time, rx, rz);
  }
}
