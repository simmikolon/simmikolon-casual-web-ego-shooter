// Für die Schwierigkeit des Turms: ?sim=N&turm=1 lässt den Autopiloten N-mal im Zeitraffer aufsteigen, Etage für Etage, und unterwegs im Laden
// einkaufen. Fällt er, beginnt er die Etage von vorn, mit dem, womit er sie betreten hat. In der Konsole steht danach je Aufstieg, was er auf jeder
// Etage verdient, gekauft und ausgehalten hat. Die Schalter (&bis, &versuche, &laden, &turn …) stehen in der README.
import type { App } from '../app/app';
import { DIFFICULTIES } from '../game/difficulty';
import { Game } from '../game/game';
import { etage, ETAGEN, fahrt, stockwerk } from '../game/turm/etagen';
import type { Gepaeck } from '../game/turm/turm';
import { params } from '../params';
import { geuebt } from './sim';

const DT = 1 / 60;

/** So ging eine Etage aus */
interface Bericht {
  /** das Stockwerk, wie oft er dort fiel, und wie lange (s) der letzte Anlauf dauerte */
  floor: number;
  tode: number;
  zeit: number;
  /** Leben am Ende, und wie viele Kerzen noch brennen */
  hp: number;
  kerzen: number;
  /** verdient, und was davon nach dem Einkauf übrig blieb */
  geld: number;
  rest: number;
  kauft: string[];
  /** alle Segen bis hierher (Stufen) – und so viele davon gab es auf dieser Etage geschenkt */
  segen: number;
  umsonst: number;
}

export function aufstiege(app: App): void {
  const { pilot } = app;
  geuebt(pilot);
  const von = Math.max(1, Number(params.get('turm')) || 1) - 1,
    bis = Math.min(ETAGEN, Number(params.get('bis')) || von + 8) - 1,
    versuche = Number(params.get('versuche')) || 4,
    // (&laden=0: Er kauft nichts. &laden=segen: Stattdessen gibt es nach jeder Etage einen Segen umsonst, wie vor dem Laden – nur die Seelenschale gibt weiter Geld)
    laden = params.get('laden');
  const neu = (i: number, kabine = false): Game => new Game(kabine ? fahrt(i) : etage(i), app.audio, DIFFICULTIES[app.dsel], true);
  const stufen = (g: Game): number => Object.values(g.perks).reduce((n, v) => n + v, 0);
  const schritt = (g: Game): void => {
    g.update(DT, pilot.controls(g, DT));
    if (g.turm!.laden?.offen && laden) g.turm!.laden.offen = false;
    pilot.pick(g);
  };
  const alle: Bericht[][] = [];
  for (let k = 0; k < Number(params.get('sim') || 1); k++) {
    const weg: Bericht[] = [];
    let bei: Gepaeck | null = null;
    for (let i = von; i <= bis; i++) {
      let g = neu(i),
        tode = 0;
      const rein = (): void => {
        g = neu(i);
        if (bei) g.turm!.packtAus(bei);
        else g.turm!.ruestet();
        if (bei && laden === 'segen' && g.perkLeft) g.owed++;
      };
      rein();
      const hatte = stufen(g);
      while (!g.turm!.oben && !g.rules.won && tode < versuche) {
        schritt(g);
        // (steckt er irgendwo fest, zählt auch das als verloren)
        if (!g.dead && g.time - (bei?.time ?? 0) < 1200) continue;
        tode++;
        if (tode < versuche) rein();
      }
      const t: Bericht = { floor: stockwerk(i), tode, zeit: Math.round(g.rules.clock), hp: Math.ceil(g.hp), kerzen: g.lives, geld: g.turm!.kasse.verdient, rest: 0, kauft: [], segen: stufen(g), umsonst: stufen(g) - hatte };
      weg.push(t);
      if (tode >= versuche || i === ETAGEN - 1) break;
      bei = g.turm!.packt();
      if (i < bis) {
        // die Fahrt, samt Laden
        g = neu(i + 1, true);
        g.turm!.packtAus(bei);
        while (!g.turm!.oben) schritt(g);
        t.kauft = g.turm!.laden?.gekauft ?? [];
        bei = g.turm!.packt();
      }
      t.rest = bei.geld ?? 0;
    }
    alle.push(weg);
  }
  console.log('TURM ' + DIFFICULTIES[app.dsel].id + '\n' + JSON.stringify(alle));
  document.title = 'SIMDONE';
}
