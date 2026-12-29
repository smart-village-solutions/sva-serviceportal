# 0007 · Serverseitiger BUS-Cache

Status im Review, SP-019

Wiederholte Seitenaufrufe beanspruchen das gemeinsame API-Kontingent. Wir verwenden je Portalversion einen optionalen, speicherbegrenzten Prozesscache für validierte Ergebnisse. Ein Neustart leert ihn. Die Begrenzung gilt pro Prozess und Portalversion. Mehrere Replikate laden unabhängig voneinander. Einen gemeinsamen Speicher prüfen wir bei Bedarf.

Freie Suchanfragen bleiben außen vor. Die lokalen Sperrregeln werden bei der Darstellung weiterhin angewendet. Abgelaufene Einträge dürfen nur innerhalb der [konfigurierten Fristen](../bus.md#gleichzeitige-abrufe-und-az) verwendet werden. Einzelne Bestandteile einer Leistung können daher unterschiedliche Abrufzeiten haben. Bei Löschungen und geänderten Kontaktdaten ist bis zur nächsten Aktualisierung ein älterer Stand möglich.

Vor Aktivierung die Zulässigkeit der Wiederverwendung einschließlich der Cache-Vorgaben der Quelle, Kontaktangaben und Höchstfristen mit dem Datengeber klären. Als Rückweg eine neue Konfigurationsversion mit deaktiviertem Cache aktivieren. Die tägliche Referenzprüfung bleibt unabhängig.
