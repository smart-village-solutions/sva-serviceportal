## Context

Gebietsnamen sind nicht eindeutig. Über die Domain aufgelöste Portale besitzen eine eigene Liste zulässiger Gebiets-IDs.

## Decisions

Nur freigegebene IDs aus der serverseitigen Konfiguration werden angeboten. Die Ortsabfrage projiziert Typ und Elternnamen. Ein Dialog hält Suchtext und Vorschläge lokal. Für Leistungen steuert die URL nur Gebiet, Sprache, Seite und zufällige Referenz. Im Tab bleibt die letzte Suche flüchtig. Der Server prüft die Ortspflicht erneut.

## Risks

Fehlende Gebiete müssen in der Portalzuordnung ergänzt werden. Texte in der Vorschau sind synthetisch. GET-Protokolle der vorgelagerten API liegen außerhalb dieser Änderung.
