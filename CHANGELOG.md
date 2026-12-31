# Änderungen

## 0.1.2

### Suche und Leistungsseiten

- Die Freitextsuche zeigt ab drei Zeichen bis zu sechs passende Vorschläge. Die Eingabe bleibt beim Überfahren mit der Maus an derselben Stelle.
- Suchtreffer und Leistungsseiten bevorzugen den vollständigen Teaser aus der BUS-Antwort. Die Suche kürzt lange Texte auf höchstens 210 Zeichen und benötigt dafür keinen zusätzlichen Abruf. Auf der Detailseite steht der Teaser einmal unter dem Titel.
- Die Leistungsseite bündelt Kosten, zeigt Fristen und bietet ein Inhaltsverzeichnis sowie eine Druckansicht. Nach der Ortswahl im Kontaktbereich führt die Seite zurück zur zuständigen Stelle.

### Gestaltung und Betrieb

- Das Portal liefert Titelbilder in passenden WebP-Größen aus. Die optionale [Aktionsfarbe](docs/development/portal-ausfuellen.md) `branding.action` steuert Suchbereich und primäre Schaltflächen. Bestehende Portalpakete der Version 1 verwenden ohne Änderung die Primärfarbe.

- Der Release-Workflow unterstützt einen separaten manuellen SSH-Testrollout. BUS-Metriken und Alarme unterscheiden Drosselung und ungültige Antworten.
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
