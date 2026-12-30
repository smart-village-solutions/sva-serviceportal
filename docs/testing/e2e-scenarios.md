# E2E-Szenarien

Diese Liste beschreibt erwartetes Verhalten für künftige Tests. Der lokale Browserlauf deckt Teilwege ab. Die vollständige fachliche Abnahme steht aus.

## Kontrollierter HTTP-Lauf

Nach `pnpm build` startet `pnpm test:e2e` drei [Vite-Vorschauen](../../apps/portal/test-preview.mjs) auf festen Ports mit je einem lokalen HTTP-Testdienst auf einem dynamischen Port. Die [Playwright-Konfiguration](../../playwright.config.ts) verwendet keine laufenden Server wieder. Port 4195 prüft die optionale Anmeldung mit Testkonfiguration und SQLite im Arbeitsspeicher. Port 4194 prüft den Einzelbetrieb und bildet reguläre Zieladressen mit synthetischen BUS-Daten. Port 4193 prüft mehrere Konfigurationen und verwendet lokale Antragsziele. Der Test in `tests/domain.spec.ts` prüft unbekannte Hosts, parallele Zugriffe mit unterschiedlichen Testschlüsseln, falsche Gebiete und einen Domainwechsel im selben Browser. Nur im Testprozess wird der feste BUS-Ursprung auf den Testdienst umgeleitet. Der Zugang ist synthetisch. Die normale Vorschau bleibt unverändert.

Die Testbegriffe `test-limit`, `test-error`, `test-format` und `test-delay` simulieren 429, 503, ungültige Daten und eine verzögerte Antwort. `pnpm test` prüft zusätzlich alle sechs Adapterzugriffe, die Zeitüberschreitung und ein lokales Dienstziel. Der zusätzliche Testlink erscheint neben den Anträgen und wird nicht automatisch aufgerufen.

## Erster durchgängiger Test

1. Starte ohne Ort und suche nach „Wohngeld“. Der Treffer erklärt das Anliegen, ohne eine endgültige Stelle zu behaupten.
2. Wähle Rathenow als Ort der Wohnung. Prüfe, dass die Leistung zum Landkreis Havelland führt. Miet- und Lastenzuschuss bleiben unterscheidbar.
3. Wechsle bei derselben Leistung nach Falkensee. Nun ist die Stadt zuständig. Öffne die Behördenansicht und kehre zur Leistung zurück. Der Ort bleibt erhalten.
4. Prüfe für beide Varianten das Ziel einschließlich relevanter Parameter gegen den Testdatensatz. Fange die Navigation vor dem externen Dienst ab. Es wird kein Antrag gestellt.

## Testmatrix

| ID | Priorität | Situation und erwartetes Ergebnis |
| --- | --- | --- |
| E2E-01 | P0 | Wohngeld wie oben. Identische Angebote erscheinen einmal, unterschiedliche Antragsarten bleiben erhalten. |
| E2E-02 | P0 | Verzögere die erste Ortsantwort bis nach dem Wechsel. Keine alten Texte, Kontakte, Kosten oder Links erscheinen erneut. |
| E2E-03 | P0 | Eine Gewerbeleistung für Rhinow führt im Prüffall an die zuständige Stelle in Rathenow. Der ausgewählte Ort bleibt Rhinow. |
| E2E-04 | P0 | Bei Sondernutzung in Brieselang bleiben örtliche Kosten und mehrere zugeordnete Stellen sichtbar. |
| E2E-05 | P0 | Fehlende Ausweisinformationen für Wustermark führen zur Hilfe. Bei fehlender Stelle für Premnitz bleibt die vorhandene Gewerbeleistung lesbar. |
| E2E-06 | P0 | Zeitüberschreitung, HTTP 429 und Teilausfall unterscheiden sich von null Treffern. Wiederholen erhält den Kontext. |
| E2E-07 | P0 | D1 prüft lokalen Erststart, gültige und ungültige Paketwechsel, Neustart und Rücknahme ohne Studio. In D2 zusätzlich prüfen, dass ein Studio-Entwurf privat bleibt. Veröffentlichung aktiviert eine gültige Version. Eine defekte Folgeversion wird abgelehnt. Rückkehr zur vorherigen Version funktioniert. |
| E2E-08 | P0 | D1 prüft Musterstadt mit identischem Image und trennt je Testdomain Inhalte, Zugänge, Cache und Statistik. D2 ergänzt die Rollenprüfung. Eine unbekannte Domain erhält keine fremde Konfiguration. |
| E2E-09 | P1 | A–Z umfasst örtliche Treffer wie Streetworker in Rathenow. Seitenwechsel verlieren und verdoppeln keine Einträge. |
| E2E-10 | P1 | Ein geteilter Link rekonstruiert Leistung und Gebiet. Ein ungültiger Ort löst eine Rückfrage aus. |
| E2E-11 | P1 | Die Ortsauswahl unterscheidet Gemeinde und Amt Nennhausen. |
| E2E-12 | P1 | Eine leere Suche bietet Korrektur und erneute Suche an. |
| E2E-13 | P1 | Onlineverfahren und Dokumente sind unterscheidbar. Webadressen der Quelle bleiben anklickbar, Skripte werden nicht ausgeführt. |
| E2E-14 | P1 | Fehler in beiden Sprachen an ein kontrolliertes Testpostfach melden. Nur den aktuellen Orts- und Leistungs- oder Behördenbezug und den bereinigten Link übertragen. Keine Suchtexte übernehmen. |

## Testaufbau

Pro Fall synthetische Antworten, Gebiets- und Leistungsbezug, erwartete Stelle, zulässige Ziele und Prüfdatum versionieren. Die örtlichen Erwartungen vor fachlicher Abnahme erneut bestätigen. Externe Systeme im automatischen Lauf ersetzen. Browser, Viewport, Version und Ergebnis festhalten. P0 vor Pilotfreigabe vollständig prüfen. P1 nach Änderungsumfang einplanen und offene Fälle begründen.


## Seitenstruktur in der Vorschau

`tests/shell.spec.ts` prüft Sprunglink, Fokus nach dem Seitenwechsel, Hilfe, Ortswahl über Karte und Liste, Sprachwechsel und A–Z. Zehn Ansichten werden auf horizontales Scrollen und automatisch erkennbare Barrieren untersucht. `tests/portal.spec.ts` prüft zusätzlich den POST der Suche. Eine manuelle Tastatur- und Screenreaderprüfung und die fachliche Abnahme der vollständigen Szenarien bleiben offen.


## Orts- und Leistungsrecherche

`tests/search.spec.ts` prüft die Tastaturauswahl gleichnamiger Gebiete, die Filterung fremder Orte, Ortsteile und Postleitzahlen, die konfigurierbare Ortspflicht, die Rückkehr aus einer Leistung und den Aufruf in einem neuen Tab. Der lokale HTTP-Dienst liefert auch eine englische Suche und überlappende Seiten. Die Tests ersetzen keine Prüfung der Vollständigkeit des Gebietskatalogs oder der amtlichen Texte.


## Wohngeld und Ortswechsel

`tests/detail.spec.ts` hält die erste Antwort zurück, prüft die zweite Ortswahl und gibt die alte Antwort anschließend frei. Nach dem Neuladen müssen Text, Stelle, Kontakte und die beiden Aktionen zum zuletzt gewählten Gebiet gehören. Weitere Fälle prüfen die Kreisansicht, eine leere Zuordnung, einen HTTP-Fehler, den Direktlink mit isolierter Zwischenablage und das Öffnen des lokalen Testziels ohne Referrer. Der Test ruft keinen produktiven Antrag auf.

## Übergabe an einen externen Dienst

`tests/targets.spec.ts` startet auf Port 4194 mit einer Wohngeldsuche und öffnet beide Antragsarten je Ort. Playwright fängt die Navigation im Browserkontext vor dem Netzwerk ab. Ausschließlich der lokale Portalursprung wird durchgelassen. Der Test beantwortet Antragsaufrufe selbst und blockiert andere externe Anfragen. Er prüft die exakte Zieladresse, die GET-Methode ohne Anfragekörper, sensible Header, fehlenden Referrer, isolierte Tabs und die unveränderte Ausgangsseite. Der Test weist weder die Verfügbarkeit des Anbieters noch dessen Weiterleitungen nach.

`packages/bus/src/service-targets.test.ts` prüft die Quellenzuordnung, neue Domains, Parameter, Fragmente und den Ausschluss ausführbarer Inhalte.

## Browserwege und Referenzfälle

| Fall | Kontrollierter Browsernachweis |
| --- | --- |
| E2E-01 | `tests/targets.spec.ts` führt vom Suchbegriff zu beiden Antragsarten und fängt den externen Tab vor der Übertragung ab. |
| E2E-02 | `tests/detail.spec.ts` hält die erste Antwort bis zur zweiten Ortswahl zurück und prüft nach dem Neuladen erneut. |
| E2E-10 | `tests/share.spec.ts` prüft POST, Rückkehr, kopierten Link, neue Sitzung und falsches Gebiet. Der Testdienst erkennt den synthetischen Begriff nur als GET-Parameter im passenden Gebiet. Der Vorschauprozess bricht bei dessen Ausgabe auf stdout oder stderr ab. |
| E2E-12 | `tests/share.spec.ts` korrigiert eine leere Suche zu Wohngeld und prüft den Ort. |

Die Protokollprüfung bezieht sich auf die lokale Testvorschau und die Browserkonsole. Protokolle von Reverse Proxy, Analysewerkzeugen und vorgelagerten Diensten sind separat zu prüfen.

Der [Referenzvergleich](../development/getting-started.md#referenzvergleich) verwendet keine Testvorschau. `packages/bus/src/reference.test.ts` simuliert stattdessen mit einem lokalen HTTP-Dienst geänderte Zuordnungen und Verweise, HTTP 503 und 429 sowie eine unvollständige Antwort. Nach jeder Gegenprobe wird derselbe unveränderte Sollstand geprüft.

### SP-007 · Orientierung auf der Leistungsseite

Die lokale Detailansicht erzeugt die Abschnittslinks und Überschriften aus denselben verfügbaren Textblöcken. Unbekannte Typen erhalten in Überschrift und Inhaltsverzeichnis ein neutrales Dokumentsymbol. Alle Symbole sind für Screenreader ausgeblendet. Der Tastaturtest prüft Fokus, Symbolzuordnung und Umbruch bei 320 Pixeln und 150 Prozent Schriftgröße.

Die Gebietsvorschau verwendet nur einen eindeutigen Anschriftsort mit vorhandener Gebietsfläche. Der Test für Rhinow prüft, dass die Stelle in Rathenow erscheint. Kontakt und Öffnungszeiten bleiben offen lesbar. Ein schematischer Pin ist auf Beispieldaten beschränkt. Es erfolgt keine Geokodierung.

Der Test für kompakte Leistungsdetails kontrolliert verschachtelte Listen mit nachfolgendem Text, Quellenlinks, die unveränderten Metadatenbezeichnungen und die Navigation ohne Freigabeangaben. Ein reiner Webverweis erscheint als verlinkter Stellenname. Sobald Öffnungszeiten vorliegen, bleiben die Kontaktangaben im vollständigen Eintrag sichtbar.

## Standortkarte der Stelle (SP-007)

Im Livebetrieb die Seite mit eindeutiger Besuchsanschrift am Desktop und mit einem reinen Straßentreffer mobil prüfen. Zoom per Tastatur, sichtbare Quellen, Markierung nur am eindeutigen Standort, keine Karte bei Postfach oder reinem Webkontakt. Bei gesperrtem Kartenabruf bleiben Anschrift und Kontakt erreichbar.

## Auffindbarkeit ohne JavaScript

Auf Desktop und Mobilgeräten eine örtliche Leistung über einen bisherigen Link und die bevorzugte Adresse öffnen. H1, Stellen, Dienst, Sprache, Beschreibung und JSON-LD vergleichen. Ort wechseln und örtliche Ziele vergleichen. Hilfe auf Englisch, Suchformular, Trefferlisten und einen ungültigen Ort prüfen. robots.txt und Sitemap auf Portaltrennung, Vorschau und fehlende Suchreferenzen prüfen.

Bei der ersten Gegenprobe erfasste der Test das ausgeblendete Ortsformular und erwartete beim Domainwechsel nur den Portalnamen. Beide Prüfungen beziehen sich nun auf den sichtbaren Suchbereich im Hauptinhalt und den vollständigen Seitentitel.

Die Gegenprobe für Themeneinstiege erwartete zunächst einen alten Ortsparameter. Sie prüft nun den Ortsabschnitt der URL. Der Textvergleich für sichtbare Inhalte lieferte bei JSON-LD einen leeren Wert. Die Prüfung liest deshalb den Skriptinhalt direkt, parst ihn und vergleicht Typ und Zieladresse nach dem Seitenwechsel.

## SP-013 Hilfe und Kontakt

In beiden Sprachen die vier Einstiege prüfen. Eine Frage direkt mit Fragment öffnen, über die Tastatur eine weitere Frage aufklappen und die Schriftgröße im gemeinsamen Dialog ändern. Beim Wechsel zum Ortsverzeichnis bleibt der gewählte Ort erhalten. Telefon und E-Mail stehen ohne Aufklappen bereit. Bei Wechsel auf ein Portal ohne Kontaktkonfiguration dürfen keine Kontaktdaten aus dem ersten Portal erscheinen. Keine Testnachrichten senden.

## Themen und Behördenverzeichnis

`tests/topics.spec.ts` verfolgt beide Zielgruppen bis zur Leistung und zurück. Beim Ortswechsel dürfen gebietsfremde Leistungen nicht in der Liste bleiben. Ein Thema aus dem jeweils anderen Zweig darf keine Treffer liefern.

`tests/office-directory.spec.ts` prüft Standortfilter, Buchstaben, Blättern, Kontaktprofil, Rückweg und den Direktaufruf ohne JavaScript. Eine unbekannte Stelle unterscheidet sich von einem Gebiet ohne Standorte.

## Dateibetrieb

`tests/package.spec.ts` startet eine eigene Vorschau ohne gültige Konfiguration. Der Test aktiviert ein Paket mit Bild, wechselt unter derselben Domain zu einem anderen Portal und prüft Titel, Sprachen, Navigation, gesperrten Medienzugriff, Sitemap und simulierte Matomo-Übergabe. Nach einer abgelehnten Fassung startet die Vorschau aus dem gespeicherten Stand und wechselt zurück. Die Sperrdatei bleibt wirksam. `tests/domain.spec.ts` prüft zusätzlich parallele Anfragen mit getrennten BUS-Zugängen.

`tests/emergency-feedback.spec.ts` prüft beide Sprachen mit einem simulierten Mailprogramm und lokalem Dateipostfach. Die Grenzen des Nachweises und die Gegenproben für alle Gemeinden und die sichtbare Hilfeänderung stehen im [Abnahmeprotokoll](pilot.md).

## Gegenproben nach dem Browserreview

- Die erste Ortsantwort verzögern. Sofort nach Wahl des Ortes in der Kopfzeile mit Enter zu A–Z wechseln. Der Link und die geladene Ansicht müssen den gewählten Ort enthalten.
- Innerhalb einer bereits angezeigten Buchstabenliste vor- und zurückblättern. Keine weitere fachliche POST-Anfrage beim Blättern erwarten. Bei neuem Aufruf, anderem Ort oder anderem Buchstaben den BUS erneut abfragen.
- Gleichzeitige identische Lesezugriffe je Portalversion nur bis zum Abschluss der Anfrage zusammenführen. Freie Suchbegriffe und Ortssuchen ausnehmen. Bei deaktiviertem Cache nach Abschluss erneut die Quelle abfragen. Mit aktivem Cache zehnmal denselben Katalog laden und genau einen BUS-Abruf erwarten. Konfiguration wechseln und den neuen Abruf nachweisen. Hintergrundaktualisierung verzögern, Fehlerfrist überschreiten und einen Zugriffsentzug simulieren. Nach verstrichener Frist oder erkanntem Zugriffsentzug dürfen alte Daten nicht mehr erscheinen.
- Auf der Leistungsseite müssen Kontakt und vorhandene Formulare per Sprunglink und Tastatur erreichbar sein. Bei fehlenden Formularen entfällt das Sprungziel.
- Aktivierte Meldelinks für Leistung, Behörde und technische Hilfe in beiden Sprachen kontrollieren. Die allgemeine Kontaktadresse und der Rückmeldeweg zur Barrierefreiheit bleiben getrennt. Nur für die Zustellprüfung ein kontrolliertes Testpostfach verwenden.

## Datenqualität und Grenzfälle

Für den technischen Vergleich Gebiet, Sprache, Datum, Programmstand und BUS-ID dokumentieren. Eine Liste mit leerem Suchwort genügt für den Katalogvergleich. Für eine konkrete Aussage zu Onlinediensten, Formularen oder Zuständigkeiten immer die Leistungsdetails und beide zugehörigen Listen im selben Gebiet abrufen. Eine fehlende Stelle am Standort bedeutet keine fehlende Zuständigkeit.

| Prüfung | Erwartung |
| --- | --- |
| Vollständigkeit | Rohzeilen und eindeutige IDs separat zählen. Bei wechselnder Gesamtzahl abbrechen. Überlappungen am Seitenende und die letzte ID besonders prüfen. |
| A–Z | Alle Buchstaben zusammen mit dem ungekürzten Katalog vergleichen. Einleitende Klammern und Anführungszeichen ändern den angezeigten Titel nicht. |
| Texte | Kurze, lange und fehlende Beschreibungen sowie Listen, Tabellen und strukturierte Dokumenthinweise prüfen. Ortszusätze nur zur passenden Hierarchie einblenden. |
| Kontakte | Mehrere Stellen, unterschiedliche Kontaktarten, Postfächer ohne Kartenlink und Sprechzeiten in Tabellen prüfen. |
| Verweise | Unterschiedliche Antragsarten und Parameter erhalten. Identische Ziele mit abweichender Reihenfolge der Objektfelder nur einmal anbieten. Kein externer Aufruf. |
| Darstellung | Kontakt und Formulare per Tastatur erreichen. Bei 320 Pixeln Breite und vergrößerter Schrift auf Überlauf und überlappende Klickflächen prüfen. |

Für Datenabweichungen den betroffenen Ort und die Kennung an die Fachprüfung geben. Für Darstellungsfehler eine synthetische Gegenprobe in der Testsuite aufnehmen. Originalantworten und private Prüfberichte bleiben außerhalb des Repositorys.

## BUS-Ergänzungen

`tests/bus-context.spec.ts` prüft englische Fachtexte mit deutschen örtlichen Ergänzungen, kanonische URLs, Zugang und Anfahrt, übergeordnete Stellen und Vorschläge beim Wechsel des Anfangsbuchstabens. `service-context.server.test.ts` prüft ausgefallene Linkerzeugung, Sperren, statische Alternativen, Sichtbarkeit von Personen und unvollständige Übersetzungen.

## Direkter Antrag und externer Einstieg

[Browserfälle](../../tests/service-access.spec.ts) für SP-006, SP-007 und SP-009 prüfen den [Formulareinstieg](../development/external-entry.md), die Gebietsauswahl, Themenkacheln und die Trennung von Leistungs- und Antragslink. Der Testdienst liefert bei Wohngeld zusätzlich zu Miet- und Lastenzuschuss ein weiteres Testziel. Daher beide Zwecke anhand der Linknamen und die fehlende Vorauswahl prüfen. Die positive Angabe zur vollständigen Online-Erledigung stammt ausschließlich aus einem synthetischen Beispiel. Die reale Feldbelegung bleibt zu bestätigen.

## Lebenslagen und Unternehmenslagen

SP-009 · [Themenwege](../../tests/topics.spec.ts) prüfen, ob der Einstieg über die Startseite ohne Kenntnis der Leistungsbezeichnung gelingt. Die ersten sechs örtlich verfügbaren Themen je Zielgruppe folgen der Reihenfolge des BUS. Beide Übersichten bleiben auch ohne die nachgeladene Vorschau verlinkt. Die [Testfälle zum Themenbaum](../../apps/portal/src/topics.test.ts) prüfen verschachtelte Zuordnungen, Doppelungen und Gebietsfremde. Eine Leistung kann in mehreren Themen vorkommen. Innerhalb eines Zweigs zählt jede ID einmal.

Auf einer Leistungsübersicht mit gewähltem Ort Kurztext und Stelle mit der Detailseite vergleichen, den Ort wechseln und die neue Zuordnung prüfen. Ein ausgefallener Zusatzabruf lässt den Leistungslink erhalten. Bei mehreren Stellen zeigt die Karte einen Verweis auf die Details. [Gegenproben](../../apps/portal/src/list-access.server.test.ts) decken auch die kreisweite Ansicht und mehrdeutige Anträge ab. Ein automatisierter Durchlauf belegt keine Verbesserung der Erstauswahl durch Testpersonen.
