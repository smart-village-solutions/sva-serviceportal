## Why
SP-011 benötigt bei grüner Bereitschaft einen Hinweis auf kurze BUS-Drosselungen. Die bisherigen Fehlerzähler trennen diese nicht von ungültigen Nutzdaten.

## What Changes
- Live-Versuche je Portal klassifizieren und kurze Spitzen intern melden.
- Transport, Cache und öffentliche Wege unverändert lassen.

## Capabilities
### New Capabilities
- operations: BUS-Diagnose im bestehenden internen Monitoring.

## Impact
Serveradapter, Kontrollport und Prometheus-Vorlagen. Kein externer Versand.
