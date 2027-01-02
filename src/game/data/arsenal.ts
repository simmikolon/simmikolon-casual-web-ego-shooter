// Das klassische Arsenal in Zahlen: was es an Waffen gibt, was sie fressen und was die Gegner davon fallen lassen. Wie sie schießen und laden,
// steht in weapons/arsenal.ts, wie sie aussehen, in art/waffen/arsenal/. Warum es so ist: docs/arsenal.md.
//
// Eine neue Waffe bekommt hier ihre Zeile und, wenn sie etwas anderes verschießt, ein Kaliber.
import type { RGB } from '../../gfx/renderer';

export type WaffenId = 'pistole' | 'flinte' | 'uzi' | 'plasma' | 'chaingun' | 'doppelflinte' | 'raketenwerfer' | 'plasmagewehr' | 'laser' | 'machete' | 'granatwerfer' | 'gravitation' | 'dumdum' | 'spreng' | 'superschrot';
/** Was der Granatwerfer verschießt */
export type Sorte = 'splitter' | 'riss';
export type Kaliber = 'schrot' | 'neun' | 'zelle' | 'gurt' | 'rakete' | 'kristall' | 'granate' | 'riss' | 'dumdum' | 'spreng' | 'super';

/** Wie sie schießt – einzeln oder als Paar, eine in jeder Hand */
export interface Werte {
  name: string;
  /** Pause zwischen zwei Schüssen (s) – beim Paar zwischen links und rechts – und Schaden je Kugel */
  pace: number;
  dmg: number;
  /** Laden (s): das Magazin – oder, wenn sie einzeln geladen wird, eine Patrone */
  laden: number;
  /** Rückstoß im Bild, Rütteln der Kamera */
  kick: number;
  shake: number;
  /** Mündung im Bild: so weit rechts und so weit unter dem Auge (Einheiten der Welt, eine halbe vor ihm). Beim Paar links gespiegelt */
  vorn: readonly [number, number];
}
/** Was die zweite Taste mit ihr tut: alles zünden, was draußen liegt; die fliegende Kugel platzen lassen; nur einen Lauf abfeuern; die Läufe andrehen;
 * sie werfen; das Rohr leeren, solange er drückt; die ganze Hitze auf einmal abgeben (weapons/arsenal.ts) – zielen und schwer treffen; quer durchs Bild
 * schwenken; drei auf einmal, im Fächer; sich mehrere merken und jedem eine Salve schicken (weapons/zweitschuss.ts) */
export type Zweit = 'zuendet' | 'platzt' | 'einlauf' | 'dreht' | 'wirft' | 'leert' | 'stoss' | 'zielt' | 'schwenkt' | 'faecher' | 'markiert';
export interface WaffenDef {
  /** Platz am Gürtel und Taste: 0, 1, 2, 3 … */
  platz: number;
  /** keine eigene Waffe, sondern andere Munition für diese: Sie liegt auf derselben Taste, und trägt er davon ein Paar, dann auch hiervon */
  statt?: WaffenId;
  /** null: davon hat er immer genug */
  kaliber: Kaliber | null;
  /** so viele passen in eine */
  magazin: number;
  /** so viele Schuss gibt ein Stück Munition (sonst einen) */
  je?: number;
  eine: Werte;
  /** Findet er eine zweite, trägt er beide */
  paar?: Werte;
  /** Schrot: so viele Kugeln je Schuss, so weit streuen sie (Bogenmaß), ab dieser Entfernung verlieren sie an Kraft, und so weit trägt es das Auto-Feuer.
   * `schwund`: So viel verlieren sie je Schritt, und so viel bleibt mindestens; `fuerst`: So viel davon spürt ein Fürst */
  schrot?: { zahl: number; streuung: number; nah: number; weit: number; schwund?: readonly [number, number]; fuerst?: number };
  /** Dum-Dum: Wer es überlebt, blutet noch einmal so viel (weapons/wunden.ts) */
  wunde?: number;
  /** ein einzelnes Geschoss, das stecken bleibt und dann hochgeht: `dmg` bekommt, in wem es steckt (weapons/sprengsatz.ts) */
  spreng?: boolean;
  /** So hart (Schritt je Sekunde) stößt es ihn selbst zurück */
  stoss?: number;
  /** jede Patrone wird einzeln geladen, nach jedem Schuss wird durchgeladen */
  einzeln?: boolean;
  /** ... in eine Trommel: Statt durchzuladen, rückt sie nach dem Schuss um eine Kammer weiter */
  trommel?: boolean;
  /** Dauerfeuer: Die Kugeln ziehen Leuchtspuren und wandern auseinander */
  hagel?: boolean;
  /** statt Blei fliegt eine Kugel aus Plasma: `dmg` ist ihre ganze Ladung (weapons/plasma.ts) */
  kugel?: boolean;
  /** statt Blei fliegen kleine Bolzen, die ihr Ziel suchen (weapons/bolzen.ts) */
  bolzen?: boolean;
  /** ein stehender Strahl (weapons/laser.ts): `dmg` bekommt im Takt von `pace` jeder, der darin ist. So lange (s) dauert es, bis er ganz heiß ist, und bis er
   * wieder kalt ist; `mal`: Dann schneidet er so viel tiefer */
  strahl?: { an: number; aus: number; mal: number };
  /** eine Klinge (weapons/klinge.ts): `dmg` bekommt jeder, der so nah (`weit`, dazu seine Breite) im Bogen steht (Bogenmaß, nach jeder Seite). Der dritte Hieb kommt
   * von oben und dauert so viel länger. `tempo`: So viel schneller läuft er mit ihr; `beute`: So viel mehr Munition lässt fallen, wen sie fällt */
  klinge?: { weit: number; bogen: number; dritter: { dmg: number; weit: number; bogen: number; pace: number }; tempo: number; beute: number };
  /** eine Rakete: `dmg` bekommt, wen sie trifft, die Umstehenden einen Teil davon (weapons/raketen.ts) */
  rakete?: boolean;
  /** eine Granate dieser Sorte: Sie fliegt im Bogen, prallt ab und wartet, wenn sie niemanden trifft (weapons/granaten.ts). `dmg` bekommt, wen sie berührt */
  granate?: Sorte;
  /** schwer: Er hält sie mit beiden Händen */
  beide?: boolean;
  /** drehende Läufe: So lange (s) laufen sie an und wieder aus. Schießen kann sie, sobald sie `ab` ihrer vollen Fahrt haben – je schneller, desto dichter;
   * `pace` gilt bei voller Fahrt. `last`: So viel seines Tempos kostet ihn das (weapons/laeufe.ts) */
  dreht?: { an: number; aus: number; ab: number; last: number };
  /** Läufe, die er zum Laden aufklappt: Sie feuern alle auf einmal, `schrot` gilt für alle zusammen */
  kipp?: boolean;
  /** sie sitzt nicht rechts, sondern in der Mitte */
  mitte?: boolean;
  /** Die zweite Taste: `name` steht auf dem Knopf des Touchscreens, `sagt` am Fadenkreuz, wenn er sie zum ersten Mal in der Hand hat. Mit anderer Munition
   * (`statt`) gilt, was bei der Waffe selbst steht */
  zweit?: { art: Zweit; name: string; sagt: string };
  /** Farbe ihrer Anzeige und ihres Fundstücks */
  col: RGB;
  /** ein Satz, wenn er sie findet */
  sagt: string;
}

export const WAFFEN: Record<WaffenId, WaffenDef> = {
  // (sie hat er von Anfang an, sie kostet nichts, und sie wird nie leer)
  machete: {
    platz: 0,
    kaliber: null,
    magazin: 1,
    eine: { name: 'MACHETE', pace: 0.38, dmg: 2.5, laden: 1, kick: 0, shake: 0, vorn: [0.1, -0.05] },
    klinge: { weit: 1.95, bogen: 0.95, dritter: { dmg: 7, weit: 2.3, bogen: 0.3, pace: 1.55 }, tempo: 1.1, beute: 3 },
    zweit: { art: 'wirft', name: 'THROW', sagt: 'THROWS IT' },
    col: [0.93, 0.87, 0.7],
    sagt: 'COME CLOSE, LOSE A LIMB',
  },
  pistole: {
    platz: 1,
    kaliber: null,
    magazin: 12,
    eine: { name: 'PISTOL', pace: 0.29, dmg: 1.6, laden: 1.15, kick: 1, shake: 0.16, vorn: [0.15, -0.115] },
    paar: { name: 'TWIN PISTOLS', pace: 0.24, dmg: 1.7, laden: 1.6, kick: 1, shake: 0.16, vorn: [0.19, -0.12] },
    zweit: { art: 'zielt', name: 'AIM', sagt: '(HOLD): AIMS AND HITS HARD' },
    col: [0.72, 0.82, 1],
    sagt: 'ONE IN EACH HAND',
  },
  // (Bleikugeln, vorn kreuzweise eingesägt: Sie pilzen auf und bleiben stecken. In die Magazine passen genauso viele)
  dumdum: {
    platz: 1,
    statt: 'pistole',
    kaliber: 'dumdum',
    magazin: 12,
    eine: { name: 'DUM-DUM ROUNDS', pace: 0.29, dmg: 2.3, laden: 1.15, kick: 1.35, shake: 0.24, vorn: [0.15, -0.115] },
    paar: { name: 'DUM-DUM ROUNDS', pace: 0.24, dmg: 2.3, laden: 1.6, kick: 1.35, shake: 0.24, vorn: [0.19, -0.12] },
    wunde: 2,
    col: [1, 0.64, 0.42],
    sagt: 'ONE HIT, AND THEY BLEED OUT',
  },
  flinte: {
    platz: 2,
    kaliber: 'schrot',
    magazin: 8,
    eine: { name: 'SHOTGUN', pace: 0.84, dmg: 0.9, laden: 0.4, kick: 2.2, shake: 0.5, vorn: [0.11, -0.09] },
    schrot: { zahl: 9, streuung: 0.1, nah: 5, weit: 9 },
    einzeln: true,
    beide: true,
    zweit: { art: 'leert', name: 'UNLOAD', sagt: '(HOLD): EMPTIES THE WHOLE TUBE' },
    col: [0.42, 0.9, 0.58],
    sagt: 'UP CLOSE, NOTHING STAYS STANDING',
  },
  // (sie sind länger als Schrot: Ins Rohr passen nur sechs)
  spreng: {
    platz: 2,
    statt: 'flinte',
    kaliber: 'spreng',
    magazin: 6,
    eine: { name: 'EXPLOSIVE SLUGS', pace: 0.9, dmg: 7, laden: 0.42, kick: 2.7, shake: 0.5, vorn: [0.11, -0.09] },
    spreng: true,
    einzeln: true,
    beide: true,
    col: [1, 0.6, 0.12],
    sagt: 'IT STICKS. IT TICKS. IT KILLS.',
  },
  uzi: {
    platz: 3,
    kaliber: 'neun',
    magazin: 32,
    eine: { name: 'UZI', pace: 0.076, dmg: 0.62, laden: 1.3, kick: 0.34, shake: 0.05, vorn: [0.14, -0.105] },
    paar: { name: 'TWIN UZIS', pace: 0.044, dmg: 0.62, laden: 1.8, kick: 0.34, shake: 0.05, vorn: [0.185, -0.115] },
    hagel: true,
    zweit: { art: 'schwenkt', name: 'SWEEP', sagt: 'SWEEPS ALL ACROSS YOUR VIEW' },
    col: [1, 0.76, 0.34],
    sagt: 'SPRAY AND SLAY',
  },
  plasma: {
    platz: 4,
    kaliber: 'zelle',
    magazin: 10,
    eine: { name: 'PLASMA CANNON', pace: 0.52, dmg: 7, laden: 1.7, kick: 2.4, shake: 0.42, vorn: [0.11, -0.08] },
    kugel: true,
    beide: true,
    zweit: { art: 'platzt', name: 'BURST', sagt: 'BURSTS THE ORB' },
    col: [0.2, 0.84, 1],
    sagt: "THE DYING WON'T EVEN SLOW IT DOWN",
  },
  chaingun: {
    platz: 5,
    kaliber: 'gurt',
    magazin: 90,
    eine: { name: 'CHAINGUN', pace: 0.05, dmg: 0.85, laden: 2.5, kick: 0.5, shake: 0.1, vorn: [0.1, -0.075] },
    hagel: true,
    beide: true,
    dreht: { an: 0.65, aus: 1.2, ab: 0.35, last: 0.3 },
    zweit: { art: 'dreht', name: 'SPIN UP', sagt: 'SPINS UP THE BARRELS' },
    col: [0.98, 0.9, 0.66],
    sagt: 'LET IT SPIN, THEN REAP',
  },
  doppelflinte: {
    platz: 6,
    kaliber: 'schrot',
    magazin: 2,
    eine: { name: 'DOUBLE-BARREL', pace: 0.35, dmg: 0.85, laden: 1.25, kick: 3.2, shake: 0.85, vorn: [0, -0.1] },
    schrot: { zahl: 20, streuung: 0.17, nah: 4, weit: 6.5 },
    kipp: true,
    beide: true,
    mitte: true,
    zweit: { art: 'einlauf', name: 'ONE BARREL', sagt: 'FIRES JUST ONE BARREL' },
    col: [0.56, 0.9, 0.16],
    sagt: 'BOTH BARRELS AT ONCE',
  },
  superschrot: {
    platz: 6,
    statt: 'doppelflinte',
    kaliber: 'super',
    magazin: 2,
    eine: { name: 'SUPER SHELLS', pace: 0.4, dmg: 0.95, laden: 1.4, kick: 4.4, shake: 1.3, vorn: [0, -0.1] },
    schrot: { zahl: 46, streuung: 0.52, nah: 2.4, weit: 4.2, schwund: [0.24, 0.1], fuerst: 0.45 },
    kipp: true,
    beide: true,
    mitte: true,
    stoss: 8,
    col: [1, 0.42, 0.88],
    sagt: 'TWO STEPS AHEAD, NOTHING IS LEFT',
  },
  raketenwerfer: {
    platz: 7,
    kaliber: 'rakete',
    magazin: 5,
    eine: { name: 'ROCKET LAUNCHER', pace: 0.95, dmg: 26, laden: 0.62, kick: 3.4, shake: 0.6, vorn: [0.11, -0.08] },
    rakete: true,
    einzeln: true,
    trommel: true,
    beide: true,
    zweit: { art: 'faecher', name: 'SPREAD', sagt: 'FIRES THREE ROCKETS AT ONCE' },
    col: [1, 0.52, 0.14],
    sagt: 'ONE ROCKET, ONE CRATER',
  },
  // (er teilt sich die Taste mit dem Raketenwerfer: noch einmal drücken wechselt zwischen beiden)
  granatwerfer: {
    platz: 7,
    kaliber: 'granate',
    magazin: 6,
    eine: { name: 'GRENADE LAUNCHER', pace: 0.55, dmg: 11, laden: 0.5, kick: 2.6, shake: 0.36, vorn: [0.11, -0.08] },
    granate: 'splitter',
    einzeln: true,
    trommel: true,
    beide: true,
    zweit: { art: 'zuendet', name: 'DETONATE', sagt: 'SETS OFF ALL GRENADES' },
    col: [1, 0.9, 0.2],
    sagt: 'WHAT IT MISSES, IT MINES',
  },
  // (derselbe Werfer, nur stecken Gravitationsgranaten darin. Schwer
  // sind sie: In die Trommel passen nur drei. `dmg` nimmt der Riss jedem, der in seiner Mitte ist, und zwar im Takt: weapons/riss.ts)
  gravitation: {
    platz: 7,
    statt: 'granatwerfer',
    kaliber: 'riss',
    magazin: 3,
    eine: { name: 'GRAVITY GRENADES', pace: 0.9, dmg: 2.1, laden: 0.62, kick: 2.9, shake: 0.4, vorn: [0.11, -0.08] },
    granate: 'riss',
    einzeln: true,
    trommel: true,
    beide: true,
    col: [0.7, 0.46, 1],
    sagt: 'THEY TEAR A HOLE, AND EVERYTHING FALLS IN',
  },
  plasmagewehr: {
    platz: 8,
    kaliber: 'zelle',
    magazin: 40,
    je: 4,
    eine: { name: 'PLASMA RIFLE', pace: 0.1, dmg: 1.4, laden: 1.5, kick: 0.6, shake: 0.06, vorn: [0.115, -0.08] },
    bolzen: true,
    beide: true,
    zweit: { art: 'markiert', name: 'LOCK ON', sagt: '(HOLD): LOCKS ON TO MANY TARGETS' },
    col: [0.36, 0.54, 1],
    sagt: 'ITS BOLTS HUNT DOWN THEIR PREY',
  },
  laser: {
    platz: 9,
    kaliber: 'kristall',
    magazin: 90,
    eine: { name: 'LASER', pace: 0.05, dmg: 0.42, laden: 1.9, kick: 0.24, shake: 0.03, vorn: [0.11, -0.08] },
    strahl: { an: 1.5, aus: 0.9, mal: 2.3 },
    beide: true,
    zweit: { art: 'stoss', name: 'PULSE', sagt: 'RELEASES ALL ITS HEAT AT ONCE' },
    col: [0.34, 1, 0.38],
    sagt: 'THE LONGER IT BURNS, THE DEEPER IT CUTS',
  },
};
/** Die Sorten des Granatwerfers: so weit (Schritt) wirkt eine, so nah darf ihr einer kommen, wenn sie liegt, um so viel darf sie ihn im Flug verfehlen (beides
 * neben seiner Breite), und in dieser Farbe leuchtet und blinkt sie. Was sie tut, steht in weapons/granaten.ts (WIRKUNG) */
export const GRANATEN: Record<Sorte, { weite: number; nah: number; streift: number; col: RGB }> = {
  splitter: { weite: 2.7, nah: 0.85, streift: 0, col: [1, 0.86, 0.3] },
  riss: { weite: 5.2, nah: 2.3, streift: 0.5, col: [0.66, 0.42, 1] },
};
/** Die Waffe selbst, gleich, welche Munition darin steckt */
export const stamm = (id: WaffenId): WaffenId => WAFFEN[id].statt ?? id;
/** Brennt in ihr Pulver? (Dann raucht sie, und die Anzeige zeigt Messing) */
export const pulver = (d: WaffenDef): boolean => !d.kugel && !d.bolzen && !d.strahl && !d.klinge;
/** Ist eine leer, greift er von selbst zu der ersten hier, für die er noch etwas hat: erst, was überall trifft (und geht ihm nur die besondere Munition aus,
 * lädt er die gewöhnliche) */
export const GREIFT_ZU: readonly WaffenId[] = ['chaingun', 'plasmagewehr', 'laser', 'plasma', 'uzi', 'raketenwerfer', 'granatwerfer', 'spreng', 'doppelflinte', 'flinte', 'superschrot', 'gravitation', 'dumdum', 'pistole'];
export const WAFFEN_IDS = (Object.keys(WAFFEN) as WaffenId[]).sort((a, b) => WAFFEN[a].platz - WAFFEN[b].platz);

/** `selten`: besondere Munition – sie liegt nur in jeder dritten Schachtel (JEDE), und geht sie zur Neige, schlägt der Radar nicht an */
export const KALIBER: Record<Kaliber, { name: string; /** höchstens so viel trägt er */ most: number; /** in einer Schachtel, bei der ersten Waffe dabei, vom Altar nach jeder Welle */ box: number; start: number; altar: number; selten?: boolean; col: RGB }> = {
  schrot: { name: 'SHELLS', most: 48, box: 6, start: 16, altar: 8, col: [0.42, 0.9, 0.58] },
  neun: { name: '9 MM', most: 384, box: 40, start: 96, altar: 64, col: [1, 0.76, 0.34] },
  zelle: { name: 'PLASMA', most: 60, box: 5, start: 20, altar: 10, col: [0.2, 0.84, 1] },
  gurt: { name: 'BELT', most: 270, box: 24, start: 90, altar: 36, col: [0.98, 0.9, 0.66] },
  rakete: { name: 'ROCKETS', most: 20, box: 2, start: 10, altar: 4, col: [1, 0.52, 0.14] },
  granate: { name: 'GRENADES', most: 24, box: 3, start: 12, altar: 6, col: [1, 0.9, 0.2] },
  riss: { name: 'GRAVITY', most: 6, box: 1, start: 3, altar: 2, selten: true, col: [0.7, 0.46, 1] },
  dumdum: { name: 'DUM-DUM', most: 60, box: 8, start: 24, altar: 12, selten: true, col: [1, 0.64, 0.42] },
  spreng: { name: 'EXPLOSIVE', most: 24, box: 4, start: 12, altar: 4, selten: true, col: [1, 0.6, 0.12] },
  super: { name: 'SUPER SHELLS', most: 16, box: 2, start: 6, altar: 4, selten: true, col: [1, 0.42, 0.88] },
  kristall: { name: 'CRYSTAL', most: 270, box: 24, start: 90, altar: 36, col: [0.34, 1, 0.38] },
};
/** So viel Leben muss fallen, bis wieder eine Schachtel dabei ist */
export const BOX_HP = 24;
/** ... und jede wievielte davon besondere Munition ist, sobald er welche brauchen kann */
export const JEDE = 3;

/** Wann der Altar welche Waffe hergibt: `welle` ist geschafft; halbe heißen: mitten in der nächsten (0.5 = mitten in der ersten) */
export const GABEN: readonly { welle: number; id: WaffenId }[] = [
  { welle: 0.5, id: 'pistole' },
  { welle: 1, id: 'flinte' },
  { welle: 1.5, id: 'dumdum' },
  { welle: 2, id: 'uzi' },
  { welle: 2.5, id: 'spreng' },
  { welle: 3, id: 'doppelflinte' },
  { welle: 3.5, id: 'superschrot' },
  { welle: 4, id: 'plasma' },
  { welle: 4.5, id: 'uzi' },
  { welle: 5, id: 'plasmagewehr' },
  { welle: 5.5, id: 'granatwerfer' },
  { welle: 6, id: 'chaingun' },
  { welle: 6.5, id: 'laser' },
  { welle: 7, id: 'raketenwerfer' },
  { welle: 7.5, id: 'gravitation' },
];

/** Womit man ab der zweiten Arena antreten kann, neben Pistole und Machete: eine für die Nähe, eine für überall, eine für ganze Reihen */
export const STARTWAFFEN: readonly WaffenId[] = ['flinte', 'uzi', 'plasma'];
/** ... im Klosterhof nicht: Dort lernt man sie eine nach der anderen kennen */
export const waehltStart = (arena: string): boolean => arena !== 'gruft';
/** Dort kommt alles früher: jede halbe Welle etwas, die schweren zuerst und die besondere Munition danach. Was er gewählt hat, fällt heraus, und der Rest rückt auf */
const FOLGE: readonly WaffenId[] = [
  'pistole', 'flinte', 'uzi', 'plasma', 'chaingun', 'raketenwerfer', 'doppelflinte', 'laser', 'spreng', 'plasmagewehr', 'granatwerfer', 'uzi', 'dumdum', 'gravitation', 'superschrot',
];
export const gabenNach = (start: WaffenId): typeof GABEN => FOLGE.filter((_, i) => i !== FOLGE.indexOf(start)).map((id, i) => ({ welle: (i + 1) / 2, id }));

/** Schwere Munition (Segen): so viel mehr Schaden, so viel langsamer */
export const SCHWER = { dmg: 1.35, pace: 1.12 };
/** Overdrive: so viel schneller, und kein Schuss kostet etwas */
export const WAHN = 0.72;
