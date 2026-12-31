# Portale mit lokalen Dateien betreiben

Die Anwendung nutzt im Dateibetrieb kein Studio. Die BUS-Zugänge bleiben unabhängig von den Einstellungen. Das folgende Beispiel verwendet die lokale Testvorschau und synthetische Antworten.

## Erste Einrichtung

Für die lokale Probe im Repository-Stamm eine eigene Shell verwenden. Das Beispiel trennt die bearbeitbare Quelle vom aktivierten Stand und lässt vorhandene Verzeichnisse unberührt. Für eine dauerhafte Installation beide außerhalb des Webroots auf persistentem Speicher ablegen.

```sh
unset PORTAL_CONFIG_DIR PORTAL_BLOCKLIST_FILE
work=$(mktemp -d)
export PORTAL_STATE_DIR="$work/state"
pnpm portal:config init havelland "$work/source"
pnpm portal:config check "$work/source"
pnpm portal:config activate "$work/source"
pnpm portal:config status
BUS_DATA_MODE=fixture pnpm dev
```

Erwartet wird `havelland` mit Version 1 für `localhost` und `127.0.0.1`. Für die Mehrportalprobe den Server mit Strg+C beenden und in derselben Shell fortfahren.

```sh
pnpm portal:config init musterstadt "$work/source"
pnpm portal:config activate "$work/source"
BUS_DATA_MODE=fixture pnpm dev
```

Nun zusätzlich [Musterstadt](http://musterstadt.localhost:5173) prüfen. Die zweite Vorlage nutzt synthetische IDs. Nach Strg+C zeigt `pnpm portal:config rollback` wieder allein Havelland. Die Quelle enthält weiterhin beide Pakete. Für eine Probe ohne Neustart in einer zweiten Shell die gleichen absoluten Pfade für `work` und `PORTAL_STATE_DIR` setzen.

Im Folgenden steht `config` für das vollständige Quellverzeichnis, hier `"$work/source"`. Die CLI läuft in einer Arbeitskopie mit Node und pnpm. Das Laufzeitimage enthält keine Konfigurations-CLI. Der Prozess, der aktiviert, legt neue Standdateien mit Modus 0600 an. Im Container muss UID 1000 auch nach jedem Wechsel lesen können.

**Die Quelle beschreibt die gesamte Installation.** Fehlende Portalordner entfallen beim Aktivieren. Alle unveränderten Portale in der Quelle belassen. Die erste Domain bestimmt die öffentliche Adresse. Unbekannte Hosts erhalten 421. Bei Live-Daten je Portal einen eigenen `PORTAL_BUS_KEY_<ID>` im Prozess bereitstellen. Die ID wird großgeschrieben, Bindestriche werden Unterstriche. Die alte Einzelvorschau und ihr globaler Schlüssel sind im Dateibetrieb ausgeschlossen.

## Dateien bearbeiten

Der Ordnername entspricht der Portal-ID. In `portal.json` stehen mindestens Portal-ID, Schemaversion, Inhaltsversion, Domains, Standardgebiet, Ortsregel, Name und Feedbackadresse. Die übrigen [Vertragsfelder](../../contracts/v1/config.json) können dort oder als gleichnamige Einzeldatei stehen. Jedes Feld kommt genau einmal vor. Einzelfelder enthalten direkt den Wert ohne Hüllobjekt. Der Zusammenschluss entspricht dem späteren Studio-Nutzobjekt. Eigene Leistungsdaten und Zugangsdaten sind unzulässig.

| Dateiname | Inhalt |
| --- | --- |
| branding.json | Primär-, Sekundär- und Akzentfarbe, lokale Schrift system, lato oder fira-sans, Kopf- und Fußtexte. Die bisherigen symbolischen Medien-IDs bleiben für die Migration lesbar. |
| presentation.json | [Darstellung](../../contracts/v1/presentation.json) mit Titel, Einleitung, Region, DE oder DE/EN, eigenen FAQ, Themenwurzeln, Funktionen sowie hero, logo und crest. Ohne Ortswahl gilt das Standardgebiet selbst als ausgewählter Ort. |
| assets/ | Freigegebene lokale PNG-Dateien für diese drei Rollen. RGB oder RGBA mit 8 Bit ohne Interlacing, höchstens 5 MiB und 12 Millionen Pixel je Bild. Keine ungenutzten Dateien. Die technische Prüfung ersetzt die Rechteprüfung nicht. |
| navigation.json, popularServiceIds.json | Geordnete Einstiege und BUS-Kennungen. Ein Menülink darf etwa `{"serviceId":"101688305","label":{"de":"Wohngeld","en":"Housing benefit"}}` enthalten. Existenz und Eignung im Gebiet separat gegen SVA-BUS prüfen. |
| areas.json, parents.json | Gebietsnamen je ID und Eltern-ID je Untergebiet. Das Standardgebiet gehört nicht unter ein anderes Gebiet. |
| maps.json, officeCoordinates.json | [Geometrien und Karte](../../contracts/v1/maps.md) sowie optionale Koordinaten pro Organisations-ID. Ohne Geometrie bleibt die Liste verfügbar. |
| busCache.json | Die Havelland-Vorlage aktiviert den [BUS-Cache](../architecture/bus.md#gleichzeitige-abrufe-und-az) mit den freigegebenen Fristen. Bei bestehenden Installationen [die Datei](../../packages/portal-config/havelland-bus-cache.json) ergänzen und eine neue Inhaltsversion aktivieren. Ohne Einstellung bleibt der Cache aus. |
| help.json, helpContact.json, footerLinks.json | Zweisprachige Hilfe, Kontakt und HTTPS-Ziele. `feedbackEnabled` in portal.json erst mit freigegebener feedbackEmail aktivieren. Der Hinweis öffnet einen Mailentwurf. |
| seo.json, discovery.json | Startseitentitel und Beschreibung je Sprache sowie Indexierung, Such- und Trainingscrawler und llms.txt. Vorschauen bleiben von der Indexierung ausgeschlossen. |
| analytics.json | Matomo ist standardmäßig aus. Nur mit freigegebenem Ziel und eigener Site-ID aktivieren. |

Matomo erfordert beispielsweise `{"enabled":true,"siteId":8,"endpoint":"https://statistik.example/matomo.php"}` und die getrennte Betriebsfreigabe `PORTAL_MATOMO_MUSTERSTADT=https://statistik.example/matomo.php#8`. Die [Basisdatei für Compose](../../ops/compose.yaml) reicht `PORTAL_MATOMO_<ID>` nicht automatisch durch. Die Variable im Portal-Service unter `environment` ergänzen und den Container neu erstellen. Der Browser sendet bei einem Wechsel der Seitenart einen POST ohne Cookies, Referrer, Suchtext, Ort oder Leistungs-ID. Do Not Track wird beachtet. Ziel und Browserzugriff vor Freischaltung in der Betriebsumgebung prüfen. Im Beispiel ist kein realer Dienst hinterlegt.

Für ein Kreispaket mit Gemeindegeometrie prüft `pnpm areas:sync --package config/havelland` den Gebietsstand. `--write` aktualisiert nur die Arbeitskopie. Neue Gemeindegrenzen und IDs separat [aufbereiten](getting-started.md#gemeindegrenzen-aktualisieren) und das Ergebnis in maps.geometry einsetzen. Ein Gemeindeportal kann eine eigene Liste ohne Kreisimport verwenden.

## Aktualisieren und zurücknehmen

1. Arbeitskopie fertigstellen. Für jedes geänderte Portal die numerische Version über den zuletzt aktivierten Wert erhöhen. `schemaVersion` bleibt 1. Mit `pnpm portal:config check config` Struktur, Medien und Beziehungen testen. Bei Fehlern den gemeldeten Pfad prüfen.
2. `pnpm portal:config activate config` prüft zusätzlich die Versionsfolge und schreibt den kompletten Stand. Die aktive Referenz wird atomar ersetzt. Laufende Anfragen behalten ihren Stand. Ab der nächsten Anfrage ist die neue Version ohne Build und Neustart wirksam. Gleiche Pakete werden ohne neue Aktivierung bestätigt.
3. `pnpm portal:config status` zeigt IDs, Versionen und Domains. Je Domain Inhalt, Bild, Ortsliste, Ansprechpartner und Sitemap prüfen. Bei einem Fehler vor dem Wechsel bleibt die aktive Version erhalten. Ohne gültigen Erststand antwortet das Portal mit HTTP 503.
4. `pnpm portal:config rollback` aktiviert die letzte vorherige Installation mit erhöhten Inhaltsversionen für geänderte Portale. Anschließend Status prüfen und Arbeitskopien für die nächste Änderung anpassen. Eine Rücknahme verändert keine Sperrdatei.

Für Bestandsinstallationen `pnpm portal:config migrate ALTER_ORDNER NEUER_ORDNER` mit einem leeren Ziel verwenden. Es übernimmt die bisherigen Einzeldateien und die gemeinsame areas.json. Früher eingebaute Bilder, Karten und Elternbeziehungen müssen explizit ergänzt werden. Vor Umstellung prüfen und aktivieren. Zum Start ausschließlich PORTAL_STATE_DIR setzen. PORTAL_CONFIG_DIR bleibt als separater Legacy-Modus verfügbar. Der Wechsel zwischen Betriebsarten erfordert einen Neustart.

## Notfallsperre und Sicherung

`PORTAL_BLOCKLIST_FILE` bezeichnet eine separate, nur für den Betrieb schreibbare JSON-Datei. Normalzustand ist `{}`. Beispiel für eine Sperre ist `{"musterstadt":["https://dienst.example/verfahren"]}`. Die normalisierte Adresse einschließlich Query und ohne Fragment gilt nur für das angegebene Portal. Datei über einen temporären Nachbarn atomar ersetzen, die betroffene Auskunft neu laden und die Kontaktalternative prüfen. Bei unlesbarer konfigurierter Sperrdatei bleiben externe BUS-Ziele deaktiviert. Zum Aufheben den Eintrag entfernen. Bereits geladene Seiten müssen neu geladen werden.

Für die Sicherung Schreibvorgänge pausieren und Quellordner, Zustand mit active.json und zugehörigen Standdateien sowie die aktuelle Sperrdatei getrennt sichern. Zugangsdaten unabhängig verwalten. Nach einem Ausfall in ein leeres Zustandsverzeichnis zurückspielen, aktuelle Sperren erhalten, Status prüfen und Portale erneut starten. Die Standdateien werden anhand ihrer Prüfsumme geprüft. Bei einem Lesefehler hält ein laufender Prozess seinen letzten geladenen Stand. Beim Kaltstart kann er auf `previous` aus einem lesbaren Index zurückfallen. `status` und `rollback` lesen dagegen zuerst den aktiven Stand und können bei dessen Beschädigung scheitern. Vor einem Neustart deshalb den [Laufzeitstand vergleichen](operations.md#störungen-eingrenzen) und einen intakten Sicherungsstand bereitstellen. Bei einer nach Abbruch verbliebenen .busy-Sperre zuerst laufende Aktivierungen ausschließen und den Zustand prüfen. Den leeren Sperrordner erst danach entfernen. Der gesamte serialisierte Stand darf 64 MiB nicht überschreiten. Alte Stände bleiben für Sicherung und Wiederanlauf erhalten.

## Bürgerassistent einblenden

In `presentation.json` kann eine Kommune unter `neurabot` den Anzeigenamen und die öffentliche Konfigurations-ID ihres bestehenden Chats hinterlegen. Beispiel mit einer fiktiven Kennung für den Strukturtest.

```json
{
  "neurabot": {
    "name": "Assistenz",
    "id": "11111111-2222-4333-8444-555555555555"
  }
}
```

Die Kennung wird im Browser sichtbar. Hier dürfen keine Zugangsdaten stehen. Beim Öffnen lädt das Portal die Chatansicht von `https://prod-chat-app.neurabot.neuraflow.de` ohne Referrer, Suchtext oder Ortsangabe. Beim Schließen entfernt es die Ansicht. Der Anbieter verwaltet die Unterhaltung. Die Mikrofonfreigabe bleibt im Portal deaktiviert. Für einen separaten Aufruf gibt es einen Link im Dialog.

Vor Freigabe den richtigen Assistenten und die Datenschutzhinweise prüfen. Zum Abschalten das Feld entfernen. Änderungen mit höherer Inhaltsversion prüfen und aktivieren. Vorhandene Pakete ohne dieses Feld bleiben unverändert nutzbar.

## Übertragung der Startseite

Als Titelbild weiterhin ein geprüftes PNG liefern. Die Anwendung erzeugt bei Bedarf WebP mit 480, 800, 1120 oder 1792 Pixeln Zielbreite und Qualität 85. Kleinere Originale werden nicht vergrößert. Die erzeugten Varianten liegen nur im Prozessspeicher. Logo und Wappen bleiben im Originalformat.

Für eine Messung die Node-Laufzeit verwenden. Mit und ohne Gzip auf der Startseite und bei CSS und JavaScript prüfen, ob der Inhalt gleich bleibt. Pro HTML-Aufruf ändert sich die CSP-Nonce. Ein vorgeschalteter Proxy muss Accept-Encoding weiterreichen und Vary erhalten. In einem frischen Browserprofil Desktop und Mobil getrennt messen. Prüfen, dass nur eine Titelbilddatei übertragen wird und die Straßenkartenstile erst bei Bedarf laden.
