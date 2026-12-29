## Why

SP-011 benötigt getrennte Nachweise für reproduzierbare Browserwege und aktuelle Zuständigkeiten und Verweise.

## What Changes

Ein eigener lesender Vergleich prüft datierte Referenzfälle über SVA-BUS. Lokale HTTP-Fälle simulieren Änderungen und Störungen. Die Browsertests prüfen die Weitergabe von Leistungslinks und die Korrektur von Suchbegriffen.

## Capabilities

### New Capabilities
- `bus-reference-check` für die getrennte Prüfung der Quelldaten

## Impact

Serveradapter, lokales Prüfskript, Testdienst und Browserfälle. Der Live-Lauf bleibt außerhalb von CI.
