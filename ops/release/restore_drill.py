"""Exercise restoration from an operations archive without a connection to external services."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tarfile
import tempfile
import time
from urllib.request import build_opener, ProxyHandler, Request

from rollout import require, rollout


def docker(*args):
    return subprocess.run(["docker", *args], check=True, capture_output=True,
                          text=True, timeout=60).stdout.strip()


def restore(archive, root):
    root.mkdir(mode=0o755)
    with tarfile.open(archive, "r") as backup:
        def read(name):
            item = backup.getmember(name)
            require(item.isfile() and item.size <= 64 * 1024 * 1024)
            return backup.extractfile(item).read()
        metadata = read("data/state/active.json")
        current = json.loads(metadata)
        digest = current["active"]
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
        require(docker("image", "inspect", self.image, "--format", "{{.Id}}") == self.image)

    def previous(self, _candidate):
        return "restored"

    def close(self, _candidate):
        if self.container:
            docker("rm", "-f", self.container)
            self.container = None

    def event(self, status, _candidate, _old):
        self.events.append(status)
        print("recovery-drill", status, flush=True)

    def activate(self, candidate):
        self.close(candidate)
        folder = self.path / candidate
        self.container = docker("run", "-d", "--pull=never", "--read-only",
            "--cap-drop=ALL", "--security-opt=no-new-privileges", "--memory=512m",
            "--pids-limit=120", "-e", "BUS_DATA_MODE=fixture", "-e",
            "PORTAL_BLOCKLIST_FILE=/state/blocklist.json", "-v", str(folder)+":/state:ro",
            "-p", "127.0.0.1::9090", "-p", "127.0.0.1::3000", self.image)
        admin = docker("port", self.container, "9090/tcp")
        web = docker("port", self.container, "3000/tcp")
        client = build_opener(ProxyHandler({}))
        for _ in range(50):
            try:
                client.open("http://"+admin+"/healthz", timeout=1).close()
                break
            except OSError:
                time.sleep(0.1)
        with client.open("http://"+admin+"/readyz", timeout=5) as response:
            status = json.load(response)
        require(status["ready"] and {p["portalId"]:p["version"] for p in status["portals"]} == self.expected)
        for portal in status["portals"]:
            for host in portal["domains"]:
                req = Request("http://"+web+"/de/hilfe/", headers={"Host":host})
                with client.open(req, timeout=5) as response:
                    require(b"<h1>Hilfe" in response.read())


def main(archive, image):
    with tempfile.TemporaryDirectory() as tmp:
        base = Path(tmp)
        start = time.monotonic()
        expected = restore(archive, base / "restored")
        (base / "broken").mkdir()
        drill = Drill(base, image, expected)
        try:
            drill.verify(image)
            drill.activate("restored")
            print("restored", expected, round(time.monotonic()-start, 3))
            start = time.monotonic()
            try:
                rollout(drill, "broken")
            except OSError as error:
                require(getattr(error, "code", 0) == 503)
            require(drill.events == ["starting", "rolled-back"])
            print("rollback seconds", round(time.monotonic()-start, 3))
        finally:
            drill.close(None)


if __name__ == "__main__":
    main(*sys.argv[1:])
