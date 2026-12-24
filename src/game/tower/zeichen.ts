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
