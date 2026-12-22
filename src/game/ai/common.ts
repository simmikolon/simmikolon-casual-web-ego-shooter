// Was die Gegner-KI (ai/) gemeinsam braucht: Arbeitsspeicher, über den die Methoden ihr Ergebnis
// zurückgeben, ohne je Monster und Bild ein Objekt anzulegen – kein Zufall, kein Spielstand.

/** Die Wunschbewegung (Einheiten je Sekunde), die eine KI für ihr Monster zuletzt gewählt hat */
export const tmpDir = { x: 0, z: 0 };
