# Design

Verbindliche Grundlage für die Benutzeroberfläche. Änderungen an Farben, Schrift oder Grundmustern werden hier zuerst festgehalten.

## Worum es geht

Privatpersonen ohne Immobilienerfahrung kaufen Anteile an einzelnen Schweizer Mehrfamilienhäusern. Die Hauptaufgabe der Oberfläche: Ein Haus so verständlich zeigen, dass man weiss, woher die Rendite kommt, und danach Anteile kaufen kann.

## Gestaltungsidee

Eine Tessera ist ein Steinchen eines Mosaiks. Deshalb besteht jedes Haus aus Steinchen, und die Fassade ist zugleich der Finanzierungsbalken: Verkaufte Anteile färben das Haus von unten nach oben ein, eine gestrichelte Linie markiert das Mindestziel, eigene Anteile sind gelb. Auf der Übersicht stehen die Häuser wie in einer Strasse auf einer Grundlinie.

Das Mosaik ist das einzige auffällige Element, alles andere bleibt ruhig. Das Klingelschild aus Messing ist der einzige weitere Akzent. Keine Karten mit Schatten, keine Verläufe ausser auf dem Messing.

## Farben

Alle Werte stehen als CSS-Variablen in `apps/web/app/globals.css`. Status wird nie nur über Farbe vermittelt, sondern immer auch mit Text.

| Name | Wert | Einsatz |
|---|---|---|
| Verputz | `#f3f5f1` | Hintergrund |
| Mörtel | `#dfe3dc` | Linien, ruhige Flächen |
| Tinte | `#16202b` | Text |
| Emaille | `#123a6b` | Knöpfe, Flächen, angelehnt an Hausnummernschilder |
| Messing | `#c2a868` | Klingelschild |
| Eigenes Steinchen | `#ffd21f` | Nur für eigene Anteile |

Die Farben der Fassaden stehen in `apps/web/components/mosaic.tsx`.

## Schrift

Overpass für alles, eine Signaletik-Schrift, die zu Schildern passt. Titel in Gewicht 800. Beträge und Daten nutzen Ziffern gleicher Breite (`tabular-nums`) und stehen in Tabellen rechtsbündig. Zeilen im Fliesstext bleiben unter 75 Zeichen.

## Sprache

- Deutsch mit Schweizer Schreibweise (ss statt ß), Anrede mit Du.
- Schaltflächen nennen die Aktion, und das Ergebnis heisst gleich.
- Fehlermeldungen sagen, was passiert ist und wie es weitergeht. Sie entschuldigen sich nicht.
- «Verdient» heisst nicht «ausbezahlt». Die Oberfläche trennt beides, weil die Dividende nur einmal im Jahr fliesst.
- Jede Seite zeigt, dass es eine Demo mit erfundenen Zahlen ist.

## Barrierefreiheit

- Sichtbarer Tastaturfokus auf allen Bedienelementen.
- Text mindestens 4.5:1 Kontrast.
- Alles funktioniert mit Tastatur, und Formulare funktionieren auch ohne JavaScript, soweit möglich.
- Nutzbar ab 360 px Breite, ohne seitliches Scrollen der Seite.
- Das Mosaik hat eine Textbeschreibung, und der Finanzierungsstand steht immer auch als Text daneben.
- Die Einblendung des Mosaiks entfällt bei `prefers-reduced-motion`.

## Noch offen

Logo und Produktname.
