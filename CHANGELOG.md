# Änderungen

## 0.1.2-rc.1

- Der signierte Kandidat unterstützt einen separaten manuellen SSH-Testrollout. BUS-Metriken und Alarme unterscheiden Drosselung und ungültige Antworten.
- Der Rollout prüft die installierten Compose-Dateien. Bei erweiterten Installationen vor dem Wechsel [composeOverlays eintragen](docs/development/release.md#betrieb-auf-einem-zielhost).
- Der Release-Prüflauf kontrolliert Alarm, Entwarnung und Fehlermeldung über ein lokales SMTP-Postfach. Die Containerprobe unterstützt eine erweiterte Lastmessung.

## 0.1.1

- Die CI prüft auch das Nginx-Image. Für den Betrieb das [geprüfte Proxy-Image vorab laden](docs/development/operations.md#proxy-aktualisieren-und-zurücksetzen).
- Die Containerprobe prüft die Sicherheitsheader einer 429-Antwort mit einem eigenen Testlimit.
- Referenzvergleich und Wiederherstellungsprobe prüfen lokale Dateien, Image-IDs und Testzugänge.

## 0.1.0

Erster Entwicklungsstand für die kommunale Leistungsrecherche.

- Die Browserrichtlinie beschränkt Skripte, Styles, Formularziele und externe Inhalte je Portal.
- Suche, A–Z, Themen, Ortskarte und Behördenverzeichnis für Privatpersonen und Unternehmen.
- Ortsabhängige Leistungsseiten mit Kontaktdaten, Formularen, Gebühren und Übergang zu externen Diensten.
- Deutsche und englische Oberfläche, Anzeigeoptionen und teilbare Detailseiten.
- Serverseitiger SVA-BUS-Zugang und lokale Vorschau ohne Schlüssel.
- Versionierte Portalpakete, isolierte Tests für mehrere Portale, Containerbetrieb und Wiederherstellungsprobe.

Eine erste stabile Version steht aus. Änderungen am Paketformat und erforderliche Migrationsschritte werden bei Freigabe unter der jeweiligen Version dokumentiert.
