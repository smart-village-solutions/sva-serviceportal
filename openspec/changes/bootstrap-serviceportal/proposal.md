## Why

Ein reproduzierbarer Einstieg soll die erste Suche ohne Zugangsdaten erlauben. Die öffentliche Anwendung benötigt eine kontrollierte Grenze zum SVA-BUS-Server.

## What Changes

- Portal und Adapter als getrennte Pakete mit gemeinsamem Build und automatischen Tests einrichten.
- Einen durchgängigen Suchweg mit lokalen Beispielen und explizitem Live-Modus bereitstellen.

## Capabilities

### New Capabilities
- `portal-foundation`: Serverseitige Recherche, überprüfbare Fehlerzustände und Qualitätssicherung.

### Modified Capabilities

Keine.

## Impact

Betroffen sind das Portal-Repository und die CI. Der bestehende SVA-Server bleibt unverändert.
