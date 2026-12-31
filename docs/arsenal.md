# Die klassischen Waffen

Stand: erste Fassung, zum Ausprobieren. Sie liegt neben dem Relikt (`docs/waffensystem.md`), nicht an seiner Stelle: Man wählt in den
Einstellungen, womit man kämpft, und beides teilt sich Arenen, Wellen, Schub, Segen und Gegner.

**In einem Satz:** Man beginnt mit einer Pistole, findet stärkere Waffen am Altar und Munition bei den Toten – Magazin leer, nachladen, wechseln.

## 1 So spielt es sich

| Waffe | Taste | Magazin | Munition | wofür |
| --- | --- | --- | --- | --- |
| **Pistole** | `1` | 12 | geht nie aus | genau, auf jede Entfernung; zwei Treffer für einen Ghul |
| **Zwillingspistolen** | `1` | 2 × 12 | geht nie aus | links und rechts abwechselnd, etwas schneller |
| **Schrotflinte** | `2` | 8 | Schrot | neun Kugeln je Schuss: nah reißt sie alles um, ab fünf Schritt lässt sie nach |
| **Uzi** | `3` | 32 | 9 mm | Dauerfeuer mit Leuchtspuren |
| **Doppel-Uzi** | `3` | 2 × 32 | 9 mm | doppelt so viel Blei, doppelt so schnell leer |

- **Waffen** schweben über dem Altar: die zweite Pistole mitten in Welle 1, die Flinte nach Welle 1, die Uzi nach Welle 2, die zweite nach
  Welle 4 (`GABEN`). Was man findet, hat man gleich in der Hand.
- **Munition** lassen Gegner fallen, eher die, die gerade fehlt; Große und Fürsten tragen mehr. Nach jeder Welle füllt der Altar etwas auf.
- **Nachladen** (`R`, oder von selbst, wenn sie leer ist): Pistole und Uzi bekommen ein neues Magazin. Die Flinte wird Patrone für Patrone
  gestopft; wer dabei abdrückt, hört auf und schießt mit dem, was drin ist. Wer eine Waffe in jeder Hand hat, lädt beide zugleich, das dauert länger.
- **Wechseln:** `1` `2` `3`, Mausrad; am Gamepad `Y` und Steuerkreuz (dort lädt `X` nach); auf dem Touchscreen zwei Knöpfe. Ist eine ganz leer
  und nichts mehr in den Taschen, greift er selbst zur nächsten.
- **Rausch:** Er macht hier nicht stärker. Kills füllen ihn, er vervielfacht die Punkte, treibt die Musik an und lädt die Entladung. So fällt
  auch nichts zurück, wenn es einmal still ist. **Overdrive** heißt: acht Sekunden kostet kein Schuss etwas, und alles geht schneller.
- **Segen** gelten wie sonst, nur den Zwilling gibt es nicht zu wählen: Die zweite Waffe findet man.
- **Raum der Brut:** Unter `KÄMPFEN` hängt alles am Gürtel, und nichts geht aus – ein Schießstand.
- **Bestwerte** stehen auf einer eigenen Tafel, Arenen schaltet man mit beidem frei.

## 2 Warum so

- **Pistole rechts, nicht in der Mitte.** So bleibt die Mitte frei für das, worauf man zielt, und die zweite kommt links einfach dazu. Ein Paar
  sitzt noch weiter außen als eine allein.
- **Der Lauf zeigt aufs Fadenkreuz, und zwar gerechnet.** Jede Waffe ist ein Körper aus Zentimetern; `stehe` (`art/waffen/arsenal/teile.ts`) dreht sie so,
  dass die Laufachse durch die Bildmitte geht. Darum darf man sie im Bild verschieben, aber nie drehen oder verzerren: Kippt sie (beim Laden), ist
  das eine eigene gezeichnete Haltung.
- **Die Pistole geht nie leer.** Wer sich verschätzt, steht nicht wehrlos da, und Munition bleibt trotzdem etwas wert.
- **Eine Waffe je Aufgabe** statt einer Leiter, in der die neue die alte ersetzt: nah, mittel, überall.
- **Das Relikt bleibt, wie es war.** Keine seiner Zahlen und kein Würfel hat sich geändert; der Rauchtest hält das fest.

## 3 Wo was steht

| | |
| --- | --- |
| `game/data/arsenal.ts` | alle Zahlen: Werte je Waffe, Kaliber, Beute, wann der Altar was hergibt |
| `game/weapons/arsenal.ts` | tragen, wechseln, schießen, laden, Munition (`Rules.arsenal`, `null` beim Relikt) |
| `game/weapons/gun.ts` | `volley`: die Schrotgarbe; `game/weapons/casings.ts`: Hülsen und leere Magazine |
| `art/waffen/arsenal/` | die Zeichnung: `teile.ts` (Werkstoffe, Stand, Hände), je Waffe eine Datei, `arsenal.ts` (Haltungen und Plätze), `fund.ts` (Fundstücke, Zeichen am Gürtel, Schachteln), `vorrat.ts` und `gehilfe.ts` (im Voraus gezeichnet, auf einem anderen Kern) |
| `hud/arsenal.ts` | welche Haltung wann zu sehen ist, Mündungsfeuer, Anzeige |
| `klang/arsenal.ts` | Knall, Magazin, Pumpe, Patrone |
| `scripts/waffe.mjs` | Werkstatt: `node scripts/waffe.mjs uzi` legt alle Haltungen mit Fadenkreuz nach `figur-out/` |

**Eine neue Waffe** (Plasmakanone, Raketenwerfer, Granatwerfer, Chaingun) braucht: eine Zeile in `WAFFEN` und, wenn sie etwas anderes verschießt, in
`KALIBER`; ihren Platz in `GABEN`; eine Zeichnung mit ihren Haltungen in `arsenal.ts`; einen Knall; und in `Arsenal.schiesse` einen Zweig dafür, was
aus dem Lauf kommt. Gürtel, Munition, Altar, Radar, Tasten und Autopilot kommen dann von selbst mit – der Autopilot wählt sie erst, wenn `slot` in
`bot.ts` sie kennt.

## 4 Ausprobieren

- `?waffen=klassisch` spielt sie für diesen Besuch, `?waffen=relikt` das Relikt, gleich, was eingestellt ist.
- `?arsenal=alle` hängt alles an den Gürtel, und nichts geht aus. `?arsenal=flinte` (`uzi`, `uzi2`, `pistole2`) legt nur diese in die Hand; mit der `2` als Paar.
- `?sim=…` rechnet damit genauso; die Zeile nennt dann, womit geschossen und wie viel Munition gefunden wurde.

## 5 Offen

- **Gemessen ist nur grob:** Der Autopilot kommt mit beiden Systemen etwa gleich weit, am ersten Fürsten braucht er hier länger. Wie sich die
  Waffen in der Hand eines Menschen anfühlen, zeigt erst das Spielen.
- Munition ist eher reichlich. Wird sie nie knapp, ist `BOX_HP` die Schraube dafür.
- Auf Welle 4 folgt nichts Neues mehr. Dort ist Platz für die nächsten Waffen.
