# SP-020 · Optionale Anmeldung

## Why

Die öffentliche Recherche funktioniert ohne Konto. Wer wiederkommt, soll auf Wunsch eine Gemeinde und ausgewählte Leistungen wiederfinden können. Dieser Entwurf bereitet den Ausbau nach der ersten Version vor.

## What Changes

Ein eigener Portalclient bindet einen bestehenden OpenID-Connect-Anbieter an. Die Anmeldung bleibt je Portal ausgeschaltet, bis Betrieb und Produktverantwortliche sie freigeben. Vorgeschlagen sind ein bevorzugter Ort und eine persönliche Merkliste. Der Umfang weiterer Einstellungen ist offen.

## Capabilities

### New Capabilities

- `portal-login` für die freiwillige Anmeldung und getrennte persönliche Daten.

## Impact

Betroffen sind Seitenkopf, serverseitige Sitzungen, Ortsermittlung und ein neuer Datenspeicher. Externe Dienste behalten ihre eigenen Zugänge. Die erste Etappe implementiert den optionalen Login und die lokale Abmeldung im Einzelprozess. Der öffentliche Konfigurationsvertrag bleibt unverändert. Ein optionaler Profilspeicher aktiviert die persönlichen Funktionen und die Hinweise für Gäste.
