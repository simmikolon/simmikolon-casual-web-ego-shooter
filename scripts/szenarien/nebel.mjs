// Nebelflut: steigt, steht, zieht ab – Farbstimmung und Lichthof im Bild; mit Blutmond (Fürst) und Finsternis
const W = ['mist.phase|mistPhase', 'mist.fog|fog', 'mist.dueIn|mistIn', 'mist.up|mistUp', 'mist.tides|mistTides', 'moon', 'dark'];
export default [
  { name: 'nebel: Flut im Bild', url: '?arena=klamm&bot&nebel=12', watch: W, steps: [['frames', 200, 20], ['shot'], ['frames', 200, 20], ['shot'], ['frames', 700, 50], ['shot']] },
  { name: 'nebel: Flut mit Fürst und Finsternis', url: '?arena=klamm&bot&boss&t=5&nebel=12&mut=dark', watch: W, steps: [['frames', 300, 30], ['shot'], ['frames', 300, 30], ['shot']] },
];
