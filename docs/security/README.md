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
