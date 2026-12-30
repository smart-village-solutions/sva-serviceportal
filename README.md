# SVA Serviceportal

[![Portal CI](https://github.com/smart-village-solutions/sva-serviceportal/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/smart-village-solutions/sva-serviceportal/actions/workflows/ci.yml)
[![CodeQL](https://github.com/smart-village-solutions/sva-serviceportal/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/smart-village-solutions/sva-serviceportal/actions/workflows/codeql.yml)
[![Lizenz EUPL-1.2](https://img.shields.io/badge/Lizenz-EUPL--1.2-154b6d)](LICENSE)
[![publiccode.yml 0.8](https://img.shields.io/badge/publiccode.yml-0.8-005ea5)](publiccode.yml)
[![Node.js 24](https://img.shields.io/badge/Node.js-24-417e38)](.nvmrc)

Das **SVA Serviceportal** ist eine serverseitig gerenderte TanStack-Start-Anwendung für die kommunale Leistungsrecherche. Ein Node-Prozess bedient mehrere Domains. Lokale JSON-Pakete bestimmen Portal und Gebietsraum. Verwaltungsdaten kommen über den serverseitigen SVA-BUS-Adapter. Die Antragstellung bleibt im externen Fachverfahren.

**Stand** · Dateibetrieb (D1) mit OCI-Image und Docker Compose. Pilot für Havelland, noch keine Produktfreigabe oder Zertifizierung. Die öffentliche Recherche funktioniert anonym. OIDC und SQLite-Profile sind optionale Erweiterungen im Test. Der Studio-Anschluss (D2) ist geplant.

| Aufgabe | Einstieg |
| --- | --- |
| Lokal entwickeln und Fehler nachstellen | [Einrichtung und Testauswahl](docs/development/getting-started.md) · [Anfrageweg im Code](docs/architecture/overview.md) |
| Ein Portal konfigurieren oder zurücksetzen | [Dateibetrieb](docs/development/file-operation.md) · [Vertrag v1](contracts/v1/README.md) |
| Einen Host einrichten und prüfen | [Betrieb und Wiederherstellung](docs/development/operations.md) · [Releaseverfahren](docs/development/release.md) |
| Eine Störung eingrenzen | [Diagnose nach Symptom](docs/development/operations.md#störungen-eingrenzen) · [Messwerte und Alarme](docs/development/monitoring.md) |

## Schnellstart

Mit Git, Node.js gemäß [.nvmrc](.nvmrc) und pnpm gemäß [package.json](package.json) in einer frischen Arbeitskopie starten.

```sh
git clone https://github.com/smart-village-solutions/sva-serviceportal.git
cd sva-serviceportal
pnpm install --frozen-lockfile
BUS_DATA_MODE=fixture pnpm dev
```

Der Entwicklungsserver bindet standardmäßig an [127.0.0.1:5173](http://127.0.0.1:5173). Die eingebaute Vorschau benötigt weder API-Schlüssel noch Studio. Für einen reproduzierbaren Test mit mehreren Domains siehe [lokale Aktivierung](docs/development/file-operation.md#erste-einrichtung).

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

`pnpm check` prüft Spezifikationen, Codequalität, Typen, Modulgrenzen, Tests, Build und Browserwege. Unter Linux können [zusätzliche Systempakete](docs/development/getting-started.md) erforderlich sein. Der separate Lauf `pnpm test:coverage` schreibt die Abdeckung der Vitest-Tests nach `coverage/lcov.info`.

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
