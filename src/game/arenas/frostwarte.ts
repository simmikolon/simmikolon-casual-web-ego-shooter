// Arena 6: die Frostwarte.
import { UNLOCK_WAVE } from '../data/waves';
import { T } from '../../art/tiles/ids';
import type { RGB } from '../../gfx/renderer';
import type { ArenaDef, LightDef, PropDef } from '../arena-def';
import { type CellType, DIRS, type Seg, h2 } from '../arena';
import { AMBER, torch } from './common';

// ---------------------------------------------------------------- Arena 6: Die Frostwarte

/**
 * Eine verlassene Polarstation über einer Gruft im Eis. Vom Stationshof in der Mitte führen vier
 * zugefrorene Tore hinaus: nach Osten auf den gefrorenen See mit dem Wrack, nach Westen in die
 * Gletscherspalte, nach Norden aufs Funkfeld, nach Süden ins Depot. Dahinter liegen der
 * Kristalldom und die Gruft – und zuletzt schließen zwei Passagen den Ring.
 *
 * Die Tore sind Eissiegel (Ziffern = Reihenfolge): jeder Abschuss lädt das nächste, bis es bricht.
 *
 * Legende: `#` Gletscherwand (vor Gruft bzw. Station: Mauerwerk bzw. Containerwand), `X` Fels,
 * `H` Container, `K`/`Q` Kiste (halb/ganz), `W` Schneemauer, `I` Eissäule, `O` Eisblock, `M` Funkmast,
 * `P` Pfeiler, `S` Sarkophag, `B` Altar, `J` Torpfosten; `.` Schnee, `t` Trampelpfad, `:` Runenring,
 * `p` Schnee der Terrasse, `~` blankes Eis, `,` Höhlenboden, `i` Eis in der Höhle, `o` das Loch in
 * der Kuppel, `c` Gruft, `y` ihr Lichthof, `s` Stahlboden unter Dach, `q` Ladehof, `d` Deck des
 * Wracks, `^ < >` Treppen, `1`–`8` Tore.
 *
 * Kulisse: `T` die Warte (der Turm), `v`/`V` Pistenraupe (Fahrerhaus/Pritsche), `R` Fässer, `F` der
 * Erfrorene, `E` gefrorener Wasserfall, `G`/`Y` Frachtcontainer (blau/gelb), `n` Schneehügel als
 * Sockel, `U` der aufgebrochene Sarkophag, `e` Schneewehe auf der Terrasse. Wo die Höhen um eine
 * Viertelstufe ansteigen, liegt eine Wehe – man läuft einfach darüber.
 */
const ICE_H = 4;
/** Durchgang unter einem Eisbogen */
const SEAL_H = 2.5;
/** Kuppel des Kristalldoms */
const DOME_H = 3.5;
/** Gewölbe der Gruft */
const CRYPT_H = 3;
/** Hallen und Depot der Station */
const SHED_H = 2.5;
/** die Warte: so hoch ragt der Turm über den Ausguck */
const TOWER_H = 10;

const FROST_MAP = [
  '####################################################################################',
  '####################################################################################',
  '#########,,##EEE#,,###########ppppppppppeeeeeeepppeeeee#####cccccccccccccccccccc####',
  '#######,,,,,,,,,,,,,##########pTTpppp<<pppppppppppppQpe####cccccccKcccccccKcccccc###',
  '####,,,,,,,,,,,,,,,,,#########pTTpppp<<RppppKpppppepppe###ccccccScccccccccccSccccc##',
  '####,,,,,,,,,,,,,,,,,#########pppppppppppppppppppeMeppe###ccSccccccccccccccccccccc##',
  '###,,,,,,,,,,,P,,,,,,#########ppppppppppppppppppppeeepe###cccccccccccccccccccccccc##',
  '###,,,,,,,,,,,,,,,,,,,,,,#####ppppppppppppeppppppppeepe###ccccPcccPcccPcccPcccPccc##',
  '##,,,,,,P,,,,,,,,,,,P,,,,,####epppppepppppMepppWWppeeee###cccccccccccccccccccccccc##',
  '##,,,,,,,,,,,,,,,,,,,,,,,,####eppppeMeWpppepppppppeHHHe###cccccccccXyyyyyccccccScc##',
  '##,,,,,,,,,iiiiii,,,,,,,,,####eppppKepWppppppppppppHHHe###cccccccccyyyyyyccccccccc##',
  '##,,,I,,,,,iooooi,,,,,,I,,####epppppppWppppppeeppppHHHe###cccccccccyyyyyyccccccccc##',
  '###,,,,,,,iiooooii,,,,,,,#####eWWpppppppKKpppeMepppppRe###cccccccccyyyyyXccccccScc##',
  '###,,,,,,,,iooooi,I,,,,,,,####eppppppppppppppeepppppppe###cccccccccccccccccccccccc##',
  '###,,,,,,,,iiiiii,,,,,,,,,####epppppppppppppppppppppppe###ccccPcccPcccPcccPcccPccc##',
  '###,,,,,,,,,,,,,,,,,,,,,,,####epp^^^pppppppppppp^^^pppe###cccccccccccccccccccccccc##',
  '###,,,,P,,,,,,,,,,,,,P,,,,####ppp^^^pppppppppppp^^^pppp###cccccccccccccccccccccccc##',
  '###,,,,,,,,,,,,,,,,,,##,,,####..........ttt............#J#ccccccScccUcccccccSccccc##',
  '########,,,,,,,,,,,,###,,,##J#..........ttt...vv.......t7ccccccccccccccccccccccccc##',
  '#########,,,,,P,,,,#####,,,,7t.I........ttt...VV.......t7cccccccccccccccccccccccc###',
  '#########,,,,,,,,,,#####,,,,7t.......K..ttt...VV.....I.t7ccccccccccccccccccccccc####',
  '#########,,,,,,,,,######,,,,7t..........ttt............#J###########ccc#############',
  '##########,,,,##############J#..........ttt............############J666J############',
  '###########,,,##########################ttt#####################...#ttt#############',
  '##########J555J#########################ttt#####################.........###########',
  '###########...#########################J333J####################.........###########',
  '###########...##########################ttt####################...###.~~~..#########',
  '##n...F##.......##......######..........ttt.........##########.~~~...~~~~~~..#######',
  '##..............##......#####...........ttt...HHHHHHH########.....~~~I~~~~~~..######',
  '##.....##...I...........####..HHHHHHH...ttt...HsssssH.#######.......~~~~~~~~...#####',
  '##~~#..E####..#####...######..HHHHHHH...ttt..WHssQssH.########..XX..~~~~~~~....#####',
  '##~~#..E####..#####...######............ttt..WHsssssH.########..X...~~~~~OO....#####',
  '##~~#.........#####..#######........WW..ttt...HsssssH.########....~~~~~~~~O~~~~.####',
  '##~~#.........###.....######...HH..n....ttt..M........#######.~~~~~~~~~~~~~~~~~~.###',
  '##~~####..#####..K.....#####..I.......::::::...K....R.###.....~~~~~~~~~~~~~~~~~~.###',
  '##~~####..####.........###J#..........:tttt:........R.#J#....~~~~~~~~~~~~~~~~~~~####',
  '##~~~~....####...I.......t2ttttttttttt:tBBt:ttttttttttt1ttt..~~~~~~~~~~~~~~~~~~.####',
  '##~~~~....####...........t2ttttttttttt:tBBt:ttttttttttt1ttt..~~~~~~~~~~~~~~~~~~.####',
  '##~~####..####...........t2ttttttttttt:tttt:ttttttttttt1ttt..~~~~~I~~~O~~~~~~~~.####',
  '##~~####.......I.......###J#..........::::::..........#J#....~~~~~~~~~~~~~~~~~~~.###',
  '##~~####...............#####..Qn.K......ttt....~~~~~..###....~~~~~~~~~~~~~~~~~~~...#',
  '##~~####..E######..#########......KK....ttt...~~~~~~~.###..~~~~~~~~~~~~~~~~~~~~~..##',
  '##~~####..E######..#########......KQ....ttt...~~~~~~~.###...~~~~~~~~~~~~~~~~~~O~.###',
  '##~~##........###..#########..n.........ttt....~~~~~..###....~O~~~~~~~~~~~~~~OO~.###',
  '##~~##...........~~~~#######...K....W...ttt.WWW.......##....~~O~~~~~~~~~~~~~~~~~~.##',
  '##~~~....II......~~~~~~.####........W...ttt........I..##....~~~~~~~~~~~~~~~~~~~~~.##',
  '##~~~............~~~~~~.#####...........ttt..........###....~~~~~~~~~~~~~~~~~~~~~###',
  '##~~##..K.....#######...######..........ttt.........########I~~~~~~~~~~~~~~~~~~~.###',
  '##~~##........#######...################ttt#################.~~~ddddddddddd~~~~.####',
  '##~~#####..###E######...###############J444J################.~ddRdddddKddddddd~.####',
  '##~~#####..###E######...################sss###############..>>dddHHHHdddMdddddd~.###',
  '##~~#####......######..#####ssssssssssssssssssssssssss####.~>>dddHHHHdddddddRdd~.###',
  '##~~#####......######..#####sssssssssHHsssssGGssssssss####..~~ddddddddddddKddd~~.###',
  '##~~#########..######...####ssGGGGGsssssssssssssYYYYss#####..~~~ddddddddddd~~~~.####',
  '##~~###..........####...####ssGGGGGsssssssssssssYYYYss#######.~~~~~~~~^^~~~~~~~.####',
  '##~~###.........Q.###...##J#sssssssssqqqqqqqqqssssssss#######.~~~~~~~~^^~~~~~~~I####',
  '##~~###..X................8ssQsssssssqqqqqqqqqKsssssss#J#...#.~~~~~~~~~~~~~~~~~~####',
  '##~~~.........I...........8sssYYYYYsRqqKqqqqqqssGGGGsss8......~~~~~~~~~~~~~~~~~.####',
  '##~~~.....................8sssYYYYYssqqqqMqqqqssGGGGsss8.......~~~~~~~~~~~~~~~~#####',
  '##..###..........####...##J#sssssssssqqqqqqKKqssGGGGsss8.......~~~~~~~~~~~O~~.######',
  '##..#######..########...####ssssssssKqqqQqqqqqRRssssQs#J#...##.~~~...~~~~~~...######',
  '##..#######..########...####ssHHHHHssqRqqqqqqqssssssss########.~~O...~~~~~~..#######',
  '##....~~~~~~~~~~~~~~....####sRHHHHHsssssssssssssHHHHss########.~~....~~~I~...#######',
  '##....~~~~~~~~~~~~~~....####ssHHHHHsssssssssssssHHHHss#########..###......##########',
  '##....~~~~~~~~~~~~~~....####sssssssssGGGYYYHHHssssssss###############....###########',
  '############################ssssssssssssssssssssssssss################..############',
  '####################################################################################',
  '####################################################################################',
];

const FROST_HEIGHTS = [
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000008888888844444444444444444440000000000000000000000000000',
  '000000000000000000000000000008888888844455555554445555540000000000000000000000000000',
  '000000000000000000000000000008888888864444444444444444540000000000000000000000000000',
  '000000000000000000000000000008888888864444444444445444540000000000000000000000000000',
  '000000000000000000000000000008888888844444444444454544540000000000000000000000000000',
  '000000000000000000000000000008888888844444444444445554540000000000000000000000000000',
  '000000000000000000000000000004444444444444544444444554540000000000000000000000000000',
  '000000000000000000000000000004544444544444454444444555540000000000000000000000000000',
  '000000000000000000000000000004544445454444544444445444540000000000000000000000000000',
  '000000000000000000000000000004544444544444444444444444540000000000000000000000000000',
  '000000000000000000000000000004544444444444444554444444540000000000000000000000000000',
  '000000000000000000000000000004544444444444444545444444540000000000000000000000000000',
  '000000000000000000000000000004544444444444444554444444540000000000000000000000000000',
  '000000000000000000000000000004544444444444444444444444540000000000000000000000000000',
  '000000000000000000000000000004544222444444444444222444540000000000000000000000000000',
  '000000000000000000000000000004444000444444444444000444440000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000011111111000001111111111100000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000011000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000010000000100000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000100000000000',
  '000000000001010000000000000000000000000000000000000000000000000100000100011000000000',
  '000010000110001100111000000000111111111000001111000000000000001000001000000100000000',
  '000000111000000100100001000001111111100000000100000000000000010111000000000001000000',
  '001010100111001111100011000011000000010000000100000001000000010111000000000000100000',
  '000000000000110000010100000011000000010000000000000001000000001100100000000000100000',
  '000000000000110000010100000010000001100000000000000001000000001101000000000000100000',
  '000000011111000000011000000010000000000000000000000001000000001010000000000000010000',
  '000000010011100000100100000010000000000000000010000011000000010000000000000000001000',
  '000000001100000000000010000010000000000000000100000001000111100000000000000000001000',
  '000000001100000000000010000000000000000000000000000000000000000000000000000000000000',
  '000000110100001000000001000000000000000000000000000000000000000000000000000000010000',
  '000000110100001000100000000000000000000000000000000000000000000000000000000000010000',
  '000000001100000001110000000000000000000000000000000000000000000000000000000000010000',
  '000000000000000011110000000000000000000000000000000000000000000000000000000000001000',
  '000000000011111111111000000010000000000000000000000011000100000000000000000000000000',
  '000000000100000001100000000010000000000000000000000001000100000000000000000000000100',
  '000000001100000001100000000010000000000000000000000001000100000000000000000000001000',
  '000000010011110001100000000010000011000000000000000001000100000000000000000000001000',
  '000000000001111110000000000010000011000000000001000001001000000000000000000000000100',
  '000000000001100000000001000010000000000000000011000001001000000000000000000000000100',
  '000000000000000000000001000000000000000000000000000010001000000000000000000000000000',
  '000000000000000000000101000000000011111000000000001100000000000000000000000000001000',
  '000000111001100000000101000000000000000000000000000000000000100044444444444000010000',
  '000000000110000000000101000000000000000000000000000000000000004444444444444444010000',
  '000000000110000000000101000000000000000000000000000000000010024444444444444444401000',
  '000000000101111000000110000000000000000000000000000000000010024444444444444444401000',
  '000000000111100000000110000000000000000000000000000000000010004444444444444444001000',
  '000000000000000000000011000000000000000000000000000000000001100044444444444000010000',
  '000000000011000110000011000000000000000000000000000000000000010000000022000000010000',
  '000000000100000001000011000000000000000000000000000000000000010000000000000000000000',
  '000000001010000000111000100000000000000000000000000000000111010000000000000000000000',
  '000001000100000000000000000000000000000000000000000000000000100000000000000000010000',
  '000000000000000001111000100000000000000000000000000000000000000000000000000000000000',
  '001100011110011110000101000000000000000000000000000000000000110000000000000000000000',
  '001000000001100000000101000000000000000000000000000000000000001000000000000100000000',
  '000000000001100000000101000000000000000000000000000000000000001000000000000000000000',
  '001000000000000000001001000000000000000000000000000000000000001001110000000000000000',
  '001000000000000000000001000000000000000000000000000000000000000110001000010000000000',
  '001111000000000000001111000000000000000000000000000000000000000000000110100000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000011000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
];

const frostAt = (x: number, z: number): string => FROST_MAP[z]?.[x] ?? '#';
/** Was liegt vor dieser Mauer? 1 = Gruft, 2 = Station, 0 = Gletscher */
const frostSide = (x: number, z: number): number => {
  let k = 0;
  for (const [dx, dz] of DIRS) {
    const c = frostAt(x + dx, z + dz);
    if (c === 'c' || c === 'y') return 1;
    if (c === 's' || c === 'q') k = 2;
  }
  return k;
};
const frostLow = (x: number, z: number): number => {
  const k = frostSide(x, z);
  const r = h2(x * 3 + 1, z * 5 + 2);
  if (k === 1) return r < 0.2 ? T.CRYPT_RUNE : r < 0.33 ? T.CRYPT_RELIEF : T.CRYPT_ICE;
  if (k === 2) return r < 0.14 ? T.STATION_DOOR : r < 0.25 ? T.STATION_VENT : r < 0.38 ? T.STATION_NUM : T.STATION;
  // im Westen – in Spalte und Dom – hat der Gletscher mehr verschluckt als anderswo: dort friert die Brut im Eis
  const brood = x < 27 ? 0.085 : 0.03;
  if (r < brood) return h2(x + 9, z + 4) < 0.5 ? T.ICE_BROOD : T.ICE_BROOD2;
  return r < brood + 0.09 ? T.ICE_VEIN : r < 0.5 ? T.ICE_WALL : r < 0.62 ? T.ICE_STRATA : T.ICE_WALL2;
};
const frostMid = (x: number, z: number): number => {
  const k = frostSide(x, z);
  const r = h2(x * 7 + 3, z * 3 + 5);
  if (k === 1) return r < 0.12 ? T.CRYPT_RUNE : T.CRYPT_ICE;
  if (k === 2) return r < 0.3 ? T.STATION_WIN : r < 0.46 ? T.STATION_DARK : T.STATION;
  return r < 0.13 ? T.ICE_VEIN : r < 0.45 ? T.ICE_WALL2 : r < 0.6 ? T.ICE_STRATA : T.ICE_WALL;
};
const frostHigh = (x: number, z: number): number => {
  const k = frostSide(x, z);
  if (k === 1) return T.CRYPT_ICE;
  if (k === 2) return T.STATION;
  const r = h2(x * 5 + 9, z * 11 + 1);
  return r < 0.07 ? T.ICE_VEIN : r < 0.45 ? T.ICE_WALL : r < 0.62 ? T.ICE_STRATA : T.ICE_WALL2;
};
/** die Krone des Gletschers: hier und da hängen lange Zapfen herab */
const frostTop = (x: number, z: number): number => (frostSide(x, z) === 0 && h2(x * 13 + 5, z * 7 + 3) < 0.3 ? T.ICE_TOP2 : T.ICE_TOP);
const boxLow = (x: number, z: number): number => {
  const r = h2(x * 3 + 7, z * 5 + 1);
  return r < 0.2 ? T.STATION_DOOR : r < 0.31 ? T.STATION_VENT : r < 0.45 ? T.STATION_NUM : T.STATION;
};
const boxMid = (x: number, z: number): number => {
  const r = h2(x * 7 + 1, z * 3 + 9);
  return r < 0.36 ? T.STATION_WIN : r < 0.5 ? T.STATION_DARK : T.STATION;
};
/** Frachtcontainer im Depot: blau oder gelb, mit Kennung, hier und da eine Tür */
const cargo = (plain: number, mark: number, door: number, top: number): CellType => ({
  solid: true,
  height: 3,
  ceil: 0,
  segs: [
    {
      y0: 0,
      y1: 1,
      tex: (x, z) => {
        const r = h2(x * 3 + 7, z * 5 + 1);
        return r < 0.24 ? door : r < 0.56 ? mark : plain;
      },
    },
    { y0: 1, y1: 2, tex: (x, z) => (h2(x * 7 + 1, z * 3 + 9) < 0.4 ? mark : plain) },
    { y0: 2, y1: 3, tex: top },
  ],
});
const snowFloor = (x: number, z: number): number => {
  const r = h2(x + 5, z + 13);
  // Windgangeln und – selten – die Spuren von etwas, das hier entlanglief
  return r < 0.5 ? T.SNOW : r < 0.73 ? T.SNOW2 : r < 0.84 ? T.SNOW3 : r < 0.965 ? T.SNOW4 : T.SNOW5;
};
/** Trampelpfad: in der Mitte der drei Zellen breiten Wege liegen die Kufenspuren der Schlitten */
const pathFloor = (x: number, z: number): number => {
  const t = (dx: number, dz: number): boolean => frostAt(x + dx, z + dz) === 't';
  if (!t(1, 0) || !t(-1, 0) || !t(0, 1) || !t(0, -1)) return T.SNOW_PATH;
  if (!t(2, 0) && !t(-2, 0)) return T.TRACK_NS;
  if (!t(0, 2) && !t(0, -2)) return T.TRACK_EW;
  return T.SNOW_PATH;
};
const iceFloor = (x: number, z: number): number => {
  const r = h2(x + 11, z + 7);
  // Luftblasen im Eis – und draußen auf dem See, selten, etwas Dunkles darunter
  return r < 0.4 ? T.ICE : r < 0.7 ? T.ICE2 : r < 0.86 ? T.ICE3 : r < 0.965 || frostAt(x, z) !== '~' ? T.ICE4 : T.ICE5;
};
const caveFloor = (x: number, z: number): number => (h2(x + 2, z + 19) < 0.6 ? T.FROST_FLOOR : T.FROST_FLOOR2);
const cryptFloor = (x: number, z: number): number => (h2(x + 23, z + 3) < 0.66 ? T.CRYPT_FLOOR : T.CRYPT_FLOOR2);
/** Stahlboden: hier und da gelbe Markierungen und eine Luke */
const deckFloor = (x: number, z: number): number => {
  const r = h2(x + 31, z + 17);
  return r < 0.045 ? T.DECK3 : r < 0.16 ? T.DECK2 : T.DECK;
};
/** Seiten der Pistenraupe: längs die Ketten, vorn und hinten Kühler bzw. Heck */
const catSide = (_x: number, _z: number, dx: number): number => (dx !== 0 ? T.CAT_TRACK : T.CAT_FRONT);

/** Über dem Eisbogen eines Tors: in der Mitte sitzt die Rune des Siegels */
const sealArch = (x: number, z: number): number => {
  const c = frostAt(x, z);
  const mid = (frostAt(x - 1, z) === c && frostAt(x + 1, z) === c) || (frostAt(x, z - 1) === c && frostAt(x, z + 1) === c);
  return mid ? T.ICE_ARCH : T.ICE_TOP;
};
const OVER_SEAL: Seg[] = [
  { y0: SEAL_H, y1: 3, tex: T.ICE_WALL2 },
  { y0: 3, y1: ICE_H, tex: sealArch },
];
/** Rand des Lochs in der Kuppel, Mauerkrone über der Gruft, Dachkante der Station */
const OVER_DOME: Seg[] = [{ y0: DOME_H, y1: ICE_H, tex: T.ICE_TOP }];
const OVER_CRYPT: Seg[] = [{ y0: CRYPT_H, y1: ICE_H, tex: T.ICE_TOP }];
const OVER_SHED: Seg[] = [{ y0: SHED_H, y1: 3, tex: T.STATION_TOP }];

const sealCell = (n: number): CellType => ({ solid: false, height: 0, ceil: SEAL_H, gate: true, seal: n, floorTex: T.ICE_SILL, ceilTex: T.ICE_SILL, lintel: OVER_SEAL });

const FROST_CELLS: Record<string, CellType> = {
  '#': {
    solid: true,
    height: ICE_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: frostLow },
      { y0: 1, y1: 2, tex: frostMid },
      { y0: 2, y1: 3, tex: frostHigh },
      { y0: 3, y1: ICE_H, tex: frostTop },
    ],
  },
  X: {
    solid: true,
    height: ICE_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.ROCK },
      { y0: 1, y1: 2, tex: T.ROCK2 },
      { y0: 2, y1: 3, tex: T.ROCK },
      { y0: 3, y1: ICE_H, tex: T.ROCK_TOP },
    ],
  },
  H: {
    solid: true,
    height: 3,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: boxLow },
      { y0: 1, y1: 2, tex: boxMid },
      { y0: 2, y1: 3, tex: T.STATION_TOP },
    ],
  },
  M: {
    solid: true,
    height: ICE_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.MAST },
      { y0: 1, y1: 2, tex: T.MAST },
      { y0: 2, y1: 3, tex: T.MAST },
      { y0: 3, y1: ICE_H, tex: T.MAST_TOP },
    ],
  },
  P: {
    solid: true,
    height: ICE_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.ICE_PILLAR },
      { y0: 1, y1: 2, tex: T.ICE_PILLAR },
      { y0: 2, y1: 3, tex: T.ICE_PILLAR_TOP },
      { y0: 3, y1: ICE_H, tex: T.ICE_TOP },
    ],
  },
  J: {
    solid: true,
    height: ICE_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.ICE_JAMB },
      { y0: 1, y1: 2, tex: T.ICE_JAMB },
      { y0: 2, y1: 3, tex: T.ICE_PILLAR_TOP },
      { y0: 3, y1: ICE_H, tex: T.ICE_TOP },
    ],
  },
  I: {
    solid: true,
    height: 2,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.ICE_PILLAR },
      { y0: 1, y1: 2, tex: T.ICE_PILLAR_TOP },
    ],
    topTex: T.SNOW,
  },
  O: {
    solid: true,
    height: 1.5,
    ceil: 0,
    segs: [
      { y0: 0, y1: 0.5, tex: T.ICE_WALL2 },
      { y0: 0.5, y1: 1.5, tex: T.ICE_BLOCK },
    ],
    topTex: T.SNOW2,
  },
  K: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.CRATE }], topTex: T.CRATE_TOP },
  Q: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.CRATE }], topTex: T.CRATE_TOP },
  W: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.SNOW_LOW }], topTex: T.SNOW_CAP },
  S: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.FROZEN_SARC }], topTex: T.FROZEN_SARCTOP },
  B: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.ALTAR }], topTex: T.ALTARTOP },
  // ---- Kulisse
  // die Warte: ein rot-weiß geringelter Turm auf dem Ausguck, oben das Lampenhaus; die Tür zeigt zur Treppe
  T: {
    solid: true,
    height: TOWER_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: (_x, z, dx) => (dx === -1 && z === 4 ? T.TOWER_DOOR : T.TOWER) },
      { y0: 1, y1: 2, tex: T.TOWER_RED },
      { y0: 2, y1: 3, tex: T.TOWER },
      { y0: 3, y1: 4, tex: (x, z, dx) => ((x + z + (dx !== 0 ? 1 : 0)) & 1 ? T.TOWER_WIN : T.TOWER) },
      { y0: 4, y1: 5, tex: T.TOWER_RED },
      { y0: 5, y1: 6, tex: T.TOWER },
      { y0: 6, y1: 7, tex: (x, z, dx) => ((x + z + (dx !== 0 ? 0 : 1)) & 1 ? T.TOWER_WIN : T.TOWER) },
      { y0: 7, y1: 8, tex: T.TOWER_RED },
      { y0: 8, y1: 9, tex: T.TOWER_LAMP },
      { y0: 9, y1: TOWER_H, tex: T.TOWER_CAP },
    ],
  },
  // die eingeschneite Pistenraupe: `v` ihr Fahrerhaus, `V` die Pritsche dahinter
  v: {
    solid: true,
    height: 2,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: catSide },
      { y0: 1, y1: 2, tex: T.CAT_CAB },
    ],
    topTex: T.SNOW_CAP,
  },
  V: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: catSide }], topTex: T.SNOW_CAP },
  R: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.BARREL }], topTex: T.BARREL_TOP },
  // der Erfrorene: ein Block aus Eis, von Süden sieht man, wer darin steckt
  F: { solid: true, height: 1, ceil: 0, segs: [{ y0: 0, y1: 1, tex: (_x, _z, _dx, dz) => (dz === -1 ? T.FROZEN_MAN : T.ICE_BLOCK) }], topTex: T.SNOW2 },
  // gefrorener Wasserfall
  E: {
    solid: true,
    height: ICE_H,
    ceil: 0,
    segs: [
      { y0: 0, y1: 1, tex: T.ICE_FALL },
      { y0: 1, y1: 2, tex: T.ICE_FALL },
      { y0: 2, y1: 3, tex: T.ICE_FALL },
      { y0: 3, y1: ICE_H, tex: T.ICE_FALL_TOP },
    ],
  },
  G: cargo(T.BOX_B0, T.BOX_B, T.BOX_B_DOOR, T.BOX_B_TOP),
  Y: cargo(T.BOX_Y0, T.BOX_Y, T.BOX_Y_DOOR, T.BOX_Y_TOP),
  // Schneehügel als Sockel: darauf stehen Zelt, Schlitten und Schneemann
  n: { solid: true, height: 0.25, ceil: 0, segs: [{ y0: 0, y1: 0.25, tex: T.SNOW_CAP }], topTex: T.SNOW_CAP },
  // der aufgebrochene Sarkophag
  U: { solid: true, height: 0.5, ceil: 0, segs: [{ y0: 0, y1: 0.5, tex: T.FROZEN_SARC }], topTex: T.SARC_OPEN },
  '.': { solid: false, height: 0, ceil: 0, floorTex: snowFloor, riserTex: T.SNOW_BANK },
  p: { solid: false, height: 0, ceil: 0, floorTex: snowFloor },
  // Schneewehe auf der Terrasse
  e: { solid: false, height: 0, ceil: 0, floorTex: snowFloor, riserTex: T.SNOW_BANK },
  t: { solid: false, height: 0, ceil: 0, floorTex: pathFloor },
  ':': { solid: false, height: 0, ceil: 0, floorTex: T.ICE_RUNE },
  '~': { solid: false, height: 0, ceil: 0, floorTex: iceFloor, ice: true },
  ',': { solid: false, height: 0, ceil: DOME_H, floorTex: caveFloor, ceilTex: T.ICE_CEIL, lintel: OVER_DOME },
  i: { solid: false, height: 0, ceil: DOME_H, floorTex: iceFloor, ceilTex: T.ICE_CEIL, ice: true, lintel: OVER_DOME },
  o: { solid: false, height: 0, ceil: 0, floorTex: iceFloor, ice: true },
  c: { solid: false, height: 0, ceil: CRYPT_H, floorTex: cryptFloor, ceilTex: T.CRYPT_VAULT, shade: -0.15, lintel: OVER_CRYPT },
  y: { solid: false, height: 0, ceil: 0, floorTex: snowFloor },
  s: { solid: false, height: 0, ceil: SHED_H, floorTex: deckFloor, ceilTex: T.STATION_ROOF, lintel: OVER_SHED },
  q: { solid: false, height: 0, ceil: 0, floorTex: T.SNOW_PATH },
  d: { solid: false, height: 0, ceil: 0, floorTex: deckFloor, riserTex: T.STATION },
  '^': { solid: false, height: 0, ceil: 0, floorTex: T.ICE_STEP, stair: [0, -1] },
  '<': { solid: false, height: 0, ceil: 0, floorTex: T.ICE_STEP, stair: [-1, 0] },
  '>': { solid: false, height: 0, ceil: 0, floorTex: T.ICE_STEP, stair: [1, 0] },
  '1': sealCell(1),
  '2': sealCell(2),
  '3': sealCell(3),
  '4': sealCell(4),
  '5': sealCell(5),
  '6': sealCell(6),
  '7': sealCell(7),
  '8': sealCell(8),
};

/** Das Leuchten im Eis: gefrorenes Polarlicht */
const RIME: RGB = [0.42, 0.9, 1.0];
/** Warnlichter der Funkmasten */
export const BEACON: RGB = [1.0, 0.2, 0.16];

export const FROSTWARTE: ArenaDef = {
  id: 'frostwarte',
  name: 'DIE FROSTWARTE',
  where: 'IN DER FROSTWARTE',
  unlockWave: UNLOCK_WAVE,
  cells: FROST_CELLS,
  map: FROST_MAP,
  heights: FROST_HEIGHTS,
  lintelTex: T.ICE_TOP,
  rimTex: T.ICE_LEDGE,
  capTex: T.SNOW_CAP,
  snow: true,
  // der Schnee wirft jedes Mündungsfeuer zurück
  flare: 0.42,
  lightReach: 19,
  seals: [
    { name: 'DER GEFRORENE SEE', hint: 'IM OSTEN - BLANKES EIS UND EIN WRACK', kills: 14 },
    { name: 'DIE GLETSCHERSPALTE', hint: 'IM WESTEN - ENGE SCHLUCHTEN IM EIS', kills: 30 },
    { name: 'DAS FUNKFELD', hint: 'IM NORDEN - MASTEN AUF DER TERRASSE', kills: 45 },
    { name: 'DAS DEPOT', hint: 'IM SÜDEN - LAGERGÄNGE UM DEN LADEHOF', kills: 55 },
    { name: 'DER KRISTALLDOM', hint: 'HINTER DER SPALTE - EINE HÖHLE IM GLETSCHER', kills: 65 },
    { name: 'DIE GRUFT IM EIS', hint: 'HINTER DEM SEE - WAS DIE STATION AUSGRUB', kills: 75 },
    { name: 'DIE NORDPASSAGE', hint: 'DOM, FUNKFELD UND GRUFT SIND VERBUNDEN', kills: 85 },
    { name: 'DIE SÜDPASSAGE', hint: 'SPALTE, DEPOT UND SEE SIND VERBUNDEN', kills: 95 },
  ],
  // im Stationshof, südlich des Altars: der Blick geht über den Runenring zum Nordtor
  start: { x: 41.5, z: 44.5, yaw: -Math.PI / 2 },
  altar: { x: 41, z: 37 },
  tip: 'ABSCHÜSSE SPRENGEN DIE EISSIEGEL - AUF BLANKEM EIS RUTSCHT ALLES',
  tipCol: [0.6, 0.94, 1],
  spawnPath: 40,
  mix: { skull: 1.2, leaper: 1.2, wraith: 1.15, banshee: 1.3 },
  musicKey: 3,
  boss: 'DER FROSTFÜRST',
  bossKind: 'frost',
  gateCol: RIME,
  theme: {
    fog: [0.06, 0.09, 0.15],
    fogDensity: 0.03,
    ambient: [0.215, 0.243, 0.33],
    moonDir: [-0.34, 0.8, 0.5],
    moonCol: [0.31, 0.385, 0.52],
    glow: [0, 0, 0],
    // Polarnacht: tiefblauer Zenit, am Horizont ein Rest Dämmerung, darüber das Südlicht in Grün und Violett
    sky: {
      top: [0.012, 0.03, 0.09],
      horizon: [0.16, 0.3, 0.4],
      auroraA: [0.22, 1.0, 0.62],
      auroraB: [0.66, 0.42, 1.0],
      moon: [0.94, 0.97, 1.0],
      moonDark: [0.62, 0.72, 0.88],
      halo: [0.3, 0.46, 0.62],
      // am Horizont steht das Transantarktische Gebirge: `ridge` ist sein Schnee im Mondlicht
      ridge: [0.42, 0.55, 0.72],
      peaks: 1,
    },
  },
  lights: (a) => {
    const L: LightDef[] = [];
    /** Fackel an einer Wand; die Höhe zählt ab dem Boden davor */
    const tc = (x: number, z: number, dx: number, dz: number, kind: 'm' | 'c' | 'o', y = 0.82): void => {
      L.push(torch(x, z, dx, dz, kind, a.baseAt(x + dx * 0.5, z + dz * 0.5) + y));
    };
    /** Eiskristalle, die aus dem Boden wachsen und von innen leuchten */
    const shard = (x: number, z: number, k = 1): void => {
      const g = a.baseAt(x, z);
      L.push({ x, y: g + 0.9, z, radius: 5.6, col: [RIME[0] * k * 0.8, RIME[1] * k * 0.8, RIME[2] * k * 0.8], sprite: 'shard', sx: x, sy: g, sz: z, phase: x * 2.3 + z });
    };
    /** Arbeitslampe unter einem Stationsdach – manche hat einen Wackelkontakt */
    const lantern = (x: number, z: number, broken = false): void => {
      const g = a.baseAt(x, z);
      L.push({ x, y: g + SHED_H - 0.7, z, radius: 6.4, col: [AMBER[0] * 0.95, AMBER[1] * 0.95, AMBER[2] * 0.95], sprite: 'lantern', sx: x, sy: g + SHED_H - 14 / 32, sz: z, phase: x + z, mode: broken ? 'broken' : undefined });
    };
    /** Warnlicht an der Spitze eines Funkmasts (die Lampe selbst sitzt in seiner Textur): schwillt träge an und ab */
    const beacon = (x: number, z: number): void => {
      const g = a.baseAt(x, z);
      L.push({ x: x + 0.5, y: g + 3.7, z: z + 0.5, radius: 7.5, col: BEACON, sprite: '', sx: x, sy: 0, sz: z, phase: x * 1.3 + z, mode: 'blink' });
    };
    /** unsichtbare Lichtquelle: der Schein aus Bullaugen bzw. durch das Loch in der Kuppel */
    const shine = (x: number, y: number, z: number, radius: number, col: RGB, k: number, mode?: LightDef['mode']): void => {
      L.push({ x, y, z, radius, col: [col[0] * k, col[1] * k, col[2] * k], sprite: '', sx: x, sy: 0, sz: z, phase: x + z, mode });
    };

    // ---- Stationshof: Kristall über dem Altar, Signalfackeln der Station an den Toren, ihre Lampen
    L.push({ x: 41, y: 2.5, z: 37, radius: 10, col: [0.36, 0.82, 1.0], sprite: 'crystal', sx: 41, sy: 1.72, sz: 37, phase: 0 });
    tc(28, 33.5, 1, 0, 'o');
    tc(28, 41.5, 1, 0, 'o');
    tc(54, 33.5, -1, 0, 'o');
    tc(54, 41.5, -1, 0, 'o');
    tc(37.5, 27, 0, 1, 'o');
    tc(44.5, 27, 0, 1, 'o');
    tc(37.5, 48, 0, -1, 'o');
    tc(44.5, 48, 0, -1, 'o');
    lantern(49.5, 31.5);
    shine(33.5, 0.9, 31.4, 4.6, AMBER, 0.7);
    beacon(45, 33);
    shard(32.5, 45.5);
    shard(51.5, 34.5);
    shard(30.5, 37.9, 0.8);
    // im Zelt am Westrand brennt noch Licht, und vom Mast hängen die Lichterketten
    shine(30.5, 0.8, 43.5, 3.6, AMBER, 0.75, 'steady');
    shine(44.5, 2.6, 33.2, 6.5, AMBER, 0.5, 'steady');

    // ---- der gefrorene See: Kristalle am Ufer, Fackeln am Deckshaus des Wracks
    shard(63.5, 29.5);
    shard(69.5, 25.5);
    shard(77.5, 34.5);
    shard(81.5, 44.5);
    shard(58.5, 44.5);
    shard(70.5, 63.5);
    shard(62.5, 58.5, 0.8);
    tc(66.5, 52, 0, 1, 'o');
    tc(67.5, 50, 0, -1, 'o');
    beacon(72, 50);

    // ---- Gletscherspalte: Kristalle in den Kammern, kalte Fackeln in den Gängen
    shard(4.5, 28.5);
    // die Laterne des Erfrorenen im letzten Lager
    shine(6.5, 0.7, 28.4, 4.2, AMBER, 0.85, 'steady');
    tc(18, 28.5, 1, 0, 'c');
    shard(20.5, 30.6);
    shard(9.5, 33.5);
    tc(14, 36.5, 1, 0, 'c');
    tc(2, 40.5, 1, 0, 'c');
    shard(12.5, 40.5);
    tc(8, 42, 1, 0, 'c');
    shard(13.5, 46.5);
    shard(22.5, 48.5);
    tc(9, 50, 1, 0, 'c');
    tc(2, 52.5, 1, 0, 'c');
    shard(11.5, 54.5);
    shard(20.5, 57.5);
    shard(2.5, 60.5);
    shard(4.5, 63.5);
    shard(21.5, 63.5);

    // ---- Kristalldom: durch das Loch in der Kuppel fällt das Polarlicht, ringsum wachsen Kristalle
    shine(14, 2.7, 12.5, 9.5, [0.5, 0.9, 0.8], 0.75);
    shard(5.5, 9.5, 1.15);
    shard(22.5, 9.5, 1.15);
    shard(5.5, 15.5, 1.15);
    shard(22.5, 15.5, 1.15);
    shard(11.5, 4.5, 1.15);
    shard(17.5, 4.5, 1.15);
    shard(11.5, 19.5, 1.15);
    shard(17.5, 19.5, 1.15);
    tc(26.5, 19, 0, 1, 'c');
    tc(12.5, 22, 0, 1, 'c');

    // ---- Funkfeld: Warnlichter auf den Masten, der Schein der Funkbude, Kristalle am Hang
    beacon(36, 9);
    beacon(42, 8);
    beacon(50, 5);
    beacon(46, 12);
    shine(50.4, 1.9, 10.5, 4.8, AMBER, 0.8);
    shard(33.5, 20.5);
    shard(51.5, 21.5);
    shard(36.5, 13.5);
    shard(47.5, 3.5);
    shard(31.5, 9.5, 0.85);
    // das Lampenhaus der Warte
    shine(32, 2 + TOWER_H - 1.5, 4, 12, [1.0, 0.86, 0.55], 0.9, 'steady');
    tc(30, 19.5, 1, 0, 'c');
    tc(55, 21.5, -1, 0, 'c');

    // ---- Gruft im Eis: Neonfackeln an Pfeilern und Wänden – hier brennt noch, was die Station fand
    tc(62.5, 8, 0, 1, 'm');
    tc(70.5, 8, 0, 1, 'c');
    tc(78.5, 8, 0, 1, 'm');
    tc(62.5, 14, 0, -1, 'c');
    tc(66.5, 14, 0, -1, 'm');
    tc(74.5, 14, 0, -1, 'c');
    tc(64.5, 2, 0, 1, 'm');
    tc(75.5, 2, 0, 1, 'm');
    // zwei Strahler der Grabung beleuchten, was sie in der Nordwand fand – einer flackert
    shine(68.3, 1.5, 3.7, 6, [0.8, 0.9, 1.0], 0.85, 'steady');
    shine(71.7, 1.5, 3.7, 6, [0.8, 0.9, 1.0], 0.85, 'broken');
    tc(63.5, 21, 0, -1, 'c');
    tc(75.5, 21, 0, -1, 'm');
    tc(58, 11.5, 1, 0, 'm');
    tc(82, 10.5, -1, 0, 'c');

    // ---- Depot: Arbeitslampen in den Gängen, das Warnlicht über dem Ladehof
    lantern(41.5, 51.6);
    lantern(36, 53.5);
    lantern(46.5, 53.5);
    lantern(29, 56.5);
    lantern(52.8, 55.8);
    lantern(29, 60);
    lantern(52.8, 61, true);
    lantern(36, 62.5);
    lantern(46.5, 62.5);
    lantern(33, 65.5);
    lantern(49, 65.5);
    beacon(41, 58);
    shine(41.5, 2.6, 58.5, 7, AMBER, 0.55, 'steady');
    return L;
  },
  stacked: true,
  readable: true,
  // das Leuchtfeuer der Warte kreist über dem Funkfeld
  beacon: { x: 32, y: 2 + TOWER_H - 1.5, z: 4, speed: 0.075, reach: 30, col: [1.0, 0.86, 0.55] },
  // Pinguine: am Tümpel im Hof, zwei Trupps auf dem See – und einer hat sich in den Ladehof verirrt
  critters: [
    { x: 49.5, z: 41.5, roam: 3, count: 2 },
    { x: 74.5, z: 33.5, roam: 4.5, count: 3 },
    { x: 66.5, z: 57.5, roam: 3.5, count: 2 },
    { x: 41.5, z: 56.5, roam: 2.5, count: 1 },
  ],
  // ... und unter dem Eis des Sees zieht etwas seine Runden
  deep: {
    path: [
      [64, 36],
      [70, 31],
      [76, 35],
      [77, 41],
      [74, 46],
      [66, 45],
      [62, 41],
    ],
    speed: 1.5,
  },
  props: (a) => {
    const P: PropDef[] = [];
    /** Boden – oder die Oberkante des Blocks, der hier steht */
    const top = (x: number, z: number): number => {
      const c = FROST_CELLS[frostAt(Math.floor(x), Math.floor(z))];
      return a.baseAt(x, z) + (c?.solid ? c.height : 0);
    };
    const put = (sprite: string, x: number, z: number, w: number, o: Partial<PropDef> = {}): void => {
      P.push({ sprite, x, y: top(x, z), z, w, ...o });
    };
    /**
     * An einer Wand: (x, z) ist die Mitte auf der Wandfläche, y die Unterkante (bei `hang` die
     * Oberkante), `from` die Himmelsrichtung, aus der man draufschaut.
     */
    const on = (sprite: string, x: number, y: number, z: number, w: number, from: 'n' | 's' | 'w' | 'e', o: Partial<PropDef> = {}): void => {
      // ein Haar vor der Wand, damit nichts flimmert
      const e = 0.03;
      if (from === 's') P.push({ sprite, x, y, z: z + e, w, face: [1, 0], ...o });
      else if (from === 'n') P.push({ sprite, x, y, z: z - e, w, face: [-1, 0], ...o });
      else if (from === 'w') P.push({ sprite, x: x - e, y, z, w, face: [0, 1], ...o });
      else P.push({ sprite, x: x + e, y, z, w, face: [0, -1], ...o });
    };
    /** Markierungswimpel am Weg */
    const flag = (x: number, z: number): void => put('wimpel', x, z, 0.34, { frames: 3, rate: 5, wind: true, phase: x * 1.7 + z });
    const flags = (list: number[][]): void => list.forEach(([x, z]) => flag(x, z));
    /** Stationsflagge am Mast – man sieht sie von weitem */
    const banner = (x: number, z: number, w: number): void => put('fahne', x, z, w, { frames: 3, rate: 4, wind: true, far: true, phase: x });
    /** Eisloch der Angler, flach im Eis */
    const hole = (x: number, z: number, rot: number): void => {
      P.push({ sprite: 'loch', x, y: a.baseAt(x, z) + 0.014, z, w: 0.85, flat: true, rot });
    };
    /** Dampf bzw. Frostnebel ohne eigenes Bild */
    const vent = (x: number, y: number, z: number, emit: 'steam' | 'mist'): void => {
      P.push({ sprite: '', x, y, z, w: 0, emit });
    };

    // ---- Stationshof: Wimpel an den vier Wegen, Flagge und Wegweiser, das Lager am Westrand
    flags([
      [39.55, 28.5],
      [43.45, 30.5],
      [39.55, 32.5],
      [43.45, 40.6],
      [39.55, 42.5],
      [43.45, 44.5],
      [39.55, 46.5],
      [29.5, 35.55],
      [32.5, 39.45],
      [35.5, 35.55],
      [46.5, 39.45],
      [49.5, 35.55],
      [52.5, 39.45],
    ]);
    banner(37.3, 40.5, 0.9);
    P.push({ sprite: 'weiser_s', back: 'weiser_n', x: 44.9, y: a.baseAt(44.9, 41.4), z: 41.4, w: 2.5, face: [1, 0] });
    put('schneemann', 35.5, 33.5, 0.85);
    put('schlitten', 31.5, 40.5, 1.2);
    put('ski', 31.35, 41.25, 0.44);
    put('zelt', 30.5, 43.5, 1.7, { glow: 0.22 });
    hole(49.5, 41.8, 0);
    put('angel', 50.45, 41.45, 0.8);
    // über dem Tor des Hangars: der Name der Station, daneben hängen Zapfen von der Dachkante
    on('schild_fw', 49.5, 2.54, 33, 2.4, 's');
    on('zapfen0', 47.4, SHED_H, 33.01, 0.9, 's', { hang: true });
    on('zapfen0', 51.6, SHED_H, 33.01, 0.9, 's', { hang: true });
    put('schuessel', 33.5, 29.5, 1.0);
    put('windrad', 51.5, 28.5, 0.6, { frames: 4, rate: 6, wind: true });
    vent(35.5, 3.05, 29.6, 'steam');

    // ---- der gefrorene See: ein Tor aus Walrippen am Ufer, Gräber vor der Gruft, das Wrack der »Südlicht«
    P.push({ sprite: 'rippen', x: 59.9, y: a.baseAt(59.9, 37.5), z: 37.5, w: 3.3, face: [0, 1] });
    put('rippen', 75.9, 61.2, 2.3);
    put('grab', 64.5, 23.7, 0.58);
    put('grab', 65.6, 24.5, 0.58);
    put('grab', 64.45, 25.4, 0.58);
    hole(74.5, 36.5, 0.6);
    put('angel', 75.35, 36.2, 0.8);
    put('schlitten', 76.3, 37.5, 1.2);
    on('schild_ship', 67, 2.9, 50, 2.2, 'n');
    on('schild_ship', 67, 2.9, 52, 2.2, 's');
    on('boje', 69, 1.75, 51, 0.55, 'e');
    on('boje', 65, 1.75, 51, 0.55, 'w');
    on('zapfen1', 66, 4, 49.99, 0.9, 'n', { hang: true });
    on('zapfen1', 67.6, 4, 52.01, 0.9, 's', { hang: true });
    banner(77.5, 50.5, 0.8);

    // ---- Gletscherspalte: das letzte Lager der Expedition, ihre Leitern und Seile, Wimpel an den Abzweigen
    put('zelt', 2.5, 27.5, 1.7);
    put('schlitten', 4.3, 27.65, 1.2);
    put('ski', 3.55, 27.3, 0.44);
    on('leiter', 5, 0, 32.5, 0.6, 'e');
    on('leiter', 14, 0, 38.5, 0.6, 'e');
    on('seil', 10, ICE_H, 34.5, 0.28, 'w', { hang: true });
    on('seil', 24, ICE_H, 49.5, 0.28, 'w', { hang: true });
    on('seil', 11, ICE_H, 60.5, 0.28, 'e', { hang: true });
    on('warn0', 6.5, 1.0, 36, 0.58, 's');
    on('warn0', 4.5, 1.0, 59, 0.58, 'n');
    flags([
      [9.5, 28.4],
      [13.4, 32.5],
      [18.5, 40.5],
      [12.5, 44.5],
      [22.5, 52.5],
      [12.5, 56.5],
      [21.5, 60.5],
    ]);
    put('grab', 21.4, 62.6, 0.58);
    put('grab', 22.5, 63.5, 0.58);

    // ---- Kristalldom: Zapfen an der Kuppel, Stalagmiten am Boden, durch das Loch fällt das Polarlicht
    P.push({ sprite: '', x: 14, y: 0, z: 12.5, w: 1.9, h: 5.4, role: 'shaft' });
    [
      [11.5, 10.4],
      [16.5, 10.5],
      [10.5, 12.5],
      [17.5, 12.4],
      [11.6, 14.5],
      [16.4, 14.5],
      [13.9, 10.3],
      [14.3, 14.6],
      [6.5, 6.5],
      [9.5, 4.5],
      [18.5, 5.5],
      [21.5, 7.5],
      [4.5, 12.5],
      [23.5, 13.5],
      [9.5, 18.5],
      [17.5, 19.5],
      [12.5, 17.5],
      [20.5, 17.3],
      [24.5, 19.5],
      [12.3, 21.5],
      [7.5, 10.5],
      [20.5, 11.5],
      [15.5, 3.5],
      [25.3, 9.5],
    ].forEach(([x, z], k) => {
      P.push({ sprite: 'zapfen' + (k % 3), x, y: a.baseAt(x, z) + DOME_H, z, w: k % 3 === 2 ? 0.7 : 0.95, hang: true });
    });
    [
      [5.6, 7.4],
      [19.4, 4.6],
      [9.3, 15.6],
      [17.6, 16.5],
      [6.4, 13.6],
      [10.5, 7.4],
      [20.6, 14.5],
      [11.4, 20.3],
      [16.6, 20.6],
      [24.6, 8.6],
      [3.6, 9.5],
      [23.5, 17.5],
    ].forEach(([x, z], k) => put('stalag' + (k & 1), x, z, 0.7, { glow: 0.12 }));
    vent(13.4, 0.1, 12.1, 'mist');
    vent(14.7, 0.1, 13.0, 'mist');

    // ---- Funkfeld: die Funkbude raucht noch, Wimpel an den Treppen, die Flagge auf dem Ausguck
    on('schild_funk', 51, 2.8, 10.5, 1.5, 'w');
    put('schuessel', 52.5, 10.5, 1.0, { sound: 'radio' });
    put('windrad', 51.5, 9.5, 0.6, { frames: 4, rate: 6, wind: true });
    vent(53.5, 4.05, 11.5, 'steam');
    flags([
      [32.55, 16.5],
      [36.45, 16.5],
      [47.55, 16.5],
      [51.45, 16.5],
    ]);
    banner(35.6, 5.6, 0.9);
    put('schlitten', 47.0, 21.4, 1.2);
    put('ski', 45.6, 19.4, 0.44);

    // ---- Gruft im Eis: die Grabung vor der Nordwand – und was sie dort freigelegt hat
    on('auge', 70, 0.42, 2, 3.7, 's', { role: 'eye', glow: 0.55 });
    put('strahler', 67.5, 4.6, 0.58);
    put('strahler', 72.5, 4.6, 0.58);
    on('schild_grabung', 66.5, 1.3, 8, 0.94, 's');
    on('warn0', 74.5, 1.25, 8, 0.58, 's');
    vent(68.5, 0.62, 17.5, 'mist');

    // ---- Depot: Schilder an den Containern, eine Leiter, der Schlitten im Ladehof
    on('schild_depot', 44.5, 2.05, 48, 1.5, 'n');
    on('warn1', 32.5, 1.1, 55, 0.58, 's');
    on('warn0', 49.5, 1.1, 55, 0.58, 's');
    on('warn1', 32.5, 1.1, 61, 0.58, 'n');
    on('leiter', 35, 0, 62.5, 0.5, 'e', { h: SHED_H });
    put('schlitten', 44.3, 60.5, 1.2);
    return P;
  },
  strings: () => {
    const warm: RGB[] = [
      [1.0, 0.78, 0.4],
      [1.0, 0.36, 0.22],
      [1.0, 0.78, 0.4],
      [0.35, 0.9, 0.55],
      [1.0, 0.78, 0.4],
      [0.35, 0.6, 1.0],
    ];
    const dim: RGB[] = [[1.0, 0.72, 0.38]];
    const mark: RGB[] = [
      [1.0, 0.22, 0.16],
      [0.9, 0.92, 1.0],
    ];
    return [
      // Stationshof: vom Mast zu den Containern, zum Nordtor und zur Ostmauer
      { ax: 45.5, ay: 3.8, az: 33.5, bx: 36.9, by: 3.0, bz: 30.9, bulbs: 9, sag: 0.9, cols: warm },
      { ax: 45.5, ay: 3.8, az: 33.5, bx: 43.4, by: 3.6, bz: 27.1, bulbs: 6, sag: 0.6, cols: warm },
      { ax: 45.5, ay: 3.8, az: 33.5, bx: 53.9, by: 3.5, bz: 39.6, bulbs: 9, sag: 0.9, cols: warm },
      // Ladehof: ein Stern aus vier Ketten vom Mast zu den Dachkanten
      { ax: 41.5, ay: 3.85, az: 58.5, bx: 37.05, by: 2.95, bz: 55.05, bulbs: 6, sag: 0.6, cols: warm },
      { ax: 41.5, ay: 3.85, az: 58.5, bx: 45.95, by: 2.95, bz: 55.05, bulbs: 6, sag: 0.6, cols: warm },
      { ax: 41.5, ay: 3.85, az: 58.5, bx: 37.05, by: 2.95, bz: 61.95, bulbs: 6, sag: 0.6, cols: warm },
      { ax: 41.5, ay: 3.85, az: 58.5, bx: 45.95, by: 2.95, bz: 61.95, bulbs: 6, sag: 0.6, cols: warm },
      // das Wrack: Positionslichter vom Mast zum Deckshaus und zum Bug
      { ax: 72.5, ay: 4.8, az: 50.5, bx: 68.95, by: 4.0, bz: 50.9, bulbs: 4, sag: 0.3, cols: dim },
      { ax: 72.5, ay: 4.8, az: 50.5, bx: 78.4, by: 1.9, bz: 50.5, bulbs: 6, sag: 0.5, cols: dim },
      // Funkfeld: Warnlichter an den Abspannungen zwischen den Masten
      { ax: 42.5, ay: 4.85, az: 8.5, bx: 46.5, by: 4.85, bz: 12.5, bulbs: 4, sag: 0.5, cols: mark },
      { ax: 42.5, ay: 4.85, az: 8.5, bx: 36.5, by: 4.85, bz: 9.5, bulbs: 4, sag: 0.5, cols: mark },
      { ax: 50.5, ay: 4.85, az: 5.5, bx: 46.5, by: 4.85, bz: 12.5, bulbs: 5, sag: 0.6, cols: mark },
    ];
  },
};
