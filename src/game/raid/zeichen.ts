// Die Böden der Konzernzentrale ACHERON (Modus Überfall; siehe kit.ts) und die Deckenhöhe darüber. Sie stehen für sich, weil auch
// der allgemeine Baukasten (tower/kit.ts) wissen muss, dass man auf ihnen läuft.
//
// Im Plan stehen Namen, keine Zeichen: p.room(…, F.labor). Die Zeichen selbst kommen nur in der fertigen Karte vor.
export const F = {
  /** Vorplatz, unter freiem Himmel */
  platz: 'Ā',
  /** Atrium: Terrazzo, sechs Meter und mehr */
  atrium: 'Ē',
  /** Wartezone und Café: Eiche */
  lounge: 'Ī',
  /** Gang zu den Aufzügen */
  seite: 'Ō',
  /** Schleuse zwischen zwei Abteilen */
  schleuse: 'Ū',
  /** Großraum, seine Laufwege, das Glaszimmer, die Teeküche, das Eckbüro */
  buero: 'Ĉ',
  gang: 'Ĝ',
  konferenz: 'Ĥ',
  kueche: 'Ĵ',
  chef: 'Ŝ',
  /** Labor, Hydroponik, Sektion, Kältekammer */
  labor: 'Ŵ',
  hydro: 'Ŷ',
  sektion: 'Ẑ',
  kalt: 'Ĺ',
  /** Rechenzentrum: Serverhalle, Leitwarte, Batterieraum */
  server: 'Ń',
  warte: 'Ŕ',
  strom: 'Ś',
  /** Reaktor: Halle, Nischen, Steg, Kühlwasser */
  kern: 'Ź',
  nische: 'Ć',
  steg: 'Ģ',
  kuehl: 'Ķ',
  /** Aufzugsschächte und Treppenhäuser: dort rücken sie an */
  schacht: 'Ļ',
} as const;

export const SITE_CEIL: Record<string, number> = {
  [F.platz]: 0,
  [F.atrium]: 6.5,
  [F.lounge]: 2.75,
  [F.seite]: 2.75,
  [F.schleuse]: 2.75,
  [F.buero]: 2.5,
  [F.gang]: 2.5,
  [F.konferenz]: 2,
  [F.kueche]: 2.25,
  [F.chef]: 2.25,
  [F.labor]: 3,
  [F.hydro]: 2.5,
  [F.sektion]: 2.25,
  [F.kalt]: 2.25,
  [F.server]: 2.75,
  [F.warte]: 3.5,
  [F.strom]: 2.25,
  [F.kern]: 8,
  [F.nische]: 3,
  [F.steg]: 8,
  [F.kuehl]: 8,
  [F.schacht]: 2.5,
};
