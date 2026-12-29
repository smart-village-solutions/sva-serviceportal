## ADDED Requirements

### Requirement: Örtlicher Direktzugang
Das Portal SHALL Treffer und Themen in bisheriger Reihenfolge mit eindeutig aufgelösten Antragszielen ergänzen.

#### Scenario: Eindeutiger Antrag
- **WHEN** ein Ort gewählt ist und genau ein sicheres Webziel feststeht
- **THEN** bleiben Detailseite und Antrag getrennt erreichbar und nur eine ausdrückliche Angabe erlaubt die Kennzeichnung der vollständigen Online-Erledigung

#### Scenario: Unsichere Zuordnung
- **WHEN** Ort oder Zusatzdaten fehlen, mehrere Ziele bestehen oder der Ort wechselt
- **THEN** bleibt der Leistungsname nutzbar und kein ungeklärtes oder veraltetes Ziel erscheint

### Requirement: Externer Einstieg
Das Portal SHALL Formularübergaben auf die aktuelle Domain und deren Gebietsauswahl beschränken.

#### Scenario: Ortsangabe
- **WHEN** eine Website einen eindeutigen Ort und eine Leistungs-ID übergibt
- **THEN** öffnet sich die örtliche Leistung, bei Mehrdeutigkeit bleibt die Ortswahl offen
