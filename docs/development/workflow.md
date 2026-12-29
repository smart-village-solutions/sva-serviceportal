# Entwicklungs- und Git-Workflow

Der Hauptzweig heißt `main`. Pro fachlichem Ergebnis gibt es eine Aufgabe, einen kurzen Themenzweig und einen Pull Request. Die [Aufgabenübersicht](backlog.md) ist der lokale Einstieg. Nach Veröffentlichung führt die zugeordnete GitHub-Aufgabe die laufende Diskussion.

1. Aufgabe mit Abnahmekriterien, betroffenen Testfällen, Abhängigkeiten und Zuständigkeit vorbereiten. Vertrauliche Informationen bleiben im internen System.
2. Bei vorhandenem Remote-Stand `git fetch origin` und `git switch -c feat/sp-004-location origin/main` verwenden. Weitere Präfixe sind `fix/`, `docs/` und `chore/`.
3. Für Funktionen und geänderte Verträge einen [OpenSpec-Change](../../openspec/README.md) anlegen. Entscheidungsbedarf vor der Umsetzung klären.
4. Kleine Commits mit verständlichem Zweck erstellen. Nur eigene Pfade stagen. Vor dem Review `git diff --cached --check` und `pnpm check` ausführen.
5. Im Pull Request Aufgabe, Auswirkungen, Abnahme, offene Risiken und Rückweg dokumentieren. Für die interne Prüfung gilt das [Review- und Freigabeverfahren](release.md). GitHub Actions führt `verify` bei Pull Requests und Änderungen an main aus.
6. Erst nach Freigabe und erfolgreichen Prüfungen zusammenführen. Fachlich übernommene Änderungen archivieren und den Aufgabenstatus aktualisieren. Die Betriebsfreigabe erfolgt gesondert.

Die Workflow-Datei richtet keine geschützten Branches ein. Nach der ersten Veröffentlichung muss die Repository-Administration den Pflichtcheck nach dem ersten erfolgreichen Lauf einrichten. Im aktuellen Teammodell sind Pull Request und dokumentierte Entscheidung vorgesehen. Eine verpflichtende Zustimmung eines weiteren Kontos würde den eigenen Pull Request blockieren.
