## Context

Eine Portal-ID aus dem Browser ist keine vertrauenswürdige Zuordnung. Der Eingang und die Datenabfrage verwenden dasselbe unveränderliche Verzeichnis.

## Decisions

Der Host muss nach Normalisierung genau einem registrierten Namen entsprechen. Der vorgeschaltete Proxy muss die Domain prüfen und den Host erhalten. Weiterleitungsheader wählen kein Portal aus. Ungültige Dateien oder doppelte Bindungen machen die Installation bis zum Neustart mit reparierter Konfiguration unbenutzbar. Der statische Beispieldatensatz ist nur ohne explizites Verzeichnis aktiv.

## Risks

Für die Vorschau gibt es eine lokale Gebietsliste. Die spätere BUS-Ortswahl braucht eine eigene fachliche Prüfung der zulässigen Gebiete. Änderungen an Dateien erfordern einen Neustart.
