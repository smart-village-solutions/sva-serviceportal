# Testportal mit Docker Compose

Für die lokale Probe Docker mit Compose, OpenSSL, Node, die Projektabhängigkeiten und Playwright Chromium bereitstellen. Auf einem sauberen Quellstand aus dem Projektverzeichnis ausführen.

```sh
export IMAGE=sva-serviceportal:probe
export PROXY_IMAGE=sva-serviceportal-proxy:local
reports=$(mktemp -d)
bash ops/check-proxy.sh "$reports"
docker build --build-arg REVISION="$(git rev-parse HEAD)" --build-arg VERSION=probe -t "$IMAGE" .
node ops/probe.mjs
python3 -B -m unittest discover -s ops/release
```

Die Probe nutzt unter Linux Docker und OpenSSL aus `/usr/bin`, unter macOS Docker aus `/usr/local/bin` und Homebrew-OpenSSL aus `/opt/homebrew/bin`. Sie startet ein temporäres Projekt mit synthetischen Daten. Sie prüft TLS, Portalwechsel und Rücksicherung. Die Laufzeiten dienen als Vergleichswerte für dieses System.

## Proxy aktualisieren und zurücksetzen

Der [Proxy-Build](../../ops/proxy.Dockerfile) aktualisiert die Pakete der festgelegten Nginx-Basis. Der [Prüflauf](../../ops/check-proxy.sh) exportiert das Image und prüft das Archiv mit Trivy. Hohe und kritische Schwachstellen blockieren die Freigabe. Für jeden Zieltyp separat bauen und prüfen. Das Archiv mit der Image-ID und dem Prüfbericht geschützt aufbewahren. Ein späterer Neubau kann andere Paketstände enthalten.

Vor dem Wechsel das geprüfte Archiv über einen vertrauenswürdigen Weg übertragen, seine Prüfsumme abgleichen, mit `docker load` importieren und den installierten Stand mit der geprüften Image-Konfiguration vergleichen. Compose verwendet ausschließlich das vorab geladene Image. Für den Betrieb einen eigenen Versionsnamen in `PROXY_IMAGE` setzen. Den alten Proxy für die Rückkehr bereithalten. Beim Wechsel die Zugänge für Anmeldung und Profile sowie das Monitoring erhalten.

Bei Traefik kann eine Fehler-Middleware für HTTP 429 vor dem bestehenden Ratenlimit des Portalrouters die Antwort von `/_portal/429` abrufen. Den Portalproxy als Dienst und `errorRequestHeaders: []` verwenden. [Das Testbeispiel](../../ops/probe-router.yml) enthält absichtlich ein niedriges Limit für die isolierte Probe. Im Betrieb das bestehende Limit beibehalten. Erst die Portalroute umschalten, wenn HTTPS, CSP, Sitzungsweiterleitung und Fehlerantworten geprüft sind. Bei Abweichungen die gesicherte Routerdatei und das vorherige Proxy-Image wieder aktivieren.

## Testhost einrichten

In `ops/.env` nur Betriebsparameter hinterlegen. Für den regulären [Release](release.md) einen geprüften Image-Digest einsetzen. Die folgende Installation nutzt Linux und einen lokalen TLS-Zugang.

```dotenv
COMPOSE_PROJECT_NAME=sva-serviceportal-test
COMPOSE_FILE=compose.yaml:monitor.yaml
IMAGE=sva-serviceportal:probe
PROXY_IMAGE=sva-serviceportal-proxy:local
DATA_DIR=/srv/portal/data
PORTAL_STAGE=test
BUS_DATA_MODE=fixture
```

1. Unter DATA_DIR getrennte Ordner anlegen. Zugriff für fremde Benutzer sperren. UID 1000 liest `state`, `policy/blocklist.json`, `secrets` und `tls` mit `privkey.pem` und `fullchain.pem`. Nur `monitor` braucht Schreibrechte für UID 1000. Prometheus schreibt als UID 65534 in `prometheus`.
2. Im [Dateibetrieb](file-operation.md) PORTAL_STATE_DIR auf den absoluten Pfad zu `state` setzen. Domains und Medien prüfen, die vollständige Quelle aktivieren und die Sperrdatei bereitstellen. Den Ordner als Ganzes einbinden, damit atomare Wechsel sichtbar werden.
3. Für echte Daten je Portal eine Datei `secrets/PORTAL_BUS_KEY_<ID>` mit dem Schlüssel für die SVA-BUS-API bereitstellen. ID großschreiben und Bindestriche durch Unterstriche ersetzen. BUS_DATA_MODE auf `live` setzen. Test und Produktion brauchen unabhängige Zugänge. Nach Schlüsselwechsel den Portalcontainer neu erstellen. Schlüssel aus Git, Images, Sicherungsarchiven und Ausgaben fernhalten.
4. In `ops` mit `docker compose config --quiet` prüfen und mit `docker compose up -d` starten. Über Loopback HTTPS auf 8443 mit passendem Hostnamen und Vertrauenskette prüfen. Auf Port 9090 Prozess über `/healthz`, aktive Version und Schlüsselverfügbarkeit über `/readyz` kontrollieren. Anschließend eine Suche und einen Ortswechsel im Browser prüfen.
5. Für einen vorhandenen Traefik optional `:edge.yaml` an COMPOSE_FILE anhängen und EDGE_NETWORK setzen. Nur der Proxy tritt dem Netz bei. Ausschließlich die konfigurierte Domain per HTTPS mit gültigem Zertifikat an `http://sva-serviceportal-test-web:8080` weiterleiten. Host erhalten, HTTP auf HTTPS umleiten, Zugriffsprotokolle ohne Suchtexte führen. Öffentlich müssen die drei Betriebswege einschließlich `/metrics` gesperrt bleiben. Indexierungssperre prüfen. Die Betriebsstufe wird im Portal nicht angezeigt. Die Vorschau ist öffentlich zugänglich.
6. [Überwachung](monitoring.md) lokal auf Port 9091 prüfen. Aufbewahrung bis zu sieben Tage und 256 MB. Für den Havelland-Prüfsatz die zusammengehörigen systemd-Vorlagen aus `ops/monitoring` mit gleichem Basisnamen installieren und den Timer aktivieren. Der Dienst erwartet den oben genannten Projektnamen. Täglich um 04:15 UTC mit bis zu fünf Minuten Verzögerung ausführen. Ersten Lauf, ausbleibende Messungen und Alarmzustellung getrennt prüfen.

## Konfiguration sichern und Rückkehr proben

Während der Sicherung Änderungen pausieren. Aus dem Installationsordner mit Unterordnern data und ops ausführen. Für jede Sicherung einen neuen Namen verwenden. Die prüfende Stelle muss Herkunft und Prüfsumme des Archivs unabhängig absichern.

```sh
umask 077
mkdir -p backups
backup="backups/state-$(date -u +%Y%m%dT%H%M%SZ).tar"
tar -cf "$backup" data/state data/policy
sha256sum "$backup" > "$backup.sha256"
sha256sum -c "$backup.sha256"
plan=$(mktemp backups/restore.XXXXXXXX)
printf '%s\n' "$backup" "$(cut -d ' ' -f1 "$backup.sha256")" "$VERIFIED_IMAGE_ID" > "$plan"
mv -f "$plan" backups/restore.plan
python3 -B ops/release/restore_drill.py
```

Die Probe benötigt Python ab 3.11. Sie liest Archivpfad, SHA-256 und freigegebene Image-ID aus `backups/restore.plan` und vergleicht die Prüfsumme am geöffneten Archiv vor dem Einlesen. Den Prüfauftrag nur aus vertrauenswürdigen Angaben erstellen. Die Probe akzeptiert reguläre TAR-Dateien direkt im Unterordner `backups`. Symbolische Links sind ausgeschlossen. VERIFIED_IMAGE_ID bezeichnet die vollständige lokal geprüfte Docker-Image-ID mit dem Präfix `sha256:`. HTTP ist auf die lokalen Testports unter 127.0.0.1 begrenzt. Weiterleitungen werden abgelehnt. Die Probe liest den aktiven Stand und die Sperrliste, prüft den Datenhash und startet isolierte Container mit Testdaten. Sie prüft je Domain die Hilfe, provoziert fehlende Konfiguration und erwartet 503 mit automatischer Rückkehr. Zeiten und Versionen protokollieren. Für den vollständigen Wiederaufbau zusätzlich bearbeitbare Quelle und Medien extern sichern, leeres Ziel mit neuen Schlüsseln und Zertifikaten einrichten und den signierten Stand über das Releaseverfahren einspielen. Anschließend Datenverlust, Wiederanlaufzeit, externe Erreichbarkeit und Benachrichtigung prüfen.

[Technische TSA-Probe und Referenzvergleich](../testing/tsa.md)

## Optionale Anmeldung im Einzelprozess (SP-020)

Der Testbetrieb ist standardmäßig anonym. Zum Aktivieren ausschließlich dem Serverprozess die folgenden Variablen zur Laufzeit übergeben. Weder in Portalpakete noch in Build-Argumente übernehmen.

| Variable | Wert |
| --- | --- |
| PORTAL_OIDC_PORTAL | Genau eine Portal-ID aus der aktiven Konfiguration |
| PORTAL_OIDC_ISSUER | Fester HTTPS-Issuer mit OIDC Discovery |
| PORTAL_OIDC_CLIENT_ID | Vertraulicher Client mit Authorization Code und PKCE S256 |
| PORTAL_OIDC_CLIENT_SECRET | Vom Betrieb geschütztes Secret für client_secret_basic |
| PORTAL_OIDC_REDIRECT_URI | Exakt https://portal.example.org/auth/callback mit der registrierten Domain des Portals |
| PORTAL_OIDC_LABEL | Optionaler öffentlicher Name des Zugangs |
| PORTAL_OIDC_REGISTRATION | Nur bei bestätigter Selbstregistrierung auf 1 setzen. Die Registrierung erfolgt im Anmeldeformular des Anbieters. |

Im Compose-Testbetrieb mit Live-Daten liest der Server beim Start optional `DATA_DIR/secrets/portal-login.env` aus dem vorhandenen schreibgeschützten Verzeichnis. Nur die oben genannten Felder werden übernommen. Datei außerhalb der Sicherungsarchive mit Leserecht für den Containerbenutzer verwalten. Zum Abschalten die Datei aus dem Verzeichnis nehmen und den Portalprozess neu starten.

Der Proxy muss Host, Origin, Cookie und Set-Cookie erhalten. Anmeldeparameter und Cookies aus Protokollen ausschließen. Nur der Portal-Cookie wird intern an /auth/ weitergegeben. Testfälle mit und ohne Sitzung, abgebrochenem Login, falscher Domain, Rücknavigation und Kontowechsel prüfen.

Anmeldevorgänge gelten fünf Minuten, Sitzungen 30 Minuten ab Anmeldung. Der Prozess hält die pseudonyme Kennung im Arbeitsspeicher. Ein Neustart beendet alle Sitzungen. Zur Deaktivierung PORTAL_OIDC_PORTAL entfernen und neu starten. Die Abmeldung gilt nur für das Portal. Eine aktive Sitzung beim Anbieter kann zur sofortigen Wiederanmeldung führen. Der Betrieb ist auf einen Prozess beschränkt. Nur mit der optionalen Profilerweiterung bleiben Merkliste und Einstellungen nach dem Sitzungsende erhalten.

### Persönliche Einstellungen und Merkliste

Für den optionalen Profilbetrieb `ops/profiles.yaml` als zusätzliche Compose-Datei einbinden. Zuvor das separate Verzeichnis `DATA_DIR/profiles` mit Eigentümer 1000 und Modus 0700 einrichten. `PORTAL_PROFILE_NAME` legt den öffentlichen Namen des Bereichs fest. `PORTAL_PROFILE_DB` verweist im Container auf die SQLite-Datei unter /profiles. Die Datei enthält personenbezogene Daten und gehört weder in Konfigurationspakete noch in Diagnosearchive. Kein Zugriff durch Proxy oder Monitoring.

Der Profilendpunkt nutzt die aktuelle Portalsitzung. Gäste erhalten keine Profildaten. Beim ersten Speichern entsteht ein Datensatz mit pseudonymer Kennung, ausgewählten Einstellungen und maximal 100 Merkeinträgen. Der Benutzer kann die Einträge selbst entfernen oder das ganze Profil löschen. Gespeicherte Bezeichnungen stammen vom Zeitpunkt des Merkens. Die Zielseite ruft aktuelle Daten ab.

Rücknahme durch Entfernen der zusätzlichen Compose-Datei und Neuerstellen des Portalcontainers. Das Verzeichnis bleibt erhalten. Vor Produktivbetrieb sind Aufbewahrung, Zugriff, gesicherte Wiederherstellung und Löschung nach externer Kontoschließung zu klären. Der SQLite-Betrieb ist auf einen Portalprozess ausgelegt.
