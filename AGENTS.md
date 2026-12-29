# Arbeitsregeln für das SVA Serviceportal

Diese Hinweise gelten für das gesamte Repository. Lies zu Beginn die [README](README.md), den [Architekturüberblick](docs/architecture/overview.md) und die betroffenen Spezifikationen. Prüfe den Arbeitsbaum und erhalte Änderungen anderer Beteiligter.

## Produktgrenzen

- Das Portal unterstützt öffentliche Recherche ohne Anmeldung. Es führt zu externen Diensten, Formularen und Kontakten. Eigene Anträge, Konten, Bezahlung und Vorgangsverwaltung liegen außerhalb der ersten Version.
- D1 verwendet lokale JSON-Pakete. Das SVA Studio kann später denselben Vertrag für D2 verwenden. Die Studio-Anwendung gehört ins Studio-Repository. Kommunale Fachdaten werden im Quellsystem gepflegt.
- Verwende ausschließlich die serverseitige SVA-BUS-API für Verwaltungsdaten. Kein Direktzugriff auf Landesschnittstellen. Verwende für Entwicklung und Tests standardmäßig synthetische Daten.
- Trenne Portal, Gebiet und zuständige Stelle. Bei Ortswechsel müssen alle örtlichen Informationen gemeinsam wechseln. Verwirf verspätete Antworten des vorigen Kontexts.

## Vorgehen

1. Ordne die Änderung einer Aufgabe zu. Beschreibe Ausgangslage, erwartbares Verhalten und passende [Testfälle](docs/testing/e2e-scenarios.md). Kläre widersprüchliche Anforderungen vor der Umsetzung.
2. Nutze für neue Funktionen und Vertragsänderungen [OpenSpec](openspec/README.md). Dokumentiere dauerhafte Architekturentscheidungen in [ADRs](docs/architecture/decisions/README.md).
3. Arbeite in kleinen, prüfbaren Änderungen. Halte öffentliche Texte deutsch, die Bedienung tastaturzugänglich und Mobilansichten vollständig. Beachte die [Entwicklungsregeln](docs/development/coding-standards.md).
4. Prüfe die [Abschlusskriterien](docs/development/definition-of-done.md). Nenne ausgeführte Prüfungen, Ergebnisse und Lücken. Ein Entwurf, ein geprüfter Build und eine Betriebsfreigabe sind unterschiedliche Stände.

## Vertraulichkeit

Keine Schlüsselwerte ausgeben, keine privaten Notizen, Kundenunterlagen, Entwurfslinks oder Originalantworten in Git übernehmen. Lokale Umgebungsdateien erhalten. Bei einem Sicherheitsbefund [vertraulich melden](SECURITY.md). Veröffentlichung, externe Übertragung, Merge und Deployment nur im ausdrücklich beauftragten Umfang.

## Konkrete Projektbefehle

- Nutze Node gemäß `.nvmrc` und die pnpm-Version aus `package.json`. Installiere mit `pnpm install --frozen-lockfile`. Verändere die Lockdatei nur bei beabsichtigten Abhängigkeitsänderungen.
- Die TanStack-Anwendung liegt unter `apps/portal`, der SVA-BUS-Adapter unter `packages/bus`. Importiere den Adapter ausschließlich in serverseitigem Code. Bearbeite `routeTree.gen.ts` nicht manuell.
- Prüfe die [Aufgaben](docs/development/backlog.md) und den [Git-Workflow](docs/development/workflow.md). Führe für Anwendungsänderungen `pnpm check` aus. Verwende `pnpm test:bus` nur bei autorisiertem Live-Abgleich.
- Trenne Designfreigabe, funktionale Implementierung und fachliche Abnahme. Dokumentiere Lücken bei Datenfeldern, Barrierefreiheit und Tests ausdrücklich.

## Interne Prüfung

Arbeite nach dem [Review- und Freigabeverfahren](docs/development/release.md). Trenne Umsetzung, Gegenprüfung und Freigabeentscheidung. Dokumentiere auch fehlgeschlagene Gegenproben. Eine eigene Prüfung darf nicht als unabhängiges Review ausgewiesen werden. Die Projektleitung trifft die Freigabeentscheidung.
