# Technischer Vorschlag

Der Server bestimmt das Portal vor der Anmeldung anhand der bekannten Domain. Pro Portal und Umgebung hinterlegt der Betrieb einen festen Issuer, eine eigene Client-ID, eine Secret-Referenz und genau eine HTTPS-Rücksprungadresse unter /auth/callback. Öffentliche JSON-Pakete enthalten keine Zugangsdaten.

Eine etablierte OIDC-Bibliothek übernimmt Authorization Code Flow mit PKCE S256 und Scope openid. Der Server bindet state, nonce, Code-Verifier und internes Rückkehrziel einmalig an Browser und Portal. Er prüft Signatur, Issuer, Zielgruppe, nonce und Gültigkeit. Er erneuert die Sitzungskennung beim Login. Nur ein hostgebundenes Secure-, HttpOnly-, SameSite=Lax-Cookie erreicht den Browser. Schreibzugriffe erfordern CSRF-Schutz. Codes, Token und Cookie-Werte bleiben aus Protokollen und BUS-Anfragen heraus.

Persönliche Daten gehören zum Schlüssel aus Portal-ID, iss und sub. Gemeinde-ID und gemerkte Leistungs-IDs beim Lesen gegen den aktuellen Katalog prüfen. Keine Suchhistorie speichern. Persönliche Antworten vom gemeinsamen Cache ausschließen. Nach Abmeldung Sitzung entwerten und persönliche Ansichten auch bei Rücknavigation verwerfen. Vor Freigabe lokale und anwendungsübergreifende Abmeldung unterscheiden und mit dem Betreiber testen.

Bei Störungen bleibt die öffentliche Oberfläche verfügbar. Abschalten sperrt persönliche Endpunkte und entwertet Sitzungen. Speicherort, Löschfristen, Kontolöschung und Umgang mit bestehenden Daten beim Abschalten vor dem Pilot festlegen.

## Registrierung im Seiteninhalt

Der Vorschlag platziert den Hinweis in der Startansicht vor der Themenvorschau. Die Suche bleibt oben. Auf Leistungsseiten steht „Leistung merken“ bei „Direktlink kopieren“. Erst nach Auswahl öffnet sich die Erklärung im Lesefluss. Sie lässt sich per Tastatur schließen. „Direktlink kopieren“ bleibt ohne Konto verfügbar.

Nach erfolgreicher Anmeldung zur Leistung mit Ort und Sprache zurückkehren und das Merken bestätigen lassen. Bei der Ortswahl getrennt „Als bevorzugte Gemeinde speichern“ anbieten. Ein Ortswechsel allein ändert keine Präferenz. Den verfügbaren Anmelde- und Registrierungsweg pro Portal prüfen. Nur aktivierte Funktionen nennen. Hinweise in beiden Portalsprachen ausliefern und personalisierte Zustände aus gemeinsamen Caches heraushalten.
