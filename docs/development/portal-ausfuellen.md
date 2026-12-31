# Ein kommunales Serviceportal einrichten

Die [Basisvorlage](../../templates/portal/basis/) bildet eine einzelne Gemeinde mit Suche, A–Z, Stellenverzeichnis und Hilfe ab. Sie funktioniert ohne eigene Bilder, Karte oder Statistik. „Beispielstadt“, die Gebiets-ID `901` und alle Adressen unter `.example` sind Testwerte. Die Vorlage bleibt außerhalb von `config/`, damit sie bei einer Aktivierung keine eigene Domain belegt.

## 1. Arbeitskopie anlegen

Lege den öffentlichen Namen, die gewünschte Domain, die Gebiets-ID aus SVA-BUS, Farben, Kontaktdaten und die fünf Links für den Seitenfuß bereit. Entscheide, ob das Portal eine Gemeinde oder mehrere Orte bedient.

Die folgenden Befehle gelten im [eingerichteten Projekt](getting-started.md) mit Node und pnpm. Das Beispiel verwendet die frei gewählte Portal-ID `lindenau`. Wähle eine neue ID und führe den Block in einer eigenen Shell aus.

```sh
id=lindenau
ziel="config/$id"
mkdir -p config
mkdir "$ziel" && cp -R templates/portal/basis/. "$ziel/"
```

Falls der Zielordner bereits existiert, bricht die Kopie ab. Bearbeite nur die drei Dateien im neuen Ordner. JSON benötigt doppelte Anführungszeichen, keine Kommentare und kein Komma nach dem letzten Eintrag. Schreibe IDs als Zeichenketten, Versionen als Zahlen und Schalter als `true` oder `false`. Jedes Feld darf nur einmal vorkommen. Lege Anleitungen und Sicherungskopien außerhalb von `config/` ab.

## 2. Identität und Gebiet festlegen

Öffne [portal.json](../../templates/portal/basis/portal.json) in deiner Kopie. Die ersten sechs Felder für die lokale Probe sehen so aus (Ausschnitt).

```json
{
  "schemaVersion": 1,
  "portalId": "lindenau",
  "version": 1,
  "domains": ["lindenau.localhost"],
  "defaultAreaId": "901",
  "locationPolicy": "before-local-details"
}
```

| Feld | So füllst du es aus |
| --- | --- |
| `schemaVersion` | Bei diesem Vertragsformat immer 1 lassen. |
| `portalId` | Exakt wie der Ordnername. Mit einem Kleinbuchstaben a–z beginnen, danach nur a–z, Ziffern und Bindestriche. Insgesamt höchstens 63 Zeichen. Nach der Einrichtung stabil halten. |
| `version` | Mit 1 beginnen. Bei jeder Änderung eines bereits aktivierten Pakets über den letzten aktiven Wert erhöhen, auch bei Bild- und Textänderungen. |
| `domains` | Hostnamen in Kleinbuchstaben ohne Protokoll, Port, Pfad oder Wildcard. Erste Domain ist die öffentliche Hauptadresse. Weitere Namen durch Komma trennen. Jede Domain nur einem Portal zuweisen. Für den Betrieb die Testdomain ersetzen und DNS, TLS und Proxy separat einrichten. |
| `defaultAreaId` | ID des Startgebiets aus dem angebundenen SVA-BUS, 1 bis 20 Ziffern. Führende Nullen erhalten. Keine PLZ oder Gemeindeschlüssel auf Verdacht einsetzen. |
| `locationPolicy` | Für eine Gemeinde `before-local-details` belassen. Bei mehreren Orten erlaubt dies die Suche vor der Ortswahl. Mit `before-search` wird die Ortswahl schon vor der Suche verlangt und `features.location` muss aktiv sein. |

In [areas.json](../../templates/portal/basis/areas.json) steht links dieselbe ID und rechts der angezeigte Ortsname. Für die lokale Probe genügt `{"901": "Lindenau"}`. Ersetze bei der Umstellung auf echte Daten die ID in beiden Dateien zusammen.

**Mehrere Gemeinden im Kreis.** Verwende die Kreis-ID als Standardgebiet. Trage Kreis und Gemeinden in `areas.json` ein und lege daneben `parents.json` an. Jeder Schlüssel ist ein Kindgebiet, jeder Wert dessen übergeordnetes Gebiet. Das Standardgebiet selbst hat keinen Elternteil. Beispiel mit erfundenen IDs:

| Datei | Inhalt |
| --- | --- |
| `areas.json` | `{"900":"Beispielkreis","901":"Lindenau","902":"Talheim"}` |
| `parents.json` | `{"901":"900","902":"900"}` |

Setze hier `defaultAreaId` auf `"900"` und in `presentation.json` unter `features` den Wert `location` auf `true`. Die Ortsliste funktioniert ohne Karte.

## 3. Texte, Farben und Kontakt in portal.json ausfüllen

Ersetze „Beispielstadt“ in allen drei Dateien, auch in den englischen Texten. Behalte bei Sprachobjekten beide Schlüssel `de` und `en` mit ausgefüllten Texten bei, auch wenn nur Deutsch angezeigt wird.

| Feld | Inhalt und Beispiel |
| --- | --- |
| `name` | Vollständiger Portalname, etwa „Serviceportal Lindenau“ und „Lindenau Service Portal“. |
| `branding.header`, `branding.footer` | Kurzer Name im Kopf, etwa „Lindenau“, und Herausgeber im Fuß, etwa „Stadtverwaltung Lindenau“. |
| `branding.primary`, `secondary`, `accent` | Haupt-, Neben- und Akzentfarbe jeweils als `#RRGGBB`. Die ersten beiden müssen mindestens 4,5 zu 1 Kontrast gegenüber `#e0eff8` erreichen. Bei einem Prüffehler dunklere Varianten wählen. |
| `branding.action` | Optional für den Suchbereich und primäre Schaltflächen, etwa `"#C44D36"`. Der Kontrast zu Weiß muss mindestens 4,5 zu 1 betragen. Ohne Angabe gilt `primary`. Für graue Hintergrundflächen und farbige Aktionen wähle ein dunkles Grau als `primary` und die Markenfarbe als `action`. Rahmen und Flächen folgen der Palette auch im Dunkelmodus. |
| `branding.font`, `branding.titleImages` | Schrift aus `system`, `lato` oder `fira-sans` wählen. `titleImages` als leere Liste belassen. Eigene Bilddateien in Schritt 4 eintragen. |
| `help` | Kurze zweisprachige Hilfe, beispielsweise „Hilfe und Kontakt“. |
| `helpContact` | Öffentliche `email` ersetzen. Optional `phone` ergänzen, etwa als `{"email":"info@lindenau.example","phone":"+49 30 123456"}`. Mindestens eines der beiden Felder angeben, wenn das Objekt vorhanden ist. |
| `feedbackEmail`, `feedbackEnabled` | Auch bei deaktivierter Funktion eine Adresse eintragen. Erst nach Freigabe des Postfachs auf `true` setzen. „Problem melden“ öffnet einen E-Mail-Entwurf. |
| `footerLinks` | Vollständige HTTPS-Adressen einsetzen. `homepage` führt zur kommunalen Website, `contact` zum Kontakt, `imprint` zum Impressum, `privacy` zum Datenschutz und `accessibility` zur Erklärung zur Barrierefreiheit. Alle Ziele einzeln öffnen und auf Portalbezug prüfen. |
| `discovery` | In der Vorschau alles deaktiviert lassen. Vor Veröffentlichung über Suchmaschinenindexierung (`index`), ChatGPT-Suche (`chatgptSearch`), GPTBot (`gptBot`) und `llmsTxt` einzeln entscheiden. |
| `analytics.enabled` | `false` belassen, bis Matomo mit eigener Site-ID und Endpunkt [eingerichtet und freigegeben](file-operation.md#dateien-bearbeiten) ist. |

## 4. Startseite und Navigation abstimmen

Trage in [presentation.json](../../templates/portal/basis/presentation.json) unter `region` die Gebietsbezeichnung, unter `headline` die Hauptüberschrift und unter `intro` einen kurzen Satz zum Angebot ein. `languages` akzeptiert `["de"]` oder `["de","en"]`.

Die Schalter stehen unter `features`. Das Feld `navigation` in **portal.json** legt die Reihenfolge der Menüpunkte fest. Jeder Eintrag darf nur einmal vorkommen. Die Basis enthält `search` (Suche), `az` (A–Z), `offices` (Stellen) und `help` (Hilfe).

| Schalter | Wann einschalten? |
| --- | --- |
| `location` | Bei mehreren Orten. Ausgeschaltet gilt das Standardgebiet als ausgewählt. |
| `map` | Für die Kartenansicht zusätzlich `location` aktivieren, [maps.json](../../contracts/v1/maps.md) vorbereiten und `map` ins Menü aufnehmen. |
| `theme` | Erlaubt den Wechsel zwischen hellem und dunklem Farbmodus. |
| `offices` | Für das Stellenverzeichnis aktiv lassen. Bei Abschaltung auch `offices` aus dem Menü entfernen. |
| `popular` | In `portal.json` unter `popularServiceIds` die gewünschten BUS-Leistungs-IDs in Reihenfolge eintragen, etwa `["101","102"]` als Testwerte. `popular` ins Menü aufnehmen und jede Leistung im Zielgebiet prüfen. |
| `topics` | Für Themen in `presentation.json` auf oberster Ebene `"topicRoots": {"privat":"301","unternehmen":"302"}` mit zwei unterschiedlichen, vor Ort geprüften BUS-Themen-IDs ergänzen. `topics` ins Menü aufnehmen. Ohne eigene Werte greift die Anwendung auf die Themenwurzeln der Havelland-Vorlage zurück. |

**Optionale Bilder.** Lege im Portalordner `assets/` an. Kopiere nur freigegebene, verwendete PNG-Dateien hinein. Erlaubt sind RGB oder RGBA mit 8 Bit ohne Interlacing, höchstens 5 MiB und 12 Millionen Pixel pro Bild. Dateinamen mit einem Buchstaben oder einer Ziffer beginnen, danach nur Buchstaben des lateinischen Grundalphabets, Ziffern, Bindestrich oder Unterstrich und die Endung `.png` verwenden. Ergänze auf oberster Ebene von `presentation.json` nur die vorhandenen Rollen, jeweils ohne Pfad. Beispiel für drei Dateien (Ausschnitt):

```json
{
  "logo": "logo.png",
  "crest": "wappen.png",
  "hero": "titelbild.png"
}
```

## 5. Kopie isoliert prüfen

Verwende dieselbe Shell wie in Schritt 1. Der folgende Test kopiert nur dein neues Portal in ein temporäres Verzeichnis. Die laufende Installation und andere kommunale Pakete bleiben unverändert.

```sh
(
  set -e
  unset PORTAL_CONFIG_DIR PORTAL_BLOCKLIST_FILE
  work=$(mktemp -d)
  export PORTAL_STATE_DIR="$work/state"
  mkdir "$work/source"
  cp -R "$ziel" "$work/source/$id"
  pnpm portal:config check "$work/source"
  pnpm portal:config activate "$work/source"
  pnpm portal:config status
  BUS_DATA_MODE=fixture pnpm --filter @sva/portal dev --port 5197 --strictPort
)
```

Öffne für das Beispiel [lindenau.localhost](http://lindenau.localhost:5197/). Der Host muss in `domains` stehen. Beende den Server mit Strg+C. Nach Änderungen den Block erneut ausführen, weil die Probe eine Kopie verwendet.

- [ ] Status zeigt die eigene Portal-ID, Version und Domain. Ein fremder Host wie `fremd.localhost:5197` erhält HTTP 421.
- [ ] Namen, Kopf- und Fußbereich, Startseite, Bilder und Hilfe stimmen auf Mobilgerät und Desktop in allen aktivierten Sprachen. Farben und Tastaturfokus sind gut erkennbar.
- [ ] Suche, A–Z und alle sichtbaren Menüpunkte funktionieren. Bei Ortswechsel ändern sich Zuständigkeiten und Kontakte gemeinsam.
- [ ] Vor dem Betrieb nach `Beispielstadt`, `.example`, `.localhost` und den Test-IDs suchen. Jeden Treffer ersetzen oder fachlich bestätigen.
- [ ] Mit dem zuständigen Fachbereich echte Gebiete, Leistungen, Stellen und Formularziele prüfen. Der lokale Test mit synthetischen Daten kann diese Zuordnung nicht bestätigen.

## 6. Für den Betrieb übergeben

Die dauerhafte Quelle und den aktiven Stand außerhalb des Webroots getrennt aufbewahren. Zugangsdaten gehören ausschließlich in die Betriebsumgebung. Für `lindenau` heißt die Variable `PORTAL_BUS_KEY_LINDENAU`. Bindestriche der Portal-ID werden im Variablennamen zu Unterstrichen.

**Eine Aktivierung ersetzt die gesamte Installation.** Alle bisherigen Portalordner in der vollständigen Quelle belassen. Niemals das temporäre Testverzeichnis für den Betrieb aktivieren. Vor der Übergabe die vollständige Quelle mit `pnpm portal:config check config` prüfen, wenn `config/` diese Quelle ist. Nach Freigabe dem [Verfahren für Aktivierung und Rücknahme](file-operation.md#aktualisieren-und-zurücknehmen) folgen und jede Domain erneut kontrollieren.

Weitere Felder und Formate stehen im [Konfigurationsschema](../../contracts/v1/config.json) und im [Darstellungsschema](../../contracts/v1/presentation.json). Die Prüfung der Domaintrennung gehört zu [SP-018](backlog.md) und [E2E-08](../testing/e2e-scenarios.md).
