# Betrieb mit Docker Compose

Für einen neuen Testhost mit [Einrichtung](#testhost-einrichten) beginnen. Für bestehende Installationen zuerst [Zustand und Erreichbarkeit](#störungen-eingrenzen) erfassen. Bei Softwarewechseln gilt das [Releaseverfahren](release.md#betrieb-auf-einem-zielhost). Die lokale Probe verändert keine bestehende Portalkonfiguration, baut aber lokale Image-Tags neu.

## Lokale Containerprobe

Für die lokale Probe Docker mit Compose, OpenSSL, Python ab 3.11, Node, die Projektabhängigkeiten und Playwright Chromium bereitstellen. Auf einem sauberen Quellstand aus dem Projektverzeichnis ausführen.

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

### Last und Fehlerfälle prüfen

Mit den beiden exportierten Image-Referenzen startet `node ops/probe.mjs --extended` dieselbe isolierte Probe mit zwölf parallelen Clients und 40 Abrufen je Client und Route. Ohne Schalter sind es vier Clients und acht Abrufe. Die Prüfung umfasst die Suchseite, eine Leistung und die örtliche Zuständigkeit über HTTPS. Sie bricht bei falschem Status, fehlendem Text oder p95 ab fünf Sekunden ab. Der Messwert reicht bis zum vollständigen Antwortkörper. Die Probe ermittelt weder eine maximale Nutzerzahl noch die Kapazität des Live-BUS. Die [SMTP-Probe](monitoring.md#lokale-zustellprobe) prüft den Meldeweg separat.

## Proxy aktualisieren und zurücksetzen

Der [Proxy-Build](../../ops/proxy.Dockerfile) aktualisiert die Pakete der festgelegten Nginx-Basis. Der [Prüflauf](../../ops/check-proxy.sh) exportiert das Image und prüft das Archiv mit Trivy. Hohe und kritische Schwachstellen blockieren die Freigabe. Für jeden Zieltyp separat bauen und prüfen. Das Archiv mit der Image-ID und dem Prüfbericht geschützt aufbewahren. Ein späterer Neubau kann andere Paketstände enthalten.

Vor dem Wechsel das geprüfte Archiv über einen vertrauenswürdigen Weg übertragen, seine Prüfsumme abgleichen, mit `docker load` importieren und den installierten Stand mit der geprüften Image-Konfiguration vergleichen. Compose verwendet ausschließlich das vorab geladene Image. Für den Betrieb einen eigenen Versionsnamen in `PROXY_IMAGE` setzen. Den alten Proxy für die Rückkehr bereithalten. Beim Wechsel die Zugänge für Anmeldung und Profile sowie das Monitoring erhalten.

Bei Traefik kann eine Fehler-Middleware für HTTP 429 vor dem bestehenden Ratenlimit des Portalrouters die Antwort von `/_portal/429` abrufen. Den Portalproxy als Dienst und `errorRequestHeaders: []` verwenden. [Das Testbeispiel](../../ops/probe-router.yml) enthält absichtlich ein niedriges Limit für die isolierte Probe. Im Betrieb das bestehende Limit beibehalten. Erst die Portalroute umschalten, wenn HTTPS, CSP, Sitzungsweiterleitung und Fehlerantworten geprüft sind. Bei Abweichungen die gesicherte Routerdatei und das vorherige Proxy-Image wieder aktivieren.

## Testhost einrichten

[Compose](../../ops/compose.yaml) setzt ohne Vorgabe `BUS_DATA_MODE=live`, `PORTAL_STAGE=test` und `PORTAL_OFFICE_MAPS=on`. Die Stufe verhindert im Test die Indexierung, sie sperrt weder den Zugang noch externe Abrufe. Für synthetische Daten ausdrücklich `fixture` setzen. Die [Image-Vorgaben](../../Dockerfile) legen die Pfade innerhalb des Containers fest.

In `ops/.env` nur Betriebsparameter hinterlegen. Für den regulären [Release](release.md) einen geprüften Image-Digest einsetzen. In einer frischen Shell starten, da exportierte Werte wie `IMAGE` aus der lokalen Probe Vorrang vor der Datei haben. Die folgende Installation nutzt Linux und einen lokalen TLS-Zugang.

```dotenv
COMPOSE_PROJECT_NAME=sva-serviceportal-test
COMPOSE_FILE=compose.yaml:monitor.yaml
IMAGE=sva-serviceportal:probe
PROXY_IMAGE=sva-serviceportal-proxy:local
DATA_DIR=/srv/portal/data
PORTAL_STAGE=test
BUS_DATA_MODE=fixture
PORTAL_OFFICE_MAPS=off
```

1. Unter DATA_DIR getrennte Ordner anlegen. Zugriff für fremde Benutzer sperren. UID 1000 liest `state`, `policy/blocklist.json`, `secrets` und `tls` mit `privkey.pem` und `fullchain.pem`. Im Basisbetrieb braucht nur `monitor` Schreibrechte für UID 1000. Prometheus schreibt als UID 65534 in `prometheus`.
2. Im [Dateibetrieb](file-operation.md) PORTAL_STATE_DIR auf den absoluten Pfad zu `state` setzen. Domains und Medien prüfen, die vollständige Quelle aktivieren und die Sperrdatei bereitstellen. Den Ordner als Ganzes einbinden, damit atomare Wechsel sichtbar werden.
3. Für echte Daten je Portal eine Datei `secrets/PORTAL_BUS_KEY_<ID>` mit dem Schlüssel für die SVA-BUS-API bereitstellen. ID großschreiben und Bindestriche durch Unterstriche ersetzen. BUS_DATA_MODE auf `live` setzen. Test und Produktion brauchen unabhängige Zugänge. Nach Schlüsselwechsel den Portalprozess neu starten. Schlüssel aus Git, Images, Sicherungsarchiven und Ausgaben fernhalten.
4. In `ops` mit `docker compose config --quiet` prüfen und mit `docker compose up -d` starten. Über Loopback HTTPS auf 8443 mit passendem Hostnamen und Vertrauenskette prüfen. Auf Port 9090 Prozess über `/healthz`, aktive Version und Schlüsselverfügbarkeit über `/readyz` kontrollieren. Anschließend eine Suche und einen Ortswechsel im Browser prüfen.
5. Für einen vorhandenen Traefik optional `:edge.yaml` an COMPOSE_FILE anhängen und EDGE_NETWORK setzen. Nur der Proxy tritt dem Netz bei. Ausschließlich die konfigurierte Domain per HTTPS mit gültigem Zertifikat an `http://sva-serviceportal-test-web:8080` weiterleiten. Host erhalten, HTTP auf HTTPS umleiten, Zugriffsprotokolle ohne Suchtexte führen. Öffentlich müssen die drei Betriebswege einschließlich `/metrics` gesperrt bleiben. Indexierungssperre prüfen. Die Betriebsstufe wird im Portal nicht angezeigt. Ein öffentlicher Router macht die Vorschau ohne zusätzliche Zugangskontrolle frei erreichbar.
6. [Überwachung](monitoring.md) lokal auf Port 9091 prüfen. Aufbewahrung bis zu sieben Tage und 256 MB. Nur mit freigegebenem Live-Zugang für den Havelland-Prüfsatz die zusammengehörigen systemd-Vorlagen aus `ops/monitoring` mit gleichem Basisnamen installieren und den Timer aktivieren. Der Dienst erwartet den oben genannten Projektnamen. Täglich um 04:15 UTC mit bis zu fünf Minuten Verzögerung ausführen. Ersten Lauf, ausbleibende Messungen und Alarmzustellung getrennt prüfen.

## Störungen eingrenzen

Für die obige Installation im Ordner `ops` ausführen. Bei eigenen Ports und Domains die Werte ersetzen. Der TLS-Test verwendet die lokale Adresse für die Verbindung und den konfigurierten Namen für Zertifikatsprüfung und Host. Bei einer privaten CA deren Zertifikat mit `--cacert` übergeben.

```sh
docker compose ps
curl -siS http://127.0.0.1:9090/healthz
curl -siS http://127.0.0.1:9090/readyz
curl -fsS http://127.0.0.1:9090/metrics | grep '^portal_ready '
host=portal.example.org
for endpoint in /de/ /healthz /readyz /metrics; do
  curl -sS --resolve "$host:8443:127.0.0.1" -o /dev/null -w "$endpoint %{http_code}\n" "https://$host:8443$endpoint"
done
```

Intern sind zweimal HTTP 200 und `portal_ready 1` zu erwarten. In der JSON-Antwort `revision`, `version` und je Portal ID, Version und Domains mit dem Sollstand vergleichen. Über Nginx muss die Seite 200 und jeder Betriebsweg 404 liefern. Bei vorgeschaltetem Router die externe Adresse getrennt prüfen.

| Beobachtung | Nächster Schritt |
| --- | --- |
| Container startet wiederholt neu | `docker compose logs --tail 50 portal proxy` lokal prüfen. Datenmodus, Leserechte der Schlüsseldateien und TLS-Dateien kontrollieren. Keine Umgebungsdateien oder Rohprotokolle weitergeben. |
| Docker meldet healthy, aber `/readyz` liefert 503 | Der Healthcheck fragt nur `/healthz` ab. Auf dem Aktivierungssystem `PORTAL_STATE_DIR=/srv/portal/data/state pnpm portal:config status` im Repository-Stamm prüfen. Im Live-Modus braucht jedes aktive Portal einen nicht leeren Schlüssel. |
| `/readyz` liefert 200, aber der neue Stand fehlt | Mount und Dateirechte der neuen Standdatei prüfen. Der Prozess kann den letzten lesbaren Stand weiterverwenden. Vor einem Neustart [Zustand reparieren oder wiederherstellen](file-operation.md#notfallsperre-und-sicherung). |
| Seite liefert 421 | TLS-Servername, Host-Header und aktive Domains vergleichen. Bei Traefik die Host-Weitergabe prüfen. |
| Seite liefert 502 oder 504 | Netzverbindung vom Proxy zu `portal:3000`, Prozesszustand und Antwortzeit prüfen. Nginx wartet zwischen Lesevorgängen bis zu 35 Sekunden. |
| BUS-Daten fehlen trotz Bereitschaft | `/readyz` ruft den BUS nicht auf. [BUS-Fehler und Latenz](monitoring.md#messgrenzen) sowie Ereignisse `bus.request.failed` prüfen. Bei fehlenden Verweisen auch Lesbarkeit und Inhalt von `policy/blocklist.json` prüfen. |
| Nur die Straßenkarte fehlt | `PORTAL_OFFICE_MAPS`, Betriebsart und `maps.service` prüfen. Die Straßenkarte setzt Live-Betrieb und `mapstick` voraus. Die lokale Gemeindegeometrie ist davon unabhängig. |

## Welche Änderung erfordert einen Neustart?

| Änderung | Vorgehen und Rückweg |
| --- | --- |
| Portalinhalt oder Medien | Vollständige Quelle [aktivieren oder zurücknehmen](file-operation.md#aktualisieren-und-zurücknehmen). Versionen in `/readyz` und Seiten aller betroffenen Domains prüfen. |
| Sperrliste | Datei atomar ersetzen und Seite neu abrufen. Sperren bleiben bei einer Paketrücknahme erhalten. |
| BUS-Schlüssel oder Login-Datei | Beim Prozessstart eingelesen. Nach Austausch Portal neu starten und Fachabfrage bzw. Anmeldung prüfen. Alle Sitzungen enden dabei. |
| Compose-Variablen oder zusätzliche Mounts | Container mit dem vollständigen Compose-Dateisatz neu erstellen. Ein einfacher Neustart übernimmt keine geänderte Containerkonfiguration. Vorherigen Dateisatz für die Rückkehr sichern. |
| Image oder Proxy | [Signierten Portalstand](release.md) und [Proxy](#proxy-aktualisieren-und-zurücksetzen) jeweils getrennt prüfen und zurücksetzen. |

## Konfiguration sichern und Rückkehr proben

Nach dem lokalen Image-Build führt `IMAGE=sva-serviceportal:probe bash ops/release/check-recovery.sh` eine [synthetische Probe](../../ops/release/check-recovery.sh) mit zwei neu erzeugten Portalpaketen aus. Der Release-Workflow prüft damit vor der Veröffentlichung das Kandidatenimage und hält die Zeiten in `recovery.log` fest. Die Probe belegt keine Wiederherstellung von Produktivdaten, Profilen, TLS oder echten Zugängen.

### Sicherung einer Installation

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

Anmeldevorgänge gelten fünf Minuten, Sitzungen 30 Minuten ab Anmeldung. Der Prozess hält die pseudonyme Kennung im Arbeitsspeicher. Ein Neustart beendet alle Sitzungen. Bei direkter Übergabe zur Deaktivierung PORTAL_OIDC_PORTAL entfernen und neu starten. Eine vorhandene Login-Datei überschreibt im Live-Modus die entsprechenden Prozessvariablen. Die Abmeldung gilt nur für das Portal. Eine aktive Sitzung beim Anbieter kann zur sofortigen Wiederanmeldung führen. Der Betrieb ist auf einen Prozess beschränkt. Nur mit der optionalen Profilerweiterung bleiben Merkliste und Einstellungen nach dem Sitzungsende erhalten.

### Persönliche Einstellungen und Merkliste

Für den optionalen Profilbetrieb `ops/profiles.yaml` als zusätzliche Compose-Datei einbinden. Zuvor das separate Verzeichnis `DATA_DIR/profiles` mit Eigentümer 1000 und Modus 0700 einrichten. `PORTAL_PROFILE_NAME` legt den öffentlichen Namen des Bereichs fest. `PORTAL_PROFILE_DB` verweist im Container auf die SQLite-Datei unter /profiles. Die Datei enthält personenbezogene Daten und gehört weder in Konfigurationspakete noch in Diagnosearchive. Kein Zugriff durch Proxy oder Monitoring.

Der Profilendpunkt nutzt die aktuelle Portalsitzung. Gäste erhalten keine Profildaten. Beim ersten Speichern entsteht ein Datensatz mit pseudonymer Kennung, ausgewählten Einstellungen und maximal 100 Merkeinträgen. Der Benutzer kann die Einträge selbst entfernen oder das ganze Profil löschen. Gespeicherte Bezeichnungen stammen vom Zeitpunkt des Merkens. Die Zielseite ruft aktuelle Daten ab.

Rücknahme durch Entfernen der zusätzlichen Compose-Datei und Neuerstellen des Portalcontainers. Das Verzeichnis bleibt erhalten. Vor Produktivbetrieb sind Aufbewahrung, Zugriff, gesicherte Wiederherstellung und Löschung nach externer Kontoschließung zu klären. Der SQLite-Betrieb ist auf einen Portalprozess ausgelegt.
