## 1. Auslieferung
- [x] 1.1 WebP-Varianten, Original und Paketwechsel absichern
- [x] 1.2 Komprimierung und Ausnahmen prüfen
- [x] 1.3 KERN-Auswahl und spätes Laden der Kartenstile umsetzen
- [x] 1.4 Lokale Desktop- und Mobilmessung sowie Projektprüfung abschließen
- [ ] 1.5 Nach freigegebenem Rollout auf der Zieldomain nachmessen

## Lokaler Nachweis am 31.12.2026
Die Node-Laufzeit mit Havelland-Testdaten unter /de/ erreichte in Lighthouse ohne Browsererweiterungen am Desktop 100 Performance-Punkte bei 0,5 s LCP und 391 KiB Übertragung. Mobil waren es 99 Punkte bei 2,3 s und 341 KiB. Barrierefreiheit und Best Practices lagen in beiden Läufen bei 100. Die Indexierung blieb ausgeschaltet. Einzelmessungen mit lokalen Daten erlauben keine Zusage für die Zieldomain.

Die Projektprüfung bestand mit 297 Unit- und 172 Browsertests. Nach Ergänzung des Ersatzsymbols für fehlende Favicons wurden die Laufzeittests, Lint und Strukturprüfung erneut ausgeführt. Musterstadt und Havelland wurden bei 390 und 1280 Pixeln Breite visuell geprüft.
