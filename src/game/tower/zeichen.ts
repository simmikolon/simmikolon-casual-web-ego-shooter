// Die Böden des Erdgeschosses (Turmsturm, Etage 0; siehe halle.ts) und die Deckenhöhe darüber, gezählt ab der Höhe der
// Halle. Sie stehen für sich, weil auch der allgemeine Baukasten (kit.ts) wissen muss, dass man auf ihnen läuft.
export const HALL_CEIL: Record<string, number> = {
  Г: 6.5, // große Halle
  С: 3, // ihre Seitenschiffe
  Э: 6.5, // Empore und Vorhalle
  Ж: 4, // Aufzughalle
  У: 0, // Straße
  Т: 0, // Gehsteig
  Я: 4.75, // Vordach
  И: 5, // Wintergarten
  К: 2.5, // Garderobe
  Л: 4, // Blumenladen
  В: 3.5, // Wartesaal
  А: 2.75, // Automatenrestaurant
  Ц: 3.75, // Wachzentrale
  П: 6.5, // Freitreppe, steigt nach Süden
  Н: 6.5, // Stufen, steigen nach Norden
  Ы: 6.5, // gläserner Aufzugsschacht
  Й: 3.5, // Nische vor dem Schaufenster an der Straße
};

/** Die Böden des Kontors (Etage 1; siehe kontor.ts) – lateinische Buchstaben mit Akzent – und die Decken darüber */
export const KONTOR_CEIL: Record<string, number> = {
  Ĥ: 6.75, // Großer Schreibsaal
  Ń: 6.75, // Stufen, steigen nach Norden
  Ș: 6.75, // Stufen, steigen nach Süden
  Ğ: 4, // Empore und Ankunft
  Ŕ: 5, // Registratur
  Ř: 4, // Raucherzimmer
  Ŵ: 3.75, // Waschraum
  Ż: 4.5, // Zeichensaal
  Ĺ: 4, // Lichtpauserei und Dunkelkammer
  Ť: 3, // Fernamt
  Ķ: 5, // Kassenhalle
  Ţ: 2.25, // Tresor
  Ć: 2.5, // kleine Büros, Buchhaltung, Botenzimmer
  Ṕ: 3.5, // Rohrpostzentrale
  Á: 3, // Vorzimmer der Direktion
  Đ: 5, // Foyer der Direktion
  Ő: 5, // Direktorzimmer
  Ś: 4.5, // Sitzungssaal
  Ł: 5, // Bibliothek
  Ö: 0, // Dachterrasse
  Ü: 0, // die Straße, tief darunter
};
/** ... und alle zusammen */
export const TALL_CEIL: Record<string, number> = { ...HALL_CEIL, ...KONTOR_CEIL };
