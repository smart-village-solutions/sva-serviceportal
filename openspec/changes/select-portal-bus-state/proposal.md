## Why

Für SP-018 muss die Stellenabfrage das Bundesland des jeweiligen Portals verwenden. Eine Gebiets-ID allein genügt bei der SVA-BUS-API nicht.

## What Changes

Der Server erlaubt je Portal Sachsen-Anhalt oder Brandenburg. Bestehende Installationen behalten Brandenburg als Standard.

## Capabilities

### New Capabilities

- `bus-state` legt die Länderkennung des serverseitigen BUS-Zugangs fest.

## Impact

Serverseitige Portalauswahl, BUS-Transport und Fehlerdiagnose. Keine Änderung des JSON-Paketformats.
