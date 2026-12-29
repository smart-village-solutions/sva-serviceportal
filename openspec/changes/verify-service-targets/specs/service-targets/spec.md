## ADDED Requirements

### Requirement: Externe BUS-Verweise
Das Portal SHALL die vom BUS gelieferten Webadressen für Informationen, Kontakte, Verwaltungshilfe, Termine, Formulare und Onlinedienste ohne fachliche Einzelfreigabe darstellen.

#### Scenario: Neue Domain
- **WHEN** eine bislang unbekannte Website mit Abfrageparametern und Fragment geliefert wird
- **THEN** bleibt die Adresse vollständig anklickbar und wird nicht vorab abgerufen

#### Scenario: Identische Angebote
- **WHEN** Name, URL und Konfigurationsparameter innerhalb derselben örtlichen Leistung übereinstimmen
- **THEN** erscheint das Angebot einmal und behält seine Quellzuordnungen

#### Scenario: Ausführbarer Inhalt
- **WHEN** ein Eintrag Skriptcode statt einer Webadresse enthält
- **THEN** wird der Code nicht ausgeführt

### Requirement: Datensparsame Übergabe
Das Portal SHALL externe Verfahren mit Zielhinweis und ohne Suchkontext im neuen Tab öffnen.

#### Scenario: Aufruf aus der Recherche
- **WHEN** eine Person nach einer Suche einen örtlichen Antrag öffnet
- **THEN** bleiben Gebiet und Leistung im Portal erhalten und der Empfänger bekommt weder Referrer noch Suchbegriff, Schlüssel oder Zugriff auf das Ursprungsfenster

### Requirement: Kontaktprogramme
Das Portal SHALL eindeutige Kontaktangaben der zuständigen Stelle als direkt nutzbare Links anbieten und die angezeigten Werte erhalten.

#### Scenario: Telefon und E-Mail
- **WHEN** eine Stelle Telefonnummer und Mailadresse liefert
- **THEN** öffnen die Links über tel und mailto das zugeordnete Programm ohne zusätzlichen Tab

#### Scenario: Besuchsadresse
- **WHEN** ein Ort und eine Straße vorliegen
- **THEN** kann die Person die Anschrift über einen gekennzeichneten Kartenlink öffnen, während Postanschriften und Postfächer als Text erscheinen
