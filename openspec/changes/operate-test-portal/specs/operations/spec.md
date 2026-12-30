## ADDED Requirements

### Requirement: Separate public and operational routes
The test deployment SHALL prevent indexing and restrict operational endpoints to internal access without showing deployment status in the public interface.

#### Scenario: Public portal view
- **WHEN** a visitor opens a service in either supported language on the test deployment
- **THEN** the page omits deployment and approval notices and remains excluded from indexing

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

### Requirement: Preserve installation overlays
The release tool SHALL use the same ordered set of approved Compose files for deployment and recovery and reject a mismatch with the installed project before switching.

#### Scenario: An installed profile mount would be lost
- **WHEN** an existing portal uses profiles.yaml and the release configuration omits it
- **THEN** the deployment stops before recreating containers

#### Scenario: Recovery with edge routing and monitoring
- **WHEN** the candidate fails and the installation uses the edge and monitoring overlays
- **THEN** recovery uses the same overlays and leaves monitoring available during an emergency stop
