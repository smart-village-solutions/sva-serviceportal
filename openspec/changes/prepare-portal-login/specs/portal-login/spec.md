## ADDED Requirements

### Requirement: Freiwillige Anmeldung
Das Portal SHALL die öffentliche Recherche unabhängig vom Identitätsanbieter anbieten.

#### Scenario: Deaktivierter Zugang
- **WHEN** die Anmeldung ausgeschaltet ist
- **THEN** fehlen Kontosymbol und aktive Anmelderouten und alle öffentlichen Werkzeuge bleiben nutzbar

#### Scenario: Abbruch oder Ausfall
- **WHEN** eine Person die Anmeldung abbricht oder der Anbieter ausfällt
- **THEN** kann sie die Recherche mit der gewählten Leistung und Gemeinde ohne Konto fortsetzen

### Requirement: Getrennte Konten
Das Portal SHALL persönliche Daten ausschließlich der angemeldeten Identität im aktuellen Portal zugänglich machen.

#### Scenario: Ungültiger Rücksprung
- **WHEN** die Anmeldung zu einem anderen Portal gehört oder der Rücksprung wiederholt wird
- **THEN** entsteht keine Sitzung und es erfolgt keine externe Weiterleitung

#### Scenario: Wechsel im selben Browser
- **WHEN** nach Abmeldung von A die Person B denselben Browser verwendet
- **THEN** sind die Merkliste und Ortspräferenz von A auch über die Zurück-Taste unzugänglich

### Requirement: Persönliche Auswahl
Das Portal SHALL explizite Ortsangaben vor der gespeicherten Gemeinde berücksichtigen.

#### Scenario: Abweichender Direktlink
- **WHEN** ein gültiger Link eine andere Gemeinde vorgibt
- **THEN** gelten deren Zuständigkeit und Antragsziel und die gespeicherte Gemeinde bleibt unverändert

#### Scenario: Gemerkte Leistung
- **WHEN** eine Person nach erneuter Anmeldung eine gemerkte Leistung öffnet
- **THEN** werden aktuelle Daten für den gewählten Ort geladen und ein entfallenes Angebot wird als nicht verfügbar gekennzeichnet

#### Scenario: Löschen
- **WHEN** die Person ihre Gemeinde und alle Merkeinträge entfernt und sich erneut ohne Ortsangabe anmeldet
- **THEN** beginnt die Suche im Portalkontext mit leerer Merkliste

### Requirement: Nutzen vor der Registrierung erklären
Das Portal SHALL Gästen den Nutzen der verfügbaren Kontofunktionen direkt im Seiteninhalt erläutern. Die öffentliche Recherche bleibt ohne Bestätigung bedienbar.

#### Scenario: Einstieg auf der Startseite
- **WHEN** eine abgemeldete Person die Startseite bei verfügbarer Anmeldung und Registrierung öffnet
- **THEN** sieht sie nach „Häufig gesucht“ oder bei fehlender Liste nach dem Suchbereich eine kompakte Erklärung mit „Anmelden“ und „Konto erstellen“
- **AND** Suche und Ortswahl bleiben auch mobil ohne vorherige Interaktion mit dem Hinweis erreichbar

#### Scenario: Konkrete Leistung merken
- **WHEN** ein Gast auf der Leistungsseite „Leistung merken“ wählt
- **THEN** erklärt ein aufklappbarer Hinweis den Nutzen der Merkliste und bietet die verfügbaren Zugangswege an
- **AND** nach Abbruch bleiben Leistung, Ort und Sprache erhalten und es wird nichts gespeichert

#### Scenario: Bereits angemeldet
- **WHEN** eine angemeldete Person die Startseite oder eine Leistung öffnet
- **THEN** entfällt die Werbung und die Person kann ihre Merkliste öffnen oder die Leistung direkt merken

#### Scenario: Keine Selbstregistrierung
- **WHEN** nur die Anmeldung mit einem bestehenden Konto verfügbar ist
- **THEN** bietet das Portal ausschließlich die Anmeldung an und verspricht keine Registrierung

#### Scenario: Anmeldung nicht verfügbar
- **WHEN** die Anmeldung deaktiviert oder als ausgefallen bekannt ist
- **THEN** entfallen Werbefläche und Anmeldeaufforderungen und die öffentlichen Funktionen bleiben verfügbar

### Requirement: Persönlicher Bereich
Das Portal SHALL freiwillige Einstellungen und Merklisten je Portal, Anbieter und Konto speichern. Benutzer können sie einzeln und gemeinsam löschen.

#### Scenario: Gespeicherte Behörde
- **WHEN** eine Person eine Behörde merkt und später den Ort wechselt
- **THEN** bleibt der ursprüngliche Verzeichnisort an der Behörde erkennbar und beim Öffnen erhalten

#### Scenario: Sprache und Anzeige
- **WHEN** eine Person Sprache und Anzeige ausdrücklich speichert und sich in einem anderen Browser auf der Standardstartseite anmeldet
- **THEN** gelten diese Einstellungen und die gespeicherte Gemeinde, während explizite Leistungslinks erhalten bleiben

#### Scenario: Anderes Konto im zweiten Tab
- **WHEN** ein früher geöffneter Tab nach einem Kontowechsel speichern will
- **THEN** wird der Schreibvorgang abgewiesen und kein Eintrag in das andere Konto übernommen

### Requirement: Eigene Kontoseite
Das Portal SHALL den persönlichen Bereich auf einer eigenen Seite mit Sprach- und Ortskontext anzeigen.

#### Scenario: Navigation zur Merkliste
- **WHEN** eine angemeldete Person im Seitenkopf den persönlichen Bereich öffnet
- **THEN** wechselt der Browser zur Kontoseite ohne Dialog und kann die vorherige Seite über Zurück wieder öffnen
- **AND** ein Neuladen der Kontoseite erhält Sprache, Ort und gespeicherte Auswahl

#### Scenario: Gast öffnet den Direktlink
- **WHEN** ein Gast bei aktiver Profilfunktion die Kontoseite aufruft
- **THEN** wird die Anmeldung ohne persönliche Daten angeboten und die Seite bleibt von der Indexierung ausgeschlossen
