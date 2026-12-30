# Entwicklungsregeln

## Module und Daten

- Öffentliche Komponenten erhalten geprüfte Anzeigedaten. Halte HTTP, Schlüssel und Rohantworten im Serveradapter. Vermeide Ortsnamen als Verzweigung im Anwendungscode.
- Prüfe externe Daten an der Systemgrenze. Behandle IDs als stabile Zeichenketten. Unterscheide fehlende Felder, leere Treffer, abgebrochene Anfragen und technische Fehler.
- Übergebe Portal, Gebiet und Leistung explizit. Ein Ortswechsel entwertet bisherige örtliche Antworten einschließlich Formularen und Kontakten. Teste eine umgekehrte Antwortreihenfolge.
- Führe Angebote nur zusammen, wenn Zweck, Geltungsbereich, Ziel und fachlich relevante Parameter übereinstimmen. Bewahre die Quellenzuordnung. Gleichlautende Titel allein genügen nicht.
- Halte Fachlogik ohne Browser und Netzwerk testbar. Nutze strikte Typen bei TypeScript und begründe Ausnahmen lokal.

## Oberfläche

Nutze semantisches HTML, sichtbare Beschriftungen, aussagekräftige Linktexte und eine logische Fokusreihenfolge. Melde Änderungen der Trefferzahl und Fehler auch assistiven Technologien. Erhalte die Eingabe bei technischen Fehlern. Kennzeichne externe Ziele in Textform. Die Auswahl des Orts muss vor der Weiterleitung nachvollziehbar sein.

Halte Oberflächentexte übersetzbar und trenne sie von amtlichen Inhalten. Erhalte Gliederung, Quellen und lokale Ergänzungen. Prüfe lange Gemeindenamen, Zoom, schmale Breiten, Tastaturbedienung und sichtbaren Fokus.

## Tests und Wartung

Schreibe bei Fehlerkorrekturen einen Test, der den bisherigen Fehler zeigt. Verwende kontrollierte Testdaten und stabile Rollen oder Beschriftungen als Selektoren. Begründe neue Abhängigkeiten anhand von Nutzen, Lizenz und Wartbarkeit. Dokumentiere Änderungen an Verträgen und Betriebsparametern im selben Pull Request.

### Testabdeckung über 80 %

Halte die Testabdeckung dauerhaft über 80 %. Das gilt für das Gesamtprojekt und für neuen oder geänderten Code. Genau 80 % reichen nicht aus.

- Führe vor jedem Merge `pnpm test:coverage` aus. Die CI prüft die projektweite Abdeckung von Zeilen, Anweisungen, Funktionen und Verzweigungen jeweils mit einer Untergrenze von 80,01 %.
- Prüfe bei Änderungen am Anwendungscode zusätzlich die Abdeckung des neuen Codes in SonarQube Cloud. Auch dieser Wert muss über 80 % liegen. Bei reinen Test- oder Dokumentationsänderungen ohne messbaren neuen Anwendungscode gilt die projektweite Prüfung.
- Ergänze bei Unterschreitung fachliche Tests für die fehlenden Pfade und wiederhole die Prüfung vor dem Merge. Senke keine Schwellenwerte und schließe keine Dateien aus, um die Prüfung zu bestehen.
