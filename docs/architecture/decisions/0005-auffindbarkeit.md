# 0005 Öffentliche Adressen und Auffindbarkeit

## Problem

Ortsauswahl, Suche und A–Z erzeugen verschiedene Einstiege für dieselbe Auskunft. Kommunen können unterschiedliche Stellen und Onlinedienste zuordnen.

## Entscheidung

Der Server erzeugt HTML und Metadaten aus derselben Auskunft. Beispiel für einen dauerhaften Pfad ist `/de/orte/3-musterstadt/leistungen/123-anmeldung/`. Die ID entscheidet, auch wenn sich der Name ändert. Bisherige Abfragelinks behalten den Rückweg. Der Canonical-Link enthält keine Suchreferenz. Stellen sind über `#stelle-ID` im jeweiligen Leistungskontext erreichbar. Eigenständige Standortprofile unter `/de/behoerden/123/` setzen einen Eintrag im jeweiligen Gebietsverzeichnis voraus.

Bei Ortsteilen mit ausgewiesener Gemeinde vergleicht der Server beide vollständigen Auskünfte parallel. Nur gleiche Ergebnisse einschließlich Stellen, Diensten und Formularen dürfen auf die Gemeinde verweisen. Die interne Kartenkennung bleibt beim Vergleich außen vor. Eine fehlende oder gestörte Vergleichsauskunft lässt die Ortsadresse bestehen. Der Direktlink bewahrt die gewählte Ortsansicht.

Für deutsche Fachinhalte ist die deutsche Fassung maßgeblich. Eine englische Bedienoberfläche allein begründet keine englische Leistungsübersetzung. Nur eindeutige Zeitintervalle werden strukturiert. Für Stellen mit unklarer Rechtsform wird der allgemeine Organisationstyp verwendet.

## Alternativen und Folgen

Eine einzige URL je Leistung würde örtliche Unterschiede verdecken. Eine vollständige Kombination von Orten und Leistungen wäre teuer und enthielte ungeprüfte Varianten. Die Sitemap führt deshalb den zentralen BUS-Katalog und die Ortseinstiege mit ihren verlinkten A–Z-Verzeichnissen auf. Bei vorgeschalteter Ortspflicht entfällt der zentrale Katalog. Zeitgleiche Sitemap-Anfragen teilen einen Aufbau je Ursprung für bis zu eine Stunde. Bei Fehlern oder über 50.000 URLs folgt HTTP 503. Vor Überschreiten dieser Grenze ist eine Aufteilung nötig.

Der Vergleich benötigt bei Ortsteilen zusätzliche BUS-Aufrufe. Bei Einführung die Antwortzeiten und Fehler beobachten. Die [Portalregeln](../../../contracts/v1/README.md) ermöglichen die Rücknahme der Indexfreigabe. Bereits erfasste Inhalte können bei Dritten fortbestehen.

## Nachweise

Die [Browserfälle](../../testing/e2e-scenarios.md) und die Tests in `tests/discovery.spec.ts` und `apps/portal/src/seo.test.ts` prüfen die Umsetzung. Externe Indexierung und unabhängige Abnahme stehen aus.
