# Sicherheit melden

Das Projekt ist in Entwicklung. Es gibt noch keine veröffentlichten oder unterstützten Produktversionen. Hinweise zum aktuellen Entwicklungsstand sind willkommen.

Bitte melde Schwachstellen vertraulich an [security@smart-village.app](mailto:security@smart-village.app). Veröffentliche keine Details in Issues oder Pull Requests.

Nenne den betroffenen Stand, die betroffene Funktion, das beobachtete Verhalten und mögliche Auswirkungen. Verwende nur bereinigte Beispiele. Sende keine Zugangsdaten, personenbezogenen Daten oder vollständigen Protokolle. Bitte bei Bedarf zunächst um einen vertraulichen Übertragungsweg.

Bei einem offengelegten Schlüssel informiert die Projektleitung den zuständigen Betreiber. Dieser sperrt oder ersetzt den Schlüssel und prüft die Nutzung. Das Entfernen aus einer Datei allein macht die Offenlegung nicht rückgängig.

Siehe auch [Schutzgrenzen und Prüffälle](docs/security/README.md).

## Entwicklungsbetrieb

Der Vorschau-Server ist nur für lokale Prüfungen vorgesehen. CI und Beiträge aus Forks benötigen keine echten Schlüssel. Verwende im Browser ausschließlich synthetische Suchbegriffe für Fehlerberichte. Screenshots, URLs und Browserprotokolle können Eingaben enthalten. Bei einer Meldung zuerst Version und Auswirkung eingrenzen, die Behebung mit einem Regressionstest prüfen und die Offenlegung mit den Betroffenen abstimmen.

## Hinweise für Betreiber

- Echte Schlüssel nur serverseitig bereitstellen und pro Umgebung trennen. Lokale Dateien wie `.env.local`, `config/` und `portal-state/` bleiben außerhalb von Git. Bei Verdacht auf Offenlegung den Schlüssel umgehend sperren und ersetzen.
- Nur freigegebene Hosts und geprüfte Portalpakete zulassen. Diagnose- und Verwaltungszugänge auf den vorgesehenen internen Zugang beschränken. [Betrieb und Wiederherstellung](docs/development/operations.md) vor einer Freigabe testen.
- Unbekannte Beiträge ohne Geheimnisse prüfen. Keine echten Portalpakete oder Protokolle an CI, Scanner oder öffentliche Fehlerberichte anhängen. Externe Dienste und Karten je Installation datenschutzrechtlich bewerten.
- Abhängigkeiten und Container vor Freigabe auf Schwachstellen und Lizenzen prüfen. Ein erfolgreicher automatischer Lauf ersetzt keine fachliche oder organisatorische Abnahme.

## Bearbeitung von Meldungen

Die Projektverantwortlichen grenzen betroffene Versionen und Installationen ein, stimmen Schutzmaßnahmen mit Betreibern ab und prüfen eine Korrektur mit einem reproduzierbaren Test. Nach koordinierter Freigabe sollen betroffene Versionen, Auswirkungen, Abhilfe und verfügbare Updates gemeinsam veröffentlicht werden.
