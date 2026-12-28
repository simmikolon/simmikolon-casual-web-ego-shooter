// Der Pakt: bietet beim Rufen am Altar zwei Lasten an (dazu immer: keine), legt die gewählte auf die nächste Welle
// und zahlt den Lohn, wenn sie geschafft ist. Was die Lasten sind und was sie bringen, steht in data/pacts.ts.
import type { Game } from '../game';
import { LIGHT_WAGES, PACT_FROM, PACT_HARD_EVERY, PACT_IDS, PACTS, type PactDef, type PactId, WAGES, type WageId } from '../data/pacts';

export interface Deal {
  id: PactId;
  wage: WageId;
}

const NONE: Partial<PactDef> = {};

/** Mischt eine Liste (die übergebene bleibt, wie sie ist) */
const shuffled = <T>(list: readonly T[]): T[] => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export class Pact {
  /** Der Altar bietet an – solange das gesetzt ist, hält die Hauptschleife das Spiel an */
  offer: Deal[] | null = null;
  /** geschlossen: gilt für die nächste bzw. laufende Welle */
  deal: Deal | null = null;
  /** erfüllte Pakte (für die Auswertung) */
  kept = 0;
  /** ab dieser Welle bietet der Altar wieder einen schweren an */
  private hardFrom = 0;
  /** Zum Testen: jede Welle, für die der Altar ihn anbieten dürfte, steht unter diesem Pakt */
  always: PactId | null = null;

  constructor(private readonly g: Game) {}

  /** Die Lasten der laufenden Welle (ohne Pakt: keine) – in der Pause wirkt noch nichts */
  get load(): Partial<PactDef> {
    return this.deal && !this.g.director.resting ? PACTS[this.deal.id] : NONE;
  }

  /** Legt die Angebote für die nächste Welle vor: möglichst ein schweres und ein leichtes. false: es gibt keine. */
  propose(): boolean {
    const g = this.g;
    const wave = g.wave + 1;
    if (wave < PACT_FROM) return false;
    const ids = shuffled(PACT_IDS.filter((id) => this.allowed(id, wave)));
    const wages = shuffled(LIGHT_WAGES);
    const light = ids.filter((id) => !PACTS[id].hard);
    const hard = ids.filter((id) => PACTS[id].hard);
    const offer: Deal[] = light.slice(0, hard.length ? 1 : 2).map((id, i) => ({ id, wage: wages[i] }));
    if (hard.length) offer.push({ id: hard[0], wage: 'boon' });
    for (const d of offer) d.wage = this.worth(d, wave);
    this.offer = offer;
    return true;
  }

  /** Die Wahl ist getroffen: eines der Angebote – oder keines (null). Damit ist die Welle gerufen. */
  sign(deal: Deal | null): void {
    this.offer = null;
    this.deal = deal;
    this.g.rules.call();
  }

  /** Die Welle beginnt. */
  begin(): void {
    const id = this.always;
    if (!id || !this.allowed(id, this.g.wave)) return;
    const deal: Deal = { id, wage: PACTS[id].hard ? 'boon' : LIGHT_WAGES[this.g.wave % LIGHT_WAGES.length] };
    this.deal = { id, wage: this.worth(deal, this.g.wave) };
  }

  /** Der Lohn, wie er für diese Welle gilt: nach der letzten nützt nichts mehr, was erst dann käme – also gibt es Punkte */
  private worth(d: Deal, wave: number): WageId {
    return wave < this.g.rules.waves ? d.wage : PACTS[d.id].hard ? 'riches' : 'points';
  }

  /** Darf der Altar ihn für diese Welle anbieten? Schwere erst wieder nach einer Weile – und nur, solange es noch Segen gibt */
  private allowed(id: PactId, wave: number): boolean {
    return PACTS[id].from <= wave && (!PACTS[id].hard || (wave >= this.hardFrom && this.g.perkLeft));
  }

  /** Die Welle ist geschafft. Liefert den Pakt, der damit erfüllt ist (null: es gab keinen) – den Lohn zahlen die Regeln. */
  settle(): Deal | null {
    const d = this.deal;
    this.deal = null;
    if (!d) return null;
    this.kept++;
    if (PACTS[d.id].hard) this.hardFrom = this.g.wave + PACT_HARD_EVERY;
    return d;
  }

  /** Der Zettel für Banner und Anzeige */
  static wage(d: Deal): string {
    return WAGES[d.wage].name;
  }
}
