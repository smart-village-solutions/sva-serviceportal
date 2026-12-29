# 0002 · Technologie-Stack

**Stand** · Beschlossen am 28.12.2026 für die erste Ausbaustufe. Die Lockdatei bestimmt den exakten Abhängigkeitsbaum. Versionswechsel erfolgen über geprüfte Pull Requests.

| Baustein | Startversion und Lizenz | Entscheidung |
| --- | --- | --- |
| Node.js und pnpm | 24.15.0 und 10.32.1, MIT | Eine Laufzeit, ein Workspace und eine Lockdatei |
| TypeScript | 5.9.3, Apache-2.0 | Strikte Typen und geprüfte Indexzugriffe |
| React und React DOM | 19.3.1, MIT | Gemeinsame, serverseitig darstellbare Komponenten |
| TanStack Start und Router | 1.170.3 und 1.172.1, MIT | Direkte Seitenaufrufe und typisierte Serverfunktionen. IDs bleiben in URL und Formular Zeichenketten. |
| Vite | 8.4.6, MIT | Entwicklung und getrennter Client- und Serverbuild |
| KERN UX Native | 2.10.1, EUPL-1.2 | Lokale Styles und Schaltflächen, semantische HTML-Formulare. Jede Ansicht zusätzlich manuell prüfen. |
| Zod | 4.6.7, MIT | Prüfung der tatsächlich verwendeten Felder an Eingabe- und API-Grenzen |
| Biome | 2.6.12, MIT oder Apache-2.0 | Gemeinsame Formatierung und statische Prüfung |
| Vitest, Playwright, axe-core | 4.1.12, 1.66.1, Integration 4.14.1 | Unit- und Browserprüfung. Vitest unter MIT, Playwright unter Apache-2.0, axe-core unter MPL-2.0. |
| OpenSpec | 1.2.0, MIT | Versionierte Anforderungen und Änderungen |

## Alternativen und Folgen

Für zwei Pakete lässt sich die vollständige Prüfkette mit pnpm ausführen. Nx wird erst neu bewertet, wenn der Projektgraph oder die Laufzeit selektive Builds rechtfertigt. Eine reine Browseranwendung würde eine zusätzliche Servergrenze für Zugangsdaten benötigen. Start liefert diese im selben Projekt.

Die Studio-Schnittstelle wird separat mit OpenAPI und JSON Schema beschrieben. Das geplante Betriebsprofil bleibt ein portables OCI-Image für eine dedizierte Installation mit Compose. Mehrmandantenbetrieb und Studio-Anbindung sind eigenständige Arbeitspakete.

Der lokale Durchstich umfasst Suche, Gebietswechsel und Serverzugriff. Er belegt weder vollständige KERN-Konformität noch die Zugänglichkeit aller späteren Seiten. Vor einer Veröffentlichung sind auch transitive Abhängigkeiten, Schriften und Assets zu prüfen.
