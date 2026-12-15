# NEONGRUFT

Schneller Arena-Shooter für zwischendurch – läuft komplett im Browser.
Düsterer Klosterhof, bunte Neonlichter, Monster als Pixel-Sprites, eine MG.
Du spielst, so lange du überlebst.

## Spielen

| Eingabe | Aktion |
| --- | --- |
| `W` `A` `S` `D` | laufen |
| Maus | zielen (nur links/rechts, wie bei Doom) |
| Linksklick halten (oder Leertaste) | feuern |
| `P` / `Esc` | Pause |
| `M` · `C` · `F` · `+` `-` | Ton · CRT-Effekt · Vollbild · Maus-Empfindlichkeit |

Touch: linke Bildschirmhälfte = laufen, rechte = zielen und Dauerfeuer.

**Der Kniff:** Die MG schießt anfangs langsam. Jeder Kill füllt die
Feuerraten-Leiste (x1 bis x6) – wer am Stück tötet, feuert immer schneller.
Ohne Kills kühlt sie wieder ab. Blitz-Pickups geben 8 Sekunden Overdrive.

Monster: Ghul (Nahkampf), Irrlicht (schneller Schädelschwarm), Speier
(Fernkampf), Blähling (explodiert – reißt andere mit) und Koloss (dicker Brocken).

## Entwickeln

```bash
npm install
npm run dev      # Dev-Server
npm run build    # Typprüfung + Produktions-Build nach dist/
npm run preview  # Build lokal ansehen
```

Deploy auf Vercel: Repo importieren, fertig – `vercel.json` setzt Vite als
Framework und `dist` als Ausgabeordner.

## Technik

- TypeScript + Vite, keine Laufzeit-Abhängigkeiten, keine Asset-Dateien.
- Eigener WebGL2-Renderer: Szene in 240 Zeilen Höhe, dann Bloom und
  CRT-Shader (Wölbung, Scanlines, Lochmaske, Farbsäume, Vignette).
- Beleuchtung pro Textur-Texel mit bis zu 48 Punktlichtern, gestuft und
  gedithert – dadurch bleibt alles „pixelig“.
- Sämtliche Grafiken (Monster, Waffe, Texturen, Schrift) entstehen beim Start
  aus Code (`src/art`), der Sound aus der WebAudio-API (`src/audio.ts`).

```
src/
  main.ts          Hauptschleife, Spielzustände
  hud.ts           HUD und Menüs
  input.ts         Tastatur, Maus, Touch
  audio.ts         Effekte + adaptive Musik
  art/             Pixel-Art-Generatoren (Sprites, Kacheln, Schrift)
  gfx/             Renderer, Shader, Atlas
  game/
    arena.ts       Arenen (Karte als ASCII), Kollision, Wegfindung
    game.ts        Spieler, MG, Monster, Spawn-Regisseur
    particles.ts   Partikel
```

Eine neue Arena ist ein weiterer Eintrag in `ARENAS` (`src/game/arena.ts`):
ASCII-Karte, Startpunkt, Farbstimmung und Lichter.

### Hilfen zum Testen (URL-Parameter)

- `?bot` – Autopilot spielt; `?bot&t=60` spult 60 Sekunden vor
- `?zoo` – stellt alle Monster nebeneinander auf
- `?sim=5` – spielt 5 Partien im Zeitraffer, Ergebnis in der Konsole
- `?debug=art` – zeigt alle erzeugten Grafiken
