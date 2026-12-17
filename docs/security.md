# Sicherheit

Die Website ist eine lokale Demo: kein echtes Geld, keine echten Kundendaten. Sie darf so nicht öffentlich betrieben werden.

| # | Lücke | Massnahme |
|---|---|---|
| 1 | Kein Login: Wer die Seite erreicht, handelt als die eine Demo-Person und kann alles zurücksetzen. | Nur lokal betreiben. Vor einem öffentlichen Betrieb Login und Rollen einbauen und `resetAction` entfernen. |
| 2 | Gleichzeitige Käufe könnten mehr Anteile verkaufen, als es gibt. | Das Haus wird im Kauf gesperrt (`for update`), die Datenbank prüft die Grenze zusätzlich mit einem Check. |
| 3 | Ein doppelt abgeschicktes Formular könnte zweimal buchen. | Jedes Formular trägt einen `requestKey`, der in `trades` eindeutig ist. |
| 4 | Manipulierte Formularwerte. | Die Server Actions prüfen alle Werte erneut. Beträge berechnet nur der Server. |
| 5 | Identitätsprüfung und Zahlung fehlen. | In der Oberfläche als simuliert gekennzeichnet. Vor echtem Geld klären: Geldwäscherei, FINMA, Lex Koller. |
