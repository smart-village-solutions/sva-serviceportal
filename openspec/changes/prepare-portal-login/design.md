# Technischer Vorschlag

Der Server bestimmt das Portal vor der Anmeldung anhand der bekannten Domain. Pro Portal und Umgebung hinterlegt der Betrieb einen festen Issuer, eine eigene Client-ID, eine Secret-Referenz und genau eine HTTPS-Rücksprungadresse unter /auth/callback. Öffentliche JSON-Pakete enthalten keine Zugangsdaten.

Eine etablierte OIDC-Bibliothek übernimmt Authorization Code Flow mit PKCE S256 und Scope openid. Der Server bindet state, nonce, Code-Verifier und internes Rückkehrziel einmalig an Browser und Portal. Er prüft Signatur, Issuer, Zielgruppe, nonce und Gültigkeit. Er erneuert die Sitzungskennung beim Login. Nur ein hostgebundenes Secure-, HttpOnly-, SameSite=Lax-Cookie erreicht den Browser. Schreibzugriffe erfordern CSRF-Schutz. Codes, Token und Cookie-Werte bleiben aus Protokollen und BUS-Anfragen heraus.

Persönliche Daten gehören zum Schlüssel aus Portal-ID, iss und sub. Gemeinde-ID und gemerkte Leistungs-IDs beim Lesen gegen den aktuellen Katalog prüfen. Keine Suchhistorie speichern. Persönliche Antworten vom gemeinsamen Cache ausschließen. Nach Abmeldung Sitzung entwerten und persönliche Ansichten auch bei Rücknavigation verwerfen. Vor Freigabe lokale und anwendungsübergreifende Abmeldung unterscheiden und mit dem Betreiber testen.

Bei Störungen bleibt die öffentliche Oberfläche verfügbar. Abschalten sperrt persönliche Endpunkte und entwertet Sitzungen. Speicherort, Löschfristen, Kontolöschung und Umgang mit bestehenden Daten beim Abschalten vor dem Pilot festlegen.

## Registrierung im Seiteninhalt

Der Vorschlag platziert den Hinweis in der Startansicht vor der Themenvorschau. Die Suche bleibt oben. Das Kontosymbol steht ganz rechts neben den anderen Werkzeugen im Seitenkopf. Es führt Gäste zur Anmeldung und angemeldete Personen mit aktiviertem Profil zur Kontoseite. Auf Leistungsseiten steht „Merken“ neben „Direktlink kopieren“. Gäste öffnen und schließen die Erklärung durch erneutes Betätigen der Schaltfläche. Bei gespeicherten Einträgen zeigt „Gemerkt“ ein ausgefülltes Lesezeichen. „Direktlink kopieren“ bleibt ohne Konto verfügbar.

Nach erfolgreicher Anmeldung zur Leistung mit Ort und Sprache zurückkehren und das Merken bestätigen lassen. Bei der Ortswahl getrennt „Als bevorzugte Gemeinde speichern“ anbieten. Ein Ortswechsel allein ändert keine Präferenz. Den verfügbaren Anmelde- und Registrierungsweg pro Portal prüfen. Nur aktivierte Funktionen nennen. Hinweise in beiden Portalsprachen ausliefern und personalisierte Zustände aus gemeinsamen Caches heraushalten.

## Persönlicher Bereich im Testbetrieb

Der Einzelprozess verwendet eine separate SQLite-Datei auf einem dauerhaften, nur für ihn beschreibbaren Datenträger. Die öffentliche Konfiguration bleibt unverändert. Ohne Profilpfad bleibt die Anmeldung ohne persönliche Funktionen verfügbar. Die Zuordnung erfolgt über einen Hash aus Portal, Issuer und Subject. Einträge enthalten die öffentlichen Bezeichnungen und IDs, bei Behörden zusätzlich den Verzeichnisort. Der Leistungslink folgt dem aktuellen Ort. Das Portal lädt die Fachdaten erst bei Aufruf neu.

Die Anwendung schreibt ausschließlich auf ausdrückliche Auswahl. Eine sitzungsgebundene Kennung und eine zufällige Versionskennung verhindern Übernahmen aus alten Tabs und konkurrierende Änderungen. Beim Löschen aller Daten entfällt der Datensatz. Automatische Löschung beim Wegfall des externen Kontos und Betrieb mit mehreren Replikaten bleiben offen.
