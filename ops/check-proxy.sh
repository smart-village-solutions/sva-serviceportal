#!/usr/bin/env bash
set -euo pipefail

# Run from the repository root. Scan the exact archive used for the container probe.
reports=${1:?Report directory required}
image=${PROXY_IMAGE:-sva-serviceportal-proxy:local}
scanner=${TRIVY_IMAGE:-aquasec/trivy@sha256:6c905f47039ccead7e05e9c452b9a880e02d5a410d7eb6b70fa71fd9f7f54a36}
[[ "$scanner" =~ ^aquasec/trivy@sha256:[0-9a-f]{64}$ ]]
mkdir -p "$reports"
reports=$(cd "$reports" && pwd)
docker build --pull --no-cache -f ops/proxy.Dockerfile -t "$image" ops
docker image inspect --format '{{.Id}}' "$image" > "$reports/proxy.id"
docker save -o "$reports/proxy.tar" "$image"
docker run --rm -v "$reports/proxy.tar:/proxy.tar:ro" "$scanner" image \
  --input /proxy.tar --scanners vuln --severity HIGH,CRITICAL --exit-code 1 \
  --format json > "$reports/proxy-vulnerabilities.json"
