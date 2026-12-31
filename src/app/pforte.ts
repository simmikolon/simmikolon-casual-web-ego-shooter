// Die Pforte: Ehe irgendetwas vom Spiel zu sehen ist, fragt sie, ob man 18 ist. Ein Ja merkt sich der Browser, dann steht sie
// beim nächsten Mal offen. Wer noch nicht so weit ist, kommt in diesem Reiter nicht weiter, auch nicht durch Neuladen.
//
// Mehr als eine Selbstauskunft ist das nicht: Damit Jugendschutzprogramme das Spiel erkennen, braucht es eine
// Kennzeichnung, die sie lesen (README, „Altersabfrage“).
import { GATE_ITEMS, GATE_NO, GATE_TIME, GATE_YES, gateHit, type GateUi } from '../hud/pforte';
import * as sound from '../klang/pforte';
import { params } from '../params';
import type { App } from './app';
import { store } from './store';

const AGE = 18;
/** So lange (s) nimmt sie noch keine Antwort an: Niemand soll sie im Vorbeigehen geben */
const WAIT = 0.35;
/** Der Vermerk „noch nicht“ gilt, bis der Reiter geschlossen wird */
const TURNED_AWAY = 'neongruft.pforte';

const turnedAway = (): boolean => {
  try {
    return sessionStorage.getItem(TURNED_AWAY) !== null;
  } catch {
    return false;
  }
};

/** Steht sie vor diesem Besuch? staged: ein Lauf zum Testen – beim Entwickeln bleibt sie dann offen, im fertigen Spiel nicht. ?pforte zeigt sie immer */
export function gateFor(staged: boolean): GateUi | null {
  const forced = params.has('pforte');
  if (!forced && ((staged && import.meta.env.DEV) || store.get('alter', 0) >= AGE)) return null;
  return { state: !forced && turnedAway() ? 'shut' : 'ask', t: 0, sel: GATE_YES };
}

/** Ein Bild lang: Eingaben lesen und anwenden. */
export function gateScreen(app: App, dt: number): void {
  const { audio, input, r } = app;
  const gate = app.gate!;
  gate.t += dt;
  if (gate.state === 'shut') return;
  if (gate.state === 'open') {
    if (gate.t < GATE_TIME) return;
    app.gate = null;
    app.open('start');
    return;
  }
  if (input.pressed.has('ArrowUp') || input.pressed.has('KeyW') || input.pressed.has('ArrowDown') || input.pressed.has('KeyS')) {
    gate.sel = GATE_ITEMS - 1 - gate.sel;
    audio.click();
  }
  if (input.ptrMoved && input.ptrX >= 0) {
    const h = gateHit(r.W, r.H, input.ptrX, input.ptrY);
    if (h >= 0) gate.sel = h;
  }
  let act = -1;
  if (input.clicked && input.clickFree) {
    act = gateHit(r.W, r.H, input.clickX, input.clickY);
    if (act >= 0) gate.sel = act;
  } else if (input.pressed.has('Enter') || input.pressed.has('Space')) act = gate.sel;
  if (act < 0 || gate.t < WAIT) return;
  gate.t = 0;
  if (act === GATE_NO) {
    gate.state = 'shut';
    audio.play(sound.shut);
    try {
      sessionStorage.setItem(TURNED_AWAY, '1');
    } catch {
      /* privater Modus o. Ä. – dann fragt sie nach dem Neuladen wieder */
    }
    return;
  }
  gate.state = 'open';
  audio.play(sound.open);
  store.set('alter', AGE);
}
