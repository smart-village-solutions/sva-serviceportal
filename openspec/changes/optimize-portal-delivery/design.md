## Entscheidungen
Die vorhandene Paketprüfung bleibt vor der Bildverarbeitung. Der Server leitet nur für das aktuelle Titelbild vier URLs aus dem geprüften PNG-Pfad ab. Sharp skaliert ohne Vergrößerung. Ein WeakMap-Eintrag pro Original bündelt parallele Anfragen je Breite und wird nach Freigabe des Paketstands entbehrlich. Der erste Abruf kostet Rechenzeit. Bei Fehlern oder größerem Ergebnis erhält der Browser das PNG.

Die Node-Laufzeit komprimiert CSS, JavaScript und SVG beim Start sowie öffentliches HTML als Stream. Authentifizierungsantworten, Antworten mit Set-Cookie und bereits kodierte Antworten bleiben unverändert. Vite Preview prüft diesen Laufzeitpfad nicht.

PostCSS entfernt nur KERN-Regeln mit ausschließlich nicht verwendeten Komponenten als führenden Selektoren. Bei neuen KERN-Komponenten die Auswahl im Vite-Build ergänzen. Straßenkartenstile folgen der Sichtbarkeitsprüfung der Karte.

## Rücknahme
Den vorherigen Anwendungsbuild mit denselben PNG-Paketen starten. Keine Migration.
