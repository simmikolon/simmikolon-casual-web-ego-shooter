// Menüs und Steuerung (src/app/): Titel, Arena- und Stufenwahl, Einstellungen, Pause, Segenswahl, Tod, zurück in den
// Titel, Freischalten, globale Tasten, Laufen und Drehen – ohne Bot, mit echten Tasten, Klicks und Berührungen.
// Der Differenzlauf misst dabei den ganzen Ablauf der Hauptschleife (Zeile „title ~…“ am Ende jeder Messung).
//
// `ist(…)` schlägt fehl, wenn das Szenario nicht dort ist, wo es sein soll. Stellen im HUD: Abstand von der Bildmitte,
// Zeile (0–240) – sie stehen so in hud/titel.ts (BAR_Y, NAME_Y, GRAVE_Y, TABLE_Y, GO_Y), hud/pforte.ts (ANSWER_Y), hud/brut.ts (ROW_Y, ARROW_Y),
// hud/einstellungen.ts (TAB_Y, SET_Y) und hud.ts (DEAD_Y, PAUSE_Y, PICK_Y).
import { gilt, LADEN, schrei, SCHUB } from './lib/trupp.mjs';

const START = ['frames', 10, 10];
const BILD = [['frames', 1, 1], ['shot']];
const watch = ['core', 'perkList.length', 'boons', 'dash.t|dashT', 'discharge.count'];
/** ... und im Raum der Brut, in dem es weder Segen noch Wellen gibt */
const BRUT_WERTE = ['core', 'kills', 'enemies.length', 'gang.bodies.length'];
const t = (code, n) => ['taste', code, n];
const ist = (wenn) => ['eval', gilt(wenn, 'h.texts()')];
const modus = (m) => ist(`h.mode() === '${m}'`);
const liest = (...texte) => ist(texte.map((x) => `h.reads(${JSON.stringify(x)})`).join(' && '));
const merkt = (k, v) => ist(`h.stored('${k}') === ${v === null ? 'null' : `'${v}'`}`);
const tu = (js) => ['eval', `(g, h) => { ${js} return 0; }`];

// ---- Stellen
const TITEL = { start: [0, 132], brut: [0, 156], einstellungen: [0, 180], daneben: [170, 174] };
const ARENEN = { zurueck: [-134, 33], vor: [134, 33], grab: (i) => [(i - 3.5) * 27, 95], stufe: (i) => [0, 129 + 13 * i], heim: [-91, 206], kampf: [35, 206], daneben: [170, 150] };
/** Der Raum der Brut: Pfeile links und rechts von ihm, er selbst, die Zeilen unter der Tafel */
const BRUT = { zurueck: [-193, 122], vor: [-20, 122], ihn: [-107, 130], toeten: [93, 173], kampf: [93, 197], heim: [93, 221], daneben: [93, 100] };
/** Der elfte in der Reihe: Er zerplatzt, statt zu fallen */
const LANGFINGER = 10;
const PAUSE = { weiter: [0, 79], einstellungen: [0, 104], titel: [0, 122], daneben: [170, 79] };
const TOD = { nochmal: [0, 163], arena: [80, 186], arenaZurueck: [0, 186], grad: [80, 202], leichter: [0, 202], titel: [0, 218] };
const SEGEN = (i) => [0, 78 + 37 * i];
const PFORTE = { ja: [0, 158], nein: [0, 194], daneben: [170, 120] };
const REITER = (i) => [[-92, -26, 38, 89][i], 53];
/** Zeile i des Einstellungsmenüs (ab 1): links/rechts die Pfeile, dazwischen die Leiste, links außen der Name */
const ZEILE = (i) => ({ links: [15, 73 + (i - 1) * 14], rechts: [107, 73 + (i - 1) * 14], leiste: (k) => [25 + 45 * k, 73 + (i - 1) * 14], name: [-80, 73 + (i - 1) * 14] });
/** Zeilen je Seite, die Reiterleiste eingerechnet (Spiel mit der Maus, mit dem Finger eine mehr; Controller, Bild, Shader) */
const SEITEN = [5, 4, 10, 9];

/** von der Startseite über die Arenen in die Partie: mit Tasten bzw. mit Klick oder Finger */
const LOS = [t('Enter'), t('Enter')];
const los = (auf) => [auf(TITEL.start), auf(ARENEN.kampf)];
/** von der Startseite zu den Arenen, bis alles steht und zu lesen ist */
const STEHT = ['frames', 40, 40];
const ZU_DEN_ARENEN = [t('Enter'), STEHT];

/** die Brut bleibt weg, und der Spieler hält alles aus – hier geht es um die Menüs */
const ruhig = tu('const D = g.director; D.off = true; g.enemies.length = 0; g.pickups.length = 0; g.hp = g.maxHp;');
/** ein Leben, dann der Tod (mit Punkten und Zeit) */
const stirb = (punkte, zeit) => tu(`g.score = ${punkte}; g.time = ${zeit}; g.lives = 0; g.die();`);
const segen = tu("g.choice = ['vamp', 'thorn', 'phoenix'];");
/** ein gestelltes Gamepad, wie der Browser es meldet: druck(0, 12) hält A und Steuerkreuz hoch, druck() lässt alles los */
const GAMEPAD = tu("window.pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), vibrationActuator: { playEffect: (t, p) => (window.__spy.mark('rumms', t, p), Promise.resolve()) } }; navigator.getGamepads = () => [window.pad]; window.druck = (...b) => window.pad.buttons.forEach((x, i) => (x.pressed = b.includes(i)));");
/** ... drücken und wieder loslassen */
const knoepfe = (...b) => b.flatMap((x) => [tu(`druck(${x});`), ['frames', 1, 1], tu('druck();'), ['frames', 1, 1]]);
/** der Altar bietet Pakte an: Eile und Übermacht */
const pakt = tu("g.pact.offer = [{ id: 'haste', wage: 'life' }, { id: 'host', wage: 'boon' }];");

/** dasselbe Menü mit der Maus und mit dem Finger: je ein Fall */
const beide = (name, rest, bau) =>
  [
    ['Klicks', 'klick', { fang: true }],
    ['Finger', 'tipp', { touch: true }],
  ].map(([wie, art, dazu]) => ({ name: `${name} (${wie})`, watch, ...dazu, ...rest, steps: bau((p) => [art, ...p], art) }));

/** alle Zeilen der Einstellungen mit Tasten: jede einmal vor und zurück, dann bestätigen */
const zeilen = (n) => Array.from({ length: n - 2 }, () => [t('KeyS'), t('KeyD'), t('ArrowLeft'), t('KeyA'), t('ArrowRight'), t('Enter'), t('Space')]).flat();

/** die Antwort liegt im Reiter, nicht im Speicher */
const abgewiesen = (ja) => ist(`(sessionStorage.getItem('neongruft.pforte') !== null) === ${ja}`);

export default [
  // ---------------------------------------------------------------- Pforte (beim Testen steht sie offen; ?pforte schließt sie)
  {
    name: 'pforte: Tasten, ja',
    url: '?pforte&vorspann',
    watch,
    steps: [
      START, modus('title'), liest('DIESES SPIEL IST ERST AB 18 JAHREN.', 'ICH BIN 18', 'NOCH NICHT', 'IMPRESSUM', 'DATENSCHUTZ'), ist("!h.reads('SPIEL STARTEN')"), ...BILD,
      // die ersten Augenblicke gilt noch keine Antwort, und keine Taste führt an ihr vorbei
      t('Enter'), merkt('alter', null), ['frames', 20, 20],
      t('KeyO'), t('KeyP'), t('KeyQ'), t('Escape'), modus('title'), liest('ICH BIN 18'), merkt('alter', null),
      t('KeyS'), t('ArrowDown'), t('KeyW'), t('ArrowUp'), t('Enter'), merkt('alter', '18'), abgewiesen(false),
      // sie geht auf, dahinter läuft der Vorspann
      ['frames', 30, 10], ...BILD, ist("!h.reads('ICH BIN 18') && !h.reads('IMPRESSUM')"), ['frames', 60, 20], ist("!h.reads('SPIEL STARTEN')"), ['frames', 240, 40], liest('SPIEL STARTEN', 'IMPRESSUM'),
    ],
  },
  {
    name: 'pforte: Tasten, noch nicht',
    url: '?pforte',
    watch,
    steps: [
      START, ['frames', 20, 20], t('KeyS'), t('Space'), merkt('alter', null), abgewiesen(true), ['frames', 60, 20], liest('KEHR UM', 'IMPRESSUM'), ...BILD,
      ...['Enter', 'Space', 'KeyW', 'KeyO', 'Escape', 'KeyQ'].map((k) => t(k)), ['frames', 60, 30], liest('KEHR UM'), ist("!h.reads('SPIEL STARTEN')"), merkt('alter', null),
    ],
  },
  ...beide('pforte', { url: '?pforte' }, (auf, art) => [
    START, ['frames', 20, 20],
    auf(PFORTE.daneben), merkt('alter', null),
    ...(art === 'klick' ? [['zeiger', ...PFORTE.nein], ...BILD, ['zeiger', ...PFORTE.ja], auf(PFORTE.ja), merkt('alter', '18'), ['frames', 100, 50], liest('SPIEL STARTEN')] : [auf(PFORTE.nein), merkt('alter', null), ['frames', 60, 30], auf(PFORTE.ja), auf(PFORTE.nein), liest('KEHR UM')]),
    ist("h.did('fang') === 0"),
  ]),

  // ---------------------------------------------------------------- Vorspann
  {
    name: 'vorspann: läuft durch',
    url: '?vorspann',
    watch,
    steps: [START, modus('title'), ist("!h.reads('SPIEL STARTEN')"), ['frames', 60, 20], ...BILD, ['frames', 60, 20], ...BILD, ['frames', 40, 10], ...BILD, ist("!h.reads('SPIEL STARTEN')"), ['frames', 60, 20], liest('SPIEL STARTEN', 'EINSTELLUNGEN'), ...BILD, ...LOS, modus('playing'), ['frames', 5, 5]],
  },
  // jede Eingabe überspringt ihn – und tut sonst nichts
  ...[
    ['Taste', t('Enter'), {}],
    ['Klick', ['klick', ...TITEL.start], { fang: true }],
    ['Finger', ['tipp', ...TITEL.start], { touch: true }],
  ].map(([wie, was, dazu]) => ({ name: `vorspann: überspringen (${wie})`, url: '?vorspann', watch, ...dazu, steps: [START, ['frames', 60, 20], was, modus('title'), STEHT, liest('SPIEL STARTEN'), ist("!h.reads('KAMPF') && h.did('fang') === 0"), ...BILD] })),
  {
    // ohne Blut: auch der letzte Schlag lässt keines fließen
    name: 'vorspann: ohne Blut',
    url: '?vorspann',
    watch,
    store: { blut: 0 },
    steps: [START, ['frames', 160, 40], ...BILD, ['frames', 80, 20], liest('SPIEL STARTEN'), ...BILD],
  },

  // ---------------------------------------------------------------- Titel: Startseite und Arenen
  {
    name: 'titel: Tasten, gesperrte Arena, Stufen',
    url: '?',
    watch,
    fang: true,
    steps: [
      START,
      modus('title'),
      liest('SPIEL STARTEN', 'EINSTELLUNGEN'),
      ...BILD,
      // Menü hinauf und hinab, über beide Enden; Arena und Stufe wählt man hier noch nicht
      t('KeyS'), t('ArrowDown'), t('KeyS'), t('KeyW'), t('ArrowUp'), t('KeyW'),
      t('ArrowRight'), t('Digit4'), merkt('wahl', null), merkt('diff', null),
      ...ZU_DEN_ARENEN,
      liest('DER KLOSTERHOF', 'NOVIZE', 'PILGER', 'TEMPLER', 'MÄRTYRER', 'BESTZEIT', 'KAMPF'),
      ...BILD,
      // die nächste Arena ist gesperrt: Vorgeschmack, kein Start, nichts gemerkt
      t('ArrowRight'), STEHT,
      liest('DER MAHLSTROM', 'SCHAFFE WELLE 8', 'GESPERRT'),
      merkt('wahl', null),
      t('Enter'),
      ist("h.mode() === 'title' && h.did('ton.denied') === 1"),
      ['frames', 70, 10],
      ...BILD,
      t('Space'),
      t('KeyA'),
      merkt('wahl', '0'),
      // rückwärts über den Anfang hinaus, und wieder vor
      t('ArrowLeft'), STEHT,
      liest('DAS SONNENGRAB'),
      t('KeyD'), STEHT,
      liest('DER KLOSTERHOF'),
      // Schwierigkeitsgrad: hinab wird es härter, über beide Enden; Ziffern gelten auch
      t('KeyS'), merkt('diff', '2'), t('ArrowDown'), t('ArrowDown'), merkt('diff', '0'), t('KeyW'), merkt('diff', '3'), t('ArrowUp'), t('ArrowUp'), merkt('diff', '1'),
      t('Digit4'), merkt('diff', '3'), t('Numpad1'), merkt('diff', '0'), t('Digit1'), t('Digit2'), t('Digit3'),
      ...BILD,
      // zurück auf die Startseite, auf beiden Tasten
      t('Escape'), STEHT, liest('SPIEL STARTEN'), t('Enter'), t('KeyQ'), modus('title'),
      // Einstellungen und zurück
      t('KeyS', 2), t('Enter'), modus('settings'), t('Escape'), modus('title'),
      t('KeyO'), modus('settings'), t('KeyO'), modus('title'),
      // ... auch von den Arenen aus: man kommt dort wieder heraus. Dann das Spiel
      t('KeyW', 2), t('Enter'), t('KeyO'), modus('settings'), t('Escape'), modus('title'), STEHT, liest('KAMPF'),
      t('Enter'), modus('playing'),
      ist("h.did('fang') === 1 && h.did('helm.reset') === 1"),
      ['frames', 20, 10],
    ],
  },
  ...beide('titel', { url: '?' }, (auf, art) => [
    START,
    auf(TITEL.start),
    auf(ARENEN.vor), STEHT, liest('DER MAHLSTROM'),
    auf(ARENEN.kampf), ist("h.mode() === 'title' && h.did('ton.denied') === 1"), ['frames', 5, 5],
    auf(ARENEN.zurueck), merkt('wahl', '0'),
    auf(ARENEN.zurueck), STEHT, liest('DAS SONNENGRAB'), auf(ARENEN.vor), STEHT, liest('DER KLOSTERHOF'),
    // die Grabsteine führen gleich hin
    auf(ARENEN.grab(3)), STEHT, liest('DAS BEINHAUS'), auf(ARENEN.grab(0)), STEHT, liest('DER KLOSTERHOF'),
    auf(ARENEN.stufe(2)), merkt('diff', '2'), auf(ARENEN.stufe(0)), auf(ARENEN.stufe(0)), merkt('diff', '0'), auf(ARENEN.stufe(3)), merkt('diff', '3'), auf(ARENEN.stufe(1)),
    auf(ARENEN.daneben), modus('title'),
    ...BILD,
    auf(ARENEN.heim), STEHT, liest('SPIEL STARTEN'),
    auf(TITEL.daneben), modus('title'),
    auf(TITEL.einstellungen), modus('settings'), auf(ZEILE(SEITEN[0] - 1 + (art === 'tipp' ? 1 : 0)).name), modus('title'),
    ...BILD,
    ...(art === 'klick' ? [['zeiger', ...TITEL.start], ['zeiger', ...TITEL.einstellungen], ...BILD, ['zeiger', ...TITEL.daneben], ['zeiger', ...TITEL.start]] : []),
    auf(TITEL.start), modus('title'),
    ...(art === 'klick' ? [['zeiger', ...ARENEN.stufe(3)], ['zeiger', ...ARENEN.grab(4)], ...BILD, ['zeiger', ...ARENEN.vor], ['zeiger', ...ARENEN.heim], ...BILD, ist("h.did('fang') === 0")] : []),
    auf(ARENEN.kampf), modus('playing'),
    ist(`h.did('fang') === ${art === 'klick' ? 1 : 0}`),
    ['frames', 20, 10],
    ...BILD,
  ]),
  {
    // jede Arena einmal als Hintergrund des Titels: ihr Licht, ihre Kulisse und ihr Klang
    name: 'titel: alle Arenen offen (?unlock)',
    url: '?unlock',
    watch,
    steps: [START, t('Enter'), ...Array.from({ length: 8 }, (_, i) => [t('KeyD'), ['frames', 30, 15], merkt('wahl', String((i + 1) % 8))]).flat(), t('KeyA'), ...BILD, t('Enter'), modus('playing'), ['frames', 20, 10]],
  },
  {
    // die Maus ist im Titel noch gefangen: ein Klick hat dann keine Stelle und führt die markierte Zeile aus
    name: 'titel: Klick ohne Zeiger',
    url: '?',
    watch,
    fang: true,
    steps: [START, tu("document.getElementById('game').requestPointerLock();"), ['frames', 2, 1], ['klick', 0, 20], modus('title'), t('KeyS'), merkt('diff', '2'), ['maus', 5, 3], ['klick', 0, 20], modus('playing'), ['frames', 5, 5]],
  },

  // ---------------------------------------------------------------- Der Raum der Brut
  {
    name: 'brut: Tasten',
    url: '?',
    watch: BRUT_WERTE,
    fang: true,
    store: { 'erlegt.grunt': 1284 },
    steps: [
      // (die Taste, mit der man hereinkommt, schießt noch nicht, auch wenn man sie hält)
      START, t('KeyS'), ['halte', 'Enter'], modus('brut'), STEHT, ist('g.enemies[0].hp === g.enemies[0].maxHp'), ['lasse', 'Enter'],
      liest('GHUL', 'LEICHENFRESSER OHNE BAUCH', 'AB WELLE 1', 'IM KAMPF ERLEGT', '1.284', 'TÖTEN', 'KÄMPFEN', 'ZURÜCK', '1/30'), ist("h.did('fang') === 0"), ...BILD,
      // links/rechts blättert, über beide Enden
      t('ArrowRight'), STEHT, liest('IRRLICHT', '2/30'), t('KeyA'), t('ArrowLeft'), STEHT, liest('SONNENFRESSER', '30/30'), ...BILD, t('KeyD'), STEHT, liest('GHUL'),
      // drei Schüsse, und er liegt da (und sein Arm daneben); dann kommt der Nächste. Gezählt wird das nicht
      ...Array.from({ length: 3 }, () => [t('Space'), ['frames', 12, 6]]).flat(), ist('g.gang.bodies.length === 2 && g.kills === 0'), ...BILD, ['frames', 150, 50], ist('g.enemies.length === 1'), merkt('erlegt.grunt', '1284'),
      // wer die Taste hält, schießt weiter – auch auf den Nächsten
      ['halte', 'Enter'], ['frames', 240, 40], ['lasse', 'Enter'], ist('g.gang.bodies.length > 2'), ...BILD,
      // hinauf und hinab, über beide Enden; dann der Kampf: er lebt, und man ist bewaffnet
      t('KeyW'), t('ArrowUp'), t('KeyS'), t('ArrowDown'), t('KeyS'), t('Enter'), modus('playing'), ist("h.did('fang') === 1 && g.enemies.length === 0"), ['frames', 90, 30], ist('g.enemies.length === 1'), liest('GHUL', 'ERLEGT 0'), ...BILD,
      // sterben kann man hier nicht, und auch das zählt nicht
      tu('g.lives = 0; g.hp = 1; g.hurt(500, g.x + 1, g.z);'), ['frames', 5, 5], ist("h.mode() === 'playing' && g.hp > 1 && !g.dead"),
      tu('for (const e of g.enemies) g.kill(e, true);'), ['frames', 200, 50], liest('ERLEGT 1'), ist("g.enemies.filter((e) => e.state !== 4).length === 2 && g.pickups.length === 0 && !g.choice"), merkt('erlegt.grunt', '1284'), ...BILD,
      // die Pause führt zur Tafel zurück, und die auf die Startseite
      t('KeyP'), modus('paused'), liest('GHUL', 'WEITER', 'ZUR TAFEL'), ist("!h.reads('HAUPTMENÜ')"), ...BILD, t('Enter'), modus('playing'), ['frames', 5, 5], t('KeyP'), t('KeyS', 2), t('Enter'), modus('brut'), STEHT, liest('GHUL'),
      t('KeyD'), t('Escape'), modus('title'), STEHT, liest('SPIEL STARTEN'), t('Enter'), modus('brut'), STEHT, liest('IRRLICHT'), t('KeyW'), t('Enter'), modus('title'),
      ist("h.stored('abest@pilger') === null && h.stored('open.mahlstrom') === null"),
    ],
  },
  ...beide('brut', { url: '?', watch: BRUT_WERTE }, (auf, art) => [
    START, auf(TITEL.brut), modus('brut'), STEHT, liest('GHUL'),
    auf(BRUT.vor), auf(BRUT.vor), STEHT, liest('WICHT', '3/30'), auf(BRUT.zurueck), auf(BRUT.zurueck), STEHT, liest('GHUL', '1/30'), auf(BRUT.daneben), modus('brut'), ist('g.gang.bodies.length === 0'),
    // auf ihn, und auf den Knopf
    auf(BRUT.ihn), ['frames', 12, 12], auf(BRUT.toeten), ['frames', 12, 12], auf(BRUT.ihn), ['frames', 12, 12], ist('g.gang.bodies.length === 2'), ...BILD,
    ...(art === 'klick' ? [['zeiger', ...BRUT.kampf], ...BILD, ['zeiger', ...BRUT.vor], ...BILD, ['zeiger', ...BRUT.heim]] : []),
    ist("h.did('fang') === 0"),
    auf(BRUT.kampf), modus('playing'), ist(`h.did('fang') === ${art === 'klick' ? 1 : 0}`), ['frames', 90, 30], liest('ERLEGT 0'), ...BILD,
    ...(art === 'klick' ? [t('KeyP')] : [['knopf', '#pad .small.play']]), ['frames', 1, 1], modus('paused'), auf(PAUSE.titel), modus('brut'), STEHT,
    auf(BRUT.heim), modus('title'), ['frames', 5, 5],
  ]),
  {
    // Steuerkreuz blättert und bewegt die Marke, RT feuert, solange er gedrückt ist, A führt aus, B geht zurück
    name: 'brut: Controller',
    url: '?',
    watch: BRUT_WERTE,
    steps: [
      GAMEPAD, START, ...knoepfe(13, 0), modus('brut'), STEHT, liest('GHUL'), ist('g.enemies[0].hp === g.enemies[0].maxHp'),
      ...knoepfe(15), STEHT, liest('2/30'), ...knoepfe(14, 14), STEHT, liest('30/30'), ...knoepfe(15), STEHT, liest('1/30'),
      tu('druck(7);'), ['frames', 60, 20], tu('druck();'), ist('g.gang.bodies.length === 2'), ...BILD, ['frames', 100, 50],
      ...knoepfe(13), ...BILD, ...knoepfe(0), modus('playing'), ['frames', 90, 30], liest('ERLEGT 0'), tu('druck(7);'), ['frames', 30, 10], tu('druck();'),
      ...knoepfe(9), modus('paused'), ...BILD, ...knoepfe(13, 13, 0), modus('brut'), STEHT, ...knoepfe(1), modus('title'),
    ],
  },
  {
    // einmal durch alle achtundzwanzig: jeder steht auf, geht, holt aus – und fällt (nur vom Langfinger bleibt nichts liegen)
    name: 'brut: alle der Reihe nach',
    url: '?brut',
    watch: BRUT_WERTE,
    steps: [START, modus('brut'), ...Array.from({ length: 30 }, (_, i) => [['frames', 20, 20], liest(`${i + 1}/30`), ist('g.enemies.length === 1 && g.enemies[0].posed'), ['halte', 'Space'], ['frames', 130, 65], ['lasse', 'Space'], ist(i === LANGFINGER ? 'h.mode() === \'brut\'' : 'g.gang.bodies.length > 0'), t('KeyD')]).flat(), STEHT, liest('GHUL')],
  },
  {
    // ohne Blut wird auch hier keines vergossen
    name: 'brut: ohne Blut',
    url: '?brut=koloss',
    watch: BRUT_WERTE,
    store: { blut: 0 },
    steps: [START, STEHT, liest('KOLOSS'), ['halte', 'Space'], ['frames', 180, 60], ['lasse', 'Space'], ist('g.gang.bodies.length > 0'), ...BILD],
  },
  {
    // was man in der Partie erlegt, steht danach auf der Tafel – aufgegeben oder gestorben, gleich
    name: 'brut: der Zähler',
    url: '?',
    watch,
    steps: [
      START, ...LOS, ['frames', 10, 10], ruhig,
      tu("for (const k of ['grunt', 'grunt', 'imp']) g.kill(g.brood.spawn(k, g.x + 3, g.z), true); g.kill(g.brood.spawn('grunt', g.x + 4, g.z), false);"), ['frames', 3, 3], merkt('erlegt.grunt', null),
      t('KeyP'), merkt('erlegt.grunt', '2'), merkt('erlegt.imp', '1'), t('Enter'), tu("g.kill(g.brood.spawn('grunt', g.x + 3, g.z), true);"), stirb(9, 9), ['frames', 75, 25], merkt('erlegt.grunt', '3'), merkt('erlegt.imp', '1'),
      t('KeyQ'), t('KeyS'), t('Enter'), modus('brut'), STEHT, liest('GHUL', 'IM KAMPF ERLEGT', '3'), ...BILD,
    ],
  },

  // ---------------------------------------------------------------- Einstellungen
  {
    name: 'einstellungen: Tasten, alle Seiten',
    url: '?',
    watch,
    steps: [
      START,
      t('KeyO'),
      modus('settings'),
      ...BILD,
      // jede Seite; über den oberen Rand hinaus steht man auf „Zurück“
      ...SEITEN.flatMap((n, s) => [...(s ? [t('KeyD'), ...BILD] : []), ...zeilen(n), t('KeyS'), t('KeyD'), t('KeyS')]),
      ist("h.did('vollbild') === 3 && h.did('fenster') === 3"),
      t('KeyA', 4),
      t('KeyW'),
      t('Enter'),
      modus('title'),
      ['frames', 2, 1],
      // die Seite bleibt dieselbe, die Zeile fängt oben an
      t('KeyO'), ...BILD, t('KeyP'), modus('title'), t('KeyO'), t('Escape'), modus('title'),
    ],
  },
  ...beide('einstellungen', { url: '?' }, (auf, art) => {
    /** Regler: Pfeile, Leiste und (wirkungslos) der Name */
    const regler = (i) => [auf(ZEILE(i).rechts), auf(ZEILE(i).links), auf(ZEILE(i).links), auf(ZEILE(i).leiste(0.02)), auf(ZEILE(i).leiste(0.8)), auf(ZEILE(i).name)];
    return [
      START,
      auf(TITEL.einstellungen),
      modus('settings'),
      ...BILD,
      // Spiel: Ton, Auto-Feuer und die Regler dessen, womit man gerade spielt
      auf(ZEILE(1).rechts), merkt('ton', '0'), auf(ZEILE(1).name), merkt('ton', '1'),
      auf(ZEILE(2).rechts), merkt('auto', '1'), auf(ZEILE(2).name), merkt('auto', '0'),
      ...regler(3),
      ...(art === 'tipp' ? regler(4) : []),
      // Controller
      auf(REITER(1)), auf(REITER(1)), ...BILD, ...regler(1), ...regler(2),
      // Bild und Shader: Reiter, dann jede Zeile
      ...[2, 3].flatMap((s) => [
        auf(REITER(s)),
        ...BILD,
        ...Array.from({ length: SEITEN[s] - 2 }, (_, k) => k + 1).flatMap((i) => [auf(ZEILE(i).links), auf(ZEILE(i).name), auf(ZEILE(i).rechts), ...(s === 2 && i >= 3 && i <= 6 ? [auf(ZEILE(i).leiste(0)), ...(i === 6 ? [merkt('blut', '0')] : []), auf(ZEILE(i).leiste(1))] : [])]),
      ]),
      ist("h.did('vollbild') === 2 && h.did('fenster') === 1"),
      auf([170, 100]),
      modus('settings'),
      ...(art === 'klick' ? [['zeiger', ...ZEILE(2).name], ['zeiger', ...REITER(0)], ['zeiger', 170, 100], ...BILD, ['klick', 0, 20, 'right'], modus('title'), auf(TITEL.einstellungen)] : []),
      auf(ZEILE(8).name),
      modus('title'),
      // kein Klick in den Menüs darf die Maus einfangen
      ist("h.did('fang') === 0"),
      ...los(auf),
      ['frames', 20, 10],
    ];
  }),
  {
    // der Browser erlaubt Vollbild erst, wenn der Finger sich hebt: Der Wunsch gilt noch für die nächste Geste – aber nicht ewig
    name: 'einstellungen: Vollbild erst bei der nächsten Geste',
    url: '?',
    watch,
    steps: [
      START, t('KeyO'), t('KeyD', 2), t('KeyS'),
      tu("window.nein = 1; const go = Element.prototype.requestFullscreen; Element.prototype.requestFullscreen = function () { window.gefragt = (window.gefragt ?? 0) + 1; return window.nein ? Promise.reject(new Error('ohne Geste')) : go.call(this); };"),
      t('Enter'), ['frames', 3, 3], ist('window.gefragt === 1 && !document.fullscreenElement'),
      tu('window.nein = 0;'), t('ShiftLeft'), ['frames', 2, 2], ist('window.gefragt === 2 && !!document.fullscreenElement'),
      t('Enter'), ist('!document.fullscreenElement'), tu('window.nein = 1;'), t('Enter'), ['frames', 90, 45], t('ShiftLeft'), ist('window.gefragt === 3'),
    ],
  },
  {
    // was gespeichert ist, gilt beim Start: Regler (die alte Empfindlichkeit auch für Stick und Finger), Schalter, Stufe, Arena
    name: 'einstellungen: gespeicherte Werte',
    url: '?',
    watch,
    store: { sens: 1.7, padDead: 0.9, touchMove: 1.5, fov: 75, blur: 0.5, auto: 1, res: 1, curve: 1, lines: 0, bloom: 0, fringe: 0, grain: 0, vignette: 0, visier: 1, fps: 1, diff: 3, wahl: 1, 'open.krypta': 1, 'abest.krypta@maertyrer': 4711, 'atime.krypta@maertyrer': 95 },
    steps: [START, ...ZU_DEN_ARENEN, liest('DIE GLUTKRYPTA', '4711'), t('KeyO'), ['frames', 2, 1], t('KeyD'), t('KeyD'), t('KeyO'), t('Enter'), modus('playing'), ['frames', 60, 15], t('KeyP'), ['frames', 10, 5], t('KeyO'), ['frames', 5, 5], t('Escape'), t('Enter'), ['frames', 10, 5]],
  },
  {
    // krumme Werte: außerhalb der Grenzen, kein Text, eine Arena, die es nicht gibt bzw. die noch zu ist
    name: 'einstellungen: krumme Werte im Speicher',
    url: '?',
    watch,
    store: { sens: 99, padDead: 'x', touchMove: 0, wahl: 77, diff: -4, res: 4, blur: -1 },
    // (der Regler der Maus steht nach dem Laden am Anschlag: dort klickt er nicht mehr)
    steps: [START, ...ZU_DEN_ARENEN, liest('DER KLOSTERHOF'), t('KeyO'), ['frames', 2, 1], t('KeyS', 3), t('KeyD', 2), merkt('sens', '3'), t('KeyA'), merkt('sens', '2.9'), t('Escape'), t('Enter'), ['frames', 10, 5]],
  },
  // wer die Zeit geschafft hat, hat die Arena – auch ohne Merker, und eine nach der anderen; ?arena und ?stufe gehen vor
  ...[
    ['?', { wahl: 2, time: 200, 'time.krypta@novize': 181 }, 'DAS BEINHAUS'],
    // (die Nummern von früher, als es neun Arenen gab)
    ['?', { arena: 6, 'open.hoelle': 1 }, 'DIE HÖLLE'],
    // (... und die aus der Zeit, als es fünf waren: die vierte war die Hölle)
    ['?', { wahl: 3, 'open.hoelle': 1 }, 'DIE HÖLLE'],
    ['?', { wahl: 3, arenen: 6, 'open.hoelle': 1 }, 'DER RABENSTEIN'],
    // (wer die Klamm bezwungen hat, ehe es das Sonnengrab gab, hat es – wer sie nur offen hat, noch nicht)
    ['?', { wahl: 6, arenen: 7, 'open.klamm': 1, 'atime.klamm@pilger': 900 }, 'DAS SONNENGRAB'],
    ['?', { wahl: 6, arenen: 7, 'open.klamm': 1 }, 'DER KLOSTERHOF'],
    ['?', { wahl: 2, 'open.krypta': 1 }, 'DER KLOSTERHOF'],
    // (vor dem Mahlstrom zählte man anders: Wer in der Glutkrypta war, bleibt dort, und wer sie offen hat, hat auch ihn)
    ['?', { wahl: 1, arenen: 7, 'open.krypta': 1 }, 'DIE GLUTKRYPTA'],
    ['?', { wahl: 1, arenen: 8, 'open.krypta': 1 }, 'DER MAHLSTROM'],
    ['?', { wahl: 1, arenen: 8 }, 'DER KLOSTERHOF'],
    ['?arena=klamm&stufe=novize', { diff: 3 }, 'DIE NEBELKLAMM'],
    ['?arena=2&stufe=4', {}, 'DER MAHLSTROM'],
    ['?arena=3', {}, 'DIE GLUTKRYPTA'],
    ['?arena=mond&stufe=held', {}, 'DER KLOSTERHOF'],
    ['?visier=0&fps', { visier: 1 }, 'DER KLOSTERHOF'],
    ['?visier&fps=0', { fps: 1 }, 'DER KLOSTERHOF'],
    ['?nohud&vorab=0&alleLichter', {}, ''],
    ['?touch', {}, 'DER KLOSTERHOF'],
  ].map(([url, store, name]) => ({ name: `start: ${url} ${JSON.stringify(store)}`, url, store, watch, steps: [START, ...ZU_DEN_ARENEN, ist(name ? `h.reads('${name}')` : 'h.texts().length === 0'), t('KeyD'), t('KeyA'), t('Enter'), modus('playing'), ['frames', 40, 20], t('KeyP'), ['frames', 3, 3]] })),

  {
    // privater Modus: der Browser verweigert den Speicher – gespielt wird mit den Vorgaben, gemerkt wird nichts
    name: 'start: Speicher verweigert',
    url: '?',
    watch,
    vorher: "for (const k of ['getItem', 'setItem']) Storage.prototype[k] = () => { window.__spy.mark('verweigert', k); throw new Error('privat'); };",
    steps: [START, ...ZU_DEN_ARENEN, liest('DER KLOSTERHOF'), t('Digit4'), t('KeyC'), t('KeyO'), t('KeyD'), t('KeyS'), t('KeyD'), t('Escape'), t('Enter'), ['frames', 10, 5], stirb(9, 9), ['frames', 75, 25], ist("h.mode() === 'dead' && h.did('verweigert') > 50")],
  },
  {
    name: 'start: Browser ohne WebGL2',
    url: '?',
    vorher: "const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return k === 'webgl2' ? null : get.call(this, k, ...a); };",
    bereit: "document.getElementById('fail').style.display === 'flex'",
    fehler: true,
    steps: [['eval', "() => [document.getElementById('game').style.display, window.game === undefined, window.__neongruft === undefined]"], ['shot']],
  },

  // ---------------------------------------------------------------- Pause
  {
    name: 'pause: Tasten, Fenster, Maus frei',
    url: '?',
    watch,
    fang: true,
    steps: [
      START,
      ...LOS,
      ['frames', 30, 15],
      ruhig,
      t('KeyP'),
      ist("h.mode() === 'paused' && h.did('lass') === 1 && h.did('ton.suspend') === 1"),
      ...BILD,
      // Zeilen hinauf und hinab, über beide Enden, dann in die Einstellungen und zurück
      t('KeyS'), t('ArrowDown'), t('KeyS'), t('KeyW'), t('ArrowUp'), t('Enter'),
      modus('settings'), t('KeyS'), t('KeyD'), ...BILD, t('KeyP'), modus('paused'),
      t('KeyO'), modus('settings'), t('KeyO'), modus('paused'),
      t('KeyP'), modus('playing'), ['frames', 5, 5],
      t('Escape'), modus('paused'), t('KeyW', 3), t('Space'), modus('playing'), ['frames', 5, 5],
      // aus dem Spiel gleich in die Einstellungen
      t('KeyO'), modus('settings'), t('Escape'), modus('paused'), t('Enter'), ['frames', 5, 5],
      // (gleich nach der Taste ist die Maus noch gefangen: ein Klick hat keine Stelle und spielt weiter)
      ['frames', 2, 1], t('KeyP'), ['klick', ...PAUSE.titel], modus('playing'), ['frames', 5, 5],
      // die Maus kommt frei (Esc im Browser), das Fenster verliert den Fokus, der Reiter verschwindet
      tu('document.exitPointerLock();'), ['frames', 2, 1], modus('paused'), t('Enter'), ['frames', 5, 5],
      tu("dispatchEvent(new Event('blur'));"), modus('paused'), ['frames', 2, 2], t('Enter'), ['frames', 5, 5],
      tu("Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange'));"), modus('paused'),
      tu("Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); dispatchEvent(new Event('blur'));"), modus('paused'),
      t('Enter'), ['frames', 10, 5],
      // aufgeben: Punkte und Zeit bleiben gemerkt
      tu('g.score = 777; g.time = 42.5;'), t('KeyP'), t('KeyQ'),
      ist("h.mode() === 'title' && h.stored('abest@pilger') === '777' && h.stored('atime@pilger') === null"),
      ...ZU_DEN_ARENEN, liest('777'),
      ['frames', 10, 5],
      ...BILD,
      // schlechter als beim letzten Mal: nichts Neues im Speicher
      t('Enter'), ['frames', 5, 5], t('KeyP'), t('KeyS', 2), t('Enter'), modus('title'), merkt('abest@pilger', '777'),
      t('KeyO'), t('Escape'), t('KeyP'), t('KeyQ'), modus('title'),
    ],
  },
  {
    // nach Esc lehnt der Browser eine Weile ab, die Maus wieder einzufangen: gespielt wird trotzdem weiter
    name: 'pause: Maus nicht gleich wieder gefangen',
    url: '?',
    watch,
    fang: true,
    steps: [
      START,
      ...LOS,
      ['frames', 10, 10],
      ruhig,
      ist('document.pointerLockElement !== null'),
      tu("Element.prototype.requestPointerLock = () => Promise.reject(new Error('zu früh'));"),
      t('KeyP'), ['frames', 2, 1], modus('paused'), t('Enter'), ['frames', 10, 5], modus('playing'), ist('document.pointerLockElement === null'),
      segen, ['frames', 41, 41], t('Enter'), ['frames', 10, 5], modus('playing'),
      t('KeyP'), t('KeyQ'), modus('title'), ...LOS, ['frames', 10, 5], modus('playing'),
    ],
  },
  ...beide('pause', { url: '?' }, (auf, art) => {
    const knopf = art === 'klick' ? t('KeyP') : ['knopf', '#pad .small.play'];
    // (die Maus ist erst ein Bild später wieder frei)
    const halt = [knopf, ['frames', 1, 1]];
    return [
      START,
      ...los(auf),
      ['frames', 30, 15],
      ruhig,
      ...halt,
      modus('paused'),
      ...BILD,
      ...(art === 'klick' ? [['zeiger', ...PAUSE.einstellungen], ['zeiger', ...PAUSE.titel], ['zeiger', ...PAUSE.daneben]] : []),
      auf(PAUSE.einstellungen), modus('settings'), auf(REITER(3)), auf(ZEILE(1).name), auf(ZEILE(8).name), modus('paused'),
      auf(PAUSE.weiter), modus('playing'), ['frames', 5, 5],
      ...halt, auf(PAUSE.daneben), modus('playing'), ['frames', 5, 5],
      tu('g.score = 55; g.time = 7.9;'),
      ...halt, auf(PAUSE.titel), ist("h.mode() === 'title' && h.stored('abest@pilger') === '55' && h.stored('atime@pilger') === null"),
      ['frames', 5, 5],
    ];
  }),
  {
    // in jeder Arena schweigen Wetter, Glut und Nebel, solange man nicht spielt
    name: 'pause: in Arenen mit eigenem Klang',
    url: '?unlock',
    watch,
    store: { wahl: 3 },
    steps: [START, ...Array.from({ length: 2 }, () => [...LOS, ['frames', 20, 10], t('KeyP'), ['frames', 3, 1], t('KeyO'), ['frames', 3, 1], t('Escape'), t('KeyQ'), modus('title'), ['frames', 3, 3], t('Enter'), t('KeyD'), t('Escape')]).flat()],
  },

  // ---------------------------------------------------------------- Segenswahl
  {
    name: 'segen: Tasten und eingefangene Maus',
    url: '?',
    watch,
    fang: true,
    steps: [
      START,
      ...LOS,
      ['frames', 20, 10],
      ruhig,
      segen,
      ['frames', 1, 1],
      modus('choice'),
      // die ersten Augenblicke gilt noch keine Wahl
      t('Enter'), t('Digit1'), modus('choice'), ['frames', 40, 10],
      ...BILD,
      t('KeyS'), t('ArrowDown'), t('KeyW'), t('ArrowUp'), t('KeyW'),
      t('Enter'), ist("h.mode() === 'playing' && g.perks.vamp === 1"), ['frames', 5, 5],
      segen, ['frames', 41, 41], t('Digit3'), ist('g.perks.phoenix === 1'), ['frames', 5, 5],
      segen, ['frames', 41, 41], t('Numpad2'), ist('g.perks.thorn === 1'), ['frames', 5, 5],
      // die Maus schiebt die Markierung, ein Klick ohne Zeiger bestätigt sie
      segen, ['frames', 41, 41], ist('document.pointerLockElement !== null'),
      ['maus', 0, 20], ['maus', 3, 20], ['maus', 0, -40], ['maus', 0, 50], ['klick', 0, 120], ist("h.mode() === 'playing' && g.perkList.length === 3"), ['frames', 5, 5],
      // die Wahl verschwindet, während sie offen steht
      segen, ['frames', 10, 5], tu('g.choice = null;'), ['frames', 2, 1], modus('playing'),
      // die Sperre fällt auf das Bild genau: jedes Bild eine Taste, bis eine gilt
      segen, t('Digit1', 40), ist("h.mode() === 'playing' && g.perks.vamp === 2"),
      // nur ein Segen übrig
      tu("g.choice = ['vamp'];"), ['frames', 41, 41], t('KeyS'), t('Space'), modus('playing'), ['frames', 5, 5],
    ],
  },
  {
    // die Maus schiebt die Markierung erst nach einem Stück Weg, und jede Wahl fängt damit von vorn an
    name: 'segen: Weg der Maus',
    url: '?',
    watch,
    fang: true,
    steps: [
      START,
      ...LOS,
      ['frames', 20, 10],
      ruhig,
      segen, ['frames', 41, 41], ['maus', 0, 34], ['maus', 0, 1], t('Enter'), ist('g.perks.phoenix === 1'), ['frames', 2, 1],
      segen, ['frames', 41, 41], ['maus', 0, -35], ['maus', 0, 34], t('Enter'), ist('g.perks.vamp === 1'), ['frames', 2, 1],
      segen, ['frames', 41, 41], ['maus', 0, 34], t('Enter'), ist('g.perks.thorn === 1'), ['frames', 2, 1],
    ],
  },
  ...beide('segen', { url: '?', fang: false }, (auf) => [
    START,
    ...los(auf),
    ['frames', 20, 10],
    ruhig,
    ...[0, 1, 2].flatMap((i) => [segen, ['frames', 10, 10], auf(SEGEN(i)), modus('choice'), ['frames', 35, 35], auf([170, 120]), modus('choice'), ...(i ? [] : BILD), auf(SEGEN(i)), ist(`h.mode() === 'playing' && g.perkList.length === ${i + 1}`), ['frames', 5, 5]]),
  ]),

  // ---------------------------------------------------------------- Pakt am Altar
  {
    name: 'pakt: Tasten',
    url: '?',
    watch: [...watch, 'pact.deal.id', 'rules.calls|director.calls'],
    fang: true,
    steps: [
      START, ...LOS, ['frames', 20, 10], ruhig, tu('g.wave = 4;'),
      pakt, ['frames', 1, 1], modus('choice'), t('Enter'), t('Digit2'), modus('choice'), ['frames', 40, 10],
      liest('OHNE PAKT', 'EILE', 'ÜBERMACHT', '+ EIN SEGEN', 'WELLE 5 IST GERUFEN'), ...BILD,
      // vorgewählt ist: ohne
      t('Enter'), ist("h.mode() === 'playing' && !g.pact.offer && !g.pact.deal && (g.rules ?? g.director).calls === 1"), ['frames', 5, 5],
      pakt, ['frames', 41, 41], t('Digit3'), ist("h.mode() === 'playing' && g.pact.deal.id === 'host'"), ['frames', 5, 5],
      pakt, ['frames', 41, 41], t('KeyW'), t('KeyS'), t('Enter'), ist("g.pact.deal.id === 'haste' && (g.rules ?? g.director).calls === 3"), ['frames', 5, 5],
      // vor einem Fürsten steht es dabei
      tu('g.wave = 7;'), pakt, ['frames', 10, 5], liest('MIT FÜRST'),
    ],
  },
  // (ohne eingefangene Maus: mit ihr bestätigt ein Klick die markierte Karte, siehe oben)
  ...beide('pakt', { url: '?', fang: false }, (auf) => [
    START, ...los(auf), ['frames', 20, 10], ruhig, tu('g.wave = 4;'),
    ...[0, 1, 2].flatMap((i) => [pakt, ['frames', 41, 41], auf(SEGEN(i)), ist(`h.mode() === 'playing' && (g.pact.deal ? g.pact.deal.id : null) === ${['null', "'haste'", "'host'"][i]}`), ['frames', 5, 5]]),
  ]),

  // ---------------------------------------------------------------- Tod und zurück
  {
    name: 'tod: Tasten',
    url: '?',
    watch,
    fang: true,
    steps: [
      START,
      ...LOS,
      ['frames', 20, 10],
      stirb(1234, 66.6),
      ['frames', 1, 1],
      ist("h.mode() === 'dead' && h.stored('abest@pilger') === '1234' && h.stored('atime@pilger') === null"),
      // gleich nach dem Tod gilt noch keine Taste
      t('Enter'), t('KeyQ'), t('KeyD'), modus('dead'),
      ['frames', 70, 10],
      ...BILD,
      // links/rechts ändert nur die markierte Zeile – auf „Nochmal“ und „Hauptmenü“ gibt es nichts zu ändern
      t('KeyD'), t('ArrowLeft'), t('KeyA'), merkt('wahl', null), merkt('diff', null),
      t('KeyS'), ...BILD, t('KeyD'), liest('DER MAHLSTROM', 'GESPERRT'), t('KeyW'), ...BILD, t('Enter'), ist("h.mode() === 'dead' && h.did('ton.denied') === 1"),
      t('ArrowDown'), t('ArrowLeft'), ist("!h.reads('GESPERRT')"), t('Space'), liest('GESPERRT'), t('KeyA'), merkt('diff', null),
      t('ArrowDown'), t('KeyD'), merkt('diff', '2'), t('ArrowRight'), t('ArrowRight'), merkt('diff', '0'), t('KeyA'), merkt('diff', '3'), t('Enter'), merkt('diff', '0'), ...BILD,
      // die Ziffern gelten überall und versetzen die Marke nicht
      t('KeyS'), ...BILD, t('KeyD'), t('Digit3'), t('Numpad2'), merkt('diff', '1'), modus('dead'),
      // rundherum, und mit der Marke ins Hauptmenü
      t('KeyS'), t('ArrowUp'), t('Enter'), modus('title'), ...LOS, ['frames', 20, 10], stirb(20, 5), ['frames', 75, 25],
      ...BILD,
      t('KeyR'), modus('playing'), ['frames', 5, 5],
      // schlechter: kein neuer Bestwert
      stirb(3, 5), ['frames', 75, 25], merkt('abest@pilger', '1234'), t('Space'), modus('playing'), ['frames', 5, 5],
      // auch hier: jedes Bild eine Taste, bis die erste gilt
      stirb(4, 5), ['frames', 60, 30], modus('dead'), t('KeyR', 10), modus('playing'),
      stirb(5000, 5), ['frames', 75, 25], merkt('abest@pilger', '5000'), merkt('atime@pilger', null), t('KeyQ'), modus('title'), ...ZU_DEN_ARENEN, liest('5000'), ['frames', 5, 5],
    ],
  },
  {
    // wer nach dem Tod noch mit gefangener Maus klickt, hat keinen Zeiger: Es gilt die markierte Zeile
    name: 'tod: Klick mit gefangener Maus',
    url: '?',
    watch,
    fang: true,
    steps: [
      START, ...los((p) => ['klick', ...p]), ['frames', 20, 10], stirb(9, 9), ['frames', 75, 25], ist('!!document.pointerLockElement'),
      t('KeyS'), ['klick', ...TOD.nochmal], modus('dead'), liest('GESPERRT'), t('KeyA'), t('KeyW'), ['klick', ...TOD.titel], modus('playing'), ['frames', 20, 10],
      stirb(9, 9), ['frames', 75, 25], ist('!!document.pointerLockElement'), t('KeyW'), ['klick', ...TOD.nochmal], modus('title'), ...BILD,
    ],
  },
  ...beide('tod', { url: '?' }, (auf, art) => [
    START,
    ...los(auf),
    ['frames', 20, 10],
    stirb(99, 9),
    ['frames', 75, 25],
    modus('dead'),
    ...(art === 'klick' ? [tu('document.exitPointerLock();'), ['frames', 1, 1], ['zeiger', ...TOD.arena], ...BILD, ['zeiger', ...TOD.grad], ...BILD, ['zeiger', ...TOD.titel], ...BILD, ['zeiger', ...TOD.nochmal]] : BILD),
    auf(TOD.arena), liest('DER MAHLSTROM'), auf(TOD.nochmal), ist("h.mode() === 'dead' && h.did('ton.denied') === 1"), auf(TOD.arenaZurueck),
    auf(TOD.grad), merkt('diff', '2'), auf(TOD.leichter), merkt('diff', '1'),
    ist(`h.did('fang') === ${art === 'klick' ? 1 : 0}`),
    auf(TOD.nochmal), modus('playing'), ['frames', 5, 5],
    stirb(100, 9), ['frames', 75, 25], ...(art === 'klick' ? [tu('document.exitPointerLock();'), ['frames', 1, 1]] : []),
    auf(TOD.titel), modus('title'), ['frames', 5, 5],
    ...BILD,
  ]),

  // ---------------------------------------------------------------- Freischalten
  {
    name: 'freischalten: mitten in der Partie, dann Tod, Aufgeben, Bestand',
    url: '?',
    watch,
    steps: [
      START,
      ...LOS,
      ['frames', 10, 10],
      ruhig,
      tu('g.time = 300; g.cleared = 7;'),
      ['frames', 2, 1],
      merkt('open.mahlstrom', null),
      tu('g.cleared = 8;'),
      ['frames', 5, 1],
      ist("h.stored('open.mahlstrom') === '1' && h.stored('open.krypta') === null && h.did('ton.unlock') === 1"),
      ...BILD,
      // die Meldung steht sechs Sekunden da
      ['frames', 360, 40],
      tu('g.lives = 0; g.die();'), ['frames', 1, 1], merkt('wahl', '1'), ['frames', 75, 25], liest('DER MAHLSTROM'), ...BILD,
      // ... und die nächste, diesmal aus der Pause heraus aufgegeben
      t('Enter'), ['frames', 10, 10], ruhig, tu('g.time = 180; g.cleared = 8;'), ['frames', 2, 1], merkt('open.krypta', '1'),
      t('KeyP'), t('KeyQ'), ist("h.mode() === 'title' && h.stored('wahl') === '2' && h.stored('atime.mahlstrom@pilger') === null"), ...ZU_DEN_ARENEN, liest('DIE GLUTKRYPTA'),
      ['frames', 380, 95],
    ],
  },
  {
    name: 'freischalten: die letzte Arena, und was schon offen ist',
    url: '?unlock',
    watch,
    store: { wahl: 7, arenen: 8 },
    steps: [START, ...ZU_DEN_ARENEN, liest('DAS SONNENGRAB'), t('Escape'), STEHT, ...LOS, ['frames', 5, 5], ruhig, tu('g.time = 181; g.cleared = 8;'), ['frames', 3, 1], ist("h.did('ton.unlock') === 0"), t('KeyP'), t('KeyQ'), t('Enter'), t('KeyD'), t('Enter'), ruhig, tu('g.time = 181; g.cleared = 8;'), ['frames', 3, 1], ist("h.did('ton.unlock') === 0")],
  },
  {
    // der Bot schaltet frei, merkt aber weder das noch seine Zeit; nach dem Tod fängt er von selbst neu an
    name: 'freischalten: der Bot merkt sich nichts',
    url: '?bot',
    watch,
    steps: [
      START,
      tu('g.time = 300; g.cleared = 8;'), ['frames', 5, 1], ist("h.did('ton.unlock') === 1 && h.stored('open.mahlstrom') === null"),
      t('KeyO'), modus('playing'), t('KeyP'), modus('paused'), t('KeyO'), modus('paused'), ['klick', ...PAUSE.einstellungen], modus('settings'), t('Escape'), t('KeyP'), modus('playing'),
      stirb(10, 200), ['frames', 100, 50], t('KeyQ'), modus('dead'), t('Digit4'), merkt('diff', null), ['frames', 160, 40], modus('playing'), merkt('atime@pilger', null), merkt('abest@pilger', null),
      tu("g.choice = ['vamp', 'thorn'];"), ['frames', 60, 20], ist('g.perkList.length > 0'),
    ],
  },

  // ---------------------------------------------------------------- globale Tasten, Hinweise merken
  {
    name: 'tasten: überall (Ton, Röhre, Visier, Empfindlichkeit, Vollbild)',
    url: '?',
    watch,
    steps: [
      START,
      ...[['title', []], ['playing', [...LOS, ['frames', 10, 10], ruhig]], ['paused', [t('KeyP')]], ['settings', [t('KeyO')]]].flatMap(([m, hin]) => [
        ...hin,
        modus(m),
        t('KeyM'), merkt('ton', '0'), t('KeyM'), merkt('ton', '1'), t('KeyC'), merkt('curve', '1'), ['frames', 1, 1], t('KeyC'), merkt('curve', '0'),
        t('KeyV'), merkt('visier', '1'), ['frames', 40, 20], t('KeyV'), ['frames', 30, 15],
        t('Equal'), t('NumpadAdd'), t('BracketRight'), merkt('sens', '1.3'), t('Minus'), t('NumpadSubtract'), t('BracketLeft'), t('Slash', 2), t('Equal', 2), merkt('sens', '1'),
        t('KeyF'), t('KeyF'),
      ]),
      ist("h.did('vollbild') === 4 && h.did('fenster') === 4"),
      t('Slash', 12), merkt('sens', '0.2'),
      t('Escape'), t('KeyM'), t('Enter'), ['frames', 10, 5],
      // der Browser lehnt das Vollbild ab bzw. kennt es gar nicht (iPhone): nichts geschieht
      tu("Element.prototype.requestFullscreen = () => { window.abgelehnt = 1; return Promise.reject(new Error('nein')); };"), t('KeyF'), ist('window.abgelehnt === 1 && !document.fullscreenElement'),
      tu('delete Element.prototype.requestFullscreen; delete Element.prototype.webkitRequestFullscreen;'), t('KeyF'), ist("!('requestFullscreen' in document.documentElement)"), ['frames', 3, 3],
    ],
  },
  {
    // die Ersthinweise zählen im Speicher mit – jede Zahl für sich
    name: 'hinweise: gemerkt, sobald sie gezeigt wurden',
    url: '?',
    watch,
    store: { 'brut-2': 5, 'lehren-2': 3, 'kerne-2': 2, grauen: 4 },
    steps: [
      START,
      ...LOS,
      ['frames', 10, 10],
      tu("g.brood.spawn('grunt', g.x + 4, g.z); g.giveCore('saw');"), ['frames', 80, 20],
      tu("const e = g.brood.spawn('alb', g.x + 3, g.z); e.state = 1; e.veil = 0; e.fuse = 30;"), ['frames', 80, 20],
      // alle vier in einem Bild, damit auch ihre Folge zählt
      tu("for (const k of ['leaper', 'toad', 'ringer', 'basilisk']) g.meet(k); for (const k of ['bann', 'satz', 'pulver', 'tuer', 'faehrte', 'blick', 'feuer']) g.learn(k); g.giveCore('burn');"),
      ['frames', 3, 1],
      ist("['brut-2', 'lehren-2', 'kerne-2', 'grauen'].every((k, i) => Number(h.stored(k)) > [5, 3, 2, 4][i])"),
      ...['brut-2', 'lehren-2', 'kerne-2', 'grauen'].map((k) => ['eval', `(g, h) => h.stored('${k}')`]),
    ],
  },

  // ---------------------------------------------------------------- Steuerung
  {
    name: 'steuerung: Tasten',
    url: '?',
    watch,
    steps: [
      START,
      ...LOS,
      ['frames', 20, 10],
      ruhig,
      ...['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE', 'KeyJ', 'Enter'].flatMap((k) => [['halte', k], ['frames', 12, 6], ['lasse', k], ['frames', 3, 3]]),
      // schräg laufen und dabei drehen und schießen; entgegengesetzte Tasten heben sich auf
      ['halte', 'KeyW'], ['halte', 'KeyD'], ['halte', 'KeyE'], ['halte', 'KeyJ'], ['frames', 20, 5], ['halte', 'KeyS'], ['frames', 10, 5],
      ['lasse', 'KeyW'], ['lasse', 'KeyD'], ['lasse', 'KeyE'], ['lasse', 'KeyJ'], ['lasse', 'KeyS'],
      // Sprung, Entladung, Nachladen: je auf allen Tasten
      ...['ShiftLeft', 'ShiftRight', 'KeyL'].flatMap((k) => [tu(LADEN), t(k), ist(`${SCHUB} > 0`), ['frames', 15, 5]]),
      ...['Space', 'KeyK'].flatMap((k, i) => [tu('g.cleared = 4; g.addHeat(1);'), tu('g.discharge.cool = 0;'), ['frames', 2, 1], t(k), ist(`g.discharge.count === ${i + 1}`), ['frames', 10, 5]]),
      tu('g.overdrive = 0.5;'), ['frames', 40, 10],
      tu('g.rules.relic.pieces[0].ammo = 1;'), t('KeyR'), ist('g.rules.relic.loading'), ['frames', 40, 20],
    ],
  },
  {
    name: 'steuerung: Maus',
    url: '?',
    watch,
    fang: true,
    store: { sens: 1.4 },
    steps: [
      START,
      ...LOS,
      ['frames', 20, 10],
      ruhig,
      ist('document.pointerLockElement !== null'),
      ['zeiger', 0, 120], ['maus', 60, 0], ['maus', -90, 12], ['maus', 7, -5],
      ['klick', 0, 120], ['frames', 5, 5],
      ['eval', "() => { document.getElementById('game').dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true })); return 0; }"], ['frames', 12, 4],
      ['eval', "() => { document.getElementById('game').dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true })); return 0; }"], ['frames', 5, 5],
      tu(LADEN), ['klick', 0, 120, 'middle'], ist(`${SCHUB} > 0`), ['frames', 15, 5],
      tu('g.cleared = 4; g.addHeat(1); g.discharge.cool = 0;'), ['frames', 2, 1], ['klick', 0, 120, 'right'], ist('g.discharge.count === 1'), ['frames', 10, 5],
      // die Maus kommt frei: Pause; ein Klick ins Spiel fängt sie wieder
      tu('document.exitPointerLock();'), ['frames', 2, 1], modus('paused'), ['klick', ...PAUSE.weiter], ['frames', 3, 1], modus('playing'), ist('document.pointerLockElement !== null'),
    ],
  },
  {
    // die Maus lässt sich nicht einfangen (eingebettete Vorschau): gespielt wird trotzdem, jeder Klick versucht es neu
    name: 'steuerung: Maus ohne Einfangen',
    url: '?',
    watch,
    steps: [START, ['klick', ...TITEL.start], ['klick', ...ARENEN.kampf], modus('playing'), ['frames', 10, 5], ruhig, ['zeiger', 40, 120], ['zeiger', -40, 120], ['klick', 0, 120], ['frames', 5, 5], modus('playing'), ist("h.did('fang') > 1")],
  },
  {
    name: 'steuerung: Finger (Stick, Zielfläche, Knöpfe)',
    url: '?',
    watch,
    touch: true,
    store: { touchLook: 1.6, touchMove: 0.7 },
    steps: [
      START,
      ['tipp', ...TITEL.start],
      ['tipp', ...ARENEN.kampf],
      ['frames', 20, 10],
      ruhig,
      ...BILD,
      // laufen: halb, voll, über den Rand hinaus, zurück
      ['finger', 1, 0.15, 0.7], ['finger', 1, 0.19, 0.62], ['frames', 8, 4], ['finger', 1, 0.33, 0.3], ['frames', 8, 4], ...BILD,
      // dazu zielen und feuern
      ['finger', 2, 0.7, 0.6], ['frames', 4, 2], ['finger', 2, 0.78, 0.6], ['finger', 2, 0.66, 0.62], ['frames', 8, 4], ...BILD,
      ['finger', 1], ['frames', 5, 5], ['finger', 2], ['frames', 5, 5],
      tu(LADEN), ['knopf', '#pad .dash'], ist(`${SCHUB} > 0`), ['frames', 15, 5],
      tu('g.cleared = 4; g.addHeat(1); g.discharge.cool = 0;'), ['frames', 2, 1], ...BILD, ['knopf', '#pad .alt'], ist('g.discharge.count === 1'), ['frames', 10, 5],
      tu('g.hurt(5, g.x + 1, g.z);'), ['frames', 3, 1],
      ['knopf', '#pad .small.play'], modus('paused'), ['frames', 3, 3],
      // eine Tastatur übernimmt: die Ebene verschwindet; eine Berührung holt sie zurück
      t('KeyP'), ['frames', 3, 1], ['finger', 1, 0.7, 0.4], ['finger', 1], ['frames', 3, 1],
    ],
  },
  {
    // Gamepad: ein gestelltes, wie der Browser es meldet
    name: 'steuerung: Gamepad',
    url: '?',
    watch,
    store: { padLook: 1.5, padDead: 0.1 },
    steps: [
      GAMEPAD,
      START,
      // Steuerkreuz durch die Startseite, A zu den Arenen, B zurück und wieder hin; dort Stufe und Arena, Y öffnet die
      // Einstellungen, B schließt sie
      ...[[13], [], [12], [], [0], [], [1], [], [0], [], [13], [], [12], [], [15], [], [14], [], [3], []].map((b) => [tu(`druck(${b});`), ['frames', 1, 1]]).flat(),
      modus('settings'), ...BILD,
      ...[[13], [], [13], [], [15], [], [1], []].map((b) => [tu(`druck(${b});`), ['frames', 1, 1]]).flat(),
      modus('title'), merkt('auto', '1'), ...BILD,
      // auf der Seite des Controllers probiert man ihn aus: Jeder Knopf glüht auf, zurück führt nur B
      ...[[3], [], [15], []].map((b) => [tu(`druck(${b});`), ['frames', 1, 1]]).flat(), liest('ENTLADUNG', 'SCHUB', 'FEUERN', 'TOTZONE'),
      ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((b) => [tu(`druck(${b});`), ['frames', 1, 1], modus('settings'), tu('druck();'), ['frames', 1, 1]]).flat(),
      tu('druck(0, 3, 6); pad.axes = [-0.9, 0, 0.9, -0.4];'), ['frames', 2, 1], ...BILD, tu('druck(); pad.axes = [0.2, 1, 0, 0];'), ['frames', 2, 1], liest('TOTZONE'), tu('druck(); pad.axes = [0, 0, 0, 0];'), ['frames', 1, 1],
      tu('druck(1);'), ['frames', 1, 1], modus('title'), tu('druck();'), ['frames', 1, 1],
      tu('druck(0);'), ['frames', 1, 1], modus('playing'), tu('druck();'), ['frames', 20, 10], ruhig,
      tu('pad.axes = [0.6, -0.8, 0.5, 0];'), ['frames', 10, 5], tu('pad.axes = [0.05, 0.05, -1, 0]; druck(7);'), ['frames', 10, 5], tu('pad.axes = [0, 0, 0, 0]; druck();'), ['frames', 3, 3],
      // Rumpeln: Treffer und Entladung
      tu(schrei(0.3)), ['frames', 6, 1], ist("h.did('rumms') === 1"),
      tu('g.cleared = 4; g.addHeat(1); g.discharge.cool = 0;'), ['frames', 2, 1], tu('druck(1);'), ['frames', 1, 1], tu('druck();'), ist("g.discharge.count === 1 && h.did('rumms') === 2"), ['frames', 10, 5],
      tu(`${LADEN} druck(4);`), ['frames', 1, 1], tu('druck();'), ['frames', 15, 5],
      tu('druck(9);'), ['frames', 1, 1], modus('paused'), ...BILD, tu('druck();'), ['frames', 1, 1], tu('druck(9);'), ['frames', 1, 1], modus('playing'), tu('druck();'), ['frames', 3, 3],
      // nach dem Tod wandert die Marke mit dem Steuerkreuz; nur B führt ins Hauptmenü, nicht die Knöpfe der Entladung
      stirb(8, 8), ['frames', 75, 25], ...BILD, ...[[13], [13], [15], [6], [5], [13]].map((b) => [tu(`druck(${b});`), ['frames', 1, 1], modus('dead'), tu('druck();'), ['frames', 1, 1]]).flat(), merkt('diff', '2'), ...BILD,
      tu('druck(1);'), ['frames', 1, 1], modus('title'), tu('druck();'), ['frames', 3, 3],
    ],
  },
];
