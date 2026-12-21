// Eissiegel: laden bis über voll (birst und wacht gleich wieder auf), Bild beim Reißen, alle Siegel durch; Testeinstieg siegel=auf
const charge = (g) => {
  if (g.seals) { g.seals.kills = g.seals.need * 3; g.seals.charge(); return [g.seals.now, g.seals.need]; }
  g.sealKills = g.sealNeed * 3; g.chargeSeal(); return [g.sealNow, g.sealNeed];
};
const W = ['seals.now|sealNow', 'seals.kills|sealKills', 'seals.need|sealNeed', 'seals.breakIn|sealT', 'seals.name|sealName'];
const round = [['eval', charge], ['frames', 100, 20], ['shot'], ['frames', 240, 40], ['shot']];
export default [
  { name: 'siegel: laden, reißen, bersten, alle durch', url: '?arena=frostwarte&bot', watch: W, steps: [...round, ...round, ...round, ...round, ...round, ['frames', 120, 30], ['shot']] },
  { name: 'siegel: alle auf (Testeinstieg)', url: '?arena=frostwarte&bot&siegel=auf', watch: W, steps: [['frames', 90, 30], ['shot']] },
];
