# 0004 · Ein Portal je angefragter Domain

**Entscheidung zu SP-005.** Eine Installation unterstützt ein oder mehrere Portale. Auch im Einzelbetrieb würde ein Standardportal bei unbekannten Domains Inhalte unter falschen Adressen ausliefern. Deshalb verwendet jede dynamische Anfrage eine explizite Zuordnung.

Der Portalserver prüft den Host vor dem Rendern und erneut bei der serverseitigen Suche. Groß- und Kleinschreibung und ein gültiger Port verändern die Zuordnung nicht. Wildcards, unbekannte Hosts und Auswahl per URL-Parameter sind ausgeschlossen. Der Server ignoriert Forwarded und X-Forwarded-Host bei der Portalwahl. Der vorgeschaltete Proxy muss zulässige Namen prüfen und den ursprünglichen Host weitergeben. Der Host ersetzt keine Berechtigungsprüfung für geschützte Funktionen.

Ein unbekannter Host erhält am Portalserver HTTP 421. Ist keine eindeutige Konfiguration ladbar, erhält die gesamte Installation beim Start HTTP 503. Doppelte Portal-IDs oder Domains werden auch bei sonst gültigen Dateien abgelehnt. Diese gemeinsame Ausfallgrenze gilt für die lokale Startkonfiguration. Der spätere Empfang einzelner Studio-Versionen muss die letzte aktive Version je Portal erhalten.

Dem Browser stehen nur die angeforderten öffentlichen Anzeigedaten zur Verfügung. Die dynamische Ortswahl und die vollständige Studio-Berechtigungsprüfung sind eigene Arbeitspakete. [Lokale Konfiguration](../../development/getting-started.md) und [Tests](../../testing/e2e-scenarios.md) beschreiben den Nachweis.
