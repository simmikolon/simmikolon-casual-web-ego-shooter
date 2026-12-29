// Welche Regeln für eine Karte gelten – und der Blick auf das, was nur eines der Spiele kennt. arenaOf, towerOf und raidOf sind
// für die Anzeige, den Zoo und die Testschalter gedacht; der Kern fragt Game.rules.
import type { ArenaDef } from '../arena-def';
import type { Game } from '../game';
import { ArenaRules } from './arena';
import { RaidRules } from './raid';
import type { Rules } from './rules';
import { TowerRules } from './tower';

export const rulesFor = (g: Game, def: ArenaDef): Rules => (def.raid ? new RaidRules(g, def.raid) : def.tower ? new TowerRules(g, def.tower) : new ArenaRules(g, !!def.relic));

export const arenaOf = (g: Game): ArenaRules | null => (g.rules instanceof ArenaRules ? g.rules : null);
export const towerOf = (g: Game): TowerRules | null => (g.rules instanceof TowerRules ? g.rules : null);
export const raidOf = (g: Game): RaidRules | null => (g.rules instanceof RaidRules ? g.rules : null);
