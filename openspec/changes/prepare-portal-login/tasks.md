## 1. Vor dem Pilotbetrieb
- [ ] 1.1 Produktumfang, Abmeldung, Speicher- und Löschkonzept entscheiden.
- [x] 1.2 Testclient mit fester Rücksprungadresse bereitstellen und Client-Authentifizierung sowie PKCE prüfen.
- [ ] 1.3 Getrennte Testidentitäten bereitstellen und Erreichbarkeit der Testumgebung prüfen.

## 2. Technischer Anschluss und offene Abnahme
- [x] 2.0 Serverseitige Anmeldung, Rücksprung, Sitzungsstatus und lokale Abmeldung implementieren. Codeaustausch mit synthetisch signiertem Token und Anmeldeformular gegen den Testclient prüfen.
- [ ] 2.1 OIDC und Sitzungen mit dem bereitgestellten Testclient prüfen, einschließlich falschem Issuer, abgelaufenen Antworten und fremden Portalen.
- [ ] 2.2 Merkliste und Ortspräferenz mit Konto- und Gerätewechsel sowie Löschung testen.
- [ ] 2.3 E2E-01 und E2E-02 mit deaktiviertem und ausgefallenem Login prüfen. Abbruch, Rückweg und Abmeldung mobil und per Tastatur abnehmen.
- [ ] 2.4 Startseite und Leistungsansicht auf Deutsch und Englisch mobil sowie per Tastatur prüfen. Anmeldung, Registrierung, Abbruch, bestehende Sitzung und deaktivierte Selbstregistrierung getrennt testen.

## 3. Persönlicher Bereich
- [x] 3.1 Speicher und Kontotrennung mit zwei synthetischen Identitäten, neuer Sitzung, konkurrierender Änderung und vollständiger Löschung prüfen.
- [x] 3.2 Gästehinweis, Merkliste, bevorzugten Ort, Sprache, Darstellung und Löschung in der Browserprobe mit simulierten Profilantworten prüfen.
- [ ] 3.3 Echte Geräte- und Kontowechsel sowie Löschung mit Testidentitäten im Testbetrieb abnehmen.
- [x] 3.4 Eigene Kontoseite mit Direktaufruf, Zurück, Vorwärts, Neuladen und Gastansicht auf Desktop und Mobilgeräten prüfen.
