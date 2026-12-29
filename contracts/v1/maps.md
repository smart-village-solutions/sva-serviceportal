# Karten im Dateibetrieb

Das optionale Objekt `maps` folgt dem [Kartenschema](maps.json). Ein vollständiges Beispiel für `maps.geometry` ist die [Vorschaugeometrie](../../packages/portal-config/preview-geometry.json). Das Portal lädt keine fremden SVG-Dateien. Fehlt die Geometrie im Dateibetrieb, bleibt die Ortsliste verfügbar. Eine fehlerhafte Zuordnung zu den Gebietsdaten führt zur Ablehnung der Konfiguration.

| Feld | Inhalt |
| --- | --- |
| `service` | `off` oder `mapstick` für die Straßenkarte. Externe Konfigurationen ohne Auswahl starten mit abgeschaltetem Dienst. Der Betrieb kann ihn mit `PORTAL_OFFICE_MAPS=off` übergreifend abschalten. |
| `style` | `standard` oder `reduced` ohne Gebäude, Parks, Landbedeckung und Hausnummern. |
| `zoom` | Startzoom von 12 bis 18, standardmäßig 15,6. Bei ungenauer Lage wird um eine Stufe herausgezoomt und kein Pin gesetzt. |
| `geometry.viewBox` | Linker und oberer Rand sowie Breite und Höhe der Übersicht im lokalen SVG-Koordinatensystem. |
| `geometry.shapes` | Je Fläche eindeutige Gebiets-ID, Name, Umriss als geschlossener Polygonzug mit absoluten M-, L- und Z-Befehlen, Grenzen `x`, `y`, `width`, `height` und innenliegender Nummernpunkt `cx`, `cy`. Reihenfolge und Nummerierung sind identisch. |
| `geometry.credit` | Quelle, Jahr, Lizenz, HTTPS-Links, Kennzeichnung der Aufbereitung und optional Quellenverzeichnis. |
| `geometry.stamp`, `geometry.sha256` | Optionaler Datenstand und Prüfsumme des bezogenen Archivs. |

Die Straßenkarte nutzt den zentral hinterlegten Mapstick-Dienst über das Portal. Freie Dienst-URLs sind ausgeschlossen. Ergänzte Koordinaten einer Organisationseinheit stehen weiterhin separat in `officeCoordinates`. Die Gebietsgeometrie bestimmt weder die Zuständigkeit noch die Lage einer Geschäftsstelle.

Die Hilfsprogramme `pnpm areas:sync` und `scripts/update-vg5000.py` aktualisieren lokale Vorlagen. Änderungen sind vor Übernahme in die Portalkonfiguration auf Gebietsumfang, Datenstand, Quellenhinweise und Darstellung zu prüfen. Die Kartendarstellung greift im Dateibetrieb auf die aktivierte Konfiguration zu.
