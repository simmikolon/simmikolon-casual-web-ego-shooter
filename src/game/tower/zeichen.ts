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

/** Die Böden des Grandhotels (Etage 2; siehe grandhotel.ts) – Buchstaben mit Punkt, Strich und Haken – und die Decken darüber */
export const GRAND_CEIL: Record<string, number> = {
  Ḧ: 7, // Hotelhalle
  Ṗ: 6.5, // Palmenhof
  Ḟ: 5.5, // Zimmerflur
  Ẑ: 5.75, // Gästezimmer
  Ẓ: 5.75, // ... und die in Türkis
  Ṡ: 7, // Präsidentensuite
  Ḃ: 5.5, // Badezimmer
  Ẅ: 5.5, // Wäschekammer, Gepäckraum, Vorräte
  Ĵ: 6, // Juwelier
  Ƒ: 5.75, // Friseur
  Ṙ: 8, // Speisesaal
  Ǩ: 5.75, // Küche
  Ẉ: 3.5, // Weinkeller
  Ṽ: 7.5, // Eingang des Badehauses
  Ų: 5.75, // Umkleiden
  Ḋ: 7.5, // Beckenrand
  Ḇ: 9, // Becken
  Ḥ: 6.5, // Hammam
  Ḻ: 6, // Höhensonne
  Ṉ: 3.25, // Gang neben dem Becken, Schleuse
  Ṃ: 6, // Maschinenraum
  Č: 8, // Casino
  Ç: 8, // ... und seine Grube
  Ǫ: 4, // Flüsterbar
  Ṿ: 3.75, // Hinterzimmer
  Ǵ: 4, // Künstlergarderobe
  Ǹ: 9, // Stufen, steigen nach Norden
  Ṩ: 9, // ... nach Süden
  Ẇ: 9, // ... nach Westen
  Ọ: 9, // ... nach Osten
};

/** Die Böden des Hochbahnhofs (Etage 3; siehe bahnhof.ts) – armenische Buchstaben – und die Decken darüber */
export const RAIL_CEIL: Record<string, number> = {
  Ա: 9, // Schalterhalle
  Բ: 5.5, // Vorhalle am Aufzug
  Գ: 7.5, // Querhalle
  Դ: 5.5, // Wartesaal dritter Klasse
  Ե: 7, // ... und erster
  Զ: 5.5, // Buffet
  Ը: 5, // Gepäck
  Թ: 4.75, // Schließfächer
  Ժ: 4.75, // Kassenraum, Fundbüro
  Ի: 5.5, // Reisebüro
  Լ: 5.5, // Telegrafenamt
  Խ: 6, // Betriebsdirektion
  Ծ: 9, // Bahnsteighalle
  Տ: 4.5, // Tunnel
  Հ: 8, // Werkstatt
  Ձ: 8, // ... und ihre Grube
  Ղ: 6, // Umformerwerk
  Ճ: 6, // Stellwerk
  Մ: 4.5, // Dienstgänge
  Յ: 3.5, // Packwagen
  Ն: 3, // Übergang zwischen zwei Wagen
  Շ: 3.5, // Wagen dritter Klasse
  Ո: 3.25, // Gang im Abteilwagen
  Չ: 3.25, // ... und seine Abteile
  Պ: 3.75, // Speisewagen
  Ջ: 4, // Salonwagen
  Ռ: 8, // Endstation
};
/** Die Böden des Neonviertels (Einsatz; siehe stadt.ts) – georgische Buchstaben – und die Decken darüber (0 = freier Himmel) */
export const CITY_CEIL: Record<string, number> = {
  ა: 0, // Fahrbahn
  ბ: 0, // Gehweg
  გ: 0, // Gasse und Hinterhof
  დ: 0, // Marktplatz
  ე: 3.375, // unter dem Dach eines Marktstands
  ვ: 0, // Brücke
  ზ: 0, // Kai
  თ: 0, // Wasser
  ი: 4, // Konbini
  კ: 4, // Waschsalon
  ლ: 3.375, // Spielhalle
  მ: 5.25, // Nudelbar
  ნ: 4, // Parkdeck, Pfandhaus
  ო: 5, // Foyer und Garderobe des Clubs
  ჟ: 3.75, // ... sein Tunnel
  პ: 8.5, // Tanzsaal
  რ: 8.5, // Tanzfläche
  ს: 4, // Toiletten
  ტ: 4.25, // Hinterbühne
  უ: 5.25, // Büro des Chefs
  ფ: 8.5, // Stufen, steigen nach Norden
  ქ: 8.5, // ... nach Süden
  ღ: 8.5, // ... nach Westen
  ყ: 8.5, // ... nach Osten
};
/** ... und alle zusammen */
export const TALL_CEIL: Record<string, number> = { ...HALL_CEIL, ...KONTOR_CEIL, ...GRAND_CEIL, ...RAIL_CEIL, ...CITY_CEIL };
