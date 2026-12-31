# Quellen und Lizenzhinweise

Die [EUPL-1.2](LICENSE) gilt für den eigenen Projektcode. Prüfe bei Weitergabe auch die Bedingungen der konkret verwendeten Fremdbestandteile.

| Bestandteil | Herkunft und Hinweise |
| --- | --- |
| Auslieferung | [Sharp](https://github.com/lovell/sharp) (Apache-2.0) mit libvips für WebP und [Negotiator](https://github.com/jshttp/negotiator) (MIT) für HTTP-Inhaltskodierung. |
| Anmeldung | [openid-client](https://github.com/panva/openid-client), MIT. Die gepflegte serverseitige Bibliothek übernimmt Discovery, Codeaustausch und Prüfung signierter ID-Token. |
| Oberfläche | KERN UX Native, [EUPL-1.2](apps/portal/public/EUPL-1.2.txt). Die Abhängigkeit enthält weitere Bestandteile wie [Fira Sans](apps/portal/public/Fira-LICENSE.txt). |
| Schrift und Symbole | [Lato](apps/portal/public/Lato-LICENSE.txt) und [Lucide](apps/portal/public/Lucide-LICENSE.txt) |
| Kartenprogramm | [MapLibre GL JS](apps/portal/public/MapLibre-LICENSE.txt) und [PMTiles](apps/portal/public/PMTiles-LICENSE.txt). Kartendaten und Dienste haben eigene Bedingungen. |
| Gemeindegrenzen | VG5000, © BKG 2026, [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0), Daten verändert. [Quellen, Stand und Aufbereitung](docs/development/getting-started.md#gemeindegrenzen-aktualisieren) |
| Gebietsliste und Verwaltungsdaten | [Herkunft der Gebietsdateien](docs/development/getting-started.md) und [BUS-Adapter](docs/architecture/bus.md). Für den Betrieb die Nutzungsbedingungen des jeweiligen Datengebers prüfen. |
| Titelbild | Die Vorschau verwendet `apps/portal/sample/havel.png`. Herkunft und Weitergaberechte sind vor Veröffentlichung zu bestätigen. Für eigene Installationen ein freigegebenes Bild im Portalpaket hinterlegen. |

Die Tabelle ist eine Orientierung. Mit `pnpm licenses list --prod` lassen sich die installierten Produktionsabhängigkeiten auflisten. Die [Releaseprüfung](docs/development/release.md) erfasst zusätzlich das konkrete Container-Image und erzeugt eine Softwarestückliste. Offene Lizenzbewertungen vor Weitergabe klären.
