# Schutzgrenzen und Prüffälle

Die folgende Tabelle beschreibt das Soll. Die Nachweise entstehen mit der Implementierung.

| Übergang | Schutzmaßnahme | Negativtest |
| --- | --- | --- |
| Browser zum Portal | Nur bekannte Domains akzeptieren. Für die Portalwahl Weiterleitungsheader ignorieren. Der Proxy muss den geprüften Host erhalten. | Unbekannter Host erhält keine Standarddaten eines anderen Portals. |
| Portal zum SVA-BUS-Server | Festes Ziel, serverseitiger Schlüssel, begrenzte Laufzeit und geprüfte Antwort. | Fehlende Berechtigung gibt weder Header noch Rohantwort im Browser oder Log aus. |
| BUS-Inhalt zur Webseite | Text sicher ausgeben, Links als Daten behandeln und keine HTML-Attribute übernehmen. | Unzulässige URLs sind nicht anklickbar. |
| Studio zum Portal | Push auf autorisiertes Portal und veröffentlichte Version begrenzen. Vor Aktivierung Schema und Zuordnung prüfen. | Fremde oder beschädigte Version verändert den aktiven Stand nicht. |
| Portal zum Cache | Portal, Gebiet, Version und fachliche Anfrage im Schlüssel berücksichtigen. | Derselbe Suchbegriff auf zwei Domains liefert keine vermischten Daten. |
| Portal zum externen Dienst | Die vom BUS gelieferte Adresse verwenden. Keine internen Schlüssel weiterleiten. | Keine vertraulichen Angaben in Ziel-URL oder Referrer. |

Erfasse für die Diagnose vorzugsweise technische Statuscodes, Laufzeiten und eine Anfragenkennung. Vermeide freie Suchtexte, Antwortkörper und vollständige URLs in Telemetrie. Vor Betrieb Zugriffsrechte, Aufbewahrung, Rotation von Schlüsseln, Aktualisierung und Wiederherstellung mit dem Betreiber testen.

Für vertrauliche Hinweise gilt die [Melderegel](../../SECURITY.md).

## Externe Ziele

Die fachliche Auswahl und Aktualität der Links liegt beim BUS. Das Portal prüft weder Domains und Pfade noch die Erreichbarkeit oder spätere Weiterleitungen. Auch unverschlüsselte Webadressen aus der Quelle können vorkommen. Für die Darstellung werden HTTP, HTTPS, mailto und tel verwendet. Ausführbarer Code und fremdes HTML werden nicht aktiviert.

Der Browser öffnet Verweise erst auf Wunsch mit `noopener noreferrer` und `referrerpolicy="no-referrer"`. Das Portal fügt der Adresse weder Suchkontext noch Zugangsdaten hinzu.

## Browserrichtlinie für SP-011

Die Anwendung erzeugt für jedes HTML-Dokument eine neue zufällige Nonce. TanStack und die kommunalen Gestaltungsregeln verwenden sie für eingebettete Skripte und Styles. Die Content Security Policy verweigert standardmäßig alle Quellen. Für den Chat erlaubt sie bei aktivierter Funktion den festgelegten Frame, für die Statistik nur den freigegebenen Matomo-Ursprung und für die Weiterleitung beim Login zusätzlich den konfigurierten OIDC-Ursprung. Bei Änderungen des Identitätsanbieters die komplette Weiterleitung im Browser prüfen.

Nginx ergänzt bei fehlender Richtlinie eine restriktive Vorgabe, auch auf eigenen Fehlerseiten. Ein vorgeschalteter Proxy muss den dynamischen Header unverändert durchreichen. Erzeugt er selbst Fehler wie HTTP 429, muss er dort HSTS über HTTPS, einen zum Antwortinhalt passenden Content-Type und nosniff selbst setzen. Diese Antworten erreichen den Portalcontainer nicht.

Die Browserprobe in `tests/policy.spec.ts` prüft Nonce-Wechsel und Browsermeldungen. Die Containerprobe in `ops/probe.mjs` prüft zusätzlich HTTPS und gesperrte Betriebswege. Bei einem Rollback Anwendung und Nginx-Konfiguration gemeinsam auf den letzten geprüften Stand zurücksetzen.
