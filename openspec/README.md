# Änderungen mit OpenSpec

Nutze OpenSpec für neue fachliche Fähigkeiten, Änderungen an Schnittstellen, Sicherheitsgrenzen oder mehrere Module betreffende Verhaltensänderungen. Für reine Textpflege und kleine Korrekturen am bereits beschriebenen Verhalten reichen Aufgabe, Änderung und passender Nachweis.

1. Bestehende Änderungen mit `pnpm exec openspec list` und vorhandene Spezifikationen mit `pnpm exec openspec list --specs` prüfen.
2. Einen sprechenden Namen wählen, etwa `add-location-selection`. Erst bei beauftragter Umsetzung mit `pnpm exec openspec new change add-location-selection` beginnen.
3. Ziel und Grenzen im Vorschlag, Anforderungen und beobachtbare Szenarien in den Spezifikationen, technische Entscheidungen im Entwurf und prüfbare Schritte in der Aufgabenliste festhalten.
4. Mit `pnpm exec openspec validate add-location-selection --strict` prüfen. Offene Produktentscheidungen vor der Umsetzung klären.
5. Tests und [Abschlusskriterien](../docs/development/definition-of-done.md) nachweisen. Erst nach fachlicher Übernahme archivieren und die aktualisierten Spezifikationen prüfen.

Änderungen liegen unter `changes/`, gültige Spezifikationen unter `specs/`. Der [erste Change](changes/bootstrap-serviceportal/proposal.md) liegt zum Review vor. `pnpm spec:check` prüft alle Spezifikationen und offenen Änderungen.
