## SP-011 · Interne BUS-Diagnose

- [x] 1.1 Adapter und interne Metriken erweitern
- [x] 1.2 Portaltrennung, Fehler und Datenschutz synthetisch prüfen
- [x] 1.3 Prometheus-Regeln mit Gegenproben validieren
- [x] 1.4 Projektprüfungen, Dokumentation und technische Gegenprüfung
- [ ] 2.1 Projektleitung entscheidet über den getesteten Stand und die Betriebsfreigabe
- [ ] 2.2 Betrieb prüft nach Freigabe den Umschaltweg und die Live-Erfassung

## Prüfnachweis

Auf Grundlage von 9427c02 im isolierten Arbeitszweig. Lokales pnpm check mit 202 Unit- und 159 Browsertests erfolgreich. Der Mauszeigertest entfällt auf Mobilgeräten. Docker-Probe mit Fixture-Daten für zwei Portale einschließlich Nullreihe vor dem ersten Seitenaufruf, extern gesperrtem Kontrollpfad und Wiederanlauf bestanden. Elf lokale Release-Tests erfolgreich.

Ein separater Prüfagent erkannte den Verlust einer Spitze bei fehlendem Scrape. Die Gegenprobe 0, stale, 110 ergab zunächst keinen Alarm und null Zuwachs. Nach begrenztem Rückblick ergab sie genau 110, einen kritischen Alarm und anschließende Entwarnung. Gepinntes promtool bestätigte alle 15 Regeln und sechs Testgruppen. Längere Messlücken und ein fehlender Anfangswert bleiben Grenzen. Keine Prüfung mit echten BUS-Anfragen oder externer Alarmzustellung. Kein menschliches Review.
