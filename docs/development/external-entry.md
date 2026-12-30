# Einstieg aus einer Website oder einem Assistenten

Für die Website genügt ein normaler Link auf die freigegebene Portaladresse mit dem Pfad `/de/`. Eine konkrete Leistung kann über die Funktion zum Kopieren der Adresse verlinkt werden. Der Link öffnet die Leistungsseite. In einem CMS das externe Ziel als Link eintragen und die öffentliche Vorschau mit Tastatur und Smartphone prüfen.

## Übergabe mit Ortswahl

Der [Handler](../../apps/portal/src/entry.server.ts) akzeptiert `POST /einstieg` mit `Content-Type: application/x-www-form-urlencoded`. Ein GET liefert 405, ein falscher Medientyp 415 und eine fehlende, leere oder zu große Längenangabe 413.

Beispiel für ein HTML-Inhaltselement mit synthetischen Testwerten, dessen Ziel vor dem Einsatz zu ersetzen ist.

```html
<form action="https://portal.example/einstieg" method="post">
  <input type="hidden" name="ort" value="Premnitz">
  <input type="hidden" name="leistung" value="100036813">
  <button type="submit">Gewerbe in Premnitz anmelden</button>
</form>
```

- Nur URL-kodierte Formulardaten mit Content-Length bis 1024 Bytes senden. Keine Adress-, Konto- oder Gesprächsdaten übergeben. Weder der Absender noch ein URL-Parameter kann ein externes Ziel vorgeben.
- Für `ort` bevorzugt die Gebiets-ID aus der aktiven Gebietsliste senden. Alternativ wird ein eindeutiger Ortsname akzeptiert. Bei mehreren Treffern, unbekanntem oder fehlendem Ort bleibt die Ortswahl im Portal offen.
- `leistung` ist die numerische BUS-Leistungs-ID mit bis zu 20 Ziffern. Ohne ID öffnet sich die Startseite. Ein ungültiges Format, zusätzliche Felder oder doppelte Parameter führen zu HTTP 400.
- Die Antwort verweist per HTTP 303 auf den internen Portalpfad. Dort entscheidet die Person über den Wechsel zum externen Verfahren. Bei mehreren Anträgen muss sie den passenden Zweck wählen.

## Einbindung abnehmen

1. Mit dem Betreiber Portaladresse, unterstützte Übergabeart, Gebiets- und Leistungskennungen, Testfälle und Ansprechpartner festlegen. Bei reiner Linkausgabe die bestehende öffentliche Leistungsadresse verwenden.
2. In der [Dateikonfiguration](file-operation.md) freigegebene Farben, Schrift, Logo und Bildrechte prüfen. Die Darstellung in Kopfzeile, Navigation, Themen und Ergebnisliste mit den Gestaltungsrichtlinien vergleichen.
3. Aus dem realen CMS und dem Assistenten jeweils einen eindeutigen und einen mehrdeutigen Fall aufrufen. Ort, Leistung, angebotene Antragsziele und Rückweg kontrollieren. Bis vor den externen Antrag testen.
4. Zum Rückbau Verweis im Quellsystem entfernen oder durch den Link auf die Portalstartseite ersetzen. Die lokale Formularprobe belegt keine Freigabe durch den Betreiber.
