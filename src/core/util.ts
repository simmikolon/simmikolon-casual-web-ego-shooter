export const TAU = Math.PI * 2;

export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const rand = (a = 1, b?: number): number =>
  b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const randInt = (a: number, b: number): number => a + Math.floor(Math.random() * (b - a + 1));
export const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

/** Kleiner, schneller, seedbarer Zufallsgenerator (für deterministische Pixel-Art). */
export function mulberry32(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Kürzeste vorzeichenbehaftete Winkeldifferenz a-b in [-PI, PI]. */
export function angDiff(a: number, b: number): number {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

/** Framerate-unabhängiges exponentielles Angleichen. */
export const damp = (cur: number, target: number, k: number, dt: number): number =>
  cur + (target - cur) * (1 - Math.exp(-k * dt));

// ---- 4x4-Matrizen (column-major, wie WebGL sie erwartet) ----

export type Mat4 = Float32Array;

export function perspective(out: Mat4, fovy: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan(fovy / 2);
  out.fill(0);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (far + near) / (near - far);
  out[11] = -1;
  out[14] = (2 * far * near) / (near - far);
  return out;
}

/** View-Matrix einer Doom-artigen Kamera: nur Gieren (yaw) plus optionales Rollen. */
export function viewYaw(out: Mat4, ex: number, ey: number, ez: number, yaw: number, roll: number): Mat4 {
  const fx = Math.cos(yaw),
    fz = Math.sin(yaw);
  // rechts = vorwärts x oben
  let rx = -fz,
    ry = 0,
    rz = fx;
  let ux = 0,
    uy = 1,
    uz = 0;
  if (roll !== 0) {
    const c = Math.cos(roll),
      s = Math.sin(roll);
    const nrx = rx * c + ux * s,
      nry = ry * c + uy * s,
      nrz = rz * c + uz * s;
    ux = -rx * s + ux * c;
    uy = -ry * s + uy * c;
    uz = -rz * s + uz * c;
    rx = nrx;
    ry = nry;
    rz = nrz;
  }
  out[0] = rx;
  out[1] = ux;
  out[2] = -fx;
  out[3] = 0;
  out[4] = ry;
  out[5] = uy;
  out[6] = 0;
  out[7] = 0;
  out[8] = rz;
  out[9] = uz;
  out[10] = -fz;
  out[11] = 0;
  out[12] = -(rx * ex + ry * ey + rz * ez);
  out[13] = -(ux * ex + uy * ey + uz * ez);
  out[14] = fx * ex + fz * ez;
  out[15] = 1;
  return out;
}

export function mul(out: Mat4, a: Mat4, b: Mat4): Mat4 {
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] =
        a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
  return out;
}

/** Pixelgenaue 2D-Projektion: (0,0) oben links, (w,h) unten rechts. */
export function ortho2d(out: Mat4, w: number, h: number): Mat4 {
  out.fill(0);
  out[0] = 2 / w;
  out[5] = -2 / h;
  out[10] = -1;
  out[12] = -1;
  out[13] = 1;
  out[15] = 1;
  return out;
}
