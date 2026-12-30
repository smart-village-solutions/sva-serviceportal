# Repository einrichten und prüfen

## Erste Veröffentlichung

Die Projektleitung gibt Umfang und Ziel vorab frei. Für ein leeres GitHub-Repository zuerst einen minimalen Basisstand mit Lizenz als `main` veröffentlichen. Danach den geprüften Themenzweig übertragen und den ersten Pull Request gegen diese Basis öffnen. Keine weiteren lokalen Zweige oder privaten Konfigurationen hochladen.

- In GitHub die Beschreibung, die Themen und die Verweise auf [Support](../../SUPPORT.md) und [Sicherheit](../../SECURITY.md) prüfen. Die zuständige Rolle bestätigt vorab, dass vertrauliche Meldungen das benannte Postfach erreichen.
- Den [CI-Workflow](../../.github/workflows/ci.yml) und [CodeQL](../../.github/workflows/codeql.yml) auf dem ersten PR prüfen. Bei parallelem CodeQL-Standardsetup die Analyseart in GitHub abstimmen. Für Forks bleiben die normalen Tests ohne Projektschlüssel nutzbar.
- Nach dem ersten erfolgreichen Lauf die tatsächlich angezeigten Checks für `main` als Pflichtprüfungen einrichten. PRs verlangen, Force-Push und Löschung des Hauptzweigs sperren. Im aktuellen Teammodell dokumentiert die Projektleitung die Entscheidung gemäß [Reviewverfahren](release.md).
- Dependabot prüft pnpm, GitHub Actions und Docker wöchentlich. Reguläre Versionsupdates für GitHub Actions werden in einem gemeinsamen Pull Request geprüft. Sicherheitsupdates bleiben separat. Automatisches Zusammenführen ist nicht vorgesehen. Vor dem ersten Release die geschützten Umgebungen, Runner und den Trivy-Digest gemäß Betriebsanleitung einrichten.

## SonarQube Cloud

Der Job `sonar` ist an `SONAR_ENABLED=true` und die Herkunft des Laufs gebunden. Die tatsächliche Aktivierung in den Repository-Einstellungen prüfen. Die [Vorgaben](../../sonar-project.properties) orientieren sich an der Organisation des SVA Studio. Vor der ersten Übertragung abgleichen.

1. Das GitHub-Repository nach Freigabe über die SonarQube-Cloud-App importieren. Organisation `smart-village-app` und Projektkennung `smart-village-solutions_sva-serviceportal` bestätigen oder die Konfiguration anpassen. Hauptzweig und Projektsichtbarkeit prüfen.
2. CI-basierte Analyse wählen und die parallele automatische Analyse deaktivieren. Nach Möglichkeit ein auf das Projekt beschränktes Organisationstoken verwenden. Falls der Tarif das nicht unterstützt, ein separates persönliches Token mit den nötigen Rechten einsetzen. Das Token nur als Actions-Secret `SONAR_TOKEN` hinterlegen. Die Repository-Variable `SONAR_ENABLED` anschließend auf `true` setzen.
3. Den ersten vollständigen Lauf auf `main` prüfen. Bei einem neuen Repository mit minimaler Basis ist der Workflow dort erst nach Aufnahme des ersten PRs verfügbar. Danach einen internen Test-PR öffnen. Import der LCOV-Datei, PR-Anmerkungen und Quality Gate kontrollieren. Erst nach erfolgreicher Zuordnung ein [Statusbadge](https://docs.sonarsource.com/sonarqube-cloud) aus dem Projekt übernehmen.
4. Zum Abschalten die Variable entfernen und bei Bedarf das Token widerrufen. Kein Geheimnis als Workflow-Input, Repository-Variable oder im Quellcode speichern.

Der Scan läuft auf einem getrennten Runner mit vollständiger Historie und dem Artefakt `unit-coverage` desselben Laufs mit `coverage/lcov.info` und `coverage/python.xml`. Er erhält keine BUS-Zugänge. Beiträge aus Forks und von Dependabot bleiben vom Scan ausgenommen. Das Quality Gate lässt den aktivierten Job bei einem negativen Ergebnis fehlschlagen. Den optionalen Job nicht als einzigen Nachweis für externe Beiträge verwenden.

## Lokale Gegenprüfung

`pnpm check` deckt einen Teil des Jobs `verify` ab. Zusätzlich prüft dieser die generierte Routendatei und erzeugt zwei Coverage-Berichte. [Vitest](../../package.json) verlangt jeweils mindestens 80,01 % für Zeilen, Anweisungen, Funktionen und Zweige. Die Python-Tests und die [isolierte SMTP-Probe](monitoring.md#lokale-zustellprobe) am lokalen CI-Image laufen mit Branch-Coverage. Beide Läufe fließen in denselben XML-Bericht ein. Die folgenden Befehle führen sie ohne Bericht aus. `metadata` prüft publiccode, Dokumentationspfade und Workflows. Der [Proxy-Scan](operations.md#proxy-aktualisieren-und-zurücksetzen) läuft im separaten Job `proxy`.

```sh
pnpm check
git diff --exit-code -- apps/portal/src/routeTree.gen.ts
pnpm test:coverage
python3 -B scripts/check-docs.py
python3 -B -m unittest discover -s ops/release
go install github.com/publiccodeyml/libpubliccode/v5/publiccode-parser@v5.6.0
publiccode-parser -no-network -warnings-as-errors -path . publiccode.yml
go run github.com/rhysd/actionlint/cmd/actionlint@v1.7.10
```

Der [publiccode-Parser](https://github.com/publiccodeyml/libpubliccode) prüft Struktur, Semantik und lokale Dateipfade. Die Erreichbarkeit externer URLs bleibt außerhalb dieses Laufs. Die Markdown-Prüfung prüft lokale Pfade ohne Anker. Der LCOV-Bericht misst die Vitest-Läufe. Browserprüfungen und manuelle Prüfungen werden getrennt ausgewiesen.

[Anleitung zur GitHub-Integration von SonarQube Cloud](https://docs.sonarsource.com/sonarqube-cloud/advanced-setup/ci-based-analysis/github-actions-for-sonarcloud)
