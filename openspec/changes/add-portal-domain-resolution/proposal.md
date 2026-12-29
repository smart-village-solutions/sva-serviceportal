## Why

SP-005 muss mehrere lokale Portale trennen. Bisher liefert die Vorschau für jeden Host dieselben Texte und denselben Gebietskontext.

## What Changes

Die Anwendung prüft die Domain am Servereingang. Konfiguration, Gebiete und BUS-Zugang werden pro Portal gebunden. Der lokale Start bleibt ohne Schlüssel möglich.

## Capabilities

### New Capabilities
- `portal-routing` für die serverseitige Zuordnung jeder Anfrage

## Impact

Portalserver, Konfigurationspaket, lokale Beispieldaten, Browser- und HTTP-Tests. Kein Studio-Empfang.
