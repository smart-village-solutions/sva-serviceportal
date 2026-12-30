#!/usr/bin/env bash
# Run only against a locally built image. Generate an isolated synthetic archive.
set -euo pipefail
umask 077
repo=$(cd "$(dirname "$0")/../.." && pwd)
cd "$repo"
image_id=$(docker image inspect --format '{{.Id}}' -- "${IMAGE:?Lokales Testimage fehlt}")
[[ "$image_id" =~ ^sha256:[0-9a-f]{64}$ ]]
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
export PORTAL_STATE_DIR="$work/data/state"
mkdir -p "$work/backups" "$work/data/policy"
printf '{}\n' > "$work/data/policy/blocklist.json"
for portal in havelland musterstadt; do
  node scripts/portal-config.ts init "$portal" "$work/source"
done
node scripts/portal-config.ts activate "$work/source"
(
  cd "$work"
  archive=backups/fixture.tar
  tar -cf "$archive" data/state data/policy
  checksum=$(python3 -c 'import hashlib,sys; print(hashlib.file_digest(sys.stdin.buffer,"sha256").hexdigest())' < "$archive")
  printf '%s\n' "$archive" "$checksum" "$image_id" > backups/restore.plan
  python3 -B "$repo/ops/release/restore_drill.py"
)
