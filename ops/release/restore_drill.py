"""Exercise restoration from an operations archive without a connection to external services."""
import hashlib
from http.client import HTTPConnection
import json
import re
from pathlib import Path
import subprocess
import sys
import tarfile
import tempfile
import time
from urllib.error import HTTPError

from rollout import require, rollout


DOCKER = "/usr/local/bin/docker" if sys.platform == "darwin" else "/usr/bin/docker"
RUN_OPTIONS = {"check": True, "capture_output": True, "text": True, "timeout": 60}


def verified_image(image):
    require(re.fullmatch(r"sha256:[0-9a-f]{64}", image))
    images = subprocess.run([DOCKER, "image", "ls", "--no-trunc", "--quiet"], **RUN_OPTIONS)
    for local in images.stdout.splitlines():
        if local == image:
            return local
    raise ValueError("Geprüftes Image lokal nicht vorhanden")


def backup_file(archive):
    base = Path.cwd() / "backups"
    path = Path(archive)
    require(not base.is_symlink() and path.parent.resolve() == base)
    require(re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9._-]*[.]tar", path.name))
    candidate = base / path.name
    require(not candidate.is_symlink() and candidate.is_file())
    return candidate


def local_port(address):
    match = re.fullmatch(r"127[.]0[.]0[.]1:([1-9]\d{0,4})", address, re.ASCII)
    require(match and int(match[1]) <= 65535)
    return int(match[1])


def local_get(port, path, host=None):
    # Only loopback ports of the temporary fixture. Never follow redirects.
    client = HTTPConnection("127.0.0.1", port, timeout=5)
    try:
        client.request("GET", path, headers={"Host": host} if host else {})
        response = client.getresponse()
        if response.status != 200:
            raise HTTPError(path, response.status, response.reason, response.headers, None)
        return response.read()
    finally:
        client.close()


def restore(archive, root):
    root.mkdir(mode=0o755)
    with tarfile.open(fileobj=archive, mode="r") as backup:
        def read(name):
            item = backup.getmember(name)
            require(item.isfile() and item.size <= 64 * 1024 * 1024)
            return backup.extractfile(item).read()
        metadata = read("data/state/active.json")
        current = json.loads(metadata)
        digest = current["active"]
        require(isinstance(digest, str) and re.fullmatch(r"[0-9a-f]{64}", digest))
        data = read("data/state/" + digest + ".json")
        require(hashlib.sha256(data).hexdigest() == digest)
        (root / (digest + ".json")).write_bytes(data)
        (root / "active.json").write_bytes(metadata)
        (root / "blocklist.json").write_bytes(read("data/policy/blocklist.json"))
        for path in root.iterdir():
            path.chmod(0o444)
        root.chmod(0o755)
        return {p["config"]["portalId"]:p["config"]["version"] for p in json.loads(data)}


class Drill:
    def __init__(self, path, image, expected):
        self.path = path
        self.image = image
        self.expected = expected
        self.container = None
        self.events = []

    def verify(self, _candidate):
        inspected = subprocess.run(
            [DOCKER, "image", "inspect", "--format", "{{.Id}}", "--", self.image], **RUN_OPTIONS)
        require(inspected.stdout.strip() == self.image)

    def previous(self, _candidate):
        return "restored"

    def close(self, _candidate):
        if self.container:
            subprocess.run([DOCKER, "rm", "-f", "--", self.container], **RUN_OPTIONS)
            self.container = None

    def event(self, status, _candidate, _old):
        self.events.append(status)
        print("recovery-drill", status, flush=True)

    def activate(self, candidate):
        self.close(candidate)
        require(candidate in ("broken", "restored"))
        folder = self.path / candidate
        container = subprocess.run([DOCKER, "run", "-d", "--pull=never", "--read-only",
            "--cap-drop=ALL", "--security-opt=no-new-privileges", "--memory=512m",
            "--pids-limit=120", "-e", "BUS_DATA_MODE=fixture", "-e",
            "PORTAL_BLOCKLIST_FILE=/state/blocklist.json", "-v", str(folder)+":/state:ro",
            "-p", "127.0.0.1::9090", "-p", "127.0.0.1::3000", "--", self.image],
            **RUN_OPTIONS).stdout.strip()
        require(re.fullmatch(r"[0-9a-f]{64}", container))
        self.container = container
        admin = local_port(subprocess.run(
            [DOCKER, "port", "--", self.container, "9090/tcp"], **RUN_OPTIONS).stdout.strip())
        web = local_port(subprocess.run(
            [DOCKER, "port", "--", self.container, "3000/tcp"], **RUN_OPTIONS).stdout.strip())
        for _ in range(50):
            try:
                local_get(admin, "/healthz")
                break
            except OSError:
                time.sleep(0.1)
        status = json.loads(local_get(admin, "/readyz"))
        require(status["ready"] and {p["portalId"]:p["version"] for p in status["portals"]} == self.expected)
        for portal in status["portals"]:
            for host in portal["domains"]:
                require(re.fullmatch(r"[a-zA-Z0-9.-]+", host))
                require(b"<h1>Hilfe" in local_get(web, "/de/hilfe/", host))


def main():
    plan = Path.cwd() / "backups" / "restore.plan"
    require(not plan.parent.is_symlink() and not plan.is_symlink() and plan.is_file())
    require(plan.stat().st_size <= 1024)
    name, checksum, image = plan.read_text(encoding="utf-8").splitlines()
    archive = backup_file(name)
    with archive.open("rb") as stream:
        require(hashlib.file_digest(stream, "sha256").hexdigest() == checksum)
        stream.seek(0)
        run_drill(stream, image)


def run_drill(archive, image):
    local_image = verified_image(image)
    with tempfile.TemporaryDirectory() as tmp:
        base = Path(tmp)
        start = time.monotonic()
        expected = restore(archive, base / "restored")
        (base / "broken").mkdir()
        drill = Drill(base, local_image, expected)
        try:
            drill.verify(local_image)
            drill.activate("restored")
            print("restored", expected, round(time.monotonic()-start, 3))
            start = time.monotonic()
            try:
                rollout(drill, "broken")
            except HTTPError as error:
                error.close()
                require(error.code == 503)
            require(drill.events == ["starting", "rolled-back"])
            print("rollback seconds", round(time.monotonic()-start, 3))
        finally:
            drill.close(None)


if __name__ == "__main__":
    if len(sys.argv) != 1:
        raise SystemExit("Bitte backups/restore.plan verwenden")
    main()
