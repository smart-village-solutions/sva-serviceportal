# Mitwirken

Beginne mit dem [lokalen Einstieg](docs/development/getting-started.md). Für Beiträge gilt die [EUPL-1.2](LICENSE). Verwende nur Material, das du unter den jeweiligen Bedingungen einbringen darfst. Dokumentiere Herkunft und Lizenz von Abhängigkeiten und Assets.

## Von der Aufgabe zum Pull Request

- Beschreibe pro Aufgabe das Anliegen, den erwarteten Nutzen, Grenzen und ein beobachtbares Abnahmekriterium. Verweise auf eine bestehende Aufgabe, wenn sie den Fall schon abdeckt. Sicherheitsmeldungen gehören in den [vertraulichen Meldeweg](SECURITY.md).
- Erstelle vom aktuellen Hauptzweig einen kurzen Themenzweig wie `feat/location-switch`. Nutze [OpenSpec](openspec/README.md) für fachliche Änderungen. Halte Korrekturen und unabhängige Aufräumarbeiten getrennt.
- Beschreibe im Pull Request die Aufgabe, die Lösung, Risiken, Tests und offene Punkte. Bei sichtbaren Änderungen helfen bereinigte Ansichten für Desktop und Mobilgeräte. Gib bei Verträgen an, wie ältere Versionen reagieren.
- Dokumentiere die [interne Gegenprüfung](docs/development/release.md) mit Stand und Ergebnis. Vor dem Merge müssen die anwendbaren [Abschlusskriterien](docs/development/definition-of-done.md) erfüllt und eingerichtete Pflichtprüfungen erfolgreich sein.

## Beispiel für eine Abnahme

Bei einem Wechsel von Rathenow nach Falkensee bleiben Suchbegriff und Leistung erhalten. Nach dem Wechsel ist die Stadt zuständig. Auch eine verspätete Antwort für Rathenow darf den neuen Kontakt oder Antragslink nicht ersetzen.

## Lokale Prüfung

Für die erste Installation die [Entwicklungsanleitung](docs/development/getting-started.md) nutzen. Vor dem Review `pnpm check` mit Beispieldaten ausführen. Die Ergebnisse im [Pull Request](.github/pull_request_template.md) vermerken. Die [Aufgabenübersicht](docs/development/backlog.md) und der [Git-Workflow](docs/development/workflow.md) beschreiben den Ablauf.

## Zusammenarbeit und Prüfungen

Beachte den [Verhaltenskodex](CODE_OF_CONDUCT.md). Auch verständlichere Anleitungen, Tastaturtests, Übersetzungshinweise und reproduzierbare Fehlerberichte sind willkommen. Für Fragen zu einer konkreten Leistung hilft [Support](SUPPORT.md).

Bei Codeänderungen `pnpm check` und bei Änderungen am Testumfang `pnpm test:coverage` ausführen. Für lokale Markdown-Verweise genügt `python3 -B scripts/check-docs.py`. Bei Änderungen der Projektmetadaten die [Parserprüfung](docs/development/repository.md) ausführen. Dokumentiere ausgelassene Prüfungen im PR.
