# Portalkonfiguration v1

[Dateischema](config.json) · [OpenAPI](openapi.json) · [Lokales Beispiel](examples/local.json) · [Push](examples/push.json)

Die Beispiele enthalten synthetische IDs und reservierte Testdomains. Die lokale Datei benötigt keine Zugangsdaten. Im Push entspricht das Feld config exakt dem Dateiinhalt. Das Schema legt die Struktur fest. Versionsnummern steigen pro Portal. Die Schemaversion ist davon unabhängig.

## Lokale Pakete

Die [Betriebsanleitung](../../docs/development/file-operation.md) erklärt Paketaufteilung und Versionsfolge. Schema-Prüfer müssen [Darstellung](presentation.json) und [Karten](maps.json) vor config.json registrieren. Die Projektion setzt Medien erst nach erfolgreicher Prüfung in portalgebundene URLs um. Für D2 ist der Transport der zugehörigen Medien noch festzulegen.

## Prüfablauf

1. Im Studio-Modus über HTTPS den technischen Zugang und dessen Berechtigung für das Zielportal prüfen. Die Zugangsdaten kommen aus dem Betrieb. Die Portal-ID aus dem Pfad muss mit dem autorisierten Portal und dem Inhalt übereinstimmen.
2. Gegen das Schema prüfen. Im Betrieb zusätzlich die freigegebenen Domains, Schriftarten und Medien, Kontraste, Gebiet und Verfügbarkeit referenzierter Leistungs-IDs prüfen. Texte sind Klartext. Eigene Leistungsdaten und CSS sind unzulässig.
3. Pro Portal konkurrierende Aufträge serialisieren. Nur höhere Versionen aktivieren. Eine identische Wiederholung der aktiven Veröffentlichung bestätigt den Stand erneut. Wiederverwendete Auftrags-IDs mit anderem Inhalt und veraltete Versionen ablehnen. Aktivierungszustand und Auftragsbindung dauerhaft gemeinsam sichern.
4. Eine Bestätigung nur für den passenden Auftrag, die Portal-ID und die angeforderte Version akzeptieren. Verspätete Antworten dürfen den Stand nicht zurücksetzen. Bei Zeitüberschreitung oder 503 erneut versuchen. Eine Ablehnung oder fehlende Bestätigung löst keinen Wechsel zur lokalen Datei aus.

Die technische Authentifizierung mit einem portalgebundenen Bearer-Token ist ein Vertragsvorschlag. Die Statusantwort enthält weder Nutzlast noch Geheimnisse. In Version 1 des Vertrags stehen de und en für die Bedienoberfläche. Die konfigurierbaren Texte haben beide Fassungen. Die Liste der häufig gesuchten Leistungen enthält geordnete BUS-IDs.

## Prüfung

Im Projektstamm prüft `pnpm test` die Beispiele, die Zuordnung der OpenAPI-Schemata und die Zustandsübergänge im Prüfmodell. Die Dateien unter examples mit Präfix invalid sind absichtliche Gegenbeispiele. Ein echter Empfangsendpunkt und der Start des Portals aus der Datei folgen separat.

## Koordinaten einer Organisationseinheit

Das optionale Feld `officeCoordinates` gilt pro Portal und verwendet die BUS-ID der Organisationseinheit aus `ou/findByCompetence`. Ein Beispiel mit fiktiven Daten zeigt die [lokale Konfiguration](examples/local.json).

```json
{
  "officeCoordinates": {
    "7001": { "lat": 52.51, "lon": 12.35 }
  }
}
```

Für jede Organisationseinheit lässt sich ein öffentlicher Standort in WGS84-Dezimalgrad eintragen. Im Kartenausschnitt für Deutschland sind Breitengrade von 47 bis 56 und Längengrade von 5 bis 16 zulässig. Verwende den bestätigten Besuchereingang. Bei einem Umzug ist die Zuordnung zu prüfen.

Im Livebetrieb ersetzt der Eintrag die automatische Adresssuche für alle Leistungen dieser Stelle. Bei genau einer Besuchsanschrift führt auch deren Kartenlink zum gespeicherten Punkt. Bei mehreren Anschriften bleiben die einzelnen Links adressbezogen. Postfächer bleiben Text. Löschen des Eintrags aktiviert wieder die automatische Zuordnung.

Bei Dateibetrieb die Portaldatei unter `PORTAL_CONFIG_DIR` ändern, die Version erhöhen und den Server neu starten. Die eingebaute Vorschau verwendet `packages/portal-config/preview.json` und benötigt nach einer Änderung einen neuen Build und Neustart. Das [Push-Beispiel](examples/push.json) verwendet dasselbe Feld. Die Studio-Bedienoberfläche und der Empfangsendpunkt sind noch offen.

## Links in der Fußzeile

Das optionale Objekt `footerLinks` enthält die HTTPS-Adressen des jeweiligen Anbieters. `homepage` und `contact` ergänzen Homepage und Kontakt. `imprint`, `privacy` und `accessibility` ersetzen die internen Ziele für Impressum, Datenschutz und Barrierefreiheit jeweils einzeln. Die Softwarelizenz gilt portalübergreifend.

## Auffindbarkeit

Die erste Domain ist die öffentliche HTTPS-Hauptadresse für Canonical-Links und Sitemap. Der optionale Block `discovery` gilt für Datei und Studio-Vertrag gleichermaßen. Die Studio-Oberfläche ist eine eigene Aufgabe.

| Feld | Ohne Angabe | Wirkung |
| --- | --- | --- |
| index | false | Indexierung öffentlicher vollständiger Seiten im Live-Betrieb freigeben |
| chatgptSearch | true | OAI-SearchBot bei aktiver Indexierung zulassen |
| gptBot | false | GPTBot bei aktiver Indexierung zulassen |
| llmsTxt | false | Öffentlichen Wegweiser unter /llms.txt bereitstellen |

Lokale Vorschauen und Beispieldaten sperren das Crawling auch bei gesetzter Freigabe. Die [Beispieldatei](examples/local.json) zeigt alle Schalter. Nach Dateiänderung den Portalprozess neu starten und /robots.txt, /sitemap.xml sowie die HTML-Metadaten prüfen. Für die Rücknahme index deaktivieren. Crawlerhinweise sind freiwillige Regeln und bieten keinen Zugriffsschutz. Der Wegweiser ist optional und garantiert keine Aufnahme in einen Suchdienst.

## Öffentliche Kontaktwege der Hilfeseite

Das optionale Objekt `helpContact` enthält die öffentlichen Werte `phone` und/oder `email`. Angezeigter Name und Bezeichnung stammen aus dem lokalisierten Branding. Für Hinweise und technische Probleme wird `footerLinks.contact` verwendet, ersatzweise die öffentliche E-Mail-Adresse. Ohne hinterlegten Kontakt verweist die Hilfe auf die örtliche Verwaltung. Die interne Adresse `feedbackEmail` wird dafür nicht veröffentlicht. Der Vertrag enthält keine Funktion zum Versand von Anfragen.
