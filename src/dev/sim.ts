// Für die Balance: ?sim=N lässt den Autopiloten N Partien im Zeitraffer spielen und meldet die Ergebnisse in der
// Konsole. Die Schalter dazu (?simmax, ?turn, ?noise, ?verlauf, ?flucht …) stehen in der README.
import type { App } from '../app/app';
import { CORE_KINDS, relicOnly, WEAPON_KINDS } from '../game/data/arms';
import { DIFFICULTIES } from '../game/difficulty';
import { Game } from '../game/game';
import { arenaOf, raidOf, towerOf } from '../game/rules';
import { FLOORS } from '../game/tower';
import { params } from '../params';
import { testLimits, testArms, testPerks } from './switches';

/** Spielt die Partien durch. Danach steht eine frische Partie bereit. */
export function simulate(app: App): void {
  app.pilot.skill.turn = Number(params.get('turn') ?? 3.5);
  app.pilot.skill.noise = Number(params.get('noise') ?? 0.07);
  app.pilot.skill.cores = params.get('cores') !== '0';
  app.pilot.skill.alt = params.get('alt') !== '0';
  app.pilot.skill.dash = params.get('dash') !== '0';
  app.pilot.skill.ram = params.get('rammen') !== '0';
  const runs = Number(params.get('sim') || 5);
  // so lange (s) darf eine Partie höchstens dauern
  const simMax = Number(params.get('simmax') || 900);
  const out: string[] = [];
  for (let k = 0; k < runs; k++) {
    app.game = new Game(app.def, app.audio, DIFFICULTIES[app.dsel]);
    testPerks(app.game);
    testLimits(app.game);
    testArms(app.game);
    // Turmsturm (?modus=turm): die Partie zieht sich über die Etagen – auf dieser steht sie gerade
    let floor = app.floorSel;
    const lv = [0, 0, 0, 0, 0, 0, 0];
    const marks: string[] = [];
    // Überfall (?modus=ueberfall): je Abteil, wann es geklärt war, wie viel Leben und Munition da noch übrig waren
    const rooms: string[] = [];
    let step = '';
    // Gedränge: wie viele Monster stehen im Umkreis von 7 Schritt (zweimal je Sekunde gemessen)
    const crowd: number[] = [];
    const aliveLog: number[] = [];
    // Fluchtprobe: ab dieser Sekunde rennt der Bot zwölf Sekunden lang davon; jede Sekunde wird gezählt,
    // was ihm noch im Umkreis von 7 und 12 Schritt folgt
    const fleeAt = Number(params.get('flucht') || 0);
    const fleeLog: string[] = [];
    app.pilot.fleeGoal = null;
    // Verlauf (&verlauf): je Minute eingesteckter Schaden, Kills, mittlere Rausch-Stufe, der Anteil
    // der Zeit ohne Kill seit über 2,5 s (Leerlauf), Heilung, Zahl der Treffer und der schwerste Treffer –
    // daran sieht man, ob es schwerer wird und ob der Fluss hält. Dazu das Ende: Leben drei Sekunden
    // vor dem Tod, der schwerste Treffer in dieser Zeit und wie viele Monster zuletzt auf vier Schritt standen.
    const trace = params.has('verlauf');
    // (&verlauf=10: Abschnitte von zehn Sekunden statt einer Minute)
    const span = Math.max(1, Number(params.get('verlauf')) || 60) * 60;
    let bossSum = 0,
      costSum = 0;
    const course: string[] = [];
    let hpWas = app.game.hp,
      hurtSum = 0,
      killsWas = 0,
      lvSum = 0,
      idle = 0,
      healSum = 0,
      hits = 0,
      worst = 0;
    const last: number[] = [];
    const lastHit: number[] = [];
    // Takt: mittleres Gedränge (7 Schritt) je Sechstel der Welle (nach ihrem Fortschritt, ohne Pausen), getrennt für die ersten und die späteren
    // acht Minuten – zeigt, wie sich eine Welle aufbaut
    // ... und was den Nachschub aufhält (Anteile je Minute, siehe director.hold), dazu die mittlere Zahl Lebender
    // ... und der Fluss im Kampf gegen den Fürsten gegenüber dem übrigen Spiel (ab Minute 1,5):
    // Bilder, Kills, Summe der Rausch-Stufen, Bilder im Leerlauf, Summe der Lebenden – je [ohne, mit Fürst]
    const duel = [new Float64Array(5), new Float64Array(5)];
    let duelKills = 0;
    const why = new Float64Array(9);
    let heads = 0;
    const stall: string[] = [];
    const beat = [new Float64Array(6), new Float64Array(6)];
    const beatN = [new Float64Array(6), new Float64Array(6)];
    let steps = 0;
    // je Welle: Dauer ohne die Pause, die längste Ruhe darin (niemand am Leben), Höchstzahl zugleich – und wie viele noch leben, wenn die nächste beginnt
    const waves: number[][] = [];
    const waveFrom = app.game.wave;
    let waveWas = -1;
    let waveAt = 0,
      calm = 0,
      calmMax = 0,
      most = 0;
    while (!app.game.dead && app.game.time < simMax) {
      const fleeing = fleeAt > 0 && app.game.time >= fleeAt && app.game.time < fleeAt + 12;
      app.game.update(1 / 60, fleeing ? app.pilot.flee(app.game, 1 / 60) : app.pilot.controls(app.game, 1 / 60));
      if (fleeAt > 0 && app.game.time >= fleeAt - 1 && app.game.time < fleeAt + 22 && steps % 60 === 0) {
        let n7 = 0,
          n12 = 0;
        for (const e of app.game.enemies) {
          if (e.state === 4) continue;
          const d = Math.hypot(e.x - app.game.x, e.z - app.game.z);
          if (d < 7) n7++;
          if (d < 12) n12++;
        }
        fleeLog.push(`${n7}/${n12}/${app.game.alive}`);
      }
      const D = app.game.director;
      const rd = raidOf(app.game);
      if (rd && rd.way.step !== step) {
        step = rd.way.step;
        if (step === 'daten') rooms.push(`${rd.way.no + 1}@${app.game.time.toFixed(0)}s/hp${Math.round(app.game.hp)}/mun${rd.arsenal.ammo.total('fuenfzig')}`);
      }
      if (D.resting && app.game.cleared > waves.length + waveFrom) waves.push([Math.round(app.game.time - waveAt), Math.round(calmMax), most, 0]);
      if (D.phase === 'herald' && waveWas !== app.game.wave) {
        waveWas = app.game.wave;
        waveAt = app.game.time;
        calm = calmMax = most = 0;
        if (waves.length) waves[waves.length - 1][3] = D.alive;
      }
      if (D.phase === 'fight') {
        calm = D.alive ? 0 : calm + 1 / 60;
        calmMax = Math.max(calmMax, calm);
        most = Math.max(most, D.alive);
      }
      app.pilot.pick(app.game);
      lv[app.game.level]++;
      if (trace) {
        const d = hpWas - app.game.hp;
        if (d > 0.5) {
          hurtSum += d;
          hits++;
          worst = Math.max(worst, d);
        } else if (d < 0) healSum -= d;
        last.push(hpWas);
        lastHit.push(Math.max(0, d));
        if (last.length > 180) {
          last.shift();
          lastHit.shift();
        }
        hpWas = app.game.hp;
        lvSum += app.game.level;
        why[app.game.director.hold]++;
        if (app.game.boss) bossSum++;
        for (const e of app.game.enemies) if (e.state !== 4) costSum += e.def.cost;
        if (app.game.time > 90) {
          const dd = duel[app.game.boss ? 1 : 0];
          dd[0]++;
          dd[1] += app.game.kills - duelKills;
          dd[2] += app.game.level;
          if (app.game.sinceKill > 2.5) dd[3]++;
          dd[4] += app.game.alive;
        }
        duelKills = app.game.kills;
        heads += app.game.alive;
        if (app.game.sinceKill > 2.5) idle++;
        if ((steps + 1) % span === 0) {
          course.push(`${Math.round(hurtSum)}/${app.game.kills - killsWas}/${(lvSum / span).toFixed(1)}/${Math.round((idle / span) * 100)}/${Math.round(healSum)}/${hits}/${Math.round(worst)}`);
          stall.push(Array.from(why, (v) => Math.round((v / span) * 100)).join('.') + '.' + (heads / span).toFixed(1) + ':' + Math.round((bossSum / span) * 100) + ':' + (costSum / Math.max(1, heads)).toFixed(2));
          bossSum = costSum = 0;
          why.fill(0);
          hurtSum = lvSum = idle = healSum = hits = worst = heads = 0;
          killsWas = app.game.kills;
        }
      }
      if (++steps % 30 === 0) {
        let n = 0;
        for (const e of app.game.enemies) if (e.state !== 4 && Math.hypot(e.x - app.game.x, e.z - app.game.z) < 7) n++;
        crowd.push(n);
        aliveLog.push(app.game.alive);
        if (trace && !app.game.director.resting) {
          const part = app.game.time < 480 ? 0 : 1;
          const bin = Math.min(5, Math.floor(app.game.director.progress * 6));
          beat[part][bin] += n;
          beatN[part][bin]++;
        }
      }
      if (steps % 1800 === 0) marks.push(`${Math.round(app.game.time)}s:hp${Math.round(app.game.hp)}/n${app.game.alive}/x${app.game.level}`);
      // bezwungen: die Partie ist vorbei (den Weg durch das Tor geht der Bot nur im Spiel)
      if (app.game.rules.won) break;
      if (app.game.rules.done) {
        // der Aufzug ist oben: weiter auf der nächsten Etage, mit allem, was der Spieler mitbringt – oder der Turm ist bezwungen
        if (floor + 1 >= FLOORS.length) break;
        const below = app.game;
        app.game = new Game(FLOORS[++floor], app.audio, DIFFICULTIES[app.dsel]);
        app.game.inherit(below);
        testLimits(app.game);
      }
    }
    // je Fünf-Minuten-Abschnitt: Mittel^95-Perzentil des Gedränges und die mittlere Zahl Lebender
    const mean = (v: number[]): number => v.reduce((x, y) => x + y, 0) / Math.max(1, v.length);
    const blocks: string[] = [];
    for (let b0 = 0; b0 < crowd.length; b0 += 600) {
      const part = crowd.slice(b0, b0 + 600);
      const sorted = [...part].sort((x, y) => x - y);
      blocks.push(`${mean(part).toFixed(1)}^${sorted[Math.floor(sorted.length * 0.95)]}/${mean(aliveLog.slice(b0, b0 + 600)).toFixed(0)}`);
    }
    const press = blocks.join(' ');
    const tot = lv.reduce((a, b) => a + b, 0);
    const tw = towerOf(app.game),
      rd = raidOf(app.game);
    const kit = app.game.rules.arsenal!;
    const { relic } = app.game.rules;
    out.push(
      `run ${k}: t=${app.game.time.toFixed(0)}s kills=${app.game.kills} score=${app.game.score} wave=${app.game.wave} geschafft=${app.game.cleared}${app.game.rules.won ? ' bezwungen' : ''}${tw ? ` etage=${tw.floor.no}/${tw.done ? 'oben' : tw.way.secured ? 'gesichert' : 'besetzt'} zweite=${kit.pistol.paired} flinte=${kit.shotgun.since}:${kit.shotgun.shots}:${kit.ammo.total('kaliber12')} mp=${kit.smg.since}:${kit.smg.shots}:${kit.ammo.total('neun')}:${kit.smg.paired} munition=${kit.pistol.shots}:${kit.ammo.log.found}:${kit.ammo.total('fuenfzig')}:${kit.ammo.log.dry.toFixed(0)}:${kit.ammo.log.help}` : ''}${rd ? ` abteil=${rd.way.no + 1}/${rd.way.step}/${rd.way.wave + 1} geklärt=${rooms.join(',') || '-'} zweite=${kit.pistol.paired} munition=${kit.pistol.shots}:${kit.ammo.log.found}:${kit.ammo.total('fuenfzig')}:${kit.ammo.log.dry.toFixed(0)}:${kit.ammo.log.help}` : ''}${relic ? ` relikt=${relic.stufe}@${relic.log.grew.join('/')} wahl=${relic.log.picks.join('/') || '-'} schuss=${relic.log.shots} ampullen=${relic.log.found.toFixed(0)} leer=${relic.log.poor}` : ''} wellen=${waves.map((w) => w.join(':')).join(',')} gedränge=[${press}] zurück=${app.game.brood.recalls}${fleeLog.length ? ' flucht=' + fleeLog.join(' ') : ''}${trace ? ` takt=${beat.map((b, i) => Array.from(b, (v, j) => (v / Math.max(1, beatN[i][j])).toFixed(1)).join('/')).join(' ')}` + ' fürstkampf=' + duel.map((d) => `${(d[0] / 60).toFixed(0)}s:${((d[1] / Math.max(1, d[0])) * 3600).toFixed(0)}:${(d[2] / Math.max(1, d[0])).toFixed(1)}:${((d[3] / Math.max(1, d[0])) * 100).toFixed(0)}:${(d[4] / Math.max(1, d[0])).toFixed(1)}`).join('|') + ' halt=' + stall.join(' ') + ' verlauf=' + course.join(' ') + (app.game.dead ? ` ende=${Math.round(last[0] ?? 0)}/${Math.round(Math.max(0, ...lastHit))}/${app.game.enemies.filter((e) => e.state !== 4 && Math.hypot(e.x - app.game.x, e.z - app.game.z) < 4).length}/${app.game.maxHp}` : '') : ''} cores=${app.game.corePicks} kerne=${CORE_KINDS.filter((c) => relic || !relicOnly(c)).map((c) => c + ':' + (app.game.coreLog[c] ?? 0)).join(',')} waffen=${WEAPON_KINDS.map((c) => c + ':' + (app.game.arms.log[c] ?? 0)).join(',')} entl=${app.game.discharge.count} nova=${app.game.discharge.novas} sprung=${app.game.dash.count} rammen=${app.game.dash.hits}/${app.game.dash.kills}/${app.game.dash.booms}/${app.game.dash.dominoes} gnade=${app.game.mercy.reeled}/${app.game.mercy.big}/${app.game.mercy.reaped}/${app.game.mercy.healed}/${app.game.mercy.spread} glut=${app.game.scorches} fürst=${app.game.lord.kills} altar=${app.game.boons} kraft=${app.game.powerPicks} licht=${app.game.lifePicks}/${app.game.revives} segen=${app.game.perkList.map((id) => id + (app.game.perks[id] > 1 ? app.game.perks[id] : '')).join('+') || '-'} multi=${app.game.bestMulti} male=${app.game.eliteKills} dieb=${app.game.thief.kills}/${app.game.thief.seen} galle=${app.game.toad.burns} eigentor=${app.game.brood.ownGoals} blitz=${app.game.storm.kills}/${app.game.storm.shocks} funken=${app.game.hell.storms}/${app.game.hell.ignitions} brocken=${app.game.hell.meteorKills}/${app.game.hell.meteorHits} brand=${app.game.hell.fireBurns} laser=${app.game.lab.laserKills}/${app.game.lab.laserHits} tanks=${app.game.lab.tankBursts}/${app.game.lab.tankKills} alarm=${app.game.lab.lockdowns} strahl=${app.game.lab.beamKills}/${app.game.lab.beamHits} nebel=${app.game.mist.tides} lampe=${app.game.torch.uses} türen=${app.game.doors.opens} siegel=${app.game.seals.log.map((t) => t.toFixed(0)).join('/') || '-'} rotten=${app.game.squads.sent}/${app.game.squads.routs} grauen=${app.game.foot.risen}/${app.game.shots.wailsShot}/${app.game.flayer.hits}/${app.game.basilisk.broken} feuer=${app.game.pyro.thrown}/${app.game.pyro.hits}/${app.game.pyro.kills} sturz=${app.game.bat.dives}/${app.game.bat.bites}/${app.game.bat.shotDown}${app.game.marauder.shots ? ` marodeur=${app.game.marauder.shots}/${app.game.marauder.hits}/${app.game.marauder.blown}/${app.game.marauder.freed}` : ''}${app.game.rattler.bursts ? ` gerippe=${app.game.rattler.bursts}/${app.game.rattler.rolls}/${app.game.rattler.lulls}` : ''}${app.game.maw.spewed ? ` maul=${app.game.maw.spewed}/${app.game.maw.choked}/${app.game.maw.torn}` : ''} schaden=${Object.entries(app.game.hurtLog).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ':' + Math.round(v)).join(',') || '-'} brut=${Object.entries(app.game.brood.spawnLog).map(([k, v]) => k + ':' + v).join(',') || '-'} mut=${(arenaOf(app.game)?.mutLog ?? []).join('+') || '-'} lv%=${lv
        .slice(1)
        .map((v) => Math.round((v / tot) * 100))
        .join('/')} | ${marks.join(' ')}`,
    );
  }
  console.log('SIM ' + app.def.id + ' ' + DIFFICULTIES[app.dsel].id + '\n' + out.join('\n'));
  document.title = 'SIMDONE';
  app.game = new Game(app.def, app.audio, DIFFICULTIES[app.dsel]);
}
