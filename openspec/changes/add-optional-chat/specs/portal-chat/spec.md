## ADDED Requirements

### Requirement: Optionaler Bürgerassistent
Das Portal SHALL einen konfigurierten Chat nur auf ausdrücklichen Aufruf als externe Ansicht laden.

#### Scenario: Öffnen und schließen
- **WHEN** eine Person den Chat öffnet
- **THEN** erscheint genau eine eingebettete Ansicht ohne Portalparameter und Referrer und beim Schließen bleibt die Seite erhalten

#### Scenario: Fehlende Konfiguration
- **WHEN** die Kommune keinen Chat eingerichtet hat
- **THEN** erscheinen weder der Auslöser noch externe Chatabrufe
