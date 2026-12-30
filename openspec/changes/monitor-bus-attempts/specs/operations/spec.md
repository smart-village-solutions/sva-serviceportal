## ADDED Requirements

### Requirement: Diagnose BUS attempts
The internal endpoint SHALL count each live BUS attempt once by portal, HTTP status and bounded outcome without user content.

#### Scenario: Invalid response
- **WHEN** a schema check fails after HTTP 200
- **THEN** the attempt is counted as invalid and does not increment the throttling counter

#### Scenario: Throttling
- **WHEN** at least 100 HTTP 429 responses are observed for one portal in one minute
- **THEN** an internal critical alert identifies that portal without external delivery

#### Scenario: Fixture traffic
- **WHEN** the server reads a local fixture
- **THEN** it records no upstream attempt
