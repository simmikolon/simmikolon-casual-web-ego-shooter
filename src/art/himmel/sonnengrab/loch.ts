// Das Schwarze Loch, gerechnet statt gezeichnet: von jedem Himmelspunkt läuft ein Lichtstrahl zurück, krumm wie um eine Masse ohne Drehung
// (Schwarzschild), und es wird notiert, wo er die Ebene der Scheibe trifft. So steht die Rückseite der Scheibe als Bogen über dem Schatten und ihre
// Unterseite als schmaler Ring darunter. Farbe und Bewegung bekommt sie erst im Shader.
import { lagen, rausch, stufe } from '../feld';
import { AUSSEN, FLACH, FRATZE, GLUT_H, GLUT_W, INNEN, RS, SCHIEF } from './masse';

export interface Strahl {
  /** erster und zweiter Treffer auf der Scheibe: Abstand 0..1 (innen bis außen), Winkel in Runden; null = keiner */
  a: [r: number, w: number] | null;
  b: [r: number, w: number] | null;
  /** verschluckt */
  fort: boolean;
  /** Lichtring: hier läuft das Licht fast im Kreis (0..1) */
  ring: number;
}

const SI = Math.sin(FLACH),
  CO = Math.cos(FLACH),
  SS = Math.sin(SCHIEF),
  CS = Math.cos(SCHIEF);
const FERN = 26;

/** Der Strahl, der im Abstand (x, y) von der Mitte des Lochs ankommt, in Himmelspunkten, y nach oben */
export function strahl(x: number, y: number): Strahl {
  // die Scheibe hängt schief; gerechnet wird in ihrem Rahmen, Längen in Schwarzschildradien
  const u = (x * CS + y * SS) / RS,
    v = (y * CS - x * SS) / RS;
  let px = u,
    py = FERN * SI + v * CO,
    pz = -FERN * CO + v * SI,
    vx = 0,
    vy = -SI,
    vz = CO;
  const hx = py * vz - pz * vy,
    hy = pz * vx - px * vz,
    hz = px * vy - py * vx;
  const h2 = 1.5 * (hx * hx + hy * hy + hz * hz);
  const treffer: [number, number][] = [];
  let r = Math.hypot(px, py, pz),
    fort = false;
  for (let k = 0; k < 420; k++) {
    const dt = Math.min(1.4, Math.max(0.02, 0.055 * r));
    // (Halbschritt für den Ort, dann die Kraft dort: das hält die Bahn auch dicht am Lichtring)
    const mx = px + vx * dt * 0.5,
      my = py + vy * dt * 0.5,
      mz = pz + vz * dt * 0.5;
    const m2 = mx * mx + my * my + mz * mz;
    const q = (-h2 / (m2 * m2 * Math.sqrt(m2))) * dt;
    vx += mx * q;
    vy += my * q;
    vz += mz * q;
    const nx = mx + vx * dt * 0.5,
      ny = my + vy * dt * 0.5,
      nz = mz + vz * dt * 0.5;
    if (py > 0 !== ny > 0 && treffer.length < 2) {
      const t = py / (py - ny),
        ax = px + (nx - px) * t,
        az = pz + (nz - pz) * t;
      const d = Math.hypot(ax, az);
      if (d > INNEN && d < AUSSEN) treffer.push([(d - INNEN) / (AUSSEN - INNEN), Math.atan2(az, ax) / (2 * Math.PI) + 0.5]);
    }
    px = nx;
    py = ny;
    pz = nz;
    r = Math.hypot(px, py, pz);
    if (r < 1.02) {
      fort = true;
      break;
    }
    if (r > FERN + 2) break;
  }
  const b = Math.hypot(u, v) - 2.598;
  return { a: treffer[0] ?? null, b: treffer[1] ?? null, fort, ring: fort ? 0 : Math.exp(-Math.max(0, b) / 0.1) };
}

/** Die Glut der Scheibe, 0..1: lange Schlieren, die ihr Umlauf auseinandergezogen hat; x rundum, y von innen nach außen */
export function glut(x: number, y: number): number {
  const u = x / GLUT_W,
    v = y / GLUT_H;
  const w = rausch(u * 6, v * 5, 6, 811) - 0.5;
  const band = lagen(u + 0.03 * w, v * 13 + w * 1.4, 3, 4, 821);
  const rinne = 1 - Math.abs(2 * rausch(u * 2 + 7, v * 9 + w * 2, 2, 831) - 1);
  return Math.min(1, Math.max(0, 1.5 * band - 0.3 + 0.3 * rinne * rinne - 0.35 * stufe(0.62, 0.8, rausch(u * 9, v * 15, 9, 841))));
}

/** Das Gesicht des Sonnenfressers: Helligkeit 0..1, Glut in Augen und Rachen 0..1 – oder null, wo nichts ist */
export function fratze(i: number, j: number): [hell: number, glut: number] | null {
  const x = (i + 0.5 - FRATZE / 2) / (FRATZE / 2),
    y = (j + 0.5 - FRATZE / 2) / (FRATZE / 2);
  const a = Math.abs(x);
  if (Math.hypot(x, y) > 0.9) return null;
  const korn = 0.16 * (rausch(i * 0.35, j * 0.35, 999, 851) - 0.5);
  // Schädel: oben breit, zum Kiefer hin schmal, die Wangen eingefallen
  const breit = y > -0.05 ? 0.7 * Math.sqrt(Math.max(0, 1 - ((y - 0.08) / 0.78) ** 2)) : 0.7 - 0.34 * stufe(-0.05, -0.8, y) - 0.1 * stufe(-0.1, -0.3, y) * (1 - stufe(-0.3, -0.55, y));
  if (a > breit || y < -0.86) return null;
  let hell = 0.2 + 0.45 * (1 - a / breit) * 0.5 + 0.34 * stufe(0.72, 1, a / breit) + korn;
  // Augen: schräge Höhlen, darin Glut
  const ex = a - 0.31,
    ey = y - 0.1 - 0.3 * (a - 0.3);
  const auge = Math.hypot(ex / 0.21, ey / 0.15);
  if (auge < 1) return [0, Math.max(0, 1 - auge * 0.9) ** 0.7];
  if (auge < 1.35 && y > 0.1) hell += 0.3;
  // Nase und Rachen
  if (a < 0.1 * (1 - (y + 0.16) / 0.24) && y > -0.3 && y < -0.02) return [0, 0];
  if (y < -0.4 && y > -0.7 && a < 0.36 - 0.3 * Math.abs(y + 0.55)) {
    const zahn = Math.abs((((a + 0.045) / 0.09) % 1) - 0.5) * 2;
    const tief = Math.min(y + 0.7, -0.4 - y) / 0.15;
    if (tief < 0.62 * zahn + 0.1) return [0.62 + korn, 0];
    return [0, 0.75 * tief];
  }
  // Risse in der Stirn
  if (y > 0.3 && Math.abs(x - 0.12 - 0.1 * Math.sin(y * 11)) < 0.02) hell -= 0.3;
  return [Math.min(1, Math.max(0.03, hell)), 0];
}
