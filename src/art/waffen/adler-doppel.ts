// Die Pistole in jeder Hand: die zweite, für die linke – und wo beide sind (HAND).
import { AUSWURF, MUENDUNG } from './adler';
import { ADLER, AUSWURF_ZEIT, type Haltung, zeichne, type Zug } from './adler-ablauf';
import { gegenueber, gespiegelt, platz, type Seite } from './doppel';
import { type Ablauf, Handwaffe } from './waffe';

/** Was nur geht, wenn die andere Hand frei ist, kann sie nicht */
const { ziehen: _z, laden: _l, ladenLeer: _ll, ...EINHAENDIG } = ADLER.ablauf;

export const LINKE = new Handwaffe<Haltung, Zug>('adler-links', gegenueber(ADLER.ruhe), gespiegelt(EINHAENDIG) as Record<Zug, Ablauf<Haltung>>, (h) => zeichne(h, -1));

const hand = (art: typeof ADLER) => platz<Haltung, Zug>(art, MUENDUNG, AUSWURF, AUSWURF_ZEIT);
export const HAND: Record<Seite, ReturnType<typeof hand>> = { 1: hand(ADLER), [-1]: hand(LINKE) };
