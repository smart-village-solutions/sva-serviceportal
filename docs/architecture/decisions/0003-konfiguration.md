# 0003 · Konfiguration je Portal

**Entschieden für Version 1.** Eine eigenständige Installation braucht einen Start ohne Studio. Eine vom Studio betreute Installation benötigt eine verlässliche Rückmeldung über die aktive Version.

**Ergänzung vom 29.12.2026.** D1 ist der reguläre Betrieb für den ersten Release. Lokale JSON-Dateien und Medien ergeben einen [vollständigen Stand je Portal](../../development/file-operation.md). Die gesamte Domainzuordnung wechselt atomar mit den Paketen. Ein unveränderlicher Stand und eine atomar ersetzte Referenz verhindern Mischstände beim Lesen mehrerer Dateien. Jede Anfrage behält ihren Stand. Die Notfallsperre ist separat gespeichert und übersteht die Rücknahme. Zugangsdaten bleiben im Betrieb getrennt. Zur Abnahme muss ein Wechsel zur Musterstadt ohne Codeänderung oder neuen Build gelingen. D2 ergänzt später die Bearbeitung und Veröffentlichung im Studio. Die eigenständige Betriebsart bleibt erhalten.

Pro Portal wird eine Quelle gewählt. Im Dateibetrieb liefert die lokale Konfiguration das versionierte Objekt. Alternativ sendet das Studio dieselbe Struktur in einem Auftrag an einen fest hinterlegten Empfangspunkt. Der Push vermeidet regelmäßiges Abfragen und setzt eine erreichbare Gegenstelle voraus. Im Dateibetrieb ist der Empfang deaktiviert.

Das Studio speichert Auftrag und unveränderliche Version gemeinsam dauerhaft. Vor dem Wechsel prüft der Empfänger Berechtigung, Portalbindung, Domainzuordnung, Inhalte und Versionsfolge. Erst nach atomarer dauerhafter Aktivierung meldet er die Version zurück. Bei fehlender Bestätigung bleibt der Stand ungewiss. Das Studio wiederholt denselben Auftrag mit begrenzten, wachsenden Wartezeiten und zeigt nach Ausschöpfung die letzte bestätigte Version und die fehlende Bestätigung an. Eine neue Veröffentlichung früherer Inhalte erhält eine höhere Versionsnummer.

[Vertrag und Beispiele](../../../contracts/v1/README.md) beschreiben die Grenze. Die Betriebsintegration und ihre Abnahme stehen aus.
