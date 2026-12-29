# Abnahmeprotokoll für den Havelland-Pilot

Der lokale Testlauf verwendet synthetische Antworten. Die fachliche Freigabe und der Nachweis auf der Testdomain stehen aus. Für jeden Lauf eine eigene interne Kopie führen. Keine Zugangsdaten, personenbezogenen Rückmeldungen oder unbearbeiteten Protokolle ins Repository übernehmen.

| Prüfstand | Eintrag |
| --- | --- |
| Datum, prüfende Rolle, Umgebung und Domain | offen |
| Revision, Image-Digest, Paketversion und Medienstand | offen |
| Browser, Gerät, Hilfsmittel und Versionen | offen |
| Datenquelle und Abrufzeit, getrennt für Simulation und SVA-BUS | offen |
| Befunde, Belegverweise, Verantwortlichkeit, Nachprüfung | offen |
| Freigabeentscheidung mit Datum und Rolle | offen |

## Inhalte und Fachprüfung

| Gegenstand | Nachweis am vorgesehenen Stand | Entscheidung |
| --- | --- | --- |
| Logo, Wappen und Titelbild | Dateinamen, Rechte, Herkunft und Darstellung bei schmaler Breite dokumentieren. Auch bewusst fehlende Medien vermerken. | offen |
| Startseite, häufige Leistungen, Themen und Hilfe | Deutsche und englische Fassung, Navigation sowie sichtbare Sprachrückfälle prüfen. | offen |
| Kontakt und Pflichtinformationen | Konfigurierte Ziele für Homepage, Kontakt, Impressum, Datenschutz, Barrierefreiheit und Lizenz mit der freigegebenen Liste vergleichen. Geltungsbereich der Erklärung und Rückmeldeweg bestätigen. | offen |
| Stellen und Verfahren | Je Gebiet Leistungskennung, Stellenkennung, verfügbare Kontakte und übernommene Zieladresse einschließlich Parametern abgleichen. Keine Anträge stellen. | offen |

Für den lesenden Vergleich die vier Gebiet-Leistungs-Paare im [Referenzbestand](../../scripts/bus-reference.json) einzeln erfassen. Ergänzend die Fälle mit fehlenden Angaben in Wustermark und Premnitz aus [E2E-05](e2e-scenarios.md#testmatrix) prüfen. Bei verändertem Datenbestand zuerst das fachliche Soll klären. Keine BUS-Inhalte im Portal korrigieren. Abweichungen zwischen Quelle und Anzeige der Entwicklung zuordnen. Fehler der Quelle mit Gebiets- und Leistungs-ID, gegebenenfalls Stellen-ID und Abrufzeit für die BUS-BB-Redaktion dokumentieren.

| Gebiet | Leistung | Sollstelle oder Verfahren | Ist, Sprache und Parameter | Befund und Nachprüfung |
| --- | --- | --- | --- | --- |
| offen | offen | offen | offen | offen |

## Dateibetrieb und Browserlauf

1. Freigegebenes lokales Paket mit Medien auf der Testdomain aktivieren. Image-Digest festhalten. Alle 26 Gemeinden über die Liste wählen, Kennung und sichtbaren Ort vergleichen. Die Kartenziele mit der Liste abgleichen.
2. Hilfetext im lokalen Paket ändern und Version erhöhen. Vor Aktivierung bleibt der alte Text sichtbar. Nach Aktivierung die neue Fassung in einer frischen Sitzung belegen. Rücknahme prüfen. Image-Digest erneut vergleichen.
3. [Alle 14 Szenarien](e2e-scenarios.md#testmatrix) je Ansicht erfassen. Für 07 und 08 gelten die Fälle im Dateibetrieb. Bei 13 auch die lokale Notfallsperre prüfen. Bei 14 ausschließlich kontrollierte Testadressen verwenden.
4. Je Szenario und Umgebung eine Zeile führen. Simulierte Ausfälle und lesende Vergleiche getrennt protokollieren. Ausgelassene Prüfungen bleiben offen.

| ID und Variante | Quelle | Chromium Desktop | Chromium Mobil emuliert | Beleg und Restpunkt |
| --- | --- | --- | --- | --- |
| offen | offen | offen | offen | offen |

### Lokale Gegenproben

Nach `pnpm build` lässt sich die Teilmenge mit `pnpm exec playwright test tests/pilot.spec.ts tests/package.spec.ts tests/emergency-feedback.spec.ts` wiederholen. Der gesamte Browserlauf erfolgt mit `pnpm test:e2e`.

| Prüfung | Desktop | Mobil emuliert |
| --- | --- | --- |
| 26 Ortswechsel per Eingabetaste sowie axe und Umbruch bei 150 % Schriftgröße auf Leistung, Behörde und englischer Hilfe | 2 bestanden | 2 bestanden |
| Hilfe vor und nach Aktivierung, Portalwechsel, Neustart und Rücknahme im selben Build | 1 bestanden | 1 bestanden |
| Notfallsperre und Übergabe an lokales Testpostfach | 2 bestanden | 2 bestanden |

Der simulierte Mailclient schreibt vier Nachrichten pro Browserprojekt in ein isoliertes temporäres Postfach. Der Test liest Empfänger, Betreff, Ortsbezug und bereinigten Link zurück und entfernt das Postfach. System-Mailprogramm, SMTP und externer Empfang bleiben ungeprüft.

## Bedienbarkeit und Barrierefreiheit

Auf Desktop und Mobilgerät die Suche starten, Ort wählen und wechseln, Leistung und Stelle lesen und den Übergang zum Dienst bis vor die externe Navigation prüfen. Jeweils mit Tastatur und Screenreader wiederholen. Fokusreihenfolge und Rückkehr nach Dialogen, Ansage von Ortswechsel, Fehlern und Ergebnissen, verständliche Linknamen und erreichbare Hilfe dokumentieren. Erklärung und Rückmeldeweg separat am vorgesehenen Portal prüfen. Automatische Prüfungen decken diese Schritte nur teilweise ab.

### Vorab festgelegte Aufgaben für die interne Probe

- Privatperson mit Mietwohnung in Falkensee sucht Unterstützung bei der Miete. Soll sind Wohngeld und die örtlich zuständige Stelle oder der Mietzuschuss.
- Unternehmen will in Rhinow ein Gewerbe anmelden. Soll sind die Gewerbeanmeldung und die für Rhinow zuständige Stelle in Rathenow gemäß Prüffall.

Vor Beginn die Ziele gegen den freigegebenen Stand bestätigen und alle Versuche eintragen. Beide Zeiten ab Aufgabenstart messen. Hilfe durch die Testleitung, Abbruch und Fehlleitung dokumentieren.

| Aufgabe und Versuch | Gerät und Eingabe | Leistung in s | Stelle oder Dienst in s gesamt | Ziel korrekt erreicht | Abbruch, Hilfe oder Fehlleitung |
| --- | --- | --- | --- | --- | --- |
| Privat | offen | offen | offen | offen | offen |
| Unternehmen | offen | offen | offen | offen | offen |

Ziel sind höchstens 60 Sekunden zur Leistung und insgesamt höchstens 120 Sekunden zur richtigen Stelle oder zum Verfahren. Zeitüberschreitungen je Messpunkt separat zählen. Für die Erfolgsquote alle korrekt abgeschlossenen Versuche durch alle vorab festgelegten Versuche teilen. Abbrüche zählen als erfolglos. Ziel sind mindestens 90 Prozent. Jede Fehlleitung vor Freigabe klären und erneut prüfen. Ergebnisse der internen Probe liegen noch nicht vor.

[Technische TSA-Probe und Referenzvergleich](tsa.md)
