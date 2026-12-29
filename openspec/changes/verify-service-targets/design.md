## Context

Bei örtlichen Diensten reichen ähnliche Titel und gemeinsame Anbieter nicht als Gleichheitskriterium aus.

## Decisions

Das Portal übernimmt die gelieferten Zieladressen mit ihren Parametern. Identische Angebote je Leistung und Ort behalten ihre Quellenzuordnung. Konfigurationsfelder werden nicht an Adressen angehängt. Es gibt keine automatische Anfrage an verlinkte Anbieter. Der Browser erhält Text und Adressen für HTTP, HTTPS, mailto oder tel.

## Risks

Fehlerhafte oder veraltete Ziele können angezeigt werden. Die Pflege erfolgt im Quellsystem. Die kontrollierten Übergabetests treffen keine Aussage über spätere Weiterleitungen.
