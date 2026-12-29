## Context

Die gemeinsame Nutzlast ist unabhängig vom Transport. OpenAPI referenziert die JSON-Schemata. Ein freier Zielserver im Produktivadapter würde dessen feste Herkunft aufweichen.

## Decisions

Die Tests starten einen eigenen lokalen HTTP-Dienst. Nur der Testprozess lenkt die festgelegte API dorthin um. Testdaten und Zeitverhalten bleiben reproduzierbar. Die Anwendung erhält keine neue Einstellung für beliebige API-Adressen.

## Risks

Vertragstests ersetzen weder die persistente Aktivierung noch den Test gegen beide realen Anwendungen. Ein Live-Abgleich bleibt getrennt.
