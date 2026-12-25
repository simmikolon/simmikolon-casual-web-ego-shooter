---
name: waffen-bauen
description: Baut eine neue Waffe in der Hand des Spielers (Pixelgrafik mit echten Händen, Schuss, Nachladen, Hülsen) samt Verhalten, Klang und Anzeige, oder zeichnet eine bestehende um. Benutzen, wenn im Turmsturm eine Waffe, Hände, ein Mündungsfeuer oder eine Waffenanimation im Stil der Pistole ADLER gewünscht ist.
---

# Waffen bauen

Lies zuerst `docs/waffen-bauen.md` ganz, dann als Vorbild `src/art/waffen/adler.ts` und `adler-ablauf.ts` (Pistole), `keiler.ts` und
`keiler-ablauf.ts` (lange Waffe für beide Hände) oder `wespe.ts` und `wespe-ablauf.ts` (Dauerfeuer). Diese Datei sagt nur, wie du dabei arbeitest.

## Ablauf

1. **Entwerfen.** Was kann sie, das keine andere kann (Abschnitt 7 der Anleitung)? Umriss von der Seite, eine Eigenheit, die man im Bild erkennt, ein eigener Rhythmus beim Schießen und Laden.
   Offene Gestaltungsfragen selbst entscheiden und im Bericht begründen.
2. **Platz wählen** und mit `zielen()` ausrichten. Die Drehung nie von Hand setzen. Zu wenig Seite zu sehen? Weiter nach außen
   und unten setzen, nicht drehen: Eine schräge Waffe sieht aus, als schieße sie am Fadenkreuz vorbei.
3. **Waffe bauen**, dann die rechte Hand daran, dann erst bewegen. Nach jedem Schritt `npm run waffe -- bogen <waffe> ruhe --zoom 6`
   mit Read öffnen und wirklich ansehen.
4. **Neben einen Gegner stellen** (`npm run waffe -- szene`): Das ist der Maßstab, nicht der Bogen. Sehen die Pixel gleich aus?
   Sieht die Hand aus wie die eines Menschen? Laufen alle Kanten aufs Fadenkreuz zu?
5. **Einbauen**: `game/weapons/`, `hud/`, `klang/`, je eine eigene Datei. Sie kommt in den Gürtel und bekommt ihre eigene
   Munition (beides am Ende von Abschnitt 2 der Anleitung).
6. **Doppelt?** Soll es sie in jeder Hand geben: Abschnitt 6 der Anleitung, Vorbild `adler-doppel.ts`; stützt die Linke sonst mit, `wespe-doppel.ts`.
7. **Abschließen** nach Abschnitt 8 der Anleitung.

## Worauf es ankommt

- Grobe Pixel, wenige klare Flächen. Was im Bogen „schön detailliert“ wirkt, fällt im Spiel aus dem Bild.
- Mindestens zwei Runden Nachbessern einplanen.
- Kommentare auf Deutsch, im Ton der Nachbardateien. Keine Markennamen, keine Vorbilder aus Filmen im Spiel nennen.

Stößt du auf einen neuen Fallstrick, ergänze ihn in der Anleitung.
