# Sicherheit

Die vollständige Analyse liegt in der Obsidian-Note „Akkreditiv – Security“. Diese Punkte müssen im Entwurf gelöst werden:

| # | Lücke | Massnahme |
|---|---|---|
| D1 | Auszahlung ist nicht an die Übertragung des eBL gekoppelt | Auszahlung und Übertragung koppeln, mit der Bank als Zwischenstation |
| D2 | Deals können in offenen Status hängen bleiben | Jeder offene Status bekommt Frist und festen Ausgang |
| D3 | Rückerstattung durch „jeden“ kollidiert mit Sanktionen | Status „Gesperrt“, den nur die Bank setzt |
| D4 | Käufer wählt Oracle, Schiedsstelle und Token selbst | Prüfung gegen Liste erlaubter Werte |
| D5 | Audit-Log lässt sich mit Datenbankzugriff neu berechnen | Kettenwert ausserhalb des Systems festhalten |
| D6 | Einzelner Oracle-Schlüssel | Zwei Unterschriften, Wartefrist, Limiten, Auszahlung nur an den eingetragenen Verkäufer |

## Stand im Code

Umgesetzt: Vier-Augen-Prüfung bei der Bank (und Status „Gesperrt“ (D3)), Abschluss überfälliger Deals (D2), Zugriff auf Dokumente nur für Beteiligte, Prüfung des Dateityps anhand des Inhalts, Geldbewegungen mit Eindeutigkeit pro Deal und Art sowie verkettete Ereignisse.

Noch offen, bevor echte Daten ins System dürfen:

- Die Anmeldung ist eine Demo ohne Passwort (`DEMO_LOGIN=1`).
- Geld wird nur simuliert, und das eBL wird nicht wirklich übertragen (D1).
- Der Kettenwert liegt nur in der Datenbank (D5).
- Dokumente liegen unverschlüsselt im lokalen Ordner `.uploads`.
