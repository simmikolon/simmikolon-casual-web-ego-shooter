// Wie stark ist eine Waffe? Der Autopilot spielt im Zeitraffer ganze Partien im Klosterhof, und gemessen wird die Waffe selbst: wie
// lange jede Welle dauert, wie viel Schaden sie macht – je Welle, je Stufe, je Gestalt – und wie lange die Fürsten durchhalten.
// (npm run balance fragt dagegen, ob man überlebt.)
//
//   npm run kampfzeit                         das Relikt gegen das alte Arsenal, schwacher und starker Schütze
//   npm run kampfzeit -- neu                  nur das Relikt
//   npm run kampfzeit -- blast:3 blast:4      das Relikt, mit diesem Kern (und nur dem) auf dieser Stufe festgehalten
//   npm run kampfzeit -- blast                ... mit diesem Kern, und die Stufe folgt wie sonst dem Rausch
//   npm run kampfzeit -- stand                Schuss/s und Schaden/s jeder Stufe auf ein einzelnes Ziel, ohne Nachladen: so heiß, dass sie eben beginnt, und kurz vor der nächsten
//   npm run kampfzeit -- --schwach            nur ein Schütze (oder --stark)
//   npm run kampfzeit -- --sek=90             so lange rechnet jede Messung (Vorgabe 45): mehr Partien, weniger Zufall
//
// In 45 Sekunden schafft eine Seite 12 bis 30 Partien. Unterschiede unter etwa 5 % sind dabei Zufall, und die Fürstenkämpfe streuen viel
// stärker: Dafür mit --sek=100 messen. Höchstens vier Messungen laufen zugleich. Der Bot ist kein Mensch: Ob sich eine Waffe zu stark
// anfühlt, sagt vor allem, wie weit Stufe I und IV auseinanderliegen (stand), wie lange sie sich auf jeder hält (Zeitanteil) und wie oft sie
// wechselt – nicht die Kampfzeit allein.
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const CORES = ['arc', 'blast', 'plasma', 'saw', 'burn', 'lead'];
/** Die beiden Schützen von npm run balance: wie schnell sie sich drehen, wie weit sie danebenzielen */
const SHOOTERS = { schwach: { turn: 1.2, noise: 0.45 }, stark: { turn: 3.5, noise: 0.07 } };

const args = process.argv.slice(2);
const wanted = args.filter((a) => !a.startsWith('--'));
const sek = Number(args.find((a) => a.startsWith('--sek='))?.slice(6) ?? 45);
const odd = [...wanted.filter((a) => !(['alt', 'neu', 'stand'].includes(a) || new RegExp(`^(${CORES.join('|')})(:[1-4])?$`).test(a))), ...args.filter((a) => a.startsWith('--') && !/^--(schwach|stark|sek=\d+)$/.test(a))];
if (odd.length || !(sek > 0)) {
  console.error(`unbekannt: ${odd.join(' ')}\nnode scripts/kampfzeit.mjs [alt] [neu] [stand] [${CORES.join('|')}[:<Stufe>]] [--schwach|--stark] [--sek=<Sekunden>]`);
  process.exit(2);
}
const shooters = Object.keys(SHOOTERS).filter((s) => args.includes('--' + s));
const jobs = (wanted.length ? wanted : ['alt', 'neu']).flatMap((was) => (was === 'stand' ? ['leer', ...CORES] : [was]).map((w) => [was, w])).flatMap(([job, was]) => (job === 'stand' ? ['stand'] : shooters.length ? shooters : Object.keys(SHOOTERS)).map((shooter) => ({ was, shooter })));

/** Läuft in der Seite: Partien, bis die Zeit um ist. Liefert Summen. */
const measure = async ({ core, stufe, skill, sek }) => {
  const { Bot } = await import('/src/bot.ts');
  const { arena, sfx, diff } = window.game,
    Game = window.game.constructor;
  const DT = 1 / 60;
  const end = performance.now() + sek * 1000,
    left = () => performance.now() < end;
  // je Welle, Stufe, Gestalt: Schaden, Zeit im Kampf (s), Schüsse
  const s = { games: 0, won: 0, dead: 0, waves: {}, lords: [], life: [], wave: {}, heat: {}, form: {}, hurt: 0, minutes: 0, load: 0, poor: 0, up: 0, down: 0 };
  const add = (o, k, dmg, shots) => {
    const q = (o[k] ??= [0, 0, 0]);
    q[0] += dmg;
    q[1] += DT;
    q[2] += shots;
  };
  while (left()) {
    const g = new Game(arena.def, sfx, diff),
      bot = new Bot();
    Object.assign(bot.skill, skill);
    const { relic } = g.rules;
    if (core) g.giveCore(core);
    if (stufe) relic.growTo(stufe);
    let since = -1,
      lord = 0,
      shots = 0,
      time = 0,
      was = 1,
      { hp } = g;
    // (gezählt wird an den Lebenspunkten, nicht an den Treffern: So zählen auch Brand und alles andere, was nachwirkt)
    const life = new Map();
    while (!g.dead && !g.rules.won && left()) {
      const { cleared } = g;
      g.update(DT, bot.controls(g, DT));
      bot.pick(g);
      s.hurt += Math.max(0, hp - g.hp);
      ({ hp } = g);
      if (g.cleared > cleared) {
        (s.waves[g.cleared] ??= []).push(time);
        time = 0;
      }
      let dmg = 0;
      for (const e of g.enemies) {
        const now = Math.max(0, e.hp),
          before = life.get(e) ?? now;
        life.set(e, now);
        dmg += Math.max(0, before - now);
        if (e.type !== 'lord') continue;
        if (since < 0 && now > 0 && now < e.maxHp) {
          since = g.time;
          s.life[lord] = e.maxHp;
        } else if (since >= 0 && now === 0) {
          (s.lords[lord++] ??= []).push(g.time - since);
          since = -1;
        }
      }
      const n = relic ? relic.log.shots - shots : 0;
      shots += n;
      const now = relic?.stufe ?? 1;
      const step = now - was;
      was = now;
      if (g.director.phase !== 'fight') continue;
      if (step) s[step > 0 ? 'up' : 'down']++;
      time += DT;
      if (relic?.loading) s.load += DT;
      add(s.wave, g.wave, dmg, n);
      add(s.heat, relic ? 'Stufe ' + now : 'x' + g.level, dmg, n);
      if (relic) add(s.form, `${relic.kern} ${relic.stufe}`, dmg, n);
    }
    s.games++;
    s.minutes += g.time / 60;
    s.poor += relic?.log.poor ?? 0;
    if (g.rules.won) s.won++;
    if (g.dead) s.dead++;
  }
  return s;
};

/** Läuft in der Seite: Ein Ghul steht still vor ihm und fällt nie, das Magazin wird nie leer. Liefert je Stufe [Schuss/s, Schaden/s] an ihrem Anfang und kurz vor der nächsten, dazu mit Zwilling */
const stand = ({ core }) => {
  const { arena, sfx, diff } = window.game,
    Game = window.game.constructor;
  const DT = 1 / 60,
    WARM = 4,
    TIME = 10,
    HP = 1e6;
  const out = [];
  for (const twin of core === 'plasma' ? [0] : [0, 1])
    for (let stufe = 1; stufe <= (core === 'leer' ? 3 : 4); stufe++) {
      const row = { twin, stufe, bei: [] };
      for (const end of [0, 1]) {
        const g = new Game(arena.def, sfx, diff);
        const { relic, stages } = g.rules;
        const heat = stages[stufe - 1 + end]?.at ?? 1;
        if (core !== 'leer') g.giveCore(core);
        g.perks.twin = twin;
        relic.growTo(stufe);
        const { x, z } = g,
          tx = x + Math.cos(g.yaw) * 3.5,
          tz = z + Math.sin(g.yaw) * 3.5;
        const e = g.brood.spawn('grunt', tx, tz);
        let dmg = 0,
          from = 0;
        for (let t = 0; t < (WARM + TIME) * 60; t++) {
          if (t === WARM * 60) [dmg, from] = [0, relic.log.shots];
          Object.assign(g, { x, z, heat, sinceKill: 0, iframes: 9, enemies: [e], pickups: [] });
          Object.assign(e, { x: tx, z: tz, kx: 0, kz: 0, state: 1, t: 1, hp: HP, maxHp: HP, reeled: true });
          for (const w of relic.pieces) Object.assign(w, { ammo: 99, load: -1 });
          g.update(DT, { mx: 0, mz: 0, turn: 0, fire: true, alt: false, jump: false, dash: false });
          dmg += HP - e.hp;
        }
        row.bei.push([(relic.log.shots - from) / TIME, dmg / TIME]);
      }
      out.push(row);
    }
  return out;
};

/** Der Wert, unter dem dieser Anteil liegt */
const at = (v, k) => [...v].sort((a, b) => a - b)[Math.floor((v.length - 1) * k)];
const median = (v) => at(v, 0.5);
const row = (o, relic) =>
  Object.entries(o)
    .filter(([, q]) => q[1] > 20)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, q]) => `${k}: ${(q[0] / q[1]).toFixed(1)}${relic ? '/' + (q[2] / q[1]).toFixed(1) : ''}`)
    .join('  ');

const server = await createServer({ root, logLevel: 'error', server: { port: 5341, strictPort: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
let failed = 0;
const run = async ({ was, shooter }) => {
  const page = await browser.newPage({ viewport: { width: 320, height: 200 } });
  const still = shooter === 'stand';
  const [core, stufe] = was === 'alt' || was === 'neu' ? [] : was.split(':');
  try {
    const url = `${server.resolvedUrls.local[0]}?arena=1&stufe=pilger&waffen=${was === 'alt' ? 'alt' : 'neu'}&zoo=leer&debug`;
    const broken = new Promise((_, fail) => page.on('pageerror', fail));
    const s = await Promise.race([
      broken,
      (async () => {
        await page.goto(url);
        await page.waitForFunction(() => window.game?.arena, null, { timeout: 60_000 });
        return still ? page.evaluate(stand, { core }) : page.evaluate(measure, { core, stufe: Number(stufe) || 0, skill: SHOOTERS[shooter], sek });
      })(),
    ]);
    if (still) {
      const say = ([shots, dmg]) => `${shots.toFixed(1)} · ${dmg.toFixed(1)}`;
      console.log(`\n${was} (Schuss/s · Schaden/s)\n${s.map(({ twin, stufe, bei }) => `  ${stufe}${twin ? ' Zwilling' : '         '}  am Anfang ${say(bei[0])}   zuletzt ${say(bei[1])}`).join('\n')}`);
      return;
    }
    const relic = was !== 'alt';
    const fight = Object.values(s.heat).reduce((n, q) => n + q[1], 0);
    const lines = [
      `Kampfzeit je Welle (s)  ${Object.entries(s.waves).map(([w, t]) => `${w}: ${median(t).toFixed(0)}`).join('  ')}`,
      `Fürsten, erster Treffer bis Tod  ${s.lords.map((t, i) => `${i + 1}. (${s.life[i]} Leben): ${median(t).toFixed(0)} s, die mittlere Hälfte ${at(t, 0.25).toFixed(0)} bis ${at(t, 0.75).toFixed(0)}, aus ${t.length} Kämpfen`).join(', ') || '-'}`,
      `Schaden/s${relic ? ' und Schuss/s' : ''} je Welle  ${row(s.wave, relic)}`,
      `... je Stufe  ${row(s.heat, relic)}`,
      `Zeitanteil je Stufe  ${Object.entries(s.heat).sort(([a], [b]) => a.localeCompare(b)).map(([k, q]) => `${k}: ${((100 * q[1]) / fight).toFixed(0)}%`).join('  ')}${relic ? `; sie lädt ${((100 * s.load) / fight).toFixed(0)}% der Zeit, ganz leer ist sie ${(s.poor / s.games).toFixed(0)}-mal je Partie; je Minute geht es ${((60 * s.up) / fight).toFixed(1)}-mal hinauf und ${((60 * s.down) / fight).toFixed(1)}-mal hinab` : ''}`,
      `eingesteckt  ${(s.hurt / s.minutes).toFixed(0)} Schaden je Minute`,
      ...(relic ? [`... je Gestalt  ${row(s.form, relic)}`] : []),
    ];
    console.log(`\n${was}, ${shooter}er Schütze: ${s.games} Partien (${s.won} bezwungen, ${s.dead} gestorben)\n  ${lines.join('\n  ')}`);
  } catch (e) {
    failed++;
    console.log(`\n${was}, ${shooter}: ${String(e.message ?? e).split('\n')[0]}`);
  }
  await page.close();
};
await Promise.all(Array.from({ length: 4 }, async () => {
  while (jobs.length) await run(jobs.shift());
}));
await browser.close();
await server.close();
process.exit(failed ? 1 : 0);
