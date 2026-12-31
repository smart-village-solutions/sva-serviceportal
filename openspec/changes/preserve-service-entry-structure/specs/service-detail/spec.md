## ADDED Requirements

### Requirement: Strukturierte Leistungsangaben
Die Anzeige SHALL Werte, Hinweise und Verweise beim zugehörigen Datensatz belassen.

#### Scenario: Wiederholte Gebührenlinks
- **WHEN** mehrere Gebühren auf dieselbe Quelle verweisen
- **THEN** steht der jeweilige Verweis bei jeder zugehörigen Gebühr und fehlt bei Positionen ohne Verweis

#### Scenario: Zeitangaben
- **WHEN** eine Frist eine Dauer und eine Erläuterung hat
- **THEN** stehen Bezeichnung, Dauer mit lesbarer Einheit und Erläuterung zusammen

#### Scenario: Formatierter Text
- **WHEN** die Quelle Absätze, Zeilenumbrüche, Listen und Tabellen enthält
- **THEN** bleibt ihre Gliederung ohne zusätzliche Leerzeilen zwischen Listenpunkten oder Tabellenzeilen erhalten
