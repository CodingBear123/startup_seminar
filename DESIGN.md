# Design

Verbindliche Grundlage für die Benutzeroberfläche. Änderungen an Farben, Schrift oder Grundmustern werden hier zuerst festgehalten.

## Worum es geht

Privatpersonen ohne Immobilienerfahrung kaufen Anteile an einzelnen Schweizer Mehrfamilienhäusern. Die Hauptaufgabe der Oberfläche: Ein Haus so verständlich zeigen, dass man weiss, woher die Rendite kommt, und danach Anteile kaufen kann.

## Gestaltungsidee

Eine Tessera ist ein Steinchen eines Mosaiks. Für den Pitch sorgen die Übergänge für die Aufmerksamkeit, und jede Transformation startet auf einen Tastendruck oder Klick. Die Farben bleiben ruhig: die Fassaden der Häuser, Verputz und Emailblau.

**Startscreen.** Eine Stadt aus den Fassaden der Häuser steht über die ganze Breite. Auf Pfeil runter oder den Knopf fliegen die Steine zu einem einzigen Haus zusammen. Jedes der neun Fenster führt in einen Abschnitt und hat dessen Farbe, die Tür führt zum Marktplatz.

**Fensterflug.** Beim Klick auf ein Fenster (oder Pfeil runter ins erste Fenster) zoomt die Kamera hinein, das Fenster wird zur Fläche, und die Fläche ist der nächste Abschnitt. Zurück zum Startscreen fliegt sie wieder hinaus.

**Mosaik-Übergang.** Zwischen den übrigen Abschnitten klappt eine Welle aus Steinen in der Zielfarbe über den Bildschirm und wieder weg. Die Taste T wechselt zur Farbflut, der Reserve, falls ein Beamer ruckelt.

**Steinchen als Bedeutung.** In den Inseraten und auf Häusern sind ausgefüllte Steinchen weiterhin Zahlungen und umrandete Zusagen. Im Kostenvergleich steht ein Stein für CHF 2'000. Gelb gehört nur dem Eigenen. Auf dem Startscreen, in Übergängen und bei den Team-Bildern sind Steinchen Dekoration.

Zusagen sind noch kein Geld. Auf der Startseite stehen drei simulierte Inserate. Ein Klick auf das Herz «Ich würde investieren» löst die Welle der Zusagen aus: Jede Zusage ist ein umrandetes Steinchen, ausgefüllt wird es erst mit der Zahlung. Die eigene Zusage ist gelb umrandet und wird gelb, sobald sie bezahlt ist.

**Marktplatz.** Kopfzeile mit Suche nach Ort oder PLZ, Merkliste und Filter. Abzeichen, Besucherzahlen, Investoren-Kürzel und das Laufband sind erfunden und deshalb als Simulation beschriftet.

## Farben

Alle Werte stehen als CSS-Variablen in `apps/web/app/globals.css`, die Farben der Abschnitte in `CHAPTERS` in `apps/web/lib/pitch.ts`. Status wird nie nur über Farbe vermittelt, sondern immer auch mit Text.

| Name | Wert | Einsatz |
|---|---|---|
| Tinte | `#16202b` | Text auf hellen Flächen |
| Emailblau | `#123a6b` | Abschnitte im Wechsel, Knöpfe |
| Verputz | `#f3f5f1` | Hintergrund, Abschnitte im Wechsel |
| Messing | `#c2a868` | Abzeichen, Kartenpunkte, die eigene Marke im Wettbewerb |
| Eigenes Steinchen | `#ffd21f` | Nur für Eigenes |

Die Abschnitte wechseln zwischen Verputz und Emailblau, jeweils mit einer Textfarbe mit mindestens 4.5:1 Kontrast. Die Farben der Fassaden stehen in `apps/web/components/mosaic.tsx`.

## Schrift

Unbounded für Titel und grosse Zahlen, Overpass für Fliesstext und Bedienelemente. Beträge und Daten nutzen Ziffern gleicher Breite (`tabular-nums`). Zeilen im Fliesstext bleiben unter 75 Zeichen.

## Sprache

- Deutsch mit Schweizer Schreibweise (ss statt ß), Anrede mit Du.
- Schaltflächen nennen die Aktion, und das Ergebnis heisst gleich.
- Fehlermeldungen sagen, was passiert ist und wie es weitergeht. Sie entschuldigen sich nicht.
- «Verdient» heisst nicht «ausbezahlt». Die Oberfläche trennt beides, weil die Dividende nur einmal im Jahr fliesst.
- Für die Präsentation gibt es keinen Demo-Balken mehr. Wird die Seite öffentlich, muss wieder sichtbar sein, dass Häuser und Zahlen erfunden sind und kein echtes Geld fliesst.

## Barrierefreiheit

- Sichtbarer Tastaturfokus auf allen Bedienelementen.
- Text mindestens 4.5:1 Kontrast.
- Alles funktioniert mit Tastatur, und Formulare funktionieren auch ohne JavaScript, soweit möglich.
- Nutzbar ab 360 px Breite, ohne seitliches Scrollen der Seite.
- Das Mosaik hat eine Textbeschreibung, und der Finanzierungsstand steht immer auch als Text daneben.
- Bei `prefers-reduced-motion` entfallen Stadt, Fensterflug, Übergänge, Eintritte, Laufband, der Fall der Steinchen, die Simulation der Zusagen und das Zwischenbild nach dem Kauf. Ohne JavaScript stehen das Haus und die Fenster als Links im Endzustand.

## Noch offen

Logo und Produktname.
