# SVA Serviceportal

[![Portal CI](https://github.com/smart-village-solutions/sva-serviceportal/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/smart-village-solutions/sva-serviceportal/actions/workflows/ci.yml)
[![CodeQL](https://github.com/smart-village-solutions/sva-serviceportal/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/smart-village-solutions/sva-serviceportal/actions/workflows/codeql.yml)
[![Lizenz EUPL-1.2](https://img.shields.io/badge/Lizenz-EUPL--1.2-154b6d)](LICENSE)
[![publiccode.yml 0.8](https://img.shields.io/badge/publiccode.yml-0.8-005ea5)](publiccode.yml)
[![Node.js 24](https://img.shields.io/badge/Node.js-24-417e38)](.nvmrc)

Das **SVA Serviceportal** hilft Bürgerinnen, Bürgern und Unternehmen, die richtige Verwaltungsleistung für ihren Ort zu finden. Es zeigt zuständige Stellen, Öffnungszeiten, Gebühren und Fristen und führt direkt zu Formularen und Onlinediensten. Die Antragstellung erfolgt im verlinkten Fachverfahren.

**Entwicklungsstand** · Der erste Pilot ist für den Landkreis Havelland ausgelegt. Eine freigegebene Produktversion und eine Zertifizierung für dieses Portal stehen aus.

[Schnellstart](#schnellstart) · [Eigene Kommune einrichten](docs/development/file-operation.md) · [Mitwirken](CONTRIBUTING.md) · [Sicherheit melden](SECURITY.md)

## Schnellstart

Für die lokale Vorschau genügen Git, Node.js 24.15.0 und pnpm 10.32.1. Die Leistungsdaten sind synthetisch. Du brauchst weder einen API-Schlüssel noch ein Studio-Konto.

```sh
git clone https://github.com/smart-village-solutions/sva-serviceportal.git
cd sva-serviceportal
pnpm install --frozen-lockfile
pnpm dev
```

Öffne [das Portal auf deinem Rechner](http://127.0.0.1:5173), suche nach **Wohngeld** und wähle Rathenow. Wechsle anschließend über die Ortsleiste zu Falkensee. Vergleiche die zuständige Stelle und die angebotenen nächsten Schritte.

## Für Kommunen

- **Einstiege** über Freitext, A–Z, Themen für Privatpersonen und Unternehmen, Karte und Behördenverzeichnis.
- **Ortsbezug** für Gemeinden und Ortsteile, auch wenn die zuständige Stelle außerhalb des gewählten Ortes liegt.
- **Zugänglichkeit** mit Tastaturbedienung, einer Liste als Alternative zur Karte, Anzeigeoptionen und deutscher sowie englischer Oberfläche. Der Umfang übersetzter Fachdaten hängt von der Quelle ab.
- **Nachnutzung** über lokale JSON-Pakete für einzelne und mehrere Portale. Das [Konfigurationsformat](contracts/v1/README.md) trennt Gebiet, Navigation, Gestaltung und Hilfe von den Fachdaten.

Für echte Verwaltungsdaten benötigt der Portalserver einen freigegebenen Zugang zur SVA-BUS-API. Zugangsdaten gehören ausschließlich auf den Server. Das [Betriebshandbuch](docs/development/operations.md) beschreibt Testbetrieb und Wiederherstellung. Ein Studio-Anschluss ist als späterer Ausbau vorgesehen.

## Aufbau

| Verzeichnis | Aufgabe |
| --- | --- |
| [apps/portal](apps/portal) | Serverseitig gerenderte Oberfläche mit React, TypeScript und TanStack Start |
| [packages/bus](packages/bus) | Lesender BUS-Adapter, Validierung und Aufbereitung der Verwaltungsdaten |
| [packages/portal-config](packages/portal-config) | Portalauswahl, Paketprüfung, Gebiete und Gestaltung |
| [contracts](contracts/v1) | Schnittstellenvertrag und Beispiele |
| [tests](tests) · [ops](ops) | Browserprüfungen, Containerbetrieb und Wiederherstellung |

[Architektur und Entscheidungen](docs/architecture/overview.md) · [BUS-Daten und Karten](docs/architecture/bus.md) · [Auffindbarkeit und Crawler](docs/architecture/decisions/0005-auffindbarkeit.md) · [OpenSpec](openspec/README.md)

## Entwicklung und Qualität

```sh
pnpm exec playwright install --only-shell chromium
pnpm check
pnpm test:coverage
```

`pnpm check` prüft Spezifikationen, Codequalität, Typen, Modulgrenzen, Tests, Build und Browserwege. Unter Linux können [zusätzliche Systempakete](docs/development/getting-started.md) erforderlich sein. Die Testabdeckung der Modultests steht anschließend in `coverage/lcov.info`.

| Anliegen | Einstieg |
| --- | --- |
| Lokale Einrichtung und Hilfe | [Entwicklungsanleitung](docs/development/getting-started.md) · [Support](SUPPORT.md) |
| Änderungen vorschlagen | [Aufgaben](docs/development/backlog.md) · [Beiträge](CONTRIBUTING.md) · [Verhaltenskodex](CODE_OF_CONDUCT.md) |
| Qualität beurteilen | [Browserfälle](docs/testing/e2e-scenarios.md) · [Technische TSA-Probe](docs/testing/tsa.md) · [Abschlusskriterien](docs/development/definition-of-done.md) |
| Prüfung und Freigabe | [GitHub und SonarQube Cloud](docs/development/repository.md) · [Releaseverfahren](docs/development/release.md) · [Änderungen](CHANGELOG.md) |
| Risiken und Schutzmaßnahmen | [Sicherheit](SECURITY.md) · [Schutzgrenzen](docs/security/README.md) · [Pilotnachweise](docs/compliance/README.md) |

## Lizenz und Datenquellen

Der Projektcode steht unter der [European Union Public Licence 1.2](LICENSE) ([deutsche Fassung](https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX%3A32017D0863)). Für externe Daten, Karten, Schriften, Bilder und Bibliotheken gelten die jeweiligen [Quellen- und Lizenzhinweise](THIRD_PARTY.md).

SPDX-License-Identifier: `EUPL-1.2`
