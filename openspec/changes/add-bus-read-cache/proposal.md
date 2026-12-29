## Why

SP-019 reduziert wiederholte BUS-Abrufe, die das gemeinsame Kontingent einer Installation belasten.

## What Changes

Ein optionaler Speicher hält geprüfte Fachdaten je Portalversion. Datei und Push unterstützen dieselben Fristen.

## Capabilities

### New Capabilities
- `bus-read-cache` für begrenzte serverseitige Wiederverwendung.

## Impact

Serveradapter, Konfigurationsvertrag, interne Metriken und E2E-08.
