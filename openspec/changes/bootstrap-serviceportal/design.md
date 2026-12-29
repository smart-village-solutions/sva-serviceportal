## Context

Das erste Portal läuft eigenständig. Der spätere Betrieb weiterer Portale bleibt möglich.

## Goals / Non-Goals

Ziel ist eine reproduzierbare Recherche. Ausgeschlossen sind Veröffentlichung aus dem Studio, Produktivbetrieb und Antragsbearbeitung.

## Decisions

Ein pnpm-Workspace verbindet die SSR-Anwendung mit einem ausschließlich serverseitigen, typisierten Adapter. Die Anwendung gibt nur ausgewählte Felder weiter. Das lokale Modell ersetzt den Transport und prüft dieselben Antwortschemata. Die feste SVA-Adresse verhindert, dass der Browser das Ziel für den Schlüssel bestimmt.

## Risks / Trade-offs

Beispieldaten decken nicht die gesamte BUS-Feldvielfalt ab. Deshalb erfolgt getrennt eine lesende Vertragsprüfung. Bei Problemen zurück auf den Fixture-Modus wechseln.
