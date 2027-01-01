// Der Hausherr am Funk. Ihm gehört der Turm, er sitzt ganz oben und sieht alles – und was er sagt, kommt als Karte links ins Bild, dazu knarzt der
// Lautsprecher. Auf jeder Etage meldet er sich, wenn man ankommt, wenn der nächste Kampfplatz beginnt und wenn der Aufzug da ist; in der Kabine hat
// er Zeit für mehr. Dazwischen fällt ihm etwas ein, sobald man sein Eigentum beschädigt: jedes davon einmal im ganzen Turm.
import type { RGB } from '../../gfx/renderer';
import { funkt } from '../../klang/turm';
import { LOW_HP } from '../common';
import type { Game } from '../game';

const TITEL = 'INTERCOM: MR CORVIN';
const BERNSTEIN: RGB = [1, 0.74, 0.32];

/** je Etage: bei der Ankunft, mittendrin, wenn der Aufzug da ist */
const ETAGE: readonly (readonly [string, string, string])[] = [
  ['GOOD EVENING. THE CHRISTMAS PARTY IS OVER. THE GUESTS ARE STILL HERE.', "YOU ARE NOT ON THE LIST. THAT'S ALL RIGHT. NOBODY LEAVES ANYWAY.", 'ONE WAY OUT, AND IT GOES UP. I WILL WAIT.'],
  ['FOURTH FLOOR. THEY WORKED LATE. THEY STILL DO.', 'PLEASE DO NOT DISTURB THE STAFF WHILE THEY EAT.', 'YOU ARE QUICK. I COULD USE YOU IN ACCOUNTING.'],
  ['THE SPA. MY PEOPLE EARNED SOME REST. THEY DID NOT GET IT.', 'THE WATER IS WARM. ASK YOURSELF WHY.', 'DRY YOUR FEET. YOU ARE DRIPPING ON MY MARBLE. NOT WITH WATER.'],
  ["THERE IS NO THIRTEENTH FLOOR. YOU ARE NOT HERE. NOBODY WILL LOOK.", 'THE ARCHIVIST HAS A FILE ON YOU. IT IS SHORT.', 'HE SERVED ME FOR NINETY YEARS. YOU WILL FIND THE PAY IS POOR.'],
  ['THE LABS. EVERYTHING I AM BEGAN IN ONE OF THOSE TANKS.', 'GO ON, TAP THE GLASS. THEY HAVE NOT EATEN SINCE ADVENT.', 'THAT WAS NINE YEARS OF RESEARCH. IT WILL CRAWL AFTER YOU.'],
  ['EVERY CAMERA ENDS HERE. I HAVE BEEN WATCHING YOU BREATHE.', 'LET US SEE HOW YOU SHOOT WITHOUT THE LIGHTS.', 'I HAVE SAVED YOUR FACE. ALL OF ITS EXPRESSIONS.'],
  ['MIND THE EDGE. THE LAST CREW DID NOT.', 'YOU COULD STILL JUMP. IT WOULD BE KINDER.', 'I BUILD ON WHAT IS LEFT OF PEOPLE. THERE IS ROOM FOR YOU.'],
  ['THE EXECUTIVES WILL SEE YOU NOW. THEY SEE QUITE WELL IN THE DARK.', 'THE CHAIRMAN SOLD HIS HEART FOR THIS CHAIR. CHECK HIS CHEST.', 'THE BOARD IS DISSOLVED. IN A MANNER OF SPEAKING.'],
  ['MY GARDEN. I FEED IT MYSELF. IT LIKES VISITORS.', 'FATHER LIES UNDER THAT TREE. MOST OF HIM.', 'ONE MORE FLOOR. WEAR SOMETHING NICE.'],
  ['SO. HERE WE ARE. LOOK AT THE CITY. IT NEVER LOOKED UP.', 'DO YOU HEAR THEM CHEER? NO. NOBODY KNOWS YOU ARE HERE.', ''],
];
/** ... und auf der Fahrt dorthin (ab der zweiten) */
const KABINE: readonly string[] = [
  '',
  'DO YOU LIKE THE VIEW? I BOUGHT IT. THE WHOLE CITY, STREET BY STREET.',
  'GOING UP. PLEASE HOLD THE RAIL. THE LAST ONE LET GO.',
  'THIS CAR DOES NOT STOP AT THIRTEEN. IT IS STOPPING NOW.',
  'I CAN HEAR YOUR HEART THROUGH THE SHAFT. IT IS FAST. IT IS LOUD.',
  'YOU HAVE KILLED A GOOD PART OF MY STAFF. I WILL HIRE THEM AGAIN IN THE MORNING.',
  'DO YOU KNOW WHAT HOLDS A TOWER UP? WHAT IS BURIED UNDER IT.',
  'I COULD CUT THE CABLE. BUT I AM CURIOUS NOW.',
  'NOBODY HAS COME THIS HIGH SINCE MY BROTHER. HE IS IN THE COLLECTION.',
  'LAST STOP. I HAVE PUT ON MY GOOD FACE.',
];

type Anlass = 'knall' | 'tank' | 'glas' | 'wund';
const EINMAL: Record<Anlass, string> = {
  knall: 'THAT WAS COMPANY PROPERTY. SO WAS WHOEVER STOOD NEXT TO IT.',
  tank: "YOU BROKE HIS TANK. HE WAS ASLEEP. NOW HE ISN'T.",
  glas: 'DO YOU KNOW WHAT A PANE COSTS? I WILL TAKE IT OUT OF YOU.',
  wund: 'YOU ARE BLEEDING ON MY CARPET. KEEP GOING. I WANT TO SEE THE PATTERN.',
};
/** Was er in diesem Aufstieg schon gesagt hat (die Partie wechselt mit jeder Etage) */
const gesagt = new Set<Anlass>();

/** Ein neuer Aufstieg: Er fängt von vorn an */
export const funkstille = (): void => gesagt.clear();

export class Funk {
  private naechste: { text: string; in: number }[] = [];
  private ruhe = 0;
  private kaempfe = 0;
  private begruesst = false;

  constructor(
    private readonly g: Game,
    private readonly etage: number,
    private readonly fahrt: boolean,
  ) {
    if (fahrt) this.bald(KABINE[etage] ?? '', 0.9);
  }

  private bald(text: string, in_: number): void {
    if (text) this.naechste.push({ text, in: in_ });
  }

  /** Der Spieler betritt einen Ort: den Flur oder einen Kampfplatz */
  ort(waves: number): void {
    const [an, mitte] = ETAGE[this.etage] ?? ['', ''];
    const neu = !this.begruesst;
    this.begruesst = true;
    if (neu) this.bald(an, 3.7);
    if (!waves) return;
    this.kaempfe++;
    // (wo es nur einen Kampfplatz gibt, meldet er sich dort noch einmal)
    if (neu) this.bald(mitte, 30);
    else if (this.kaempfe === 2) this.bald(mitte, 3.8);
  }
  /** Der Aufzug ist da */
  ende(): void {
    this.bald(ETAGE[this.etage]?.[2] ?? '', 1.4);
  }

  update(dt: number): void {
    const { g } = this;
    this.ruhe = Math.max(0, this.ruhe - dt);
    if (g.dead) return;
    for (const n of this.naechste) n.in -= dt;
    if (this.naechste.length && this.naechste[0].in <= 0 && this.ruhe <= 0) {
      this.sagt(this.naechste.shift()!.text);
      return;
    }
    if (this.fahrt || this.ruhe > 0) return;
    const { sprengt, glas } = g.turm!;
    const jetzt: Record<Anlass, boolean> = { tank: sprengt.geplatzt > 0, knall: sprengt.knalle > 0, glas: glas.bruch >= 8, wund: g.hp < g.maxHp * LOW_HP };
    for (const a of Object.keys(jetzt) as Anlass[]) {
      if (!jetzt[a] || gesagt.has(a)) continue;
      gesagt.add(a);
      this.bald(EINMAL[a], 1.2);
      return;
    }
  }

  private sagt(text: string): void {
    const zeit = 3 + text.length * 0.055;
    this.ruhe = zeit + 2;
    this.g.notes.hint({ title: TITEL, tip: text, col: BERNSTEIN, time: zeit });
    this.g.sfx.play(funkt, text.length);
  }
}
