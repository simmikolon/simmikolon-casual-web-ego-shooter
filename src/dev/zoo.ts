// Der Zoo (?zoo, ?zoo=neu, …): stellt Monster und Beute für Sichtprüfungen vor den Spieler.
import { IDLE } from '../app/controls';
import { CORE_KINDS, relicOnly, WEAPON_KINDS } from '../game/data/arms';
import { figureOf } from '../game/draw/bande';
import type { MoveName } from '../art/figur';
import type { Game } from '../game/game';
import { METEOR_R } from '../game/mechanics/hell';
import { params } from '../params';
import { armTest, coreFor, testBrood, testWave } from './switches';

/** Wer im Zoo was vorführt */
const STAGE: Record<string, { type: 'thug' | 'gunner' | 'merc' | 'trooper' | 'heavy' | 'grunt' | 'brute' | 'maw' | 'spitter' | 'bloater' | 'skull' | 'leaper' | 'imp' | 'pyro' | 'bat' | 'revenant' | 'flayer' | 'ringer' | 'banshee' | 'basilisk' | 'alb' | 'wraith' | 'toad' | 'lord' | 'marauder' | 'familiar' | 'rattler'; back: MoveName[]; front: MoveName[] }> = {
  schuetze: { type: 'gunner', back: ['wache', 'gehen', 'rennen', 'seit', 'vor'], front: ['feuer', 'treffer', 'todR', 'todK', 'todD', 'todX'] },
  schlaeger: { type: 'thug', back: ['wache', 'gehen', 'rennen'], front: ['hoch', 'quer', 'treffer', 'todR', 'todS', 'todD', 'todX'] },
  soeldner: { type: 'merc', back: ['wache', 'gehen', 'rennen', 'vor'], front: ['feuer', 'hoch', 'treffer', 'todK', 'todR', 'todD', 'todX'] },
  gardist: { type: 'trooper', back: ['wache', 'gehen', 'rennen', 'seit', 'vor'], front: ['feuer', 'rolle', 'treffer', 'todK', 'todR', 'todD', 'todX'] },
  brecher: { type: 'heavy', back: ['wache', 'gehen', 'rennen'], front: ['feuer', 'hoch', 'treffer', 'todK', 'todR', 'todX'] },
  ghul: { type: 'grunt', back: ['wache', 'gehen', 'rennen'], front: ['hoch', 'quer', 'treffer', 'todR', 'todK', 'todS', 'todM', 'todX'] },
  koloss: { type: 'brute', back: ['wache', 'gehen', 'rennen', 'treffer'], front: ['hoch', 'quer', 'todR', 'todK', 'todM', 'todX'] },
  rippenmaul: { type: 'maw', back: ['wache', 'gehen', 'rennen', 'seit'], front: ['feuer', 'wuergen', 'hoch', 'quer', 'todK', 'todM', 'todX'] },
  speier: { type: 'spitter', back: ['wache', 'gehen', 'rennen', 'seit'], front: ['feuer', 'treffer', 'todK', 'todR', 'todM', 'todX'] },
  blaehling: { type: 'bloater', back: ['wache', 'gehen', 'rennen', 'treffer'], front: ['zielen', 'todK', 'todR', 'todM', 'todX'] },
  irrlicht: { type: 'skull', back: ['wache', 'gehen', 'rennen', 'seit', 'treffer'], front: ['zielen', 'todK', 'todR', 'todD', 'todX'] },
  haescher: { type: 'leaper', back: ['wache', 'gehen', 'rennen', 'seit', 'treffer'], front: ['hoch', 'todR', 'todK', 'todS', 'todM', 'todX'] },
  wicht: { type: 'imp', back: ['wache', 'gehen', 'rennen', 'treffer'], front: ['hoch', 'todR', 'todK', 'todS', 'todX'] },
  feuerteufel: { type: 'pyro', back: ['wache', 'gehen', 'rennen', 'seit', 'flucht', 'wirbel', 'treffer'], front: ['feuer', 'quer', 'todR', 'todK', 'todS', 'todM', 'todX'] },
  blutschwinge: { type: 'bat', back: ['wache', 'gehen', 'rennen', 'seit', 'flucht', 'wirbel', 'taumel'], front: ['zielen', 'quer', 'todR', 'todK', 'todD', 'todS', 'todM', 'todX'] },
  wiedergaenger: { type: 'revenant', back: ['wache', 'gehen', 'rennen', 'vor', 'seit', 'wirbel', 'treffer'], front: ['zerfall', 'hoch', 'quer', 'maehen', 'todR', 'todK', 'todS', 'todD', 'todM', 'todX'] },
  schinder: { type: 'flayer', back: ['wache', 'gehen', 'rennen', 'vor', 'seit', 'wirbel', 'sitz', 'treffer'], front: ['schleuder', 'hoch', 'maehen', 'todR', 'todK', 'todM', 'todS', 'todX'] },
  gloeckner: { type: 'ringer', back: ['wache', 'gehen', 'rennen', 'seit', 'flucht', 'taumel', 'treffer'], front: ['hoch', 'quer', 'todS', 'todK', 'todR', 'todM', 'todD', 'todX'] },
  klageweib: { type: 'banshee', back: ['wache', 'bereit', 'gehen', 'rennen', 'seit', 'flucht', 'wirbel', 'taumel', 'treffer'], front: ['hoch', 'quer', 'todS', 'todK', 'todR', 'todM', 'todD', 'todX'] },
  basilisk: { type: 'basilisk', back: ['wache', 'bereit', 'gehen', 'rennen', 'seit', 'flucht', 'wirbel', 'taumel', 'treffer'], front: ['hoch', 'quer', 'toben', 'todM', 'todK', 'todR', 'todS', 'todD', 'todX'] },
  alb: { type: 'alb', back: ['wache', 'bereit', 'gehen', 'rennen', 'seit', 'flucht', 'wirbel', 'taumel', 'treffer'], front: ['hoch', 'quer', 'maehen', 'toben', 'todM', 'todK', 'todR', 'todS', 'todD', 'todX'] },
  schemen: { type: 'wraith', back: ['wache', 'bereit', 'gehen', 'rennen', 'zerfall', 'taumel', 'treffer'], front: ['hoch', 'quer', 'maehen', 'toben', 'todM', 'todK', 'todR', 'todS', 'todD', 'todX'] },
  fuerst: { type: 'lord', back: ['wache', 'gehen', 'rennen', 'seit', 'flucht', 'zerfall', 'treffer'], front: ['haufen', 'hoch', 'quer', 'maehen', 'ruf', 'toben', 'todR', 'todK', 'todD', 'todM', 'todX'] },
  marodeur: { type: 'marauder', back: ['wache', 'gehen', 'rennen', 'seit', 'flucht', 'ruf', 'treffer'], front: ['feuer', 'hoch', 'quer', 'todR', 'todK', 'todD', 'todM', 'todX', 'hut'] },
  flaschenteufel: { type: 'familiar', back: ['wache', 'bereit', 'gehen', 'rennen', 'treffer'], front: ['sturz', 'hoch', 'todR', 'todK', 'todD', 'todX'] },
  gerippe: { type: 'rattler', back: ['wache', 'gehen', 'rennen', 'seit', 'wirbel', 'rolle', 'treffer', 'taumel'], front: ['feuer', 'todR', 'todK', 'todD', 'todS', 'todM', 'todX', 'hut'] },
  unke: { type: 'toad', back: ['wache', 'bereit', 'gehen', 'rennen', 'seit', 'taumel', 'treffer'], front: ['hoch', 'quer', 'maehen', 'toben', 'todM', 'todK', 'todR', 'todS', 'todD', 'todX'] },
};

export function fillZoo(g: Game): void {
  const s = g.arena.def.start;
  // ?zoo=leer: nur die Arena, ohne Monster und Beute (ebenso ?zoo=brocken, siehe unten)
  if (params.get('zoo') === 'neu') {
    // ?zoo=neu: die neue Brut – Häscher, Schemen, Unke, Glöckner, der Marodeur mit seinen beiden Flaschenteufeln und der Langfinger
    (['leaper', 'wraith', 'toad', 'ringer', 'marauder', 'familiar', 'familiar', 'thief'] as const).forEach((t, i) => g.brood.spawn(t, s.x - 3.6 + i * 1.1 - (i > 4 ? 0.12 * (i - 4) : 0), s.z - 4.2 + (i > 4 ? 0.4 : 0)));
  } else if (params.get('zoo') === 'grauen') {
    // ?zoo=grauen: das Grauen – Wiedergänger (einer davon als Haufen Gebein), Alb, Basilisk, Klageweib und Schinder
    (['revenant', 'revenant', 'alb', 'basilisk', 'banshee', 'flayer'] as const).forEach((t, i) => g.brood.spawn(t, s.x - 3.6 + i * 1.45, s.z - 4.2));
  } else if (params.get('zoo') === 'wichte') {
    // ?zoo=wichte: ein Rudel Wichte und zwei Feuerteufel
    (['imp', 'imp', 'imp', 'imp', 'imp', 'pyro', 'pyro'] as const).forEach((t, i) => g.brood.spawn(t, s.x - 3.3 + (i > 4 ? 4.4 + (i - 5) * 1.5 : i * 0.85), s.z - (i > 4 ? 4.2 : 3.6)));
  } else if (params.get('zoo') === 'schwarm') {
    // ?zoo=schwarm: sechs Blutschwingen – drei im Kreisen, eine im Schrei, eine im Sturz, eine benommen
    for (let i = 0; i < 6; i++) g.brood.spawn('bat', s.x - 3.5 + i * 1.4, s.z - 4.4);
  } else if (params.get('zoo') === 'bande') {
    // ?zoo=bande: die Besatzung des Turms – alle fünf im Lauf, davor dieselben im Anschlag
    (['thug', 'gunner', 'merc', 'trooper', 'heavy', 'thug', 'gunner', 'merc', 'trooper', 'heavy'] as const).forEach((t, i) => g.brood.spawn(t, s.x + ((i % 5) - 2) * (i > 4 ? 1.5 : 1.9), s.z - (i > 4 ? 3.7 : 5.8)));
  } else if (params.get('zoo')! in STAGE) {
    // ?zoo=schuetze, schlaeger, soeldner, gardist, brecher, ghul, koloss, rippenmaul, speier, blaehling, irrlicht, haescher, wicht, feuerteufel, blutschwinge, wiedergaenger, schinder, gloeckner, klageweib, basilisk, alb, schemen, unke, fuerst, marodeur, flaschenteufel, gerippe: einer von ihnen führt alles vor, was er kann – hinten Wache und Gang, vorn Schlag oder Feuer, Treffer und seine Tode
    const { type, back, front } = STAGE[params.get('zoo')!];
    // (Rippenmaul, Koloss, Speier, Blähling und Häscher brauchen mehr Platz: Hörner und lange Arme, der Stein, die Flügel, der Bauch, vier Beine, und am meisten der Schinder mit seinem Haken und der Glöckner, wenn sein Dach zerbricht, und das Klageweib mit seinem Haar, und der Basilisk, wenn er lang ausgestreckt gleitet, und der Alb mit seinem Mantel, und der Schemen, wenn seine Handschuhe davonfliegen, und die Unke, breit wie sie ist; Irrlicht und Wicht sind klein und stehen näher)
    const wide = (type === 'skull' || type === 'imp' ? 5.4 : type === 'maw' ? 6.9 : type === 'brute' || type === 'spitter' || type === 'bloater' || type === 'leaper' ? 7.4 : type === 'flayer' || type === 'ringer' || type === 'banshee' ? 7.8 : type === 'lord' ? 15 : type === 'basilisk' || type === 'alb' || type === 'wraith' || type === 'toad' ? 8.6 : 6.5) / (front.length - 1);
    [...back, ...front].forEach((m, i) => {
      const hind = i < back.length;
      const n = hind ? i - (back.length - 1) / 2 : i - back.length - (front.length - 1) / 2;
      const e = g.brood.spawn(type, s.x + n * (hind ? wide * (type === 'pyro' || type === 'bat' ? 1.4 : type === 'flayer' || type === 'ringer' || type === 'banshee' || type === 'basilisk' || type === 'alb' || type === 'wraith' || type === 'toad' ? 1.35 : 1.7) : wide), s.z - (hind ? 5.6 : 3.9) - (type === 'lord' ? (hind ? 3.4 : 1.6) : type === 'flayer' || type === 'ringer' || type === 'banshee' || type === 'basilisk' || type === 'alb' || type === 'wraith' || type === 'toad' ? (hind ? 1.5 : 0.5) : type === 'heavy' ? 0.5 : type === 'brute' || type === 'spitter' || type === 'bloater' ? 0.4 : type === 'skull' || type === 'imp' ? -0.7 : 0));
      figureOf(e).demo = m;
      e.seed = i * 0.4;
      // (der Alb zeigt sich fürs Bild: sonst sähe man zwanzigmal nichts)
      if (type === 'alb') {
        e.fuse = 1e9;
        e.veil = 0;
      }
    });
  } else if (params.get('zoo') === 'waffen') {
    // ?zoo=waffen: die fünf Sonderwaffen liegen nebeneinander bereit
    WEAPON_KINDS.forEach((k, i) => g.pickups.push({ x: s.x - 3.2 + i * 1.6, y: 0.45, z: s.z - 3.6, kind: 'arm', core: 'split', arm: k, t: i * 0.7, ttl: 1e9, orbit: false, homing: false }));
  } else if (params.get('zoo') !== 'leer' && params.get('zoo') !== 'brocken') {
    (['grunt', 'spitter', 'brute', 'bloater', 'skull'] as const).forEach((t, i) => g.brood.spawn(t, s.x - 3.4 + i * 1.7, s.z - 3.3 - (i === 2 ? 0.6 : 0)));
    g.drop('heart', s.x - 1, s.z - 1.5);
    g.drop('over', s.x + 1, s.z - 1.5);
    g.drop('ward', s.x - 2, s.z - 1.5);
    g.drop('life', s.x, s.z - 1.5);
    g.drop('frost', s.x + 2, s.z - 1.5);
    CORE_KINDS.filter((k) => !relicOnly(k) || g.rules.relic).forEach((k, i) => g.drop('core', s.x - 2.8 + i * 0.8, s.z - 2.4, k));
  }
  // ?zoo=lord: dazu der Fürst, ein Stück dahinter; ?zoo=male: jedes Monster trägt ein anderes Mal
  if (params.get('zoo') === 'lord') g.lord.appear();
  if (params.get('zoo') === 'male') g.enemies.forEach((e, i) => g.brood.brand(e, (['shield', 'haste', 'brood', 'hex'] as const)[i % 4]));
  // die neue Brut hält für das Bild still: zurück in die Reihe, nachdem sie erschienen ist
  const grauen = params.get('zoo') === 'grauen',
    schwarm = params.get('zoo') === 'schwarm',
    bande = params.get('zoo') === 'bande' || params.get('zoo')! in STAGE;
  const row = params.get('zoo') === 'neu' || params.get('zoo') === 'wichte' || grauen || schwarm || bande ? g.enemies.map((e) => ({ e, x: e.x, z: e.z })) : [];
  // ... und wo keine Monster stehen sollen, schickt die Regie auch im Vorlauf keine
  if (params.get('zoo') === 'leer' || params.get('zoo') === 'brocken') g.director.off = true;
  for (let i = 0; i < 60; i++) g.update(1 / 60, IDLE);
  for (const o of row) {
    o.e.x = o.x;
    o.e.z = o.z;
    o.e.state = 1;
    o.e.act = 0;
    // (Blutschwingen: hinten hoch in der Luft, vorn auf Augenhöhe, die Toten am Boden)
    const m = o.e.type === 'bat' ? figureOf(o.e).demo : '';
    if (m) o.e.y = g.arena.groundAt(o.x, o.z) + (m.startsWith('tod') ? -o.e.def.fly : STAGE.blutschwinge.back.includes(m) ? 1.25 : 0.35);
  }
  if (schwarm) {
    // fürs Bild: jede in ihrer Pose und in einer Höhe, in der man sie sieht
    row.forEach((o, i) => {
      const e = o.e;
      e.y = [1.5, 1.7, 1.5, 1.75, 0.95, 0.1][i] ?? 1.5;
      e.anim = (i % 3) / e.def.animRate + 0.01;
      e.vx = e.vz = e.vy = 0;
      e.t = 0.5;
      if (i === 3) e.state = 2;
      else if (i === 4) e.state = 5;
      else if (i === 5) {
        e.state = 3;
        e.struck = false;
      }
    });
  }
  if (params.get('zoo') === 'bande') {
    // fürs Bild: die zweite Reihe holt aus bzw. zielt – der Schütze hat den Laser schon fest, Söldner, Gardist und Brecher legen an
    row.forEach((o, i) => {
      const e = o.e;
      e.vx = e.vz = 0;
      e.anim = 0.01;
      e.cool = 99;
      if (i < 5) return;
      e.state = 2;
      e.t = i > 5 && i < 9 ? 0.5 : 0.2;
      e.act = i > 6 ? 1 : 0;
      const l = Math.hypot(g.x - e.x, g.z - e.z) || 1;
      e.leapX = (g.x - e.x) / l + 0.12;
      e.leapZ = (g.z - e.z) / l;
      e.aim = Math.atan2(e.leapZ, e.leapX);
    });
  }
  if (grauen && row.length > 2) {
    // der zweite Wiedergänger liegt schon als Gebein da, und der Alb zeigt sich fürs Bild
    const heap = row[1].e;
    heap.state = 7;
    heap.t = 0.6;
    heap.lives = 0;
    heap.hp = 2;
    row[2].e.fuse = 30;
    row[2].e.veil = 0;
  }
  g.time = 0;
  // ?zoo=glut: Glutsäulen in vier Stadien, vom frischen Mal bis zur zusammenfallenden Säule
  if (params.get('zoo') === 'glut') [0.25, 0.9, 1.06, 1.3].forEach((k, i) => g.lord.omens.push({ x: s.x - 2.4 + i * 1.6, z: s.z - 2.2, r: 1.15, t: k, at: 1, dmg: 0 }));
  // ?zoo=blitz: die Male der Blitze in vier Stadien, vom ersten Knistern bis kurz vor dem Einschlag
  if (params.get('zoo') === 'blitz') [0.2, 0.5, 0.8, 0.97].forEach((k, i) => g.storm.bolts.push({ x: s.x - 4.2 + i * 2.8, z: s.z - 4.2, y: 0, t: k, at: 1, rod: null, pool: [], pts: null, seed: i * 7 }));
  // ?zoo=brocken: Glutbrocken der Hölle in vier Stadien – frisches Mal, glühendes Mal, im Sturz, Brandherd
  if (params.get('zoo') === 'brocken') {
    const A = g.arena;
    [0.2, 0.55, 0.8, 0.93].forEach((k, i) => {
      const x = s.x - 4.2 + i * 2.8,
        z = s.z - 6;
      g.hell.meteors.push({ x, z, y: A.surfaceAt(x, z), r: METEOR_R, t: k * 1.5, at: 1.5, dmg: 0, ox: -2.4, oz: -1.2, seed: i * 7 });
    });
    g.hell.blazes.push({ x: s.x - 2.6, y: A.surfaceAt(s.x - 2.6, s.z - 9.5), z: s.z - 9.5, r: 1, t: 0.6, life: 1e9, seed: 3 });
    g.hell.blazes.push({ x: s.x + 2.6, y: A.surfaceAt(s.x + 2.6, s.z - 9.5), z: s.z - 9.5, r: 1, t: 0.6, life: 1e9, seed: 11 });
  }
  testBrood(g);
  testWave(g);
  const core = coreFor(g);
  if (core) g.giveCore(core);
  armTest(g, true);
  // der Zoo steht still: die Waffe ist gleich oben
  if (g.arms.kind) g.arms.up = 1;
}
