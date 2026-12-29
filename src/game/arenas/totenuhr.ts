// Arena 4: die Totenuhr.
import { UNLOCK_WAVE } from '../data/waves';
import { galgenSprites } from '../../art/galgen';
import { T } from '../../art/tiles/ids';
import { RING_CELLS, RING_N } from '../../art/tiles/totenuhr';
import { totenuhrSprites } from '../../art/totenuhr';
import type { Pix } from '../../gfx/pix';
import type { ArenaDef } from '../arena-def';
import { type CellType, STAIR_RISE, type Seg, type Tex, h2 } from '../arena';
import { ALTARS, RAVENS, ROPES, TREES, WATCH, fixed, lights, props } from './totenuhr-kulisse';

/**
 * Ein Dom für die Zeit. Vier Haupträume, jeder mit eigenem Altar und jeder misst die Zeit auf seine Weise; dazwischen
 * liegen verwinkelte Wege. Der Kristall bleibt nicht im Hof: verfinstert sich der Mond, erscheint er in einem anderen der vier
 * (siehe mechanics/eclipse.ts) – so zieht der Kampf mit den Stunden durch das ganze Bauwerk.
 *
 *   Stundengarten 2 │ Uhrwerk 2 (im Turm)     │ Uhrenkabinett 2
 *   Gang 0–2 (offen)│ Uhrhof 0, Altan 2       │ Kerzengang 0–2
 *   Pendelhaus 1    │                         │ Sternwarte 1
 *   Gassen 2–3      │ Glockenhalle 2          │ Sandkammer 1
 *
 * Man beginnt auf dem Altan, hoch über dem Hof: vor einem liegt im Pflaster das Zifferblatt um den Altar, dahinter steht der Turm
 * mit der großen Uhr. Vier Zeichen führen durch das Bauwerk, über jeder Tür das des Raums, zu dem sie führt: Sonne (Hof), Pendel,
 * Stern und Blatt.
 *
 * Kartenzeichen:
 *   # Mauer   E Mauer des Hofs und der Glockenhalle   N von Pendelhaus und Sternwarte   F Turm und Uhrwerk   A Häuser der Gassen
 *   . Uhrhof   B Altar   C Säule   q Sockel mit Figur   t Altan   b Brüstung   D Wange einer Treppe
 *   n Portal unter der Uhr, Tor zur Glockenhalle   d Durchgang   h Glockenhalle   K Pfeiler   j die gestürzte Glocke
 *   f flüssiges Gold   I Mauer, von der es stürzt
 *   u Uhrwerk   a Seitenschiff   k Pfeiler dazwischen   M das Werk
 *   g Rasen   p Kies   H Hecke   Y Galgenbaum   s Teich   G Grabstein   U Altar im Garten
 *   w Pendelhaus   x Rinne des Pendels   O Altar darin   W Bühne   r ihr Geländer   P Stütze   X Kiste
 *   c Pflaster von Gang und Gassen   V Brunnen   o Kiste
 *   e Kerzengang   1 2 3 4 Sternwarte (von der Öffnung der Kuppel nach außen)   S Altar darin   Q Säule
 *   l Kabinett   R Regal   T Tisch   z Sandkammer   Z die große Sanduhr   J Pfeiler darin
 *   ^ v < > Treppen (sie steigen nach Nord, Süd, West, Ost)
 */
const MAP = [
  '##################################################################',
  '##################################################################',
  '##ggggggggppggggggggg#####FFFFFFFFFFFFFF#####llllllllT#lllllllll##',
  '##gYggggGgppgGgggggYg#####FuuuuuuuuuuuuF#####llllllllT#llRllllll##',
  '##ggHHHHggppggHHHHHgg###aaauuuuuuuuuuuuaaa###lllllllll#llRllRlll##',
  '##ggHgggggppggggggHgg###aakuuuuuuuuuuuukaa###llRRRRlll#llRllRlll##',
  '##ggHYgHggppggHHGgHgg###aaauuuuuuuuuuuuaaa###llllllllldlllllRlll##',
  '##ggHggHgppppggHggHgg###aaauuuuuuuuuuuuaaa###llllllllldlllllllll##',
  '##GgggHgppppppgHggggg###aaauuuMMMMMMuuuaaa###llRRllRRl#llRllllll##',
  '##gggggppppppppgggggg###aakuuuMMMMMMuuukaa###lllllllll#llRllRlll##',
  '##pppppppppppppppppppdddaaauuuMMMMMMuuuaaadddlllllllll#llRllRlll##',
  '##ppppppppUUpppppppppdddaaauuuMMMMMMuuuaaadddlllllllll#lllllllll##',
  '##ppppppppUUppppppppp###aaauuuuuuuuuuuuaaa#######dd#########dd####',
  '##gggggppppppYpgggggg###aakuuuuuuuuuuuukaa###lllllllll#lllllllTT##',
  '##GgggggppppppgggggGg###aaauuuuuuuuuuuuaaa###lllllllll#llllllllT##',
  '##ggHgHHgppppggsssggg###aaauuuuuuuuuuuuaaa###llRRllRll#lllRRRlll##',
  '##ggHggHggppggsssssgg###aaauuuuuuuuuuuuaaa###llllllRll#lllllllll##',
  '##ggHggHggppgsssYssgg###aakuuuD^^^^Duuukaa###llllllRlldlllllllll##',
  '##ggHgggggppggsssssgg###aaauuuD^^^^Duuuaaa###lllRRlllldlllRRRRll##',
  '##ggHHHHggppggssssggg#####FuuuD^^^^DuuuF#####lllRRllll#lllllllll##',
  '##gYggggGgppgggssgggg#####FuuuD^^^^DuuuF#####Tllllllll#lllllllll##',
  '##ggggggggppggggggggg#####FFFFFnnnnFFFFF#####lllllllll#lllllllTT##',
  '########N^^N#######dd####EEFFFFnnnnFFFFEE####dd########^^#########',
  '#NNNNNNNN^^NNNNNNNNcc###EE..............EE###ee#######N^^N########',
  '#NXXwwwwwww>>WWWWWdcc##EE...q........q...EE##ee#####NNN44NNN######',
  '#NXwwwwwwww>>WWWWWdcc#EE..................EE#ee###NNN444444NNN####',
  '#NwwwwwwwwwwwrWWWWNccEEY..................YEEee##NN4444444444NN###',
  '#NwwwwwwwxxwwrrrrrN^^E......................E^^#NN444Q3333Q444NN##',
  '#NwwwwPwwxxwwwwwwwN^^E...C..............C...E^^#N44433333333444N##',
  '#NwwwwwwwxxwwwwwwwN^^E......................E^^NN44332222223344NN#',
  '#NwwwwwwwxxwwPwwwwN^^E......................E^^N44Q3222112223Q44N#',
  '#NwwwwwwwxxwwwwwwwNccE......................EeeN4433221111223344N#',
  '#Nwwwwwwwxxwwwww<<dccd..........BB..........deed>>32211111122444N#',
  '#Nwwwwwwwxxwwwww<<dccd..........BB..........deed>>32211SS1122444N#',
  '#NwwOOwwwxxwwwww<<dccd......................deed>>32211SS1122444N#',
  '#NwwOOwwwxxwwwwwwwNccE......................EeeN4432211111122444N#',
  '#NwwwwwwwxxwwwwwwwNvvE......................EvvN4433221111223344N#',
  '#NwwwwwwwxxwwwwwwwNvvE...C..............C...EvvN44Q3222112223Q44N#',
  '#NwwwwwwwxxwwwwwwwNvvE......................EvvNN44332222223344NN#',
  '#NwwwwwwwxxwwwwwwwNvvE......................Evv#N44433333333444N##',
  '#NwwwwPwwxxwwPwwwwNccE......DvvvvvvvvD......Eee#NN444Q3333Q444NN##',
  '#NwwwwwwwxxwwwwwwwNccEbbbbbbDvvvvvvvvDbbbbbbEee##NN4444444444NN###',
  '#NwwwwwwwxxwwwwwwwNccEttttttDvvvvvvvvDttttttEee###NNN444444NNN####',
  '#NXwwwwwwwwwwwwwXwNccEttttttDvvvvvvvvDttttttEee#####NNNddNNN######',
  '#NXwwwwwwwwwwwwXXXNccEttttttttttttttttttttttEee########dd#########',
  '#NNNNNNNNvvNNNNNNNNccEEEEEEEEEnnnnnnEEEEEEEEEee########dd#########',
  '########NvvN######AccA##EEEEEEnnnnnnEEEEEE###ee########dd#########',
  '##AAAAAAAccAAAAAAAAcoA##EhhhhhhhhhhhhhhhhE###zz######zzzzzzzzz####',
  '##AAAAAAAccAAAAAAAAccA#EEhhhhhhhhhhhhhhhhEE##zz######zzzzzzzzz####',
  '##AAAAAAAccAAAAAAAAccA#EhhhhhhhhhhhhhhhhhhE##zz####zzzzzzzzzzzzz##',
  '##AAAAAccccccccccccccA#EhhhKhhhhhhhhhhKhhhE##zz####zzJzzzzzzJzzz##',
  '#AAAAAAccccccccccccccA#EhhhhhhhhhhhhhhhhhhE##zz####zzzzzzzzzzzzz##',
  '#AccccccccccccYcAAAAAAAEhhhhhhhffffhhhhhhhE##zz####zzzzzzzzzzzzz##',
  '#AcccccccccVVcccccccccddhhhhhhhfjjfhhhhhhhddzzzzz<<zzzzzzzzzzzzz##',
  '#AccAAAccccVVcccccccccddhhhhhhhfjjfhhhhhhhddzzzzz<<zzzzzZZzzzzzz##',
  '#AvvAAAcccccccccAccAAAAEhhhhhhhffffhhhhhhhE##zz####zzzzzZZzzzzzz##',
  '#AvvAAAocccccccoAccAAA#EhhhhhhhhffhhhhhhhhE##zz####zzzzzzzzzzzzz##',
  '#AccAAAAAAAvvAAAAccAAA#EhhhKhhhhffhhhhKhhhE##zz####zzzzzzzzzzzzz##',
  '#AccAAAAAAAvvAAAAccAAA#EhhhhhhhffffhhhhhhhE##zz####zzzzzzzzzzzzz##',
  '#Acccccccccccc<<cccAAA#EEEhhhhffffffhhhhEEE##zzzz<<zzJzzzzzzJzzz##',
  '#Acocccccccccc<<cccAAA###EhhhhffffffhhhhE####zzzz<<zzzzzzzzzzz####',
  '#AAAAAAAAAAAAAAAAAAAAA###EEEEEEEIIEEEEEEE##########zzzzzzzzzzz####',
  '##################################################################',
  '##################################################################',
];
/** Höhen dazu, in Viertelschritten (nach 9 geht es mit : ; < weiter). Mauern beginnen bei null */
const HEIGHTS = [
  '000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000',
  '008888888888888888888000000000000000000000000888888888088888888800',
  '008888888888888888888000000888888888888000000888888888088888888800',
  '008888888888888888888000888888888888888888000888888888088888888800',
  '008888888888888888888000888888888888888888000888888888088888888800',
  '008888888888888888888000888888888888888888000888888888888888888800',
  '008888888888888888888000888888888888888888000888888888888888888800',
  '008888888888888888888000888888888888888888000888888888088888888800',
  '008888888888888888888000888888888888888888000888888888088888888800',
  '008888888888888888888888888888888888888888888888888888088888888800',
  '008888888888888888888888888888888888888888888888888888088888888800',
  '008888888888888888888000888888888888888888000000088000000000880000',
  '008888888888888888888000888888888888888888000888888888088888888800',
  '008888888888888888888000888888888888888888000888888888088888888800',
  '008888888888888888888000888888888888888888000888888888088888888800',
  '008888888888888888888000888888888888888888000888888888088888888800',
  '008888888888888888888000888888066660888888000888888888888888888800',
  '008888888888888888888000888888044440888888000888888888888888888800',
  '008888888888888888888000000888022220888000000888888888088888888800',
  '008888888888888888888000000888000000888000000888888888088888888800',
  '008888888888888888888000000000000000000000000888888888088888888800',
  '000000000660000000088000000000000000000000000880000000066000000000',
  '000000000440000000088000000000000000000000000880000000044000000000',
  '004444444444688888888000000000000000000000000880000000044000000000',
  '004444444444688888888000000000000000000000000880000004444440000000',
  '004444444444488888088000000000000000000000000880000444444444400000',
  '004444444334488888066000000000000000000000000660004444444444440000',
  '004444444334444444044000000000000000000000000440044444444444444000',
  '004444444334444444022000000000000000000000000220044444444444444000',
  '004444444334444444000000000000000000000000000000444444444444444400',
  '004444444334444444000000000000000000000000000000444444444444444400',
  '004444444334444420000000000000000000000000000000024444444444456600',
  '004444444334444420000000000000000000000000000000024444444444456600',
  '004444444334444420000000000000000000000000000000024444444444456600',
  '004444444334444444000000000000000000000000000000444444444444456600',
  '004444444334444444000000000000000000000000000000444444444444444400',
  '004444444334444444022000000000000000000000000220444444444444444400',
  '004444444334444444044000000000000000000000000440044444444444444000',
  '004444444334444444066000000000000000000000000660044444444444444000',
  '004444444334444444088000000000000000000000000880004444444444440000',
  '004444444334444444088088888802222222208888880880000444444444400000',
  '004444444334444444088088888804444444408888880880000004444440000000',
  '004444444444444444088088888806666666608888880880000000044000000000',
  '004444444444444444088088888888888888888888880880000000044000000000',
  '000000000440000000088000000000888888000000000880000000044000000000',
  '000000000660000000088000000000888888000000000880000000044000000000',
  '000000000880000000088000088888888888888880000880000004444444440000',
  '000000000880000000088000088888888888888880000880000004444444440000',
  '000000000880000000088000888888888888888888000880000444444444444400',
  '000000088888888888888000888888888888888888000880000444444444444400',
  '000000088888888888888000888888888888888888000880000444444445554400',
  '008888888888888800000000888888888888888888000880000444444455555400',
  '008888888888888888888888888888888888888888888888864444444556665500',
  '008800088888888888888888888888888888888888888888864444444467776500',
  '008800088888888808800000888888888888888888000880000444544467776500',
  '00::00088888888808800000888888888888888888000880000455555567776500',
  '00<<00000008800008800000888888888888888888000880000456655556665500',
  '00<<0000000::00008800000888888888888888888000880000456655455555400',
  '00<<<<<<<<<<<<:888800000008888888888888800000888864454554445454400',
  '00<<<<<<<<<<<<:888800000008888888888888800000888864444444444440000',
  '000000000000000000000000000000000000000000000000000444444444440000',
  '000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000',
];

/** Mitte des Hofs, der Altäre und der Kuppel */
const C = 33;
const at = (x: number, z: number): string => MAP[z]?.[x] ?? '#';
/** Höhe des Bodens laut Karte (bei Treppen ihr Fuß) */
const low = (x: number, z: number): number => ((HEIGHTS[z]?.charCodeAt(x) ?? 48) - 48) / 4;

/** Mauern beginnen alle bei null – so laufen die Lagen durch, wie tief der Boden davor auch liegt. So hoch stehen sie: */
const TOWER = 9;
const TOPS: Record<string, number> = { '#': 5, A: 6, E: 7, N: 9, F: TOWER };
/** Decken, vom Nullpunkt aus gemessen */
const NAVE = 8,
  AISLE = 5,
  BELL = 7,
  PENDEL = 8,
  LOW = 5,
  DOOR_H = 2;

type Room = 'hof' | 'glocken' | 'werk' | 'garten' | 'gang' | 'pendel' | 'gassen' | 'kabinett' | 'kerzen' | 'warte' | 'sand';
/** Zu welchem Raum gehört diese Stelle? Danach richtet sich, was man an seinen Mauern sieht */
export const room = (x: number, z: number): Room =>
  x < 22 ? (z < 22 ? 'garten' : z > 46 ? 'gassen' : x < 18 ? 'pendel' : 'gang') : x < 44 ? (z < 23 ? 'werk' : z < 45 ? 'hof' : 'glocken') : z < 22 ? 'kabinett' : z > 46 ? 'sand' : x < 48 ? 'kerzen' : 'warte';

// ---------------------------------------------------------------- Böden

/** Pfützen im Hof: Mitte und Halbachsen. Die großen liegen so, dass sich vom Altan aus die Uhr in ihnen spiegelt */
const PUDDLES: [number, number, number, number][] = [
  [33.4, 25.2, 4.2, 1.5],
  [33, 35.8, 2.7, 1.3],
  [29.4, 34.7, 1.5, 1.1],
  [37.2, 30.4, 1.1, 1.5],
  [24.6, 32.6, 1.5, 2.6],
  [41.4, 33.6, 1.5, 2.4],
  [26, 25.4, 1.4, 1.1],
  [40.6, 39.6, 1.8, 1.1],
  [25.4, 39.8, 1.7, 1],
];
const dial = (x: number, z: number): number => {
  const X = x - (C - RING_N / 2),
    Z = z - (C - RING_N / 2);
  return X < 0 || Z < 0 || X >= RING_N || Z >= RING_N ? -1 : RING_CELLS[Z * RING_N + X];
};
const puddle = (x: number, z: number): boolean => PUDDLES.some(([px, pz, rx, rz]) => ((x - px) / rx) ** 2 + ((z - pz) / rz) ** 2 < 1);
const wet = (x: number, z: number): boolean => at(Math.floor(x), Math.floor(z)) === '.' && dial(Math.floor(x), Math.floor(z)) < 0 && puddle(x, z);
/** Vier Rinnen führen vom Altar zum Zifferblatt: 0/1 nach Norden und Süden (West- und Osthälfte), 2/3 nach Westen und Osten */
const gutter = (x: number, z: number): number => (Math.abs(z + 0.5 - C) > 1 && (x === C - 1 || x === C) ? x - C + 1 : Math.abs(x + 0.5 - C) > 1 && (z === C - 1 || z === C) ? z - C + 3 : -1);
const court = (x: number, z: number): number => {
  const ring = dial(x, z);
  if (ring >= 0) return T.TU_RING + ring;
  if (Math.abs(x + 0.5 - C) < 5.5 && Math.abs(z + 0.5 - C) < 5.5 && gutter(x, z) >= 0) return T.TU_GOSSE + gutter(x, z);
  // (an den Ecken einer Zelle des Zifferblatts steht nie Wasser, sonst schnitte es dort gerade ab)
  const w = (a: number, b: number): number => (puddle(a, b) && dial(a, b) < 0 && dial(a - 1, b) < 0 && dial(a, b - 1) < 0 && dial(a - 1, b - 1) < 0 ? 1 : 0);
  const bits = w(x, z) | (w(x + 1, z) << 1) | (w(x, z + 1) << 2) | (w(x + 1, z + 1) << 3);
  return bits ? T.TU_WET + bits : paving(x, z);
};
/** `n` Bilder im Wechsel, hier und da eins der folgenden: `odds` sagt, wie oft jedes von ihnen */
const mixed = (id: number, n: number, ...odds: number[]) => (x: number, z: number): number => {
  let r = h2(x * 3 + id, z * 7 + 5);
  for (let k = 0; k < odds.length; k++) {
    if (r < odds[k]) return id + n + k;
    r -= odds[k];
  }
  return id + ((x + z) % n);
};
const paving = mixed(T.TU_PFL, 2, 0.06, 0.045);
const hall = mixed(T.TU_HALLE, 2, 0.05, 0.025);
/** Ums Werk herum ein Rost, durch den man hinunter ins Dunkle sieht */
const works = (x: number, z: number): number => (x > 27 && x < 38 && z > 5 && z < 14 ? mixed(T.TU_ROST, 1, 0.14)(x, z) : hall(x, z));
/** Bohlen des Pendelhauses: neben der Rinne sind sie getränkt */
const boards = (x: number, z: number): number => T.TU_DIELE + (h2(x * 3 + 1, z * 5) < (Math.abs(x + 0.5 - 10) < 4 && Math.abs(z + 0.5 - 34.5) < 7 ? 0.4 : 0.05) ? 2 : 0);
const lawn = (x: number, z: number): number => {
  // unter den Bäumen liegt das Laub
  for (const [a, b] of TREES) if (Math.hypot(x + 0.5 - a, z + 0.5 - b) < 2 + h2(x, z)) return mixed(T.TU_LAUB, 2, 0.1)(x, z);
  return h2(x + 3, z + 9) < 0.08 ? T.TU_LAUB : mixed(T.TU_GRAS, 2, 0.07)(x, z);
};
const gravel = mixed(T.TU_KIES, 1, 0.12);
/** Pflaster der Gassen: in den Mulden steht es, nicht überall ist es Regen */
const cobbles = (x: number, z: number): number => {
  const r = h2(x * 7 + 2, z * 5 + 3);
  return r < 0.075 ? T.TU_LACHE : r < 0.105 ? T.TU_LACHE + 1 : mixed(T.TU_GASSE, 2, 0.09)(x, z);
};
const marble = (x: number, z: number): number => {
  const r = h2(x * 3 + 1, z * 7 + 5);
  return r < 0.24 ? T.TU_MARM + 2 + Math.floor(r * 16.6) : T.TU_MARM + ((x + z) & 1);
};
const sand = (x: number, z: number): number => {
  const r = h2(x * 5 + 1, z * 3 + 7);
  return T.TU_SAND + (r < 0.05 ? 1 : r < 0.09 ? 2 : 0);
};

// ---------------------------------------------------------------- Mauern

/** Wohin die Augen an den Mauern sehen */
const MIDS: Partial<Record<Room, [number, number]>> = { glocken: [C, 54], werk: [C, 10], garten: [11, 12], gang: [20, 33], gassen: [11, 54] };

/** Was man in Schritt y (vom Nullpunkt) auf der Mauer (x,z) sieht, aus der Richtung (dx,dz) geblickt; top = so hoch steht sie */
const wall = (y: number, top: number) => (x: number, z: number, dx: number, dz: number): number => {
  const vx = x - dx,
    vz = z - dz;
  /** laufende Nummer entlang der Wand, und so viele Lagen über dem Boden davor */
  const n = dx !== 0 ? z : x;
  const up = y - Math.floor(low(vx, vz));
  const r = h2(x * 7 + 3 + y * 13, z * 3 + 5);
  const bay = ((n % 4) + 4) % 4;
  // eine Lanzette geht über zwei Lagen: ob dahinter Licht brennt, entscheidet nur ihr Ort
  const lancet = (bottom: number, lit: number): number => T.TU_LICHT + (h2(n + 7, dx !== 0 ? x : z) < lit ? 0 : 2) + (up === bottom ? 1 : 0);
  // die Augen im Fries sehen zur Mitte des Raums, die Kellerlöcher sind nicht alle leer
  const [mx, mz] = MIDS[room(vx, vz)] ?? [C, C];
  const right = dz === -1 ? x < mx : dz === 1 ? x > mx : dx === 1 ? z < mz : z > mz;
  const eyes = T.TU_FRIES + (h2(x * 5 + 1, z * 7 + 3) < 0.3 ? 0 : right ? 2 : 1);
  const cellar = T.TU_SOCKEL + (r < 0.17 ? 1 : r < 0.34 ? 2 : 0);
  const shaft = T.TU_LISENE + (up === 2 && r < 0.3 ? 1 : 0);
  const niche = T.TU_BLIND + (r < 0.34 ? 0 : r < 0.72 ? 1 : 2);
  const bare = T.TU_WALL + (r < 0.07 ? 2 : r < 0.17 ? 1 : 0);
  switch (room(vx, vz)) {
    case 'hof':
      if (y === top - 1) return eyes;
      if (up === 0) return cellar;
      if (bay === 0) return shaft;
      if (bay === 2 && (up === 1 || up === 2)) return lancet(1, 0.45);
      return up === 3 ? niche : bare;
    case 'glocken':
      if (y === top - 1) return eyes;
      if (up === 0) return cellar;
      if (bay === 0) return shaft;
      if (bay === 2 && (up === 2 || up === 3)) return lancet(2, 0.35);
      return up === 1 && r < 0.6 ? T.TU_BLIND + (r < 0.2 ? 0 : r < 0.42 ? 1 : 2) : bare;
    case 'werk':
      if (y >= NAVE - 1) return y === NAVE - 1 ? eyes : T.TU_WALL;
      if (up === 0) return r < 0.4 ? T.TU_GETRIEBE + (n % 3) : T.TU_EISEN;
      if (bay === 0) return T.TU_LISENE;
      if (bay === 2 && (up === 3 || up === 4)) return lancet(3, 0);
      return T.TU_WERK + (n % 5 === 1 && up > 1 ? 1 : 0);
    case 'garten':
      if (y > top - 1.5 && top <= 5) return T.TU_GARTENF;
      return y > 4 ? (y === top - 1 ? eyes : bare) : T.TU_GARTEN + (r < 0.6 ? 1 : 0);
    case 'gang':
      if (y === top - 1) return eyes;
      if (up === 0) return cellar;
      if (bay === 0) return shaft;
      if (bay === 2 && (y === 4 || y === 5)) return T.TU_LICHT + (x < 20 ? 0 : 2) + (y === 4 ? 1 : 0);
      return up === 1 && r > 0.8 ? niche : bare;
    case 'pendel': {
      const b = ((n % 6) + 6) % 6;
      if (b === 2) return T.TU_ZIEGEL + 1;
      if (b === 5 && (y === 4 || y === 5)) return T.TU_LICHT + 2 + (y === 4 ? 1 : 0);
      return b === 3 && up === 1 && r < 0.6 ? T.TU_ZIEGEL + 2 : up < 3 && r < 0.3 ? T.TU_ZIEGEL + 3 : T.TU_ZIEGEL;
    }
    case 'gassen':
      if (y > 5) return T.TU_WALL;
      if (y === top - 1) return T.TU_DACH;
      if (up === 0) return n % 5 === 2 ? T.TU_HAUS + (r < 0.5 ? 1 : 3) : n % 5 === 4 && r < 0.45 ? T.TU_HAUS + 2 : r < 0.36 ? T.TU_HAUS : r < 0.52 ? T.TU_HAUS + 4 : bare;
      return T.TU_STOCK + (n % 3 === 1 ? 0 : r < 0.5 ? 1 : r < 0.84 ? 2 : 3);
    case 'kabinett': {
      const books = vz < 13;
      if (up === 0) return books ? T.TU_BUCH + (r < 0.42 ? 0 : r < 0.84 ? 1 : 2) : r < 0.3 ? T.TU_BUCH : T.TU_PANEEL;
      if (up === 1) return books ? (r < 0.72 ? T.TU_BUCH + (r < 0.36 ? 0 : 1) : T.TU_UHREN + 1) : T.TU_UHREN + Math.floor(r * 3);
      return books && r < 0.6 ? T.TU_BUCH : T.TU_PANEEL;
    }
    case 'kerzen':
      if (up === 0) return cellar;
      if (y === top - 1) return T.TU_WALL + 1;
      return up === 1 && n % 3 === 1 ? T.TU_NISCHE + (r < 0.6 ? 0 : r < 0.8 ? 1 : 2) : bay === 0 ? shaft : T.TU_STONE;
    case 'warte':
      return y >= LOW - 1 ? T.TU_KUPPEL + 1 : up === 1 ? T.TU_TAFEL + (n & 1) : T.TU_TAFEL + 2;
    default:
      if (up === 0) return T.TU_SANDW + (r < 0.3 ? 1 : 0);
      return up === 1 && r < 0.14 ? T.TU_NISCHE + 1 : bay === 0 && y < top - 1 ? T.TU_LISENE : T.TU_STONE;
  }
};
const courses = (h: number, tex: (y: number, top: number) => Tex = wall): Seg[] => Array.from({ length: h }, (_, y) => ({ y0: y, y1: y + 1, tex: tex(y, h) }));

/** Der Turm von Süden: Portal, darüber das Zifferblatt, das der Tod von oben umklammert (mechanics/works.ts) – dahinter bleibt die Mauer schlicht */
const tower = (y: number, top: number) => (x: number, z: number, dx: number, dz: number): number => {
  if (dz !== -1 || z !== 22) return wall(y, top)(x, z, dx, dz);
  const r = h2(x * 7 + y, z + y * 13);
  if (x === 27 || x === 38) return y === 0 ? T.TU_SOCKEL + 1 : T.TU_LISENE + (y === 2 ? 1 : 0);
  if (y === top - 1) return T.TU_FRIES + (x < C ? 2 : 1);
  if (y === 0) return T.TU_SOCKEL + (r < 0.5 ? 1 : 2);
  if (y === 1 || y === 2) return x === 29 || x === 36 ? T.TU_LICHT + (y === 1 ? 1 : 0) : T.TU_WALL;
  return T.TU_WALL + (r < 0.12 ? 1 : 0);
};

/** Stürze reichen quer über den Durchgang: hier beginnen sie links, je nachdem, aus welcher Richtung man schaut */
const span = (x: number, z: number, dx: number, dz: number): [number, number] => {
  const c = at(x, z);
  const [sx, sz] = dx !== 0 ? [0, 1] : [1, 0];
  let a = 0,
    b = 0;
  while (at(x - sx * (a + 1), z - sz * (a + 1)) === c) a++;
  while (at(x + sx * (b + 1), z + sz * (b + 1)) === c) b++;
  // nach Norden und Osten geblickt liegt links, was kleiner ist
  return dz === -1 || dx === 1 ? [a, a + b + 1] : [b, a + b + 1];
};
const arch = (x: number, z: number, dx: number, dz: number): number => {
  const [k, n] = span(x, z, dx, dz);
  return (n === 6 ? T.TU_TOR : n === 4 ? T.TU_PORTAL : n === 3 ? T.TU_BOG : T.TU_ARCH) + Math.min(k, n - 1);
};

// ---------------------------------------------------------------- Zellen

const block = (h: number, side: Tex, top: Tex, more: Partial<CellType> = {}): CellType => ({ solid: true, height: h, ceil: 0, segs: [{ y0: 0, y1: h, tex: side }], topTex: top, ...more });
const open = (floorTex: Tex, riserTex: number = T.TU_RETAIN): CellType => ({ solid: false, height: 0, ceil: 0, floorTex, riserTex });
/** Pfeiler, vom Nullpunkt aus: Sockel, Schaft und Kapitell zwischen Boden `f` und Decke `c`, darüber Mauer bis `top` */
const pier = (set: number, f: number, c: number, top = c, above: (y: number, top: number) => Tex = wall): CellType => ({
  solid: true,
  height: top,
  ceil: 0,
  segs: Array.from({ length: top }, (_, y) => ({ y0: y, y1: y + 1, tex: y < f ? T.TU_STONE : y >= c ? above(y, top) : set + (y === f ? 0 : y === c - 1 ? 2 : 1) })),
});
/** Altar im Hauptraum n: 2 × 2 Zellen, (x0,z0) ist die nordwestliche */
const altar = (n: number, x0: number, z0: number, more: Partial<CellType> = {}): CellType => block(0.5, T.TU_ALT + n * 5, (x, z) => T.TU_ALT + n * 5 + 1 + (z - z0) * 2 + (x - x0), more);

const CELLS: Record<string, CellType> = {
  '#': { solid: true, height: 5, ceil: 0, segs: courses(5) },
  A: { solid: true, height: 6, ceil: 0, segs: courses(6) },
  E: { solid: true, height: 7, ceil: 0, segs: courses(7) },
  N: { solid: true, height: 9, ceil: 0, segs: courses(9) },
  F: { solid: true, height: TOWER, ceil: 0, segs: courses(TOWER, tower) },
  // ---- unter freiem Himmel
  '.': open(court),
  t: open(hall),
  g: open(lawn, T.TU_UFER),
  s: { ...open(mixed(T.TU_TEICH, 1, 0.1, 0.06)), water: true },
  p: open(gravel),
  c: open(cobbles),
  '1': open(marble),
  // ---- was im Weg steht
  B: altar(0, 32, 32),
  C: { ...pier(T.TU_PFEIL, 0, 4), topTex: T.TU_CAP },
  q: block(0.5, T.TU_STEIN, T.TU_CAP),
  b: block(0.5, T.TU_BALU, T.TU_CAP, { footTex: T.TU_RETAIN }),
  D: block(2, T.TU_RETAIN, T.TU_CAP, { segs: [0, 1].map((y) => ({ y0: y, y1: y + 1, tex: y ? T.TU_RETAIN : T.TU_SOCKEL })) }),
  K: pier(T.TU_PFEIL, 2, BELL),
  j: block(0.25, T.TU_STONE, T.TU_WALL + 1, { roofTex: T.TU_HIMMEL, roofY: BELL }),
  I: { solid: true, height: 7, ceil: 0, segs: courses(7, (y, top) => (y < 3 ? T.TU_GUSS : wall(y, top))) },
  k: pier(T.TU_PFEIL, 2, AISLE, TOWER),
  M: { solid: true, height: 5, ceil: 0, segs: courses(5, (y) => (y === 4 ? T.TU_EISEN : (x, z) => T.TU_GETRIEBE + ((x * 2 + z + y) % 3))), topTex: T.TU_ROST, roofTex: T.TU_HIMMEL, roofY: NAVE },
  H: block(1, T.TU_HECKE, T.TU_HECKE + 1),
  Y: block(0.25, T.TU_LAUB, T.TU_LAUB + 1, { footTex: T.TU_UFER }),
  G: block(0.5, T.TU_STEIN, T.TU_STEIN + 1),
  U: altar(3, 10, 11),
  O: altar(1, 4, 34, { roofTex: T.TU_BALKEN, roofY: PENDEL }),
  r: block(0.5, T.TU_DIELE + 1, T.TU_CAP, { roofTex: T.TU_BALKEN, roofY: PENDEL, footTex: T.TU_DIELE }),
  P: { solid: true, height: 9, ceil: 0, segs: courses(9, (y) => (y % 3 === 1 ? T.TU_WERK : T.TU_EISEN)) },
  X: block(0.5, T.TU_KISTE, T.TU_KISTE + 1, { roofTex: T.TU_BALKEN, roofY: PENDEL }),
  V: block(0.75, T.TU_BRUNN, T.TU_BRUNN + 1),
  o: block(0.5, T.TU_KISTE, T.TU_KISTE + 1),
  S: altar(2, 55, 33),
  Q: pier(T.TU_SAEUL, 1, LOW, 9, () => T.TU_KUPPEL + 1),
  R: block(2, 0, T.TU_PANEEL, { roofTex: T.TU_BALKEN, roofY: LOW, segs: [0, 1].map((y) => ({ y0: y, y1: y + 1, tex: (x: number, z: number): number => T.TU_BUCH + (Math.floor(h2(x * 3 + y, z * 7 + 2) * 2.6) % 3) })) }),
  T: block(0.5, T.TU_TISCH, T.TU_TISCH + 1, { roofTex: T.TU_BALKEN, roofY: LOW }),
  J: pier(T.TU_PFEIL, 1, LOW),
  Z: block(0.25, T.TU_STONE, T.TU_CAP, { roofTex: T.TU_STONE, roofY: LOW }),
};

/** Räume unter Dach: Boden, Decke (vom Nullpunkt aus) und ihr Bild; over = so hoch steht darüber Mauerwerk */
interface Roofed {
  roof: number;
  ceilTex: Tex;
  floorTex: Tex;
  over?: number;
  /** was man von einem höheren Nachbarn aus über dieser Decke sieht */
  above?: (y: number, top: number) => Tex;
  riserTex?: number;
  lava?: boolean;
}
const ring = (roof: number): Roofed => ({ roof, ceilTex: T.TU_KUPPEL, floorTex: marble, above: () => T.TU_KUPPEL + 1, over: roof + 1 });
const vault = mixed(T.TU_HIMMEL, 1, 0.12);
const ROOFED: Record<string, Roofed> = {
  u: { roof: NAVE, ceilTex: vault, floorTex: works, over: TOWER },
  a: { roof: AISLE, ceilTex: vault, floorTex: hall, over: TOWER, above: (y, top) => (x, z, dx, dz) => (at(x - dx, z - dz) === 'u' ? wall(y, top)(x, z, dx, dz) : T.TU_WALL) },
  h: { roof: BELL, ceilTex: vault, floorTex: hall },
  f: { roof: BELL, ceilTex: vault, floorTex: T.TU_GLUT, lava: true },
  w: { roof: PENDEL, ceilTex: T.TU_BALKEN, floorTex: boards },
  W: { roof: PENDEL, ceilTex: T.TU_BALKEN, floorTex: T.TU_ROST, riserTex: T.TU_DIELE + 1 },
  x: { roof: PENDEL, ceilTex: T.TU_BALKEN, floorTex: (x) => T.TU_RINNE + (x === 9 ? 0 : 1) },
  e: { roof: LOW, ceilTex: vault, floorTex: paving },
  '2': ring(7),
  '3': ring(6),
  '4': ring(LOW),
  l: { roof: LOW, ceilTex: T.TU_BALKEN, floorTex: mixed(T.TU_PARKETT, 1, 0.07) },
  z: { roof: LOW, ceilTex: T.TU_STONE, floorTex: sand, riserTex: T.TU_SAND },
};
/** Durchgänge: so hoch steht die Mauer über ihnen */
const mass = (x: number, z: number): number => {
  let m = 0;
  for (const [a, b] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    for (let k = 1; k < 7; k++) {
      const t = TOPS[at(x + a * k, z + b * k)];
      if (t) m = Math.max(m, t);
      if (t || !'dn^v<>'.includes(at(x + a * k, z + b * k))) break;
    }
  }
  return m;
};
/** Treppen unter einem Dach: wie hoch hängt es, und wie sieht es aus? */
const stairRoof = (x: number, z: number): Roofed | null => {
  switch (room(x, z)) {
    case 'werk':
      return ROOFED.u;
    case 'pendel':
      return z < 24 || z > 44 ? { roof: 4, ceilTex: T.TU_STONE, floorTex: 0, over: mass(x, z) } : ROOFED.w;
    case 'kerzen':
      return ROOFED.e;
    case 'warte':
      return z < 24 ? { roof: 4, ceilTex: T.TU_STONE, floorTex: 0, over: mass(x, z) } : ROOFED['4'];
    case 'sand':
      return ROOFED.z;
    default:
      return null;
  }
};
const STEPS: Record<string, [number, number]> = { '^': [0, -1], v: [0, 1], '<': [-1, 0], '>': [1, 0] };

/**
 * Unter einer ebenen Decke hängt sie über jeder Stufe, jeder Düne und jeder Treppe verschieden hoch. Eine Zelle nennt ihre Decke
 * aber vom eigenen Boden aus – also bekommt hier jede Höhe ihr eigenes Zeichen.
 */
function build(): { map: string[]; cells: Record<string, CellType> } {
  const cells = { ...CELLS };
  const known = new Map<string, string>();
  const map = MAP.map((row, z) =>
    [...row]
      .map((c, x) => {
        const f = low(x, z);
        const stair = STEPS[c];
        const door = c === 'd' || c === 'n';
        if (!stair && !door && !ROOFED[c]) return c;
        const roofed = stair ? stairRoof(x, z) : door ? null : ROOFED[c];
        const top = door ? mass(x, z) : (roofed?.over ?? 0);
        // auf jeder Treppe ist es auf einer Bahn hinabgelaufen
        const gory = stair && h2(stair[0] ? z : x, 7) < 0.28 ? 1 : 0;
        const key = [c, f, roofed?.roof ?? 0, top, gory].join();
        let id = known.get(key);
        if (!id) {
          id = String.fromCharCode(0xe000 + known.size);
          known.set(key, id);
          if (door) {
            cells[id] = {
              solid: false,
              height: 0,
              ceil: DOOR_H,
              floorTex: paving,
              ceilTex: T.TU_STONE,
              over: top - f,
              lintel: [{ y0: DOOR_H, y1: DOOR_H + 1, tex: arch }, ...courses(TOWER).slice(f + DOOR_H + 1, top).map((s) => ({ y0: s.y0 - f, y1: s.y1 - f, tex: tower(s.y0, top) }))],
            };
          } else {
            const { roof = 0, over, above = wall } = roofed ?? {};
            // (der Sturz zählt ab dem Boden unter der Decke – bei Treppen ist das ihr oberes Ende)
            const foot = f + (stair ? STAIR_RISE : 0);
            const n = Math.max(0, Math.ceil((over ?? TOWER) - roof));
            cells[id] = {
              solid: false,
              height: 0,
              ceil: roof > 0 ? roof - foot : 0,
              floorTex: stair ? T.TU_STEP + gory : roofed!.floorTex,
              riserTex: stair ? T.TU_RISER + gory : (roofed!.riserTex ?? T.TU_RETAIN),
              ceilTex: roofed?.ceilTex,
              ...(stair ? { stair } : {}),
              ...(roofed?.lava ? { lava: true } : {}),
              ...(over !== undefined && over > 7 ? { over: over - foot } : {}),
              ...(roof > 0 ? { lintel: Array.from({ length: n }, (_, k) => ({ y0: roof + k - foot, y1: roof + k + 1 - foot, tex: above(roof + k, over ?? TOWER) })) } : {}),
            };
          }
        }
        return id;
      })
      .join(''),
  );
  return { map, cells };
}
const { map, cells } = build();

/** Die Bilder der Kulisse: eines nach dem anderen, solange der Titel steht – was dann noch fehlt, beim Betreten */
const pics: Record<string, Pix> = {};
const rest = (function* () {
  yield* totenuhrSprites(pics);
  yield* galgenSprites(pics);
})();
const sketch = (): boolean => !rest.next().done;
const scenery = (): Record<string, Pix> => {
  while (sketch());
  return pics;
};

export const TOTENUHR: ArenaDef = {
  id: 'totenuhr',
  name: 'DIE TOTENUHR',
  where: 'IN DER TOTENUHR',
  unlockWave: UNLOCK_WAVE,
  relic: true,
  cells,
  map,
  heights: HEIGHTS,
  lintelTex: T.TU_FRIES,
  rimTex: T.TU_RETAIN,
  capTex: T.TU_CAP,
  flanks: true,
  stacked: true,
  readable: true,
  // auf dem Altan: vor einem liegt der Hof mit dem Zifferblatt im Pflaster, dahinter steht der Turm mit der Uhr
  start: { x: C, z: 43.7, yaw: -Math.PI / 2 },
  altar: { x: ALTARS[0].x, z: ALTARS[0].z },
  tip: 'VERFINSTERT SICH DER MOND, WANDERT DER KRISTALL',
  tipCol: [1, 0.86, 0.5],
  spawnPath: 36,
  lightBudget: 40,
  wet,
  // Spiegel: Pfützen und Zifferblatt im Hof, der Marmor der Sternwarte, der Teich im Garten, das Blut in der Rinne des Pendels,
  // die Lachen in den Gassen
  mirrors: [
    { y: 0, x0: 21, z0: 22, x1: 45, z1: 46, k: 0.95, sky: true },
    { y: 1, x0: 47, z0: 23, x1: 65, z1: 45, k: 0.9, sky: true },
    { y: 1.8, x0: 1, z0: 1, x1: 21.5, z1: 22.5, k: 0.95, sky: true },
    { y: 0.75, x0: 1, z0: 23, x1: 18, z1: 45, k: 0.95 },
    { y: 2, x0: 1, z0: 46.5, x1: 22, z1: 57.5, k: 0.95, sky: true },
  ],
  melt: { pool: T.TU_GLUT, fall: T.TU_GUSS, rim: T.TU_SAUM },
  glowReach: 5,
  mix: { wraith: 1.2, revenant: 1.3 },
  musicKey: -1,
  boss: 'DER STUNDENFÜRST',
  bossKind: 'hour',
  theme: {
    fog: [0.016, 0.028, 0.08],
    fogDensity: 0.024,
    ambient: [0.13, 0.16, 0.29],
    moonDir: [0.42, 0.78, 0.46],
    moonCol: [0.2, 0.26, 0.44],
    // der Widerschein des flüssigen Goldes
    glow: [1.0, 0.56, 0.16],
    // Mitternacht: tiefblauer Himmel, schwarze Wolkenfetzen, ein riesiger goldener Mond
    sky: {
      top: [0.008, 0.012, 0.05],
      horizon: [0.12, 0.13, 0.28],
      // (statt Nordlicht ziehen Wolken: ihre Farbe und die der Blitze darin, siehe mechanics/autumn.ts)
      auroraA: [0.01, 0.013, 0.034],
      auroraB: [0.55, 0.68, 1.0],
      moon: [1.0, 0.86, 0.52],
      moonDark: [0.78, 0.56, 0.26],
      halo: [0.5, 0.36, 0.16],
      ridge: [0.012, 0.016, 0.042],
      // vom Altan aus steht er genau hinter dem Kopf des Tods
      disc: { u: 0.75, v: 48, r: 17, dark: 0 },
    },
  },
  lights,
  fixed,
  props,
  scenery,
  sketch,
  strings: () => ROPES,
  ravens: RAVENS,
  watch: WATCH,
};
