## ADDED Requirements

### Requirement: Separate public and operational routes
The test deployment SHALL identify the preview, prevent indexing and restrict operational endpoints to internal access.

#### Scenario: Public monitoring request
- **WHEN** a visitor requests metrics through the public proxy
- **THEN** the proxy returns no operational data

### Requirement: Monitor references
The deployment SHALL distinguish technical failures, changed data and missing runs.

#### Scenario: No daily result
- **WHEN** the last successful observation exceeds the configured age limit
- **THEN** monitoring signals a stale observation

### Requirement: Controlled deployment
The release tool SHALL verify the candidate and require a signed production approval matching the target and digest.

#### Scenario: Wrong approval
- **WHEN** the approved digest differs from the production candidate
- **THEN** activation is blocked

#### Scenario: Failed readiness
- **WHEN** the candidate fails readiness with a verified previous version available
- **THEN** the tool restores the previous version and checks its readiness
