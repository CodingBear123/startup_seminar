# Design

Verbindliche Grundlage für die Benutzeroberfläche. Änderungen an Farben, Schrift oder Grundmustern werden hier zuerst festgehalten.

## Worum es geht

**Produkt:** Digitales Akkreditiv für KMU, verkauft an Banken.

**Wer es nutzt:**

- Käufer und Verkäufer aus KMU, die selten mit Akkreditiven arbeiten. Sie wollen wissen: Ist mein Geld sicher, und was muss ich als Nächstes tun?
- Bank-Mitarbeitende im Trade Finance. Sie prüfen viele Fälle und brauchen Dichte, Genauigkeit und Fristen auf einen Blick.

**Hauptaufgabe der Oberfläche:** Vertrauen durch Nachvollziehbarkeit. Jede Person sieht sofort den Stand des Geldes, die nächste Aufgabe und wer sie erledigen muss.

## Gestaltungsidee: Sicherheitspapier und Stempeltinte

Die Bildsprache kommt aus der Welt der Handelsdokumente: Banknoten- und Wertpapierpapier, Konnossement-Formulare mit beschrifteten Feldern, violette Stempel und Schiffsrouten.

Das eine auffällige Element ist die **Route** mit dem **Stempel**. Alles andere bleibt ruhig.

- **Route:** Der Ablauf eines Deals als Linie mit Stationen, vom Vertrag bis zur Auszahlung. Sie erscheint in Listen klein und im Deal gross.
- **Stempel:** Nur für den Moment, in dem Geld rechtlich gesichert oder bewegt wurde. Er bleibt selten, damit er etwas bedeutet.

## Farben

Alle Werte stehen als CSS-Variablen in `apps/web/app/globals.css`.

| Name | Wert | Verwendung |
|---|---|---|
| `paper` | `#E9F0EC` | Seitenhintergrund, helles Sicherheitspapier |
| `sheet` | `#F8FBF8` | Dokumente, Tabellen, Formulare |
| `ink` | `#12343A` | Text und starke Linien |
| `ink-soft` | `#48636A` | Hilfstext, Feldbeschriftungen |
| `line` | `#B7CAC4` | Formularlinien |
| `stamp` | `#4A2DA6` | Markenfarbe, Hauptaktionen, Stempel |
| `secured` | `#0A6A52` | Geld gesichert oder ausbezahlt, Prüfung bestanden |
| `caution` | `#855700` | Frist knapp, Abweichung prüfen |
| `danger` | `#A3262C` | Streitfall, Sperre, Prüfung nicht bestanden |

Status wird nie nur über Farbe vermittelt, sondern immer auch mit Text.

### White-Label

Eine Bank tauscht nur `stamp`, ihr Logo und ihren Namen aus. Die Statusfarben bleiben überall gleich, damit ihre Bedeutung nicht von der Marke abhängt. Pro Bank muss der neue `stamp`-Wert auf `sheet` mindestens ein Kontrastverhältnis von 4.5:1 erreichen.

## Schrift

- **Archivo** für alles. Überschriften nutzen die breite Variante (`font-stretch: 118%`), die an Beschriftungen auf Containern und Frachtpapieren erinnert. Fliesstext bleibt in normaler Breite.
- **IBM Plex Mono** nur für Werte, die Zeichen für Zeichen geprüft werden: IBAN, Zahlungsreferenz und Dokument-Hash. Für gewöhnliche Beschriftungen wird sie nicht verwendet.
- Beträge und Daten nutzen Ziffern gleicher Breite (`tabular-nums`) und stehen in Tabellen rechtsbündig.

| Stufe | Grösse | Verwendung |
|---|---|---|
| Titel | 2.25 rem | Seitentitel |
| Abschnitt | 1.375 rem | Abschnittstitel |
| Betrag | 1.75 rem | Betrag im Deal |
| Text | 1 rem | Fliesstext |
| Klein | 0.875 rem | Tabellen, Hilfstext |
| Feldname | 0.8125 rem | Beschriftung in Formularfeldern |

Zeilen im Fliesstext bleiben unter 75 Zeichen. Alle Beschriftungen stehen in normaler Satzschreibung, nicht in Grossbuchstaben.

## Grundmuster

### Formularfelder statt Karten

Daten stehen in einem Raster mit Linien, wie auf einem Konnossement: oben ein kleiner Feldname, darunter der Wert. Die Linien bilden echte Felder und sind keine Dekoration. Schatten und verschachtelte Karten werden nicht verwendet.

### Listen als Tabellen

Deals stehen in Tabellen mit Route in jeder Zeile, damit sich Fälle vergleichen lassen. Auf dem Handy wird jede Zeile zu einem Block.

### Nächster Schritt

Jeder Deal zeigt oben genau eine Aufgabe für die angemeldete Rolle. Hat sie nichts zu tun, steht dort, auf wen sie wartet.

### Radius und Tiefe

Papier und Felder haben einen Radius von 2 px, Schaltflächen ebenfalls. Tiefe entsteht nur durch den Unterschied zwischen `paper` und `sheet`.

### Bewegung

Es gibt nur eine Animation ohne Nutzeraktion: Der Stempel wird einmal aufgesetzt, wenn er zum ersten Mal sichtbar wird. Bei `prefers-reduced-motion` entfällt sie.

## Sprache

- Deutsch mit Schweizer Schreibweise (ss statt ß), später auch Englisch.
- Für KMU einfache Wörter: „Geld gesichert“ statt „Escrow funded“. Fachbegriffe wie „Konnossement“ werden beim ersten Vorkommen erklärt.
- Schaltflächen nennen die Aktion, und das Ergebnis heisst gleich: „Dokumente einreichen“ führt zu „Dokumente eingereicht“.
- Fehlermeldungen sagen, was passiert ist und wie es weitergeht. Sie entschuldigen sich nicht.
- Blockchain-Begriffe erscheinen nur dort, wo sie als Nachweis nötig sind.

## Barrierefreiheit

- Sichtbarer Tastaturfokus auf allen Bedienelementen.
- Text mindestens 4.5:1 Kontrast.
- Alles funktioniert mit Tastatur, und Formulare funktionieren auch ohne JavaScript, soweit möglich.
- Nutzbar ab 360 px Breite, ohne seitliches Scrollen der Seite.

## Nicht verwenden

- Cremefarbener Hintergrund mit Terrakotta-Akzent oder dunkle Oberfläche mit Neonfarbe
- Identische abgerundete Karten mit Schatten und Farbverläufe als Dekoration
- Grossgeschriebene Überschriften über Abschnitten und Pfeile in Linktexten
- Icons ohne Beschriftung für wichtige Aktionen
- Krypto-Bildsprache wie Münzen, Netzwerke oder Neon

## Noch offen

- Dunkelmodus: Vorerst nicht vorgesehen, weil Dokumente und Prüfansicht vom hellen Papier leben.
- Logo und Produktname fehlen noch. Die Demo-Bank heisst „Musterbank“.
