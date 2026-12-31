# SVA-BUS-Adapter

Der Einstieg ist `@sva/bus/server` in `packages/bus`. Die Serverfunktion der Anwendung wählt mit `configuredBus` und dem für die Domain aufgelösten Zugang den Transport. Ohne Modus gilt `fixture`. Ein unbekannter Modus oder ein fehlender Live-Schlüssel löst einen Konfigurationsfehler aus.

Der einzige externe Ursprung ist [SVA-BUS](https://bus-api.smart-village.app/api/v1/). GET-Anfragen verwenden HTTPS, `x-federal-state` (standardmäßig `BB` für Brandenburg, optional `ST` für Sachsen-Anhalt über die serverseitige Variable `PORTAL_BUS_STATE_<ID>` je Portal, analog zu `PORTAL_BUS_KEY_<ID>`, Änderung erfordert einen Neustart), `Accept-Language: de` (bei englischer Leistungssuche, Vorschlägen und englischen Detailtexten `en`) und den serverseitigen Header `x-api-key`. Der Browser legt weder Ursprung noch Header fest. Weiterleitungen werden abgelehnt. Die reguläre Zeitgrenze beträgt acht Sekunden.

| Methode | Pfad | Eingabe |
| --- | --- | --- |
| areas | political-area/search | searchWords |
| catalog | pst/find | areaId, leeres searchWord, selectAttributes |
| search | pstExtended/find | areaId, searchWord |
| service | pstExtended/{id} | Leistungs-ID und areaId |
| applicationLinks | common/onlineApplicationLink | pstId, areaId |
| onlineDetails | os/findByCompetence | pstId, areaId |
| people | person/find | pstId, areaId, selectAttributes |
| initials | pst/startsWith | startsWith, areaId, selectAttributes |
| categories | pstCategory/find | areaId, leeres searchWord, selectAttributes |
| officeDirectory | ou/findByArea | areaId, selectAttributes |
| officeDetail | ou/{id} | Stellen-ID |
| offices | ou/findByCompetence | pstId, areaId |
| forms | form/find | pstId, areaId, includeLocalForms=true |

Listen nehmen zusätzlich Offset und Limit entgegen. Die Ortssuche liefert `values`, die übrigen Listen enthalten `results[].object`. Die Ausgabe enthält `items` und `total`. Bei mehrseitigen Listen muss die Fachlogik Überschneidungen anhand der ID berücksichtigen. Numerische Kennungen bleiben Zeichenketten. Die Detailabfrage übernimmt nur die modellierten Felder. Verschachtelte Rohfelder sind keine freigegebenen HTML-Inhalte oder Linkziele.

## Themen und Behörden

Die Einstiege für Privatpersonen und Unternehmen verwenden die BUS-Wurzeln 109394461 und 109397139. Eine Zuordnung zählt nur, wenn die Leistungs-ID im aktuellen Gebietskatalog vorkommt. Die Navigation behält die übergeordneten Themen dieser Treffer. Leistungen ohne Thema bleiben im Katalog und in der Suche verfügbar.

Das Verzeichnis zeigt Standorte im Gebiet. Erst nach Abgleich der ID mit dieser Liste lädt das Portal ein Standortprofil. Für eine Leistung gilt ausschließlich die eigene Zuständigkeitsabfrage, auch bei auswärtigen Stellen. Fehlen Zuordnung und amtliche Verwaltungsadresse, führt ein allgemeiner Verweis zum Verzeichnis. Ein Abfragefehler bleibt als Fehler erkennbar.

## Fehlerbehandlung

Eine leere Liste ist ein gültiges Ergebnis. Der Adapter unterscheidet Eingabefehler, Konfiguration, Zugriff (401 und 403), Drosselung (429 mit optionalem Retry-After), Serverfehler (5xx), sonstige HTTP-Fehler, Transport, Zeitüberschreitung und Schemafehler. Er wiederholt Anfragen nicht automatisch. Die Seite erhält eine reduzierte Darstellung ohne Rohantworten und Zugangsdaten.

## Grenzen

Die Weboberfläche nutzt Katalog, Suche, Detail und zugehörige Stellen. Der Katalog wird seitenweise geladen. Der Browser schickt den Suchtext per POST an die Serverfunktion. Eine zufällige Referenz in der URL verweist auf die letzte Suche im Arbeitsspeicher des Tabs. Ein Neuladen verwirft den Suchtext. Serverprotokolle und Weiterleitung an SVA-BUS sind gesondert zu prüfen. Die Suche zeigt bis zu 20 Datensätze je Seite in BUS-Reihenfolge. Der Adapter übernimmt für die Freitextsuche zusätzlich den optionalen `teaser` aus `results[].object`. Er entfernt HTML, normalisiert Leerraum und kürzt Klartext wie bei den Themen auf höchstens 210 Zeichen. Bei fehlendem, ungültigem, leerem oder titelgleichem Text bleibt der Titel allein stehen. Ein zusätzlicher Abruf für den Kurztext entfällt. Der Tab merkt sich pro Gebiet und Sprache die IDs früherer Seiten der aktuellen Suche. Die Gesamtzahl stammt vom BUS und kann überlappende Treffer enthalten.

Die Ortssuche verwendet bis zu 500 Vorschläge. Der Server filtert anhand der zum Portal gehörenden Gebiets-IDs und übergibt nur ID, Name, Gebietstyp und Elternname. Für mehr Treffer fordert der Dialog eine präzisere Eingabe an. Die Auswahl erfordert eine Bestätigung. Bei `before-search` setzt bereits die Freitextsuche einen konkreten Ort voraus. Bei `before-local-details` darf die Recherche im Ausgangsgebiet beginnen. Die Zuständigkeit wird erst im ausgewählten Ort geladen.

Weitere Felder, Ortsauflösung, Formulare, Links und Fehlerbehandlung pro Teilbereich folgen gesondert. Für einen geteilten Betrieb sind eine vertrauenswürdige Domainzuordnung und getrennte Schlüssel pro Portal erforderlich.


## Gebietsbezogene Leistungsseite

Die Abfragen für die Leistung und zugehörige Stellen verwenden dasselbe Gebiet. Im Ausgangsgebiet bleibt der Abschnitt zur örtlichen Zuständigkeit ausgeblendet. Bei fehlgeschlagener Stellenabfrage bleibt der Leistungstext erhalten. Bei einem Wechsel zeigt der Browser bis zum nächsten Ergebnis keine alten örtlichen Aktionen.

Der Server liest die Textbausteine mit parse5 (MIT) als inaktives HTML und übergibt Text an React. Die Seite erhält keine HTML-Attribute oder Skripte. Der Adapter sammelt Verweise in Textblöcken aus den Linkfeldern und aus eingebetteten Ankern. Eingebettete Ziele erscheinen am Ende des Abschnitts.

## Externe Links

Die fachliche Verantwortung für die Zielauswahl liegt beim BUS. Informationslinks, Behördenwebsites, Verwaltungshilfe, Termine, Formulare und Onlineverfahren benötigen keine Einzelfreigabe im Portal. Die [Linkaufbereitung](../../packages/bus/src/service-targets.ts) übernimmt absolute HTTP- und HTTPS-Adressen sowie Mail- und Telefonlinks einschließlich vorhandener Parameter und Fragmente. Das Portal ruft die Ziele nicht zur Prüfung ab. Es ergänzt keine Portalparameter und setzt separate Konfigurationsfelder nicht in URL-Parameter um.

Identische Onlineangebote innerhalb einer Leistung und eines Gebiets werden nach Name, Ziel und Konfigurationsparametern gruppiert. Quell-IDs verbleiben auf dem Server. Die Testvorschau verwendet lokale Antragsziele. Der kopierbare Direktlink enthält nur Leistung, Gebiet und gegebenenfalls Sprache.

### Textstruktur, Kosten und Fristen

Bei Textblöcken bleiben Absätze, einfache Umbrüche, Listen und Tabellen als geprüfte Struktur erhalten. Für die Textansicht von Öffnungszeiten werden Leerzeilen entfernt. Die API liefert strukturierte Kosten, Fristen, Bearbeitungszeiten und Unterlagen separat. Innerhalb eines Gebiets behalten sie ihre ursprüngliche Reihenfolge. Die Oberfläche zeigt sie nur bei übereinstimmendem Gebiet und gleicher Sprache mit dem passenden Textblock zusammen.

Jede Position verweist über Indizes auf ihre eigenen geprüften Abschnittslinks. Eine wiederholte URL bleibt jeder zugehörigen Position zugeordnet. Die Notfallsperre wirkt weiterhin auf die zentrale Linkliste. Ohne Zuordnung zum Datensatz verbleiben Verweise beim gesamten Abschnitt. Eurobeträge und bekannte Zeiteinheiten werden für die deutsche Anzeige formatiert, unbekannte Einheiten bleiben erhalten.

### Kontakte der zuständigen Stelle

Der Adapter bildet aus eindeutigen Telefon- und Mailangaben Ziele für `tel:` und `mailto:`. Die lesbare Schreibweise bleibt erhalten. Fax und mehrdeutige Angaben bleiben Text. Für Websites ohne Protokoll ergänzt er bei erkennbarem Domainnamen HTTPS.

Besuchsanschriften verlinken auf die [Kartensuche von Google Maps](https://developers.google.com/maps/documentation/urls/get-started). Beim Öffnen des Links übergibt das Portal ausschließlich Straße, Hausnummer, Postleitzahl und Ort der Stelle. Postanschriften und Postfächer erhalten keinen Kartenlink.

## Standortkarten

Für die Karte fragt der Portalserver den Mapstick-Dienst unter `mapstick.smart-village.app` mit Straße, Hausnummer, PLZ und Ort der öffentlichen Besuchsanschrift ab. Suchbegriffe, Besucherstandort, Client-IP und BUS-Zugangsdaten werden dabei nicht weitergegeben. Der Browser bezieht die Daten über die eigene Domain. Die Zuordnung wird eine Stunde prozesslokal gehalten. Mehrere Replikate benötigen Sitzungsbindung oder einen gemeinsamen Speicher.

MapLibre GL rendert OpenMapTiles aus dem PMTiles-Archiv mit reduzierten Farben. Nur ein eindeutiger Hausnummerntreffer erhält eine Markierung. Bei einem Straßentreffer zeigt die Karte die Umgebung ohne Pin. Der externe Adresslink bleibt unabhängig verfügbar.

Ein [konfigurierter Standort](../../contracts/v1/README.md#koordinaten-einer-organisationseinheit) hat Vorrang. Dann entfällt die Geokodierung. Die Position wird anhand der BUS-ID der Organisationseinheit im aktuellen Portal ermittelt. Die vollständige Zuordnung bleibt auf dem Server.

## Gleichzeitige Abrufe und A–Z

Für jede unveränderliche Portalkonfiguration teilt der Server gleichzeitig laufende identische Abrufe öffentlicher Fachdaten. Methode und sämtliche Argumente einschließlich Gebiet und Seitengrenzen bestimmen die Zuordnung. Freie Orts- und Leistungssuchen sind ausgenommen. Ohne Aktivierung endet die Wiederverwendung mit dem laufenden Abruf.

Nach fachlicher Freigabe lässt sich der Speicher mit einer neuen Konfigurationsversion über `busCache` in portal.json oder separat in busCache.json einschalten. Das folgende Beispiel zeigt die vorgeschlagenen Laufzeiten in Sekunden. Nur `enabled` ist im Objekt erforderlich.

```json
{
  "enabled": true,
  "maxMiB": 16,
  "areasSeconds": 86400,
  "catalogSeconds": 21600,
  "servicesSeconds": 21600,
  "officesSeconds": 3600,
  "responsibilitiesSeconds": 3600,
  "formsSeconds": 3600,
  "onlineSeconds": 3600,
  "revalidateSeconds": 60,
  "ifErrorSeconds": 900
}
```

Gebietsdaten betreffen BUS-Abfragen anhand konfigurierter Ortsnamen für die Verwaltungshilfe. Die lokalen Ortslisten folgen weiterhin der Paketversion. Katalog, Themen und A–Z verwenden dieselbe Frist. Behörden und sichtbare Kontakte folgen officesSeconds. Für eine Gruppe deaktiviert 0 die Speicherung. Je Version gelten bis zu 2048 Einträge und 1 bis 128 MiB für serialisierte Nutzdaten und Schlüssel. Bei Platzbedarf weichen die am längsten ungenutzten Einträge zuerst.

Beide Zusatzfristen zählen ab dem Ende der jeweiligen regulären Laufzeit. Innerhalb der ersten Minute startet der nächste Zugriff eine Hintergrundaktualisierung und erhält den bisherigen Stand. Bis 15 Minuten nach Ablauf kann bei Timeout, Transportfehler, HTTP 429 oder 5xx noch der letzte Stand zurückgegeben werden. Eine Wartezeit nach Drosselung gilt pro Eintrag innerhalb dieser Grenze. Andere Fehler verwerfen den Eintrag. Neue Portalversionen starten leer. Siehe [ADR 0007](decisions/0007-bus-cache.md).

Bei einer mehrseitigen Buchstabenliste gehören die bereits ermittelten IDs und Namen dieses Buchstabens zur aktuellen Ansicht. Der Browser zeigt davon jeweils 20 Einträge. Ein Direktaufruf fragt die Daten erneut ab. Die Liste wird beim Verlassen der Ansicht verworfen.

## Ergänzende BUS-Angaben

Das Portal bevorzugt die vom BUS erzeugten Antragslinks. Eine statische URL bleibt bei Ausfall der Linkerzeugung nutzbar. Erfordert ein Dienst Parameter oder enthält sein Link Platzhalter, ist ohne fertiges Ziel nur ein Hinweis möglich. Der Server kombiniert keine Werte aus URL und Konfigurationsparametern. Die Notfallsperre gilt für ursprüngliche und erzeugte Ziele. Zusatzinformationen zu Identifizierung, Vertrauensniveau, Sprachen und Zahlung erscheinen nur nach Zuordnung über die Dienst-ID.

Für die englische Ansicht wird bei ausgewiesener Übersetzung dieselbe Leistung im selben Gebiet erneut abgerufen. Die Zuordnung erfolgt nach Textblockschlüssel. Deutsche Ergänzungen, strukturierte Angaben, fehlende Abschnitte und Links bleiben erhalten. Bei Ausfall bleibt die deutsche Fassung. Der BUS liefert die fachlichen Inhalte. Das Portal übersetzt sie nicht selbst.

Öffentliche Ansprechpersonen erfordern explizite Sichtbarkeit, ausgeschaltete Anonymisierung, Zuordnung zur dargestellten Stelle sowie Gebiet und Leistung in derselben Zuständigkeit ohne weitere Kriterien. Bei fehlenden Merkmalen, unklaren Einschränkungen oder Ausfall bleibt der Kontakt der Stelle. Die Personensuche gehört ausschließlich zum örtlichen Leistungsdetail. Technische Kennungen von Kommunikationssystemen erscheinen nicht als Kontaktweg.

Das Standortprofil verlinkt eine Elternstelle nur im aktuellen Verzeichnis. Verkehr, Zugänglichkeit, Anfahrt und Parkmöglichkeiten bleiben der jeweiligen Anschrift zugeordnet. Beim Abgleich der vorgegebenen Gebietsliste prüft das Synchronisationsskript zusätzlich die Gemeindeschlüssel der mitgelieferten Zuordnung. Externe Pakete benötigen eine eigene geprüfte Kartenzuordnung.

Die Vorschläge ab drei Zeichen verwenden einen einzelnen Anfangsbuchstaben, Gebiet und Sprache. Die ersten maximal 500 BUS-Titel des Buchstabens werden im Browser auf höchstens sechs Präfixtreffer eingegrenzt. Der vollständige Suchbegriff wird erst beim Absenden übertragen. Die Hauptsuche bleibt unabhängig.

[Technische TSA-Probe und Referenzvergleich](../testing/tsa.md)

## Zusätzliche Ziele in der Trefferliste

Bei gewähltem Ort lädt der Browser für sichtbare Suchergebnisse und thematische Leistungskacheln höchstens zwei Ergänzungen gleichzeitig. Der Server kombiniert dafür die örtliche Leistung und die Antragslinks über die bestehenden Lese-Caches. Fehlt eine Antwort, bleibt die normale Navigation erhalten. Nur ein eindeutiger Webantrag ohne ungeklärte oder gesperrte Alternativen erhält einen Direktlink. Der optionale boolesche Wert `fullyOnline` am Leistungsobjekt wird ausschließlich bei explizitem `true` als Hinweis ausgegeben. Die Verfügbarkeit dieses Feldes im produktiven BUS ist ungeklärt.

## Eingabevorschläge der Leistungssuche

Ab drei Zeichen fragt das Portal nach 300 ms die ersten bis zu 500 Titel zum Anfangsbuchstaben im gewählten Gebiet und in der gewählten Sprache ab. Die Liste zeigt maximal sechs eindeutige Titel mit dem eingegebenen Präfix und höchstens 120 Zeichen. Der vollständige Suchbegriff bleibt bis zur eigentlichen Suche im Browser. Vorschläge nutzen keine künstlich ergänzten Titel. Eine ausgefallene oder leere Vorschlagsliste verhindert die Suche nicht.
