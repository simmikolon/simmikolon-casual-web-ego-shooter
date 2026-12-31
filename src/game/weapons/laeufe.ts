// Drehende Läufe: Die Chaingun schießt nicht, wenn man abdrückt, sondern wenn sie läuft. Ein Motor bringt das Bündel auf Fahrt, lässt man los, läuft
// es aus und bleibt mit einem Lauf genau oben stehen. Solange es sich dreht, zieht sie ihn zu Boden: Er geht langsamer.
//
// Von außen: das Arsenal ruft update (jedes Bild) und fragt fahrt und bild ab.
import { clamp } from '../../core/util';
import * as klang from '../../klang/arsenal';
import type { WaffenDef } from '../data/arsenal';
import type { Game } from '../game';

/** Bilder je Sekunde in voller Fahrt, und so viele sind es von einem Lauf bis zum nächsten (BILDER in art/waffen/arsenal/chaingun.ts) */
const TEMPO = 44,
  BILDER = 4;
/** Langsamer als so (Teil der vollen Fahrt) rastet es ein */
const RASTET_EIN = 0.22;
/** So lange (s) Dauerfeuer, bis die Läufe ganz heiß sind (nach der Hälfte glühen sie), und so lange kühlen sie ab */
const GLUEHT = 2.2,
  KUEHLT = 2.8;
/** Alle so viele Sekunden ein neues Stück Surren */
const SURRT = 0.14;

export class Laeufe {
  /** 0..1: so schnell drehen sie sich */
  fahrt = 0;
  /** 0..1: so heiß sind sie; ab der Hälfte sieht man es */
  heiss = 0;
  private gedreht = 0;
  private lief = false;
  private surrt = 0;

  constructor(private readonly g: Game) {}

  /** Das wievielte Bild der Drehung man gerade sieht */
  get bild(): number {
    return Math.floor(this.gedreht) % BILDER;
  }

  /** `an`: der Motor läuft, `feuer`: es kommt auch etwas heraus */
  update(dt: number, dreht: WaffenDef['dreht'], an: boolean, feuer: boolean): void {
    this.heiss = clamp(this.heiss + (feuer ? dt / GLUEHT : -dt / KUEHLT), 0, 1);
    if (!dreht) {
      this.fahrt = 0;
      this.lief = false;
      return;
    }
    if (an !== this.lief) {
      this.lief = an;
      if (an || this.fahrt > 0.15) this.g.sfx.play(klang.motor, an, this.fahrt);
    }
    this.fahrt = clamp(this.fahrt + (an ? dt / dreht.an : -dt / dreht.aus), 0, 1);
    if (this.fahrt >= 1 && (this.surrt -= dt) <= 0) {
      this.surrt = SURRT;
      this.g.sfx.play(klang.surrt);
    }
    const vorher = this.gedreht;
    this.gedreht += dt * TEMPO * this.fahrt;
    if (an || this.fahrt >= RASTET_EIN) return;
    const halt = Math.ceil(vorher / BILDER) * BILDER;
    this.gedreht = Math.min(halt, Math.max(this.gedreht, vorher + dt * TEMPO * RASTET_EIN));
  }
}
