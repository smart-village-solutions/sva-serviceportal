import json
from pathlib import Path
import subprocess
import tempfile
import time
import unittest
from unittest.mock import Mock, patch

from rollout import Deployment, IDENTITY, approve, digest, rollout, run, smoke

IMAGE = "ghcr.io/smart-village-solutions/sva-serviceportal@sha256:" + "1" * 64
OLD = IMAGE.replace("1", "2")


class TestRollout(unittest.TestCase):
    def setUp(self):
        self.dep = Mock()
        self.dep.previous.return_value = OLD

    def test_digest(self):
        self.assertEqual(digest(IMAGE), IMAGE)
        for tag in ("portal:latest", IMAGE + "0", IMAGE.replace("ghcr.io", "ghcr-io")):
            with self.assertRaises(ValueError):
                digest(tag)

    def test_success(self):
        rollout(self.dep, IMAGE)
        self.dep.activate.assert_called_once_with(IMAGE)
        self.dep.event.assert_called_with("passed", IMAGE, OLD)

    def test_unsigned_candidate_or_rollback(self):
        for failures in ([ValueError()], [None, ValueError()]):
            self.dep.verify.side_effect = failures
            with self.assertRaises(ValueError):
                rollout(self.dep, IMAGE)
            self.dep.activate.assert_not_called()
            self.dep.close.assert_not_called()

    def test_rollback_keeps_failed_exit(self):
        self.dep.activate.side_effect = [ValueError(), None]
        with self.assertRaises(ValueError):
            rollout(self.dep, IMAGE)
        self.dep.activate.assert_called_with(OLD)
        self.dep.event.assert_called_with("rolled-back", IMAGE, OLD)
        self.dep.close.assert_not_called()

    def test_failed_rollback(self):
        self.dep.activate.side_effect = ValueError()
        with self.assertRaises(ValueError):
            rollout(self.dep, IMAGE)
        self.dep.close.assert_called_once_with(IMAGE)
        self.dep.event.assert_called_with("rollback-failed", IMAGE, OLD)

    def test_first_install(self):
        self.dep.previous.return_value = None
        self.dep.activate.side_effect = ValueError()
        with self.assertRaises(ValueError):
            rollout(self.dep, IMAGE)
        self.dep.close.assert_called_once_with(IMAGE)
        self.dep.event.assert_called_with("stopped", IMAGE, None)

    def test_signed_approval(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            key = root / "temp"
            run("openssl", "genrsa", "-out", key, "2048")
            run("openssl", "rsa", "-in", key, "-pubout", "-out", root / "approval.pub")
            data = dict(mode="production", image=IMAGE, target="p", order="42", testRun="9")
            file = root / "approval.json"
            with self.assertRaises(FileNotFoundError):
                approve(IMAGE, "p", root)
            for expiry in (time.time() + 300, 1):
                file.write_text(json.dumps(dict(data, expires=expiry)))
                run("openssl", "dgst", "-sha256", "-sign", key, "-out", root / "approval.sig", file)
                if expiry == 1:
                    with self.assertRaises(ValueError):
                        approve(IMAGE, "p", root)
                else:
                    self.assertEqual(approve(IMAGE, "p", root), "42")
                    for image, target in [(OLD, "p"), (IMAGE, "other")]:
                        with self.assertRaises(ValueError):
                            approve(image, target, root)
                file.write_text("{}")
                with self.assertRaises(subprocess.CalledProcessError):
                    approve(IMAGE, "p", root)

    @patch("rollout.fetch")
    def test_every_portal_and_link(self, fetch):
        ids = ("a", "b")
        portals = {id: dict(version=1, host=id+".example", title=id, search="/?q=bus", result="hit",
                            places={"/a": "A", "/b": "B"}, online="https://service.example") for id in ids}
        ready = json.dumps(dict(ready=True, revision="sha", version="1", portals=[
            dict(portalId=id, version=1, domains=[id+".example"]) for id in ids]))
        policy = dict(adminPort=9090, httpsPort=443, portals=portals)
        page = '<a href="https://service.example">'
        fetch.side_effect = [ready, "a", "hit", "A"+page, "B"+page, "b", "hit", "A"+page, "B"+page]
        smoke(policy, "sha", "1")
        self.assertTrue(all("service.example" not in call.args[0] for call in fetch.call_args_list))
        fetch.side_effect = [ready, "a", "hit", "A"+page, "B"+page, "b", "hit", "A"+page, "B"]
        with self.assertRaises(ValueError):
            smoke(policy, "sha", "1")

    @patch("rollout.run")
    def test_signature_before_pull(self, cmd):
        dep = Deployment({})
        cmd.side_effect = ValueError()
        with self.assertRaises(ValueError):
            dep.verify(IMAGE)
        cmd.assert_called_once_with("cosign", "verify", "--certificate-identity", IDENTITY,
                                    "--certificate-oidc-issuer", "https://token.actions.githubusercontent.com", IMAGE)

    @patch("rollout.run")
    @patch("builtins.print")
    def test_local_record_and_notification(self, output, cmd):
        with tempfile.TemporaryDirectory() as folder, patch("rollout.STATE", Path(folder)):
            dep = Deployment({"target": "test"})
            dep.event("rolled-back", IMAGE, OLD)
            log = (Path(folder) / "events.jsonl").read_text().strip()
            self.assertEqual(json.loads(log)["status"], "rolled-back")
            cmd.assert_called_once_with(Path("/etc/sva-serviceportal/notify"), log, timeout=15)
            output.assert_called_once_with(log, flush=True)

    @patch("rollout.run")
    def test_wrong_running_image(self, cmd):
        cmd.side_effect = ["", "container", "actual", "expected"]
        deployment = Deployment({})
        with self.assertRaises(ValueError):
            deployment.activate(IMAGE)

    def test_only_known_overlays(self):
        for invalid in ("edge.yaml", None, ["../edge.yaml"], ["profiles.yaml"] * 2,
                        ["probe-edge.yaml"], ["/tmp/monitor.yaml"], [False]):
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                Deployment({"composeOverlays": invalid})
        self.assertEqual(Deployment({}).services, ["portal", "proxy"])

    @patch("rollout.run")
    def test_overlays_preserved_on_switch_and_recovery(self, cmd):
        extras = ["profiles.yaml", "edge.yaml", "monitor.yaml"]
        dep = Deployment({"composeOverlays": extras})
        self.assertEqual([p.name for p in dep.files], ["compose.yaml", *extras])
        files = ",".join(map(str, dep.files))
        cmd.side_effect = ["", "one\ntwo", f"portal|{files}|{OLD}", f"proxy|{files}|proxy:local"]
        self.assertEqual(dep.previous(IMAGE), OLD)
        for image in [IMAGE, OLD]:
            cmd.reset_mock()
            cmd.side_effect = ["", "container", "actual", "wrong"]
            with self.assertRaises(ValueError):
                dep.activate(image)
            up = cmd.call_args_list[0]
            self.assertEqual(list(up.args[:-8]), dep.compose)
            self.assertEqual(up.args[-3:], ("portal", "proxy", "monitoring"))
            self.assertEqual(up.kwargs["image"], image)
        cmd.side_effect = None
        dep.close(IMAGE)
        cmd.assert_called_with(*dep.compose, "stop", "proxy", "portal", image=IMAGE)

    @patch("rollout.run")
    def test_drift_blocks_before_activation(self, cmd):
        dep = Deployment({})
        for info in [f"portal|{dep.files[0]},profiles.yaml|{OLD}",
                     f"proxy|{dep.files[0]},edge.yaml|proxy:local",
                     f"portal|{dep.files[0]}|local:tag", f"proxy|{dep.files[0]}|proxy:local"]:
            cmd.side_effect = ["", "one", info]
            with self.assertRaises(ValueError):
                dep.previous(IMAGE)
        cmd.side_effect = ["", ""]
        self.assertIsNone(dep.previous(IMAGE))
        self.assertFalse(any("up" in c.args for c in cmd.call_args_list))
