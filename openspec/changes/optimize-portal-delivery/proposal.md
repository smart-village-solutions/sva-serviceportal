## Why
SP-021 reduziert die Datenmenge beim ersten Aufruf. Das bisherige Titelbild der Referenzinstallation beansprucht allein 2,46 MB.

## What Changes
- Titelbild in passenden WebP-Breiten bereitstellen und PNG als Rückfall erhalten.
- Öffentliche HTML-Seiten und statische Textressourcen komprimieren.
- Unbenutzte KERN-Komponenten aus dem Build entfernen und Straßenkartenstile bei Bedarf laden.

## Impact
Betroffen sind Browser-Build, Server und Node-Laufzeit. Pakete, Suchmaschinenfreigabe und CSP bleiben unverändert.
