# Review und Releases im kleinen Team

## Entscheidung und Nachweis

Die Projektleitung entscheidet über den Umfang, die Annahme dokumentierter Restrisiken und die Freigabe. Umsetzung und Prüfung sind getrennte Arbeitsschritte. Solange keine weitere prüfende Person verfügbar ist, gilt das folgende Verfahren.

1. Den Stand mit Commit, Aufgabe, erwarteter Wirkung und Abnahmekriterien fixieren. Ungeprüfte Änderungen danach separat behandeln.
2. In einem zweiten Durchgang gegen die Anforderungen prüfen. Zuerst eine Gegenprobe festlegen, dann Diff, Verträge, Fehlersituationen und Auswirkungen auf andere Portale untersuchen. Ergebnisse mit Befehlen, Soll und Ist belegen. Eine automatisierte oder selbst vorgenommene Prüfung als solche kennzeichnen.
3. Befunde nach Auswirkung einordnen. Eine falsche Zuordnung, ein offengelegtes Geheimnis, unberechtigter Zugriff oder ein fehlgeschlagenes Pflichtkriterium blockiert die betroffene Freigabe. Nach Korrekturen die Gegenprobe wiederholen. Offene Restarbeiten brauchen eine Aufgabe, eine verantwortliche Rolle und einen Prüftermin oder eine benannte Etappe.
4. Die Projektleitung entscheidet für genau diesen Stand zwischen Freigabe, begrenzter Freigabe mit Auflagen und Rückstellung. Umfang, Begründung und Datum an der Aufgabe festhalten. Die eigene Prüfung zählt nicht als unabhängige Begutachtung. Eine zweite menschliche PR-Zustimmung ist im aktuellen Teammodell keine Voraussetzung.
5. Zusammenführen, Veröffentlichen und Ausrollen erfolgen jeweils nur im autorisierten Umfang. Eine Änderung nach der Prüfung erfordert einen erneuten Abgleich.

## Versions- und Vertragsregeln

Vor dem stabilen Produktstand verwenden wir 0.x.y. Der erste abgenommene Funktionsumfang bildet 1.0.0. Korrekturen erhöhen die Patch-Version, kompatible Erweiterungen die Minor-Version und inkompatible Änderungen die Major-Version. Kandidaten erhalten beispielsweise den Zusatz `-rc.1`. Tags werden nicht umgehängt. Der Release-Eintrag nennt Commit, Änderungen, Migrationsbedarf, Konfigurationsversion, bekannte Einschränkungen und Rückweg.

Portal und Studio dürfen unabhängig ausgeliefert werden. Der Konfigurationsvertrag führt eine eigene Schema-Version. Neue optionale Felder erfordern einen Vertragstest mit der vorherigen Fassung. Eine inkompatible Version wird vor Aktivierung abgewiesen. Vor dem Löschen eines Feldes müssen Migration und Rückfall auf die letzte gültige Fassung erprobt sein.

## Prüfstufen

| Stufe | Mindestnachweis |
| --- | --- |
| Lokale Änderung | Aufgabe, Diff, passende Negativprobe, `pnpm check` für Softwareänderungen oder dokumentierte Link- und Inhaltsprüfung für reine Textpflege |
| Integration | Review-Protokoll, erfolgreicher Check für den Zielstand und dokumentierte Entscheidung. Bei Nutzung von GitHub den Check `verify` für den konkreten Commit prüfen. |
| Release-Kandidat | Reproduzierbarer Build, betroffene Verträge und alle P0-Wege, manuelle Zugänglichkeitsprüfung, Lizenz- und Abhängigkeitsprüfung, getesteter Rückweg |
| Pilotbetrieb | Vollständige Pilotabnahme einschließlich P1, freigegebene Daten und Dienstziele, Sicherheits- und Betriebsnachweise, Rücksetzprobe und ausdrückliche Betriebsfreigabe |

## Technische Schulden

Jede vertagte Arbeit bekommt Kennung, Auswirkung, Entscheidung, Verantwortungsbereich und Fälligkeit. Vor der nächsten betroffenen Änderung und vor einem Release erneut bewerten. Probleme mit vertraulichen Daten ausschließlich über den geschützten Meldeweg führen. Öffentliche Tickets enthalten nur allgemein freigegebene Informationen.

## Prüfung des Portal-Proxys

Für SP-011 baut der CI-Job `proxy` das Nginx-Image mit aktuellen Systempaketen und prüft es auf hohe und kritische Schwachstellen. Der Release-Job wiederholt die Prüfung und verwendet dieses lokale Proxy-Image für die Containerprobe. Das Proxy-Image wird separat [bereitgestellt und zurückgesetzt](operations.md#proxy-aktualisieren-und-zurücksetzen). Die Veröffentlichung des Portal-Images aktualisiert den Proxy auf dem Zielhost nicht.

## Release-Kandidat und Testbetrieb

Der [Workflow](../../.github/workflows/release.yml) wird an einem geschützten `main` im Ursprungsprojekt manuell gestartet. Der Start benötigt einen Auftrag für die Veröffentlichung des Images, der SBOM und der Signatur sowie für die anschließende Testbereitstellung. Auch Berichte und Signaturprotokolle können öffentlich einsehbar sein. Nur synthetische Daten verwenden.

1. Vor dem ersten Lauf die Repository-Variable `TRIVY_IMAGE` auf ein geprüftes `aquasec/trivy@sha256:…` setzen. Die Umgebung `release` und bei automatischer Bereitstellung auch `portal-test` auf den geschützten Hauptzweig beschränken. Die Umgebung `release` mit einer Freigabe vor Veröffentlichung absichern.
2. Bei `rollout=runner` die dedizierte Runner-Gruppe `portal-test` mit gleichnamigem Label ausschließlich für `smart-village-solutions/sva-serviceportal/.github/workflows/release.yml@refs/heads/main` freigeben. Falls diese Einschränkung fehlt, keinen Runner verbinden. Auf dem isolierten Testhost gibt es weder Produktionszugänge noch einen Checkout aus dem Workflow. Der Runner führt nur das vorinstallierte Werkzeug aus.
3. Der Prüfjob führt die vollständigen Tests des Quellstands aus, baut ein Image, prüft es mit `ops/probe.mjs` und scannt dasselbe exportierte Image. Die Lizenzliste, das Abhängigkeitsaudit, die CycloneDX-SBOM und die Trivy-Berichte stehen unter `reports`. Vor der Freigabe Lizenzpflichten und unbekannte Komponenten einzeln prüfen. Hohe und kritische Treffer im Audit, Image- oder Lizenzscan sperren die Veröffentlichung. Für Sicherheitsbefunde gelten als interne Behebungsziele ab Bekanntwerden 24 Stunden bei kritischen, sieben Tage bei hohen, 30 Tage bei mittleren und 90 Tage bei niedrigen Befunden. Akute Gefahren sofort eindämmen und vertraulich melden.
4. Der Veröffentlichungsjob prüft die Image-ID nach dem Import. Er veröffentlicht den Stand in GHCR, attestiert die SBOM und signiert den Digest mit Cosign. Workflow-Lauf, Commit, Version, Digest, Prüfberichte und Testprotokoll gemeinsam archivieren. Mit `rollout=runner` folgt der automatische Testrollout. Bei `rollout=manual-ssh` endet der Workflow nach dem signierten Image. Die Betriebsrolle prüft Signatur und Digest vor der Übernahme, gleicht Image-ID und Revision mit dem Prüfbericht ab und nimmt den Kandidaten parallel zum bestehenden Dienst in Betrieb. Den vorherigen Dienst bis zum Abschluss der externen Prüfung bereithalten. Getrennte Anmeldewege und Profilzustand erhalten. Proxy und Scrape-Ziel gemeinsam umschalten, externen HTTPS-Abruf, Login, Bereitschaft und Metriken prüfen und bei Abweichung beide Ziele zurückstellen. Ergebnis und Digest separat dokumentieren. Ein fehlgeschlagener Test bleibt auch nach erfolgreicher Rückkehr rot.

## Betrieb auf einem Zielhost

[rollout.py](../../ops/release/rollout.py) verwendet `compose.yaml` und die optionale Liste `composeOverlays` in `release.json`. Ohne Liste gilt weiterhin die Basisinstallation. Für eine Installation mit Monitoring, Traefik und Profilen beispielsweise `"composeOverlays": ["monitor.yaml", "edge.yaml", "profiles.yaml"]` aufnehmen. Nur die tatsächlich verwendeten Dateien in der Reihenfolge des bestehenden Projekts eintragen. `COMPOSE_FILE` in der Umgebung allein aktiviert keine Erweiterungen beim Rollout.

Vor dem Wechsel mit `docker compose config --quiet` und dem vollständigen Dateisatz prüfen. Die bestehende Zuordnung lässt sich für jeden Container mit folgendem Befehl auslesen.

```sh
docker inspect -f '{{index .Config.Labels "com.docker.compose.project.config_files"}}' "$CONTAINER_ID"
```

Der Rollout prüft die aufgelöste Konfiguration und die gespeicherten Dateipfade aller vorgefundenen Projektcontainer. Abweichende Pfade, eine andere Reihenfolge, doppelte oder fremde Erweiterungen und unvollständige Bestände ohne Portal sperren den Wechsel. Bei einer Abweichung Projektname und ursprüngliche Installation abgleichen. Eine Änderung der Installation getrennt vom Imagewechsel planen. Identische Pfade garantieren keine identischen Dateiinhalte. Die Dateien während des gesamten Vorgangs unverändert lassen.

Aktivierung und Rückkehr verwenden dieselben Dateien. Mit `monitor.yaml` startet auch `monitoring`. Der Notstopp betrifft nur Portal und Proxy. Edge-Netz, Profilzugriff und Alarmempfang zusätzlich am Ziel prüfen. Die [lokale SMTP-Probe](monitoring.md#lokale-zustellprobe) läuft vor der Veröffentlichung im Release-Workflow.

Auf jedem isolierten Zielhost den geprüften Ordner `ops` unter `/opt/sva-serviceportal/ops` schreibgeschützt installieren. Python 3, OpenSSL, Cosign, Docker Compose v2 und lesenden Registry-Zugriff bereitstellen. Die Bedienkennung benötigt exklusiven Zugriff auf `/var/lib/sva-release` für Sperre und Ereignisprotokoll. Die Dateien unter `/etc/sva-serviceportal` gegen Änderungen durch diese Kennung schützen.

- `compose.env` enthält einen festen `COMPOSE_PROJECT_NAME`, absoluten `DATA_DIR`, `HTTPS_BIND`, `HTTPS_PORT`, `ADMIN_PORT` und `PROXY_IMAGE` als lokal verfügbare, geprüfte Image-Referenz. `BUS_DATA_MODE` und `PORTAL_STAGE` explizit festlegen. Der Aufrufmodus `production` setzt die Portalstufe nicht automatisch. Der Aufruf setzt `IMAGE` auf den signierten Digest. Portalkonfiguration, Proxy und Secrets während des Wechsels unverändert halten.
- `notify` ist ein ausführbarer lokaler Meldeadapter. Er erhält ein JSON-Argument je Ereignis und bestätigt die Übergabe mit Exitcode null. Auf fehlende Abschlussereignisse und Fehler des Adapters zusätzlich über die Betriebsüberwachung reagieren.
- `release.json` umfasst alle erwarteten Portale. Je Portal zwei verschiedene Ortskontexte mit jeweils eindeutigem Text der zuständigen Stelle und einem bestätigten externen Einstieg hinterlegen. Die Angaben im Beispiel ersetzen.

```json
{
  "mode": "test",
  "target": "test-01",
  "adminPort": 9090,
  "httpsPort": 8443,
  "portals": {
    "demo": {
      "version": 1,
      "host": "portal.example",
      "title": "Serviceportal Beispiel",
      "search": "/de/suche/",
      "result": "Ihr Anliegen",
      "places": {
        "/de/orte/1-nord/leistungen/10-beispiel/": "Stelle Nord",
        "/de/orte/2-sued/leistungen/10-beispiel/": "Stelle Süd"
      },
      "online": "https://dienst.example/start"
    }
  }
}
```

Der [Rollout](../../ops/release/rollout.py) prüft Kandidat und vorhandene Vorversion vor dem Wechsel mit Cosign. Die Prüfung umfasst laufende Image-ID, Revision, Version, Bereitschaft und Konfigurationsversionen sowie je Portal HTTPS, Startseite, Suchseite, zwei ortsbezogene Detailseiten und den vorhandenen Link. Der Link wird nie aufgerufen. Interaktive Suche und Ortswechsel prüft die E2E-Suite im Prüfjob. Für den Produktivstart bleibt die interaktive Gegenprobe am Ziel erforderlich.

Vor dem Wechsel die Namensauflösung auf dem Zielhost prüfen. Die HTTPS-Probe ruft den konfigurierten Host auf dem angegebenen Port mit gültiger Vertrauenskette ohne Weiterleitungen auf. Bei Loopback-Bindung muss dieser Name lokal auf den Proxy zeigen. Beide Detailseiten müssen denselben unter `online` angegebenen HTTPS-Link enthalten. Nach einer Paketaktivierung die erwarteten Versionen und Prüftexte aktualisieren.

Ein vorhandener Container muss bereits eine vollständige GHCR-Digestreferenz verwenden. Ein lokaler Probe-Tag scheitert bei der Ermittlung des Vorgängers vor der Aktivierung. Den Übergang vom manuellen Testaufbau auf ein signiertes Erstdeployment gesondert planen, einschließlich Wiederanlauf des Testaufbaus.

Bei einem Aktivierungsfehler läuft eine abweichende, geprüfte Vorversion mit denselben Prüfungen an. Ohne nutzbare Vorversion oder nach gescheiterter Rückkehr stoppt das Werkzeug Proxy und Anwendung. Bei `stop-failed` sofort den Zugang am Netzrand sperren. Der Betrieb prüft das Ereignisprotokoll `events.jsonl`, den Meldungseingang und alle Portale. Erst nach Fehlerklärung erneut starten. Für eine Wiederaufbauprobe auf leerem Ziel gesicherte Konfiguration und neue Zugänge bereitstellen, zuletzt freigegebenen Digest aktivieren und Zeit bis zur Bereitschaft sowie verlorene Änderungen messen.

## Gesonderte Produktionsfreigabe

Es gibt keinen Produktionsjob in GitHub Actions. Auf einem separaten Produktionshost `mode` auf `production` setzen und eine eindeutige Zielkennung vergeben. Die Projektleitung prüft erfolgreichen Testlauf, Freigabekriterien und gesonderten Betriebsauftrag. Anschließend signiert sie außerhalb des Hosts die UTF-8-Datei `approval.json` mit OpenSSL und SHA-256. Der private Schlüssel verbleibt bei der freigebenden Stelle. Der Betrieb installiert den vorab geprüften öffentlichen Schlüssel `approval.pub`, die Datei sowie die binäre Signatur `approval.sig` unter `/etc/sva-serviceportal`.

Die signierten Felder sind `mode` mit Wert `production`, `target` mit der Zielkennung, `image` mit vollständiger GHCR-Referenz einschließlich Digest, `testRun` mit geprüftem Lauf, `order` mit Auftragskennung und `expires` als Unix-Zeit in Sekunden. Das Werkzeug prüft die Signatur und diese Angaben lokal. Die inhaltliche Prüfung der beiden Belege obliegt der freigebenden Stelle. Nach dem Auftrag die Freigabe vom Ziel entfernen.

```sh
/opt/sva-serviceportal/ops/release/rollout.py production "$IMAGE"
```

Die lokalen Gegenproben mit `python3 -B -m unittest discover -s ops/release -v` verwenden einen kurzlebigen Testschlüssel und simulierte Infrastruktur. Die echte Rückkehrprobe einschließlich Benachrichtigung in der Testumgebung bleibt vor dem Produktivstart erforderlich.
