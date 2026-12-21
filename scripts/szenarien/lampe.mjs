// Taschenlampe: brennt (Finsternis überall bzw. finstere Zelle), Flackern beim Einschalten, Nachglimmen – mit Bildern
const W = ['torch.glow|torch', 'torch.on|torchOn', 'torch.uses|torchUses', 'torch.yaw|torchYaw'];
const into = (dark) => `(g) => {
  const A = g.arena; let best = null;
  for (let z = 1; z < A.h - 1; z += 0.5) for (let x = 1; x < A.w - 1; x += 0.5) {
    if (A.isSolid(x, z) || A.darkAt(x, z) !== ${dark}) continue;
    const d = Math.hypot(x - g.x, z - g.z);
    if (!best || d < best.d) best = { x, z, d };
  }
  g.x = best.x; g.z = best.z; g.y = A.groundAt(best.x, best.z);
  return [best.x, best.z];
}`;
export default [
  { name: 'lampe: Finsternis (Mutator), Bilder', url: '?arena=klamm&bot&mut=dark', watch: W, steps: [['frames', 4, 2], ['shot'], ['frames', 10, 5], ['shot'], ['frames', 120, 30], ['shot']] },
  { name: 'lampe: in die Finsternis und zurück', url: '?arena=klamm&bot', watch: W, steps: [['eval', into(true)], ['update', 3, 1], ['frames', 3, 1], ['shot'], ['frames', 60, 20], ['shot'], ['eval', into(false)], ['update', 30, 10], ['frames', 30, 10], ['shot'], ['update', 120, 20], ['frames', 10, 5], ['shot']] },
];
