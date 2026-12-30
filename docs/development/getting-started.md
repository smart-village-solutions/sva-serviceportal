# Lokaler Einstieg

Vorausgesetzt sind Node.js 24.15.0 und pnpm 10.32.1. Im Repository-Stamm ausführen. Wer nvm verwendet, kann vorher mit `nvm install` die Version aus `.nvmrc` aktivieren.

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install --only-shell chromium
BUS_DATA_MODE=fixture pnpm dev
```

Die lokale Vorschau startet auf [127.0.0.1:5173](http://127.0.0.1:5173). Die Installation lädt Pakete und den Browser. Die Anwendung läuft danach standardmäßig ohne Zugangsdaten und ohne externe Fachdatenabfragen. Für CI unter Linux installiert `pnpm exec playwright install --with-deps --only-shell chromium` auch Systembibliotheken.

## Betriebsart für die Entwicklung wählen

| Ziel | Konfiguration im Prozess | Wann werden Änderungen wirksam? |
| --- | --- | --- |
| Eingebaute Vorschau | Weder `PORTAL_STATE_DIR` noch `PORTAL_CONFIG_DIR` setzen | Nach Neustart |
| Pakete wie im Container prüfen (D1) | Nur `PORTAL_STATE_DIR` auf das [aktivierte Verzeichnis](file-operation.md) setzen | Nach Aktivierung bei der nächsten Anfrage |
| Altes Einzelformat reproduzieren | Nur `PORTAL_CONFIG_DIR` setzen, siehe [Legacy-Modus](#legacy-modus) | Nach Neustart |

Beide Verzeichnisvariablen zusammen verhindern das Laden. Auch ein leerer Wert kann die Vorschau ausschalten. In einer separaten Shell mit `unset PORTAL_CONFIG_DIR PORTAL_STATE_DIR PORTAL_BLOCKLIST_FILE` den eingebauten Stand wiederherstellen und den Entwicklungsserver neu starten. Bestehende Arbeitskopien und Zustandsdateien dabei erhalten.

## Tests nach Änderung auswählen

Im Repository-Stamm ausführen. Vitest kann ohne Build laufen. Playwright lädt den letzten Build von der Platte. Nach Änderungen an der Anwendung vor einem gezielten Browserlauf neu bauen.

```sh
pnpm exec vitest run packages/portal-config/state.test.ts apps/portal/runtime.test.mjs
pnpm build
pnpm exec playwright test tests/domain.spec.ts tests/package.spec.ts --project=Desktop
```

| Änderung | Gegenprobe |
| --- | --- |
| Domainbindung und Pakete | [Domainwechsel](../../tests/domain.spec.ts) und [Paketprüfung](../../tests/package.spec.ts) auch im Projekt `Mobil` ausführen |
| BUS und Cache | [HTTP-Adapter](../../packages/bus/src/http.test.ts), [Cache-Integration](../../apps/portal/src/cache-integration.test.ts) und [örtlicher Kontext](../../tests/bus-context.spec.ts) |
| Links und HTTP-Header | [Zieladressen](../../tests/targets.spec.ts) und [Browserrichtlinie](../../tests/policy.spec.ts), zusätzlich [Containerprobe](operations.md) für Nginx |
| Anmeldung und Profil | [Serverlogik](../../apps/portal/src/login.server.test.ts) und [persönlicher Bereich](../../tests/personal.spec.ts). Die echte Weiterleitung zum Identitätsanbieter separat prüfen. |
| Rollout und Wiederherstellung | `python3 -B -m unittest discover -s ops/release` simuliert die Infrastruktur. Die [Rücksicherung](operations.md#konfiguration-sichern-und-rückkehr-proben) separat proben. |

Bei `EADDRINUSE` die festen [Testports](../testing/e2e-scenarios.md#kontrollierter-http-lauf) prüfen. Auch ein einzelner Browsertest startet alle drei Server. Eine laufende TSA-Demo belegt 4194. Bei `listen EPERM` braucht die Testumgebung die Erlaubnis für lokale Listener, auch bei einigen Vitest-Tests.

## Befehle

| Befehl | Wirkung |
| --- | --- |
| `pnpm format` | Formatierung und sichere automatische Korrekturen |
| `pnpm lint` und `pnpm typecheck` | Statische Prüfungen |
| `pnpm spec:check` | OpenSpec streng prüfen |
| `pnpm test` | Unit- und Adaptertests |
| `pnpm build` | Anwendung unter `apps/portal/dist` erzeugen |
| `pnpm preview` | Lokale Build-Vorschau auf Port 4173 |
| `pnpm test:e2e` | Gebauten Stand auf 4193, 4194 und 4195 mit lokalen HTTP-Testdiensten prüfen |
| `pnpm check` | OpenSpec, Biome, Typen, Fallow, Vitest, Build, Clientprüfung und Playwright einschließlich axe |

[CI und Coverage](repository.md#lokale-gegenprüfung) umfassen weitere Schritte. Für reine Dokumentationsänderungen `python3 -B scripts/check-docs.py` und `git diff --check` ausführen. Anker und Beispielbefehle separat prüfen.

`routeTree.gen.ts` wird von TanStack erzeugt und mitversioniert. Nach Routenänderungen neu bauen und Änderungen prüfen. Die Vorschau dient nur der Entwicklung.

## Freigegebener Integrationstest

Nur für autorisierte, lesende Prüfungen eine lokale `.env.local` im Repository-Stamm mit dem SVA-Client-Key gemäß [Vorlage](../../.env.example) verwenden. Bestehende Dateien erhalten. `git check-ignore .env.local` muss den Dateinamen liefern und `git ls-files -- .env.local` leer bleiben.

`pnpm test:bus` lädt die Datei ausschließlich für den Prüfprozess, wählt ausdrücklich den Live-Modus und fragt sechs bekannte Beispiele ab. Die Prüfung erhält keinen Platz in der regulären CI. Sie gibt nur den Prüfschritt und das Ergebnis aus.

Für eine lokale Live-Vorschau nach `pnpm build` im Stammverzeichnis ausführen.

```sh
cd apps/portal
BUS_DATA_MODE=live node --env-file=../../.env.local node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4219 --strictPort
```

Mit Strg+C beenden. Im Live-Modus nur unkritische fachliche Testbegriffe verwenden. Die Browsersuche sendet den Text per POST. Die SVA-BUS-Abfrage verwendet weiterhin GET. Siehe [Adaptervertrag](../architecture/bus.md).


Die lokale Schrift Lato aus @fontsource/lato (OFL-1.1) vermeidet externe Schriftabrufe. Die KERN-Schaltfläche verwendet Fira Sans. Vor Veröffentlichung Bildrechte, Kartennachweis und Lizenzbeilagen prüfen.

Bei `pnpm check` prüft Biome die kognitive Komplexität mit einem Grenzwert von 20 je Funktion. `pnpm check:structure` verwendet Fallow (MIT) für ungenutzte Exporte und Abhängigkeiten, Duplikate und Importgrenzen. Die UI greift über die Serverfunktion auf die Daten zu. BUS und Konfigurationspaket bleiben voneinander und von der Oberfläche getrennt. Regeln stehen in `.fallowrc.json`. Bei Werkzeugupdates die Erkennung mit fehlerhaften Beispielen erneut prüfen.

## Referenzvergleich

`pnpm check:references` ist ein separater, lesender Live-Lauf mit dem lokalen SVA-Zugang. Er gehört weder zu `pnpm check` noch zur regulären CI. Pro Referenzfall ruft er Leistung, zuständige Stellen und Formulare ausschließlich beim SVA-BUS-Server ab. Er öffnet keine verlinkten Seiten.

Die [datierte Referenz](../../scripts/bus-reference.json) enthält Gebiets-, Leistungs- und Stellenkennungen sowie SHA-256-Prüfsummen für Titel, Stellenbezeichnungen und Verweise. Die Reihenfolge der Datensätze beeinflusst den Vergleich nicht. Mehrfachvorkommen werden berücksichtigt. Bei mehr als 100 Stellen oder Formularen bleibt der betroffene Fall wegen unvollständiger Daten ungeprüft.

| Exitcode | Bedeutung |
| --- | --- |
| 0 | Alle Referenzfälle stimmen überein. |
| 1 | Mindestens eine fachliche Abweichung ist zu bewerten. |
| 2 | Mindestens ein Fall konnte technisch nicht geprüft werden. |
| 3 | Es gibt fachliche Abweichungen und technische Störungen. |

Bei einer Abweichung die Quelle über den freigegebenen Adapter lesend prüfen. Einen geänderten Stand erst nach fachlicher Entscheidung gezielt mit neuem Prüfdatum versionieren. Der Prüflauf aktualisiert keine Referenzwerte.

Für den getrennten Tageslauf erzeugt `pnpm build:references` eine eigenständige Datei unter `dist/reference/check-references.mjs`. Ein lokaler Zeitplan kann eine feste Kopie der geprüften Version mit Node 24 im Verzeichnis der eigenen regulären Datei `.env.local` ausführen. Beim Umstellen bestehender Zeitpläne zuerst das Arbeitsverzeichnis festlegen. Das optionale erste Argument bestätigt nur den Pfad dieser Datei. Das gebaute Skript enthält keinen Schlüssel. Die Zugangsdatei darf höchstens 64 KiB groß sein. Symbolische Links als Zugangsdatei werden abgelehnt. Die Berechtigung zum Lesen der Zugangsdatei im Hintergrund ist getrennt vom Terminal zu prüfen. Nach Änderungen des Adapters oder der Referenz den geprüften Stand ausdrücklich im Zeitplan ersetzen. Den Zeitpunkt des letzten erfolgreichen Laufs und den Exitcode überwachen.

## Gemeindegrenzen aktualisieren

[Konfiguration von Quelle, Kartenausschnitt, Stil und Straßenkarte](../../contracts/v1/maps.md). Die erzeugte Geometrie kann im Dateibetrieb als `maps.geometry` übernommen werden.

Die Ortskarte und die schematische Karte auf Leistungsseiten verwenden denselben Ausschnitt aus [VG5000 des BKG](https://gdz.bkg.bund.de/index.php/default/open-data/verwaltungsgebiete-1-5-000-000-stand-01-01-vg5000-01-01.html). Stand 01.01.2026, © [BKG](https://www.bkg.bund.de) 2026 [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0) (Daten verändert), [Datenquellen](https://sgx.geodatenzentrum.de/web_public/gdz/datenquellen/datenquellen_vg_nuts.pdf). Die gesonderte Straßenkarte bleibt unverändert.

Für eine Aktualisierung im Repository-Stamm mit Python 3.11 oder neuer ausführen. Die Werkzeuge werden nur zum Import benötigt.

```sh
python3 -m venv .venv-vg5000
.venv-vg5000/bin/python -m pip install shapely==2.2.0
.venv-vg5000/bin/python scripts/update-vg5000.py
pnpm exec biome check --write packages/portal-config/preview-geometry.json
pnpm check
```

Der Import liest das aktuelle GeoPackage in UTM32 aus dem BKG-Download. Er filtert die Gemeindeebene nach Kreisschlüssel 12063, vergleicht amtliche Gemeindeschlüssel und Namen mit der [Zuordnung zum BUS](../../scripts/havelland-ags.json) und der Gebietsliste und berechnet die SVG-Pfade und Nummernpositionen. Bei Abweichungen die Zuordnung fachlich prüfen. Datenstand, Bezugsjahr und Prüfsumme stehen in der erzeugten Datei. Vor Übernahme den Stand und die Lizenz auf der Produktseite abgleichen und die Karte auf schmalen und breiten Bildschirmen prüfen. Es gibt keinen automatischen Download im Betrieb.

## Gebiete der Vorschau aktualisieren

Mit serverseitigem SVA-BUS-Zugang prüft `pnpm areas:sync` die Gebietsliste und Elternbeziehungen gegen die Vorschau. Exitcode 0 bedeutet Übereinstimmung, 2 eine Abweichung und 1 einen Fehler. Vor Änderungen die Gemeindezuordnung in `scripts/havelland-ags.json` prüfen. Mit `pnpm areas:sync --write` die lokalen Dateien `preview-areas.json` und `preview-parents.json` aktualisieren. Anschließend den Diff, die Ortswahl und die Zuordnung zur BKG-Karte prüfen. Der Server führt diesen Schritt im laufenden Betrieb nicht aus.

## Legacy-Modus

Für bestehende Einzeldateien und die Vorbereitung der [Migration](file-operation.md#aktualisieren-und-zurücknehmen) gilt folgendes Beispiel.

Ohne `PORTAL_STATE_DIR` und `PORTAL_CONFIG_DIR` lädt der Server die [Vorschau](../../packages/portal-config/preview.json) mit dem Kreisgebiet 10547 für localhost und 127.0.0.1. Für weitere Portale ein eigenes Verzeichnis außerhalb des Webroots anlegen. Pro Portal eine JSON-Datei nach dem [Konfigurationsvertrag](../../contracts/v1/README.md) ablegen. Ein explizites Verzeichnis ersetzt die eingebaute Vorschau vollständig. Die folgenden Befehle verwenden ausschließlich Testdaten.

```sh
config_dir=$(mktemp -d)
cp packages/portal-config/preview.json "$config_dir/a.json"
node --input-type=module -e 'import config from "./contracts/v1/examples/local.json" with {type:"json"}; console.log(JSON.stringify({...config, domains:["b.localhost"], popularServiceIds:[]}))' > "$config_dir/b.json"
printf '%s\n' '{"havelland":{"10577":"Rathenow","10688":"Falkensee"}}' > "$config_dir/areas.json"
PORTAL_CONFIG_DIR="$config_dir" BUS_DATA_MODE=fixture pnpm dev
```

[Portal A](http://127.0.0.1:5173) und [Portal B](http://b.localhost:5173) im selben Browser öffnen. Die optionale Datei `areas.json` enthält je Portal-ID eine Zuordnung von Gebiets-ID zu Anzeigename für die lokale Vorschau. Ohne Eintrag ist nur das Standardgebiet verfügbar. Der [Gebietsstand für Havelland](../../packages/portal-config/preview-areas.json) und die [Gebietshierarchie](../../packages/portal-config/preview-parents.json) stammen aus der SVA-BUS-Gebietssuche vom 29.12.2026. Über die Eltern-IDs wurden 26 Gemeinden, 112 Ortsteile und drei Ämter dem Kreis zugeordnet. Die Ortskarte nutzt die [amtlichen VG5000-Gemeindeflächen](#gemeindegrenzen-aktualisieren). Ortsteile und Ämter sind getrennt über die Liste wählbar. Bei Änderungen des Gebietsstands müssen IDs, Elternbeziehungen und Kartenzuordnung erneut abgeglichen werden. Dateien nach Änderungen durch einen Neustart neu laden.

Bei extern konfigurierten Portalen mit Live-Zugang gilt pro Portal die Umgebungsvariable `PORTAL_BUS_KEY_<ID>`. Großbuchstaben verwenden und Bindestriche durch Unterstriche ersetzen. Fehlende Schlüssel führen zu einem Abfragefehler. Der bisherige gemeinsame Schlüssel ist nur für die eingebaute Einzelvorschau zulässig. Keine Schlüssel in Konfigurationsdateien ablegen. Der [Architekturentscheid](../architecture/decisions/0004-domainbindung.md) beschreibt das Verhalten bei Mehrdeutigkeit.
