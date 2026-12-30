## Why

Der Dateibetrieb benötigt eine erreichbare Teststufe und eine kontrollierte Rückkehr bei Fehlern.

## What Changes

- OCI-Image, Proxy und Indexierungssperre im Testbetrieb
- Interne Messwerte und tägliche Referenzprüfung
- Freigabeprüfung, Wiederanlauf und Rückkehrprobe mit unverändertem Compose-Dateisatz
- Erweiterte Lastprobe und isolierte SMTP-Zustellprobe für Alarm, Entwarnung und Fehlermeldung

## Capabilities

### New Capabilities

- `operations` für Testbetrieb und Freigabe

## Impact

Laufzeit, Compose, Monitoring, Releaseworkflow und Betriebsdokumentation.
