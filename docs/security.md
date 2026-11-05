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
