#!/usr/bin/env python3
"""Roll out one signed image to a single, preconfigured host."""
import fcntl
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
from urllib.request import build_opener, HTTPRedirectHandler, ProxyHandler

ROOT = Path("/etc/sva-serviceportal")
STATE = Path("/var/lib/sva-release")
COMPOSE = Path(__file__).resolve().parents[1] / "compose.yaml"
IDENTITY = "https://github.com/smart-village-solutions/sva-serviceportal/.github/workflows/release.yml@refs/heads/main"


def require(condition):
    if not condition:
        raise ValueError("Freigabe oder Prüfung fehlgeschlagen")


def digest(image):
    require(re.fullmatch(r"ghcr\.io/smart-village-solutions/sva-serviceportal@sha256:[a-f0-9]{64}", image))
    return image


def run(*args, image=None, timeout=120, data=None):
    env = {"PATH": os.environ["PATH"], "HOME": os.environ["HOME"]}
    if image:
        env["IMAGE"] = image
    return subprocess.run(args, env=env, input=data or '', capture_output=True,
                          text=True, timeout=timeout, check=True).stdout.strip()


def approve(image, target, root=ROOT):
    approval = (root / "approval.json").read_text()
    run("openssl", "dgst", "-sha256", "-verify", root / "approval.pub",
        "-signature", root / "approval.sig", data=approval)
    data = json.loads(approval)
    require(data["image"] == image and data["target"] == target and data["mode"] == "production")
    require(data["expires"] > time.time() and data["order"].strip() and data["testRun"].strip())
    return data["order"]


class LocalOnly(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def fetch(url):
    with build_opener(ProxyHandler({}), LocalOnly()).open(url, timeout=10) as response:
        require(response.status == 200)
        return response.read(4000000).decode()


def smoke(policy, revision, version):
    ready = json.loads(fetch(f"http://127.0.0.1:{policy['adminPort']}/readyz"))
    require(ready["ready"] is True and ready["revision"] == revision and ready["version"] == version)
    portals = policy["portals"]
    require(portals and {p["portalId"] for p in ready["portals"]} == set(portals))
    for p in ready["portals"]:
        expected = portals[p["portalId"]]
        require(p["version"] == expected["version"] and expected["host"] in p["domains"])
        require(re.fullmatch(r"[a-z0-9.-]+", expected["host"]))
        origin = f"https://{expected['host']}:{policy['httpsPort']}"
        require(expected["title"].strip() and expected["title"] in fetch(origin + "/de/"))
        paths = expected["places"]
        require(len(paths) == 2 and len(set(paths.values())) == 2)
        for path, marker in [(expected["search"], expected["result"]), *paths.items()]:
            require(path.startswith("/") and marker.strip())
            page = fetch(origin + path)
            require(marker in page)
            if path in paths:
                link = expected["online"]
                require(link.startswith("https://") and f'href="{link}"' in page)


class Deployment:
    def __init__(self, policy):
        self.policy = policy
        extras = policy.get("composeOverlays", [])
        require(isinstance(extras, list) and all(
            item in ("edge.yaml", "profiles.yaml", "monitor.yaml") for item in extras))
        require(len(extras) == len(set(extras)))
        self.files = [COMPOSE, *(COMPOSE.with_name(item) for item in extras)]
        self.compose = ["docker", "compose", "--env-file", str(ROOT / "compose.env")]
        for path in self.files:
            self.compose.extend(["-f", path])
        self.services = ["portal", "proxy"]
        if "monitor.yaml" in extras:
            self.services.append("monitoring")

    def verify(self, image):
        run("cosign", "verify", "--certificate-identity", IDENTITY,
            "--certificate-oidc-issuer", "https://token.actions.githubusercontent.com", digest(image))
        run("docker", "pull", image)

    def previous(self, candidate):
        run(*self.compose, "config", "--quiet", image=candidate)
        # Compare with the actual installation before recreating any service.
        expected = ",".join(map(str, self.files))
        containers = run(*self.compose, "ps", "-aq", image=candidate).splitlines()
        previous = None
        for container in containers:
            info = run("docker", "inspect", "-f",
                       '{{index .Config.Labels "com.docker.compose.service"}}|'
                       '{{index .Config.Labels "com.docker.compose.project.config_files"}}|'
                       '{{.Config.Image}}', container)
            service, files, image = info.split("|")
            require(files == expected and service in self.services)
            if service == "portal":
                require(previous is None)
                previous = digest(image)
        require(not containers or previous is not None)
        return previous

    def activate(self, image):
        run(*self.compose, "up", "-d", "--wait", "--wait-timeout", "90", *self.services, image=image, timeout=180)
        service = run(*self.compose, "ps", "-q", "portal", image=image)
        actual = run("docker", "inspect", "-f", "{{.Image}}", service)
        require(actual == run("docker", "image", "inspect", "-f", "{{.Id}}", image))
        revision = run("docker", "inspect", "-f", '{{index .Config.Labels "org.opencontainers.image.revision"}}', service)
        require(re.fullmatch("[a-f0-9]{40}", revision))
        version = run("docker", "inspect", "-f", '{{index .Config.Labels "org.opencontainers.image.version"}}', service)
        require(re.fullmatch(r"\d+\.\d+\.\d+(-rc\.\d+)?", version, re.ASCII))
        smoke(self.policy, revision, version)

    def close(self, image):
        run(*self.compose, "stop", "proxy", "portal", image=image)

    def event(self, status, image, old):
        record = json.dumps({
            "time": int(time.time()), "status": status, "target": self.policy["target"],
            "order": self.policy.get("order"), "image": image, "previous": old,
        })
        print(record, flush=True)
        with (STATE / "events.jsonl").open("a") as log:
            log.write(record + "\n")
            log.flush()
            os.fsync(log.fileno())
        run(ROOT / "notify", record, timeout=15)


def rollout(dep, candidate):
    old = None
    status = "blocked"
    try:
        dep.verify(candidate)
        old = dep.previous(candidate)
        if old:
            dep.verify(old)
        dep.event("starting", candidate, old)
        try:
            dep.activate(candidate)
        except Exception:
            try:
                if old and old != candidate:
                    dep.activate(old)
                    status = "rolled-back"
            except Exception:
                status = "rollback-failed"
            if status != "rolled-back":
                status = "stopped" if status == "blocked" else status
                try:
                    dep.close(candidate)
                except Exception:
                    status = "stop-failed"
            raise
        status = "passed"
    finally:
        dep.event(status, candidate, old)


def main(mode, candidate):
    os.umask(0o077)
    policy = json.loads((ROOT / "release.json").read_text())
    require(mode in ("test", "production") and mode == policy["mode"] and policy["target"].strip())
    digest(candidate)
    with (STATE / "lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        if mode == "production":
            policy["order"] = approve(candidate, policy["target"])
        rollout(Deployment(policy), candidate)


if __name__ == "__main__":
    try:
        main(*sys.argv[1:])
    except Exception as error:
        sys.exit(f"Rollout fehlgeschlagen ({type(error).__name__})")
