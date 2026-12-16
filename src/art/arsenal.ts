// Die Sonderwaffen im Sichtfeld: Flinte, Kettensäge, Granatwerfer, Plasmawerfer, Raketenwerfer.
// Wie die Uzis sind sie kleine Modelle, die beim Start zu Sprites gerendert werden (model.ts) –
// je Waffe ein paar Bilder für das, was sich an ihr bewegt (Vorderschaft, Kette, Trommel,
// Plasmaspulen, Rakete). Dieselben Modelle liefern, von der Seite gesehen, die kleinen Bilder
// für Kiste und Anzeige.
import { emi, hex, ramp, type Col, type Pix } from '../gfx/pix';
import { FOCAL, VIEW_FOCAL, Model, renderModel, tone, type Rendered, type Tex, type V3 } from './model';

// ---------------------------------------------------------------- Farben

const GUN = ramp('#090a12', '#121724', '#1c2434', '#2a3549', '#3b4a63', '#51647f');
const DARK = ramp('#06070d', '#0d101a', '#151b29', '#20293b', '#2e3a50');
const STEEL = ramp('#161c2a', '#27334a', '#3f5270', '#5d7596', '#8099b6', '#a9bed2');
const WOOD = ramp('#1f0e0a', '#3a1a10', '#5a2c17', '#7d4320', '#a0602e', '#c0823f');
const BRASS = ramp('#3d2607', '#70480f', '#a8741c', '#d9a531', '#f6d86a');
const RUBBER = ramp('#050508', '#0b0c12', '#13151e', '#1d202c', '#2a2e3d');
const GLOVE = ramp('#120a1a', '#24142f', '#3a2148', '#56306a', '#74468c');
const SLEEVE = ramp('#0c0a16', '#191428', '#281d3d', '#3a2a55');
const CUFF = ramp('#1e0d2a', '#381548', '#58226a', '#7a358c');
const HOLE: Col[] = [hex('#04040a')];
const SHELL = ramp('#3a0a10', '#6e121c', '#a81c28', '#d63a3e', '#f0706a');
const HAZ = ramp('#2e0a06', '#59150a', '#8c280e', '#bd4716', '#e2701f', '#f59a3a');
const BLOOD = ramp('#2a0508', '#55090f', '#8a0f18', '#b81a22');
const OLIVE = ramp('#0d120b', '#1a2414', '#2a381e', '#3e502a', '#566e38', '#75904c');
const CER = ramp('#1e2434', '#353e52', '#565f78', '#7c89a0', '#a3b0c2', '#c6d0dc');
const YEL = ramp('#5a3d05', '#a3760c', '#e0b01c', '#ffe04a');
const RED = ramp('#3a0a10', '#7a121a', '#c01c24', '#f0453a', '#ff8a70');
/** Plasma: leuchtet selbst */
const PLASMA = [emi('#0f6f62'), emi('#1fae92'), emi('#3dffd0'), emi('#a8ffe9'), emi('#eafffa')];
const PLASMA_OFF = ramp('#06201f', '#0b3531', '#124a44', '#1a6259');

// ---------------------------------------------------------------- Bauteile, die alle teilen

const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Unterarm mit Stulpe vom Handgelenk bis zum Ellbogen, der außerhalb des Bildes liegt. */
function forearm(m: Model, wrist: V3, elbow: V3, s: number): void {
  m.limb(mix(wrist, elbow, 0.02), mix(wrist, elbow, 0.09), 0.027 * s, 0.029 * s, CUFF);
  m.limb(mix(wrist, elbow, 0.09), elbow, 0.026 * s, 0.036 * s, SLEEVE);
}

/** Hände sind immer gleich groß, egal in welchem Maßstab die Waffe gebaut ist. */
const handSize = (m: Model): number => 1.2 / m.scale;

/**
 * Linke Hand im Handschuh, die etwas Rundes von unten hält (Mitte `c`, Radius `r`): der
 * Handballen darunter, der Daumen legt sich links herum nach oben, und der Unterarm läuft bei
 * `elbow` (Kameraraum) aus dem Bild.
 */
function hold(m: Model, c: V3, r: number, elbow: V3): void {
  const s = handSize(m);
  m.ball(c[0] - r * 0.55, c[1] - r * 0.85, c[2], 0.03 * s, 0.022 * s, 0.04 * s, GLOVE);
  // Daumen: zwei Glieder
  const t0: V3 = [c[0] - r - 0.006 * s, c[1] - r * 0.7, c[2] - 0.012 * s];
  const t1: V3 = [c[0] - r - 0.004 * s, c[1] + r * 0.1, c[2] + 0.008 * s];
  const t2: V3 = [c[0] - r * 0.62, c[1] + r * 0.86, c[2] + 0.02 * s];
  m.limb(t0, t1, 0.013 * s, 0.0115 * s, GLOVE.slice(1));
  m.limb(t1, t2, 0.0115 * s, 0.0095 * s, GLOVE.slice(1));
  forearm(m, [c[0] - r * 0.6, c[1] - r * 1.0, c[2] - 0.012 * s], m.fromCam(elbow), s);
}

/** Rillen quer zum Lauf: alle `step` Meter eine dunkle Rille. */
const grooves =
  (rmp: Col[], step: number, duty = 0.35, d = -2): Tex =>
  (p, lvl) => {
    const f = p[2] / step;
    return f - Math.floor(f) < duty ? tone(rmp, lvl, d) : undefined;
  };

const frac = (v: number): number => v - Math.floor(v);

/** Ein Modell baut sich in ein Gestell: `a` = Stand der Bewegung, `hands` = mit Händen (Sichtfeld) oder ohne (Bildchen). */
type Build = (m: Model, a: number, hands: boolean) => void;
/** Haltung: Ursprung x/y/z, Lauf nach links/oben gedreht, um den Lauf gekippt, Maßstab */
type Pose = [number, number, number, number, number, number, number];

// ---------------------------------------------------------------- Flinte

/** Abgesägte Vorderschaftflinte. a = Vorderschaft 0 (vorn) .. 1 (ganz zurückgezogen) */
const shotgun: Build = (m, pump, hands) => {
  const RL = 0.15; // Länge des Gehäuses
  // Gehäuse: Kasten mit gerundetem Rücken
  m.box(-0.021, 0.021, 0, 0.052, 0, RL, GUN, {
    tex: (p, lvl, n) => {
      // linke Flanke: Ladeklappe, Stifte
      if (n[0] > -0.5) return undefined;
      const z = p[2] + RL / 2,
        y = p[1] + 0.026;
      if (z > 0.1 && z < 0.142 && y > 0.006 && y < 0.024) return z < 0.103 || y > 0.021 ? tone(GUN, lvl, 2) : tone(GUN, lvl, -2);
      for (const [pz, py] of [[0.012, 0.042], [0.138, 0.042], [0.088, 0.012]]) if (Math.hypot(z - pz, y - py) < 0.0038) return tone(STEEL, lvl, 1);
      return undefined;
    },
  });
  m.cyl(0, 0.05, 0, RL, 0.021, 0.016, GUN);
  m.box(-0.021, 0.021, 0.004, 0.05, -0.008, 0, DARK);
  // Schiene mit Querrillen auf dem Rücken, hinten die Kimme
  m.box(-0.0085, 0.0085, 0.062, 0.0705, 0.022, RL - 0.006, STEEL.slice(0, 5), {
    tex: (p, lvl, n) => (n[1] > 0.5 && frac((p[2] + 0.1) / 0.0125) < 0.4 ? tone(GUN, lvl, -1) : undefined),
  });
  m.box(-0.0105, -0.004, 0.064, 0.081, 0.003, 0.018, GUN.slice(1));
  m.box(0.004, 0.0105, 0.064, 0.081, 0.003, 0.018, GUN.slice(1));
  m.box(-0.0105, 0.0105, 0.06, 0.068, 0.001, 0.02, GUN.slice(1));
  // Patronenhalter auf der linken Seite: Schrotpatronen, Messingboden nach oben
  m.box(-0.0275, -0.021, 0.002, 0.026, 0.012, 0.096, DARK);
  for (let k = 0; k < 3; k++) {
    const z = 0.027 + k * 0.027;
    m.sub([-0.033, 0.016, z], 0, Math.PI / 2, 0, () => {
      m.cyl(0, 0, -0.03, 0.012, 0.0098, 0.0098, SHELL);
      m.cyl(0, 0, 0.012, 0.021, 0.0106, 0.0106, BRASS);
      m.cyl(0, 0, 0.021, 0.0225, 0.004, 0.004, STEEL);
    });
  }
  // Lauf mit Mündungsring und Leuchtkorn
  const L = 0.37;
  m.cyl(0, 0.05, RL, L, 0.0125, 0.0125, STEEL.slice(0, 5));
  m.cyl(0, 0.05, L - 0.012, L, 0.0152, 0.0152, STEEL);
  m.cyl(0, 0.05, L - 0.001, L + 0.001, 0.0095, 0.0095, HOLE);
  m.box(-0.0035, 0.0035, 0.0625, 0.07, L - 0.026, L - 0.015, GUN.slice(2));
  m.box(-0.0035, 0.0035, 0.07, 0.077, L - 0.026, L - 0.015, [emi('#ff5a3d')]);
  // Hitzeschild über dem hinteren Lauf: gelocht
  m.cyl(0, 0.05, RL + 0.004, 0.275, 0.0178, 0.0178, GUN, {
    tex: (p) => {
      if (p[1] < 0.003) return undefined;
      const dz = frac((p[2] + 0.06) / 0.02) - 0.5,
        da = frac((Math.atan2(p[0], p[1]) + 1.24) / 0.62) - 0.5;
      return dz * dz * 1.6 + da * da < 0.085 ? HOLE[0] : undefined;
    },
  });
  m.cyl(0, 0.05, RL, RL + 0.006, 0.0198, 0.0198, STEEL.slice(0, 5));
  m.cyl(0, 0.05, 0.272, 0.278, 0.0198, 0.0198, STEEL.slice(0, 5));
  // Magazinrohr unter dem Lauf, vorn mit Kappe und Laufschelle
  m.cyl(0, 0.021, RL, L - 0.04, 0.0115, 0.0115, GUN.slice(0, 5));
  m.cyl(0, 0.021, L - 0.04, L - 0.024, 0.0135, 0.0135, STEEL);
  m.box(-0.0155, 0.0155, 0.012, 0.064, L - 0.068, L - 0.055, GUN.slice(1));
  // Vorderschaft: Holz mit Griffrillen – er fährt beim Durchladen zurück
  const pz = 0.2 - pump * 0.04;
  m.cyl(0, 0.021, pz, pz + 0.1, 0.0255, 0.0235, WOOD, {
    tex: (p, lvl) => {
      if (Math.abs(p[2]) < 0.04 && frac((p[2] + 0.05) / 0.016) < 0.32) return tone(WOOD, lvl, -2);
      // Maserung
      return Math.sin(p[2] * 210 + Math.atan2(p[0], p[1]) * 4) * Math.sin(p[2] * 67 + 1) > 0.5 ? tone(WOOD, lvl, -1) : undefined;
    },
  });
  m.cyl(0, 0.021, pz - 0.006, pz, 0.021, 0.02, GUN);
  m.cyl(0, 0.021, pz + 0.1, pz + 0.106, 0.021, 0.02, GUN);
  // Schubstange vom Vorderschaft ins Gehäuse
  m.box(-0.0245, -0.02, 0.016, 0.026, RL, pz + 0.02, STEEL.slice(0, 4));
  // Schaftansatz: läuft nach hinten unten aus dem Bild
  m.sub([0, 0.012, -0.004], 0, -0.3, 0, () => {
    m.cyl(0, 0.012, hands ? -0.3 : -0.1, 0.004, 0.019, 0.027, WOOD);
    if (!hands) m.box(-0.014, 0.014, -0.075, -0.01, -0.03, 0.0, WOOD);
  });
  if (hands) hold(m, [0, 0.021, pz + 0.05], 0.0255, [-0.2, -0.46, 0.2]);
};

// ---------------------------------------------------------------- Kettensäge

/** Kettensäge, schräg gehalten: das Schwert zeigt nach vorn. a = Stand der Kette (0..1 = ein Zahn weiter) */
const chainsaw: Build = (m, ph, hands) => {
  const Z0 = 0.1,
    Z1 = 0.46,
    HB = 0.036,
    R = HB + 0.006;
  // Schwert: Stahl mit Langloch, Zierstreifen und Blut zur Spitze hin
  const blade: Tex = (p, lvl, n) => {
    if (Math.abs(n[0]) < 0.5) return undefined;
    const z = p[2] + (Z1 - Z0) / 2,
      y = p[1];
    if (z > 0.025 && z < 0.1 && Math.abs(y) < 0.0035) return HOLE[0];
    // Blut: an den Kanten entlang, wo die Kette es mitreißt, und dick an der Spitze
    const w1 = 0.5 + 0.5 * Math.sin(z * 37 + (y > 0 ? 1.3 : 4.1)) * Math.sin(z * 83 + 2);
    const w2 = 0.5 + 0.5 * Math.sin(y * 260 + 1);
    if (HB - Math.abs(y) < 0.002 + 0.014 * w1 * Math.min(1, z / 0.12) || Z1 - Z0 - z < 0.015 + 0.06 * w2 * w2) return tone(BLOOD, Math.min(3, lvl), 0);
    if (Math.abs(Math.abs(y) - 0.022) < 0.002) return tone(STEEL, lvl, -2);
    return undefined;
  };
  m.box(-0.0055, 0.0055, -HB, HB, Z0, Z1, STEEL.slice(0, 5), { tex: blade });
  m.sub([0, 0, Z1], Math.PI / 2, 0, 0, () => {
    m.cyl(0, 0, -0.0055, 0.0055, HB, HB, STEEL.slice(0, 5), {
      tex: (p, lvl, n) => (Math.abs(n[2]) > 0.5 && Math.hypot(p[0], p[1]) > HB * (0.3 + 0.2 * Math.sin(Math.atan2(p[1], p[0]) * 3 + 1)) ? tone(BLOOD, Math.min(3, lvl), 0) : undefined),
    });
    m.cyl(0, 0, -0.004, 0.004, R, R, DARK);
  });
  // Kette: zwei Läufe und die Zähne, die mit `ph` weiterwandern
  const links: Tex = (p, lvl) => (frac(p[2] / 0.0185 - ph * 2) < 0.5 ? tone(DARK, lvl, 2) : undefined);
  m.box(-0.004, 0.004, HB - 0.001, R, Z0, Z1, DARK, { tex: links });
  m.box(-0.004, 0.004, -R, -HB + 0.001, Z0, Z1, DARK, { tex: links });
  const P = 0.037,
    Lt = Z1 - Z0,
    La = Math.PI * R,
    total = 2 * Lt + La;
  const TOOTH = STEEL.slice(1, 5);
  for (let k = 0; (k + ph) * P < total; k++) {
    const u = (k + ph) * P;
    if (u < Lt) m.box(-0.0075, 0.0075, R - 0.001, R + 0.0085, Z0 + u - 0.008, Z0 + u + 0.008, TOOTH);
    else if (u < Lt + La) m.sub([0, 0, Z1], 0, -(u - Lt) / R, 0, () => m.box(-0.0075, 0.0075, R - 0.001, R + 0.0085, -0.008, 0.008, TOOTH));
    else {
      const z = Z1 - (u - Lt - La);
      m.box(-0.0075, 0.0075, -R - 0.0085, -R + 0.001, z - 0.008, z + 0.008, TOOTH);
    }
  }
  // Motorgehäuse: links der Anwerfer mit Lüftungsgitter, darunter glühende Auspuffschlitze
  m.box(-0.055, 0.05, -0.065, 0.05, -0.13, 0.1, HAZ, {
    tex: (p, lvl, n) => {
      if (n[0] < -0.5) {
        const z = p[2] + 0.03,
          y = p[1] - 0.004;
        const d = Math.hypot(z, y);
        if (d < 0.009) return tone(STEEL, lvl, 1);
        if (d < 0.04) return d > 0.035 ? tone(HAZ, lvl, -2) : frac((Math.atan2(y, z) / Math.PI) * 5) < 0.5 && d > 0.014 ? HOLE[0] : tone(DARK, lvl, 1);
        // Warnstreifen vorn
        if (p[2] > 0.062) return frac((p[2] + p[1]) * 36) < 0.5 ? tone(DARK, lvl, 0) : tone(YEL, Math.min(3, lvl), 0);
        if (p[2] < -0.085 && p[1] < 0.03 && p[1] > -0.03 && frac(p[1] / 0.014) < 0.45) return emi('#ff7a2a');
        return undefined;
      }
      if (n[1] > 0.5) return p[2] < 0.02 && Math.abs(p[0]) < 0.036 && frac(p[2] / 0.013) < 0.4 ? tone(HAZ, lvl, -3) : undefined;
      return undefined;
    },
  });
  // Zylinderkopf mit Kühlrippen, Tankdeckel
  m.box(-0.03, 0.03, 0.05, 0.074, -0.1, -0.01, GUN, { tex: grooves(GUN, 0.012, 0.4, 2) });
  m.sub([0.0, 0.05, 0.045], 0, Math.PI / 2, 0, () => m.cyl(0, 0, 0, 0.013, 0.015, 0.015, DARK));
  // Kupplungsdeckel am Schwertansatz
  m.box(-0.03, 0.034, -0.045, 0.04, 0.1, 0.135, DARK);
  m.box(-0.012, 0.012, -0.038, 0.038, 0.135, 0.15, GUN);
  // vorderer Griffbügel um das Gehäuse, davor der Handschutz
  const ha: V3 = [-0.078, -0.07, 0.02],
    hb: V3 = [-0.084, 0.085, 0.035],
    hc: V3 = [0.06, 0.098, 0.035],
    hd: V3 = [0.072, -0.04, 0.02];
  m.rod(ha, hb, 0.0095, RUBBER);
  m.rod(hb, hc, 0.0095, RUBBER);
  m.rod(hc, hd, 0.0095, RUBBER);
  m.ball(hb[0], hb[1], hb[2], 0.011, 0.011, 0.011, RUBBER);
  m.ball(hc[0], hc[1], hc[2], 0.011, 0.011, 0.011, RUBBER);
  m.box(-0.05, 0.04, 0.05, 0.128, 0.078, 0.085, DARK);
  // hinterer Griff
  m.box(-0.017, 0.017, -0.035, 0.012, hands ? -0.4 : -0.24, -0.13, DARK);
  if (!hands) {
    m.box(-0.017, 0.017, -0.065, -0.035, -0.24, -0.215, DARK);
    m.box(-0.017, 0.017, -0.065, -0.05, -0.24, -0.13, DARK);
    return;
  }
  // linke Faust oben am Bügel: Handrücken nach oben, Finger greifen nach vorn herum
  const sz = handSize(m);
  const fx = -0.012,
    fy = hb[1] + 0.004,
    fz = hb[2];
  m.ball(fx, fy + 0.012 * sz, fz - 0.012 * sz, 0.036 * sz, 0.017 * sz, 0.03 * sz, GLOVE);
  for (let k = 0; k < 4; k++) {
    const x = fx + (k - 1.5) * 0.018 * sz;
    m.limb([x, fy + 0.012 * sz, fz + 0.012 * sz], [x, fy - 0.006 * sz, fz + 0.02 * sz], 0.0098 * sz, 0.009 * sz, GLOVE.slice(1));
  }
  m.limb([fx - 0.04 * sz, fy + 0.004 * sz, fz - 0.014 * sz], [fx - 0.03 * sz, fy - 0.012 * sz, fz + 0.006 * sz], 0.011 * sz, 0.0095 * sz, GLOVE.slice(1));
  forearm(m, [fx - 0.01 * sz, fy + 0.012 * sz, fz - 0.035 * sz], m.fromCam([0.1, -0.5, 0.16]), sz);
};

// ---------------------------------------------------------------- Granatwerfer

/** Trommel-Granatwerfer. a = Stand der Trommel (0..1 = eine Kammer weiter) */
const launcher: Build = (m, ph, hands) => {
  // Rahmen hinten, Brücke über die Trommel
  m.box(-0.024, 0.024, -0.012, 0.062, -0.07, 0.02, GUN, {
    tex: (p, lvl, n) => (n[0] < -0.5 && Math.hypot(p[2] - 0.02, p[1] - 0.012) < 0.0075 ? tone(STEEL, lvl, 1) : undefined),
  });
  m.cyl(0, 0.058, -0.07, 0.02, 0.024, 0.02, GUN);
  m.box(-0.011, 0.011, 0.082, 0.096, -0.05, 0.19, GUN.slice(1), {
    tex: (p, lvl, n) => (n[1] > 0.5 && frac(p[2] / 0.0125) < 0.4 ? tone(DARK, lvl, 0) : undefined),
  });
  // Leuchtpunktvisier: Rahmen mit Glas und rotem Punkt
  m.box(-0.013, 0.013, 0.096, 0.102, 0.03, 0.07, DARK);
  m.box(-0.013, -0.0095, 0.102, 0.13, 0.044, 0.054, DARK);
  m.box(0.0095, 0.013, 0.102, 0.13, 0.044, 0.054, DARK);
  m.box(-0.013, 0.013, 0.127, 0.132, 0.044, 0.054, DARK);
  m.box(-0.0095, 0.0095, 0.102, 0.127, 0.048, 0.05, [hex('#16323a')], {
    tex: (p) => (Math.hypot(p[0], p[1]) < 0.0034 ? emi('#ff3a30') : undefined),
  });
  // Trommel: sechs Kammern, außen Kehlen, hinten je eine grüne Kammerlampe
  const step = Math.PI / 3;
  m.cyl(0, 0.03, 0.024, 0.14, 0.052, 0.052, OLIVE, {
    tex: (p, lvl) => {
      const f = frac((Math.atan2(p[0], p[1]) + ph * step) / step + 0.5);
      if (p[2] < -0.044) return Math.abs(f - 0.5) < 0.11 && p[2] > -0.054 ? emi('#8dff5a') : tone(OLIVE, lvl, -1);
      if (p[2] > 0.048) return tone(OLIVE, lvl, -1);
      const d = Math.abs(f - 0.5);
      if (d > 0.36) return tone(OLIVE, lvl, d > 0.42 ? -3 : -2);
      // gelbe Marke auf jeder Kammer
      return Math.abs(p[2] - 0.02) < 0.006 && d < 0.2 ? tone(YEL, Math.min(3, lvl), 0) : undefined;
    },
  });
  m.cyl(0, 0.03, 0.018, 0.024, 0.03, 0.03, STEEL.slice(0, 4));
  m.box(-0.024, 0.024, -0.03, 0.088, 0.14, 0.158, GUN);
  // Lauf: kurz und dick, mit Warnring und breiter Mündung
  const L = 0.36;
  m.cyl(0, 0.056, 0.158, L, 0.029, 0.029, OLIVE.slice(0, 5), {
    tex: (p, lvl) => (Math.abs(p[2] + 0.03) < 0.009 ? tone(YEL, Math.min(3, lvl), 0) : Math.abs(p[2] + 0.03) < 0.012 ? tone(DARK, lvl, 0) : undefined),
  });
  m.cyl(0, 0.056, L - 0.03, L, 0.034, 0.034, GUN, { tex: grooves(GUN, 0.01, 0.4, 2) });
  m.cyl(0, 0.056, L - 0.001, L + 0.001, 0.024, 0.024, HOLE);
  m.box(-0.004, 0.004, 0.088, 0.098, L - 0.026, L - 0.014, [emi('#ffd23a')]);
  // Vordergriff und Schaftansatz
  m.box(-0.012, 0.012, -0.07, 0.03, 0.2, 0.236, RUBBER, { tex: (p, lvl) => (frac(p[1] / 0.012) < 0.35 ? tone(RUBBER, lvl, 2) : undefined) });
  m.sub([0, 0.02, -0.07], 0, -0.25, 0, () => m.cyl(0, 0.01, hands ? -0.3 : -0.12, 0, 0.017, 0.024, GUN));
  if (!hands) {
    m.box(-0.012, 0.012, -0.075, -0.012, -0.04, -0.012, RUBBER);
    return;
  }
  hold(m, [0, 0.05, 0.25], 0.031, [-0.2, -0.46, 0.2]);
};

// ---------------------------------------------------------------- Plasmawerfer

/** Plasmawerfer. a = welche der drei Spulen gerade glüht (0, 1, 2) */
const plasma: Build = (m, ph, hands) => {
  const lit = Math.round(ph) % 3;
  // Rumpf aus heller Keramik mit Fugen, links Lüftungsschlitze und eine Ladeleiste
  m.box(-0.032, 0.032, -0.008, 0.058, -0.03, 0.2, CER, {
    tex: (p, lvl, n) => {
      if (n[0] < -0.5) {
        if (p[2] > -0.07 && p[2] < 0.0 && p[1] > -0.012 && p[1] < 0.016) return frac(p[2] / 0.012) < 0.45 ? HOLE[0] : tone(CER, lvl, -2);
        if (p[2] > 0.025 && p[2] < 0.095 && Math.abs(p[1] - 0.004) < 0.005) return frac(p[2] / 0.0175) < 0.72 ? PLASMA[2] : tone(DARK, lvl, 0);
        return Math.abs(p[1] + 0.02) < 0.0018 ? tone(CER, lvl, -2) : undefined;
      }
      if (n[1] > 0.5) return Math.abs(Math.abs(p[0]) - 0.022) < 0.0018 || Math.abs(p[2] - 0.075) < 0.002 ? tone(CER, lvl, -2) : undefined;
      return undefined;
    },
  });
  m.box(-0.026, 0.026, -0.04, -0.008, -0.01, 0.27, GUN);
  m.box(-0.032, 0.032, 0.0, 0.05, -0.045, -0.03, DARK);
  // Plasmatank obenauf: leuchtet, das Plasma wandert sichtbar nach vorn
  m.cyl(0, 0.076, -0.005, 0.15, 0.019, 0.019, PLASMA, {
    tex: (p, lvl) => (Math.sin(p[2] * 95 - ph * 2.1 + Math.atan2(p[0], p[1]) * 2) > 0.45 ? tone(PLASMA, lvl, 1) : undefined),
  });
  for (const z of [-0.012, 0.066, 0.146]) m.cyl(0, 0.076, z, z + 0.014, 0.023, 0.023, z === 0.066 ? GUN : CER);
  m.box(-0.006, 0.006, 0.058, 0.064, -0.01, 0.16, GUN);
  m.cyl(0, 0.076, -0.0135, -0.012, 0.014, 0.014, PLASMA_OFF, {
    tex: (p) => (Math.hypot(p[0], p[1]) < 0.0105 ? (Math.hypot(p[0], p[1]) < 0.004 ? PLASMA[4] : PLASMA[2]) : undefined),
  });
  // Speiseleitungen vom Tank zum Lauf
  m.rod([0.0, 0.076, 0.158], [0.0, 0.046, 0.215], 0.0075, RUBBER);
  m.rod([-0.03, 0.045, 0.11], [-0.024, 0.03, 0.21], 0.0065, RUBBER);
  // Lauf: drei Schienen um den glühenden Kern, darum drei Spulen – eine brennt
  const B0 = 0.2,
    B1 = 0.385;
  m.cyl(0, 0.024, B0, B1 - 0.01, 0.0075, 0.0075, PLASMA);
  for (const a of [0, 2.094, -2.094]) {
    m.sub([0, 0.024, B0], 0, 0, a, () => {
      m.box(-0.0065, 0.0065, 0.019, 0.034, 0, B1 - B0, CER, {
        tex: (p, lvl, n) => (n[1] > 0.5 && Math.abs(p[0]) < 0.002 ? tone(CER, lvl, -3) : undefined),
      });
      m.box(-0.0065, 0.0065, 0.012, 0.034, B1 - B0 - 0.02, B1 - B0, GUN);
    });
  }
  for (let k = 0; k < 3; k++) {
    const z = B0 + 0.03 + k * 0.047;
    const on = k === lit;
    m.cyl(0, 0.024, z, z + 0.014, 0.019, 0.019, on ? PLASMA.slice(1) : PLASMA_OFF, undefined);
  }
  m.ball(0, 0.024, B1 - 0.012, 0.011, 0.011, 0.016, PLASMA.slice(2));
  m.cyl(0, 0.024, B0 - 0.012, B0 + 0.012, 0.03, 0.03, GUN, { tex: grooves(GUN, 0.008, 0.4, 2) });
  // Schaftansatz
  m.sub([0, 0.02, -0.045], 0, -0.25, 0, () => m.cyl(0, 0.008, hands ? -0.3 : -0.11, 0, 0.018, 0.026, GUN));
  if (!hands) {
    m.box(-0.012, 0.012, -0.1, -0.04, 0.0, 0.03, RUBBER);
    return;
  }
  hold(m, [0, -0.012, 0.16], 0.03, [-0.2, -0.46, 0.2]);
};

// ---------------------------------------------------------------- Raketenwerfer

/** Raketenwerfer. a = 1: die Rakete steckt, 0: das Rohr ist leer */
const rocket: Build = (m, load, hands) => {
  const TR = 0.036;
  const Z1 = 0.26;
  const Zb = hands ? -0.5 : -0.3;
  // Rohr mit Warnstreifen, in der Mitte der hölzerne Hitzeschutz
  m.cyl(0, 0.03, Zb, Z1, TR, TR, OLIVE, {
    tex: (p, lvl) => {
      const z = p[2] + (Zb + Z1) / 2;
      if (z > 0.2 && z < 0.245) return frac((z + Math.atan2(p[0], p[1]) * 0.03) * 60) < 0.5 ? tone(YEL, Math.min(3, lvl), 0) : tone(DARK, lvl, 0);
      return Math.abs(z - 0.19) < 0.003 || Math.abs(z + 0.105) < 0.003 ? tone(OLIVE, lvl, -2) : undefined;
    },
  });
  m.cyl(0, 0.03, -0.09, 0.07, TR + 0.006, TR + 0.006, WOOD, {
    tex: (p, lvl) => (frac(p[2] / 0.02) < 0.2 ? tone(WOOD, lvl, -2) : Math.sin(p[2] * 150 + Math.atan2(p[0], p[1]) * 5) > 0.72 ? tone(WOOD, lvl, -1) : undefined),
  });
  m.cyl(0, 0.03, -0.098, -0.09, TR + 0.009, TR + 0.009, STEEL.slice(0, 4));
  m.cyl(0, 0.03, 0.07, 0.078, TR + 0.009, TR + 0.009, STEEL.slice(0, 4));
  // Mündungsring
  m.cyl(0, 0.03, Z1 - 0.016, Z1, TR + 0.006, TR + 0.006, GUN);
  m.cyl(0, 0.03, Z1 - 0.001, Z1 + 0.001, TR - 0.005, TR - 0.005, HOLE);
  // Visier: Klappkorn vorn, Zielfernrohr links oben
  m.box(-0.004, 0.004, 0.03 + TR, 0.03 + TR + 0.03, Z1 - 0.05, Z1 - 0.04, GUN.slice(1));
  m.box(-0.004, 0.004, 0.03 + TR + 0.022, 0.03 + TR + 0.03, Z1 - 0.05, Z1 - 0.04, [emi('#ff5a3d')]);
  m.cyl(-0.036, 0.074, 0.012, 0.12, 0.0105, 0.0105, GUN);
  m.cyl(-0.036, 0.074, 0.12, 0.134, 0.014, 0.014, DARK);
  m.cyl(-0.036, 0.074, 0.0, 0.014, 0.0135, 0.0135, DARK);
  m.cyl(-0.036, 0.074, -0.001, 0.0005, 0.0095, 0.0095, [emi('#35b6c8')]);
  m.box(-0.038, -0.026, 0.04, 0.066, 0.04, 0.08, DARK);
  // Griffstück unter dem Rohr
  m.box(-0.012, 0.012, -0.075, 0.0, 0.1, 0.132, RUBBER, { tex: (p, lvl) => (frac(p[1] / 0.012) < 0.35 ? tone(RUBBER, lvl, 2) : undefined) });
  // Rakete: der dicke Gefechtskopf ragt aus dem Rohr
  if (load > 0) {
    const z = Z1 + 0.012;
    m.cyl(0, 0.03, Z1 - 0.02, z + 0.02, 0.026, 0.026, STEEL.slice(0, 5));
    m.ball(0, 0.03, z + 0.075, 0.05, 0.05, 0.075, OLIVE.slice(1), {
      tex: (p, lvl) => (Math.abs(p[2] + 0.004) < 0.007 ? tone(YEL, Math.min(3, lvl), 0) : p[2] > 0.045 ? tone(RED, Math.min(4, lvl + 1), 0) : undefined),
    });
    m.cyl(0, 0.03, z + 0.14, z + 0.165, 0.009, 0.009, STEEL);
    m.ball(0, 0.03, z + 0.168, 0.007, 0.007, 0.007, [emi('#ff4a3a')]);
  }
  if (!hands) {
    m.cyl(0, 0.03, -0.36, -0.3, TR + 0.012, TR + 0.012, GUN);
    return;
  }
  hold(m, [0, 0.03, 0.17], TR, [-0.2, -0.46, 0.2]);
};

// ---------------------------------------------------------------- Bilder

export interface WeaponArt {
  /** Bilder im Sichtfeld (Sprites `w_<waffe><i>`), jedes mit seiner linken oberen Ecke relativ zur Bildmitte */
  frames: Rendered[];
  /** Mündung im Kameraraum (für Leuchtspur, Geschosse) und auf dem Bild relativ zur Mitte */
  muzzle: V3;
  mx: number;
  my: number;
}

const make = (b: Build, p: Pose, a: number, hands = true): Model => {
  const m = new Model([p[0], p[1], p[2]], p[3], p[4], p[5], p[6]);
  b(m, a, hands);
  return m;
};

/**
 * Rendert die Bilder einer Waffe. `aim` sagt, wo die Mündung auf dem Bild sitzt (Bildpunkte
 * rechts/unter der Mitte) und wie tief im Raum, dazu Drehung nach links/oben, Kippen und Maßstab –
 * der Rest der Waffe fällt von dort nach hinten ins Bild.
 */
function art(b: Build, aim: Pose, anim: number[], muzzle: V3, layers = 0): WeaponArt {
  const off = new Model([0, 0, 0], aim[3], aim[4], aim[5], aim[6]).point(muzzle);
  const D0 = aim[2];
  const pose: Pose = [(aim[0] / VIEW_FOCAL) * D0 - off[0], (-aim[1] / VIEW_FOCAL) * D0 - off[1], D0 - off[2], aim[3], aim[4], aim[5], aim[6]];
  const models = anim.map((a) => make(b, pose, a));
  // die Waffen sind mit engerem Winkel aufgenommen als die Welt: die Mündung liegt dort, wo man sie sieht
  const D = 0.5;
  return { frames: models.map((m) => renderModel(m, -110, -30, 420, 190, layers)), muzzle: [(aim[0] / FOCAL) * D, (-aim[1] / FOCAL) * D, D], mx: aim[0], my: aim[1] };
}

const BUILDS: Record<string, Build> = { shotgun, chainsaw, launcher, plasma, rocket };

/** Alle Sonderwaffen, einmal beim Start gerendert. */
export const ARSENAL: Record<string, WeaponArt> = {
  shotgun: art(shotgun, [18, 30, 0.95, 0.2, 0.14, -0.2, 1.85], [0, 0.5, 1], [0, 0.05, 0.39]),
  chainsaw: art(chainsaw, [-36, 40, 0.95, 0.5, 0.2, -0.5, 1.2], [0, 1 / 3, 2 / 3], [0, 0, 0.5]),
  launcher: art(launcher, [20, 34, 0.9, 0.2, 0.13, -0.15, 1.45], [0, 1 / 3, 2 / 3], [0, 0.056, 0.37]),
  plasma: art(plasma, [20, 34, 0.9, 0.2, 0.12, -0.15, 1.3], [0, 1, 2], [0, 0.024, 0.39]),
  rocket: art(rocket, [22, 36, 0.95, 0.2, 0.1, -0.1, 1.4], [1, 0], [0, 0.03, 0.45]),
};

/** Kleine Seitenansichten für Kiste und Anzeige, alle im selben Maßstab – der Lauf zeigt nach links. */
function icon(b: Build, a: number): Pix {
  // von weit weg und von der Seite: fast ohne Perspektive
  const m = make(b, [0.1, 0, 8, Math.PI / 2, 0, 0, 1], a, false);
  return renderModel(m, -40, -20, 80, 40, 0, 560).pix;
}

/** Die Sprites für den Atlas: `w_<waffe><bild>` (Sichtfeld) und `wi_<waffe>` (Bildchen). */
export function arsenalSprites(): Record<string, Pix> {
  const s: Record<string, Pix> = {};
  for (const id of Object.keys(ARSENAL)) {
    ARSENAL[id].frames.forEach((f, i) => (s[`w_${id}${i}`] = f.pix));
    s[`wi_${id}`] = icon(BUILDS[id], id === 'rocket' ? 1 : 0);
  }
  return s;
}
