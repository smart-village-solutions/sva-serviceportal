# 0006 Testbetrieb und Freigabe

Status · Im Review

## Kontext

Dateibetrieb und spätere Studio-Anbindung benötigen dieselben prüfbaren Betriebsgrenzen. Test und Produktion können verschiedene Betreiber haben.

## Entscheidung

Ein OCI-Image liest versionierte Daten und getrennte Zugangsdaten zur Laufzeit. Der Proxy veröffentlicht ausschließlich das Portal. Überwachung und Verwaltung bleiben intern. Die öffentliche Teststufe kennzeichnet den Stand und unterbindet Indexierung. Ein geschütztes Verfahren prüft Signaturen und bindet die Produktionsentscheidung an Ziel und Digest.

## Folgen

Betreiber verantworten Zertifikate, Schlüsselwechsel, Sicherung und Alarmzustellung. Getrennte Nachweise sind für Konfigurationswechsel, Release-Rückkehr und Wiederaufbau nötig. Die [Betriebsanleitung](../../development/operations.md) beschreibt die Probe.
