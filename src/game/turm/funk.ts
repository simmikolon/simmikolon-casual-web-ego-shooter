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
  ['THE MAIL ROOM. EVERYTHING THAT COMES HERE IS DELIVERED. EVENTUALLY.', 'STAND STILL ON THE BELT. IT SAVES US THE POSTAGE.', 'YOU WERE ADDRESSED TO THE FORTIETH FLOOR. CARRY ON.'],
  ['FOURTH FLOOR. THEY WORKED LATE. THEY STILL DO.', 'PLEASE DO NOT DISTURB THE STAFF WHILE THEY EAT.', 'YOU ARE QUICK. I COULD USE YOU IN ACCOUNTING.'],
  ['HUMAN RESOURCES. SIT DOWN. THIS WILL NOT TAKE LONG. IT NEVER DOES.', 'NUMBER SIX HUNDRED SIXTY-SIX, PLEASE. YES. YOU.', 'WE WILL KEEP YOUR FILE. AND WHATEVER ELSE YOU LEAVE HERE.'],
  ['THE SPA. MY PEOPLE EARNED SOME REST. THEY DID NOT GET IT.', 'THE WATER IS WARM. ASK YOURSELF WHY.', 'DRY YOUR FEET. YOU ARE DRIPPING ON MY MARBLE. NOT WITH WATER.'],
  ['THE CALL CENTRE. NOBODY HAS HUNG UP SINCE NINETEEN NINETY-ONE.', 'YOUR DEATH IS IMPORTANT TO US. PLEASE HOLD THE LINE.', 'WOULD YOU LIKE TO RATE YOUR VISIT? ONE IS PAIN. FIVE IS MORE PAIN.'],
  ['THE ELEVENTH. WE HAVE A ROOM FOR YOU. WE HAVE HAD IT FOR YEARS.', 'DO DANCE. THE BAND WAS PAID UNTIL NEW YEAR.', 'CHECKING OUT? NOBODY EVER FOUND THE WORD FOR IT.'],
  ["THERE IS NO THIRTEENTH FLOOR. YOU ARE NOT HERE. NOBODY WILL LOOK.", 'THE ARCHIVIST HAS A FILE ON YOU. IT IS SHORT.', 'HE SERVED ME FOR NINETY YEARS. YOU WILL FIND THE PAY IS POOR.'],
  ['MY BOILERS. THEY KEEP FORTY FLOORS WARM. GUESS WHAT THEY RUN ON.', 'THE PRESSURE IS FINE. IT IS THE VALVES THAT ARE NERVOUS.', 'IT IS GETTING COLD UP HERE. SEND UP SOME MORE OF THEM.'],
  ['THE LABS. EVERYTHING I AM BEGAN IN ONE OF THOSE TANKS.', 'GO ON, TAP THE GLASS. THEY HAVE NOT EATEN SINCE ADVENT.', 'THAT WAS NINE YEARS OF RESEARCH. IT WILL CRAWL AFTER YOU.'],
  ['MY AQUARIUM. I HAD THE SEA BROUGHT UP. WHAT SWIMS ROUND THE TOWER CAME WITH IT.', 'THE KEEPER FELL INTO THE BIG TANK IN MAY. HE STILL WAVES. DO NOT WAVE BACK.', 'HE FED THEM FOR ELEVEN YEARS. NOW THEY WILL HAVE TO FIND SOMETHING ELSE.'],
  ['SECURITY. YOU MAY KEEP YOUR SHOES. YOU WILL NOT NEED THE FEET.', 'THE GUNS ON THE CEILING DO NOT KNOW YOU. THE CONSOLE COULD INTRODUCE YOU.', 'THE GUARDS WATCHED EVERYTHING FOR YEARS. IT WAS NOT GOOD FOR THEM.'],
  ['EVERY CAMERA ENDS HERE. I HAVE BEEN WATCHING YOU BREATHE.', 'LET US SEE HOW YOU SHOOT WITHOUT THE LIGHTS.', 'I HAVE SAVED YOUR FACE. ALL OF ITS EXPRESSIONS.'],
  ['THE CASINO. YOUR SOUL IS ALREADY ON THE TABLE. DID NOBODY SAY?', 'PLAY SOMETHING. MY MACHINES ARE HONEST. I AM NOT.', 'YOU BEAT THE CROUPIER. THE HOUSE STILL WINS. I AM THE HOUSE.'],
  ['MIND THE EDGE. THE LAST CREW DID NOT.', 'YOU COULD STILL JUMP. IT WOULD BE KINDER.', 'I BUILD ON WHAT IS LEFT OF PEOPLE. THERE IS ROOM FOR YOU.'],
  ['THE TREASURY. YOU WERE NOT GIVEN AN APPOINTMENT.', 'GO ON. TOUCH IT. EVERY BAR WAS SOMEBODY ONCE.', 'COUNT YOUR FINGERS BEFORE YOU LEAVE. I WILL COUNT THE GOLD.'],
  ['TAKE OFF YOUR HAT. YOU ARE IN MY CHURCH NOW.', 'THEY PRAY TO ME. I HAVE ASKED THEM TO STOP SCREAMING FIRST.', 'NO GOD CAME. NONE EVER DOES. ONLY THE ELEVATOR.'],
  ['THE EXECUTIVES WILL SEE YOU NOW. THEY SEE QUITE WELL IN THE DARK.', 'THE CHAIRMAN SOLD HIS HEART FOR THIS CHAIR. CHECK HIS CHEST.', 'THE BOARD IS DISSOLVED. IN A MANNER OF SPEAKING.'],
  ['THE CAR IS STUCK. WHAT A PITY. THE DUCTS ARE OPEN. THEY ALWAYS WERE.', 'YOU ARE INSIDE THE LUNGS OF MY HOUSE. I CAN FEEL YOU WHEN I BREATHE IN.', 'YOU STOPPED THE FAN. TEN FLOORS CANNOT BREATHE NOW. THEY HAD NO PLANS TO.'],
  ['THIS IS CORVAC. IT RUNS THE HOUSE. IT USED TO BE MY BROTHER.', 'I ASKED IT HOW THIS ENDS. IT PRINTED YOUR NAME. THEN IT STOPPED.', 'YOU PULLED THE PLUG. NOW I HAVE TO THINK FOR MYSELF. GOOD.'],
  ['MY GARDEN. I FEED IT MYSELF. IT LIKES VISITORS.', 'FATHER LIES UNDER THAT TREE. MOST OF HIM.', 'ONE MORE FLOOR. WEAR SOMETHING NICE.'],
  ['THE MACHINE ROOM. EVERY ELEVATOR HANGS FROM THIS FLOOR. SO DO SOME PEOPLE.', 'FORTY STOREYS OF NOTHING, AND NO RAILING. I SAVED A FORTUNE.', 'THAT WAS THE LAST CABLE. IT WILL HOLD ONE MORE RIDE. PROBABLY.'],
  ['SO. HERE WE ARE. LOOK AT THE CITY. IT NEVER LOOKED UP.', 'DO YOU HEAR THEM CHEER? NO. NOBODY KNOWS YOU ARE HERE.', ''],
];
/** ... und auf der Fahrt dorthin (ab der zweiten) */
const KABINE: readonly string[] = [
  '',
  'FIRST STOP, THE MAIL ROOM. MIND THE SMELL. SOME PARCELS HAVE BEEN WAITING.',
  'DO YOU LIKE THE VIEW? I BOUGHT IT. THE WHOLE CITY, STREET BY STREET.',
  'HAVE YOU EVER THOUGHT OF WORKING FOR ME? EVERYBODY DOES, IN THE END.',
  'GOING UP. PLEASE HOLD THE RAIL. THE LAST ONE LET GO.',
  'YOU COULD HAVE CALLED AHEAD. SOMEBODY ALWAYS ANSWERS. THEY HAVE TO.',
  'I KEEP A HOTEL FOR GUESTS WHO MISS THE LAST TRAIN. THERE IS NO TRAIN.',
  'THIS CAR DOES NOT STOP AT THIRTEEN. IT IS STOPPING NOW.',
  'DO YOU FEEL THE WARMTH IN THE WALLS? THAT IS THE NIGHT SHIFT.',
  'I CAN HEAR YOUR HEART THROUGH THE SHAFT. IT IS FAST. IT IS LOUD.',
  'CAN YOU SWIM? IT DOES NOT MATTER. I ONLY WONDERED.',
  'I HAVE TOLD SECURITY ABOUT YOU. THEY ASKED WHICH PARTS TO KEEP.',
  'YOU HAVE KILLED A GOOD PART OF MY STAFF. I WILL HIRE THEM AGAIN IN THE MORNING.',
  'I NEVER GAMBLE. I ONLY OWN THE TABLE. AND THE CARDS. AND THE PLAYERS.',
  'DO YOU KNOW WHAT HOLDS A TOWER UP? WHAT IS BURIED UNDER IT.',
  'EVERYONE ASKS WHAT I DO WITH THE MONEY. I LOOK AT IT.',
  'MY MOTHER WANTED A PRIEST. I BUILT HER A CHAPEL. SHE IS IN THE WALL.',
  'I COULD CUT THE CABLE. BUT I AM CURIOUS NOW.',
  'DO YOU SMELL THAT? NO? YOU WILL. HOLD ON TO SOMETHING.',
  'NOBODY HAS COME THIS HIGH SINCE MY BROTHER. YOU WILL MEET HIM. HE HUMS.',
  'THE AIR IS THIN UP HERE. SO IS MY PATIENCE. MIND THE HEDGES.',
  'DO YOU HEAR THE WINCH? IT HAS BEEN SLIPPING SINCE SUMMER.',
  'LAST STOP. I HAVE PUT ON MY GOOD FACE.',
];

type Anlass = 'propeller' | 'knall' | 'tank' | 'glas' | 'wund' | 'luester' | 'glocke' | 'pech' | 'glueck' | 'becken' | 'dampf' | 'alarm' | 'kasten' | 'pult' | 'schacht' | 'gewicht' | 'augen' | 'kamera' | 'lager' | 'frei' | 'zuspaet' | 'auftrag' | 'lockdown' | 'leer' | 'falle' | 'regen' | 'strom' | 'jagd' | 'erlegt';
const EINMAL: Record<Anlass, string> = {
  knall: 'THAT WAS COMPANY PROPERTY. SO WAS WHOEVER STOOD NEXT TO IT.',
  tank: "YOU BROKE HIS TANK. HE WAS ASLEEP. NOW HE ISN'T.",
  becken: 'THAT FISH HAD A NAME. IT WAS THE NAME OF MY ACCOUNTANT.',
  luester: 'THAT CHANDELIER WAS VENETIAN. SO WAS THE MAN WHO CLEANED IT.',
  glocke: 'NOW THE WHOLE CITY KNOWS YOU ARE HERE. IT WILL NOT HELP.',
  pech: 'THREE OF A KIND. THE HOUSE ALWAYS WINS.',
  glueck: 'A WINNER. TAKE IT. YOU WILL NOT LIVE TO SPEND IT.',
  dampf: 'THAT WAS THE HOT WATER FOR THE WHOLE TENTH FLOOR. NOBODY THERE NEEDS IT.',
  alarm: 'THAT NOISE IS FOR YOU. SECURITY HAS NOT EATEN TODAY.',
  kasten: 'THE LIGHTS JUST FLICKERED UP HERE. DO THAT AGAIN. I LIKED IT.',
  pult: 'THOSE WERE MY GUNS. ENJOY THEM. I HAVE OTHERS.',
  augen: 'MY SCREENS ARE DARK. VERY WELL. I WILL LISTEN FOR YOU.',
  kamera: 'I WAS LOOKING THROUGH THAT ONE. YOU HAVE TIRED EYES.',
  lager: 'THAT ROOM HAD A LOCK. SO DID THE MAN WHO GUARDED IT. IN HIS JAW.',
  frei: 'YOU LET ONE GO. HOW SWEET. ALL THE DOORS DOWN THERE ARE MINE, TOO.',
  zuspaet: 'THEY CALLED FOR YOU. THEN THEY CALLED FOR THEIR MOTHER. THEN IT WAS QUIET.',
  auftrag: 'YOU FOLLOW INSTRUCTIONS. THAT IS HOW IT STARTED WITH ALL OF THEM.',
  lockdown: 'LOCK THE FLOOR. ALL OF IT. AND LEAVE THEM IN THERE WITH YOU.',
  leer: 'THAT WAS THE WHOLE SHIFT. I HAVE NOBODY LEFT TO SEND. NOT UNTIL MORNING.',
  falle: 'I TOLD THEM TO KNOCK. THEY HAVE NEVER LEARNED WHERE THE DOORS ARE.',
  regen: 'RAIN. INDOORS. I PAID EXTRA FOR THAT. MIND THE WIRES.',
  strom: 'SOMETHING SMELLS OF HAIR DOWN THERE. IT WAS IN THE SAFETY LEAFLET.',
  jagd: 'I HAVE SENT SOMEONE AFTER YOU. HE IS NOT FAST. HE NEVER HAD TO BE.',
  erlegt: 'HE HAD THIRTY YEARS OF SERVICE. I WILL MISS HIS FOOTSTEPS.',
  propeller: 'THE FAN TOOK ONE. IT WILL SNOW ON THE TWENTY-NINTH. IN PINK.',
  schacht: 'ONE OF MINE JUST TOOK THE QUICK WAY DOWN. I WILL SEND HIM UP AGAIN.',
  gewicht: 'SIX HUNDRED AND SIXTY-SIX KILOS. HE WAS STANDING IN THE WRONG PLACE FOR YEARS.',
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
  /** Auf halbem Weg, wo es keinen zweiten Kampfplatz gibt (lueftung.ts) */
  halb(): void {
    this.bald(ETAGE[this.etage]?.[1] ?? '', 0.4);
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
    const { sprengt, glas, faellt, automaten, dampf, geschuetze, gewichte, auftraege, lager, geiseln, kameras, pulte, alarm, hinterhalte, sprinkler, jaeger, propeller } = g.turm!;
    const liegt = (art: string): boolean => faellt.list.some((h) => h.unten && h.art === art);
    const geplatzt = (art: string): boolean => sprengt.list.some((s) => s.weg && s.art === art);
    const jetzt: Record<Anlass, boolean> = { tank: geplatzt('tank'), becken: geplatzt('becken'), luester: liegt('luester'), glocke: liegt('glocke'), pech: automaten.pech > 0, glueck: automaten.gespielt > automaten.pech, knall: sprengt.knalle > 0, dampf: dampf.geblasen > 0, alarm: alarm.alarme > 0, lockdown: alarm.lockdown, leer: alarm.ueberstanden > 0, falle: hinterhalte.gekommen > 0, regen: sprinkler.geregnet > 0, strom: sprinkler.getroffen > 2, jagd: jaeger.lebt, erlegt: jaeger.tot, kasten: sprengt.entladen > 0, pult: geschuetze.unser && geschuetze.list.length > 0, augen: pulte.unser && !geschuetze.list.length, kamera: kameras.tote > 0, lager: lager.offen > 0, frei: geiseln.frei > 0, zuspaet: geiseln.tot > 0, auftrag: auftraege.erledigt > 0, schacht: g.leere.lost > 0, propeller: propeller.getroffen > 0, gewicht: gewichte.getroffen > 0, glas: glas.bruch >= 8, wund: g.hp < g.maxHp * LOW_HP };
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
