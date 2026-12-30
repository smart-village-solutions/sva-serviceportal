import hashlib
import io
import json
import tarfile
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock, patch
from urllib.error import HTTPError

from restore_drill import backup_file, local_get, local_port, main, verified_image


class RestoreBounds(unittest.TestCase):
    @patch("restore_drill.subprocess.run")
    def test_only_local_digest(self, docker):
        image = "sha256:" + "a" * 64
        docker.return_value.stdout = image
        self.assertEqual(verified_image(image), image)
        self.assertEqual(docker.call_args.args[0][1:], ["image", "ls", "--no-trunc", "--quiet"])
        with self.assertRaises(ValueError):
            verified_image("sha256:" + "b" * 64)
        docker.reset_mock()
        for value in ("latest", "a" * 64, image + "0", "--help"):
            with self.assertRaises(ValueError):
                verified_image(value)
        docker.assert_not_called()

    def test_only_regular_local_archives(self):
        with tempfile.TemporaryDirectory() as folder:
            previous = os.getcwd()
            os.chdir(folder)
            try:
                base = Path.cwd() / "backups"
                base.mkdir()
                archive = base / "state-20261230.tar"
                archive.touch()
                self.assertEqual(backup_file("backups/state-20261230.tar"), archive)
                self.assertEqual(backup_file(archive), archive)
                (base / "link.tar").symlink_to(archive)
                for name in ("backups/missing.tar", "backups/link.tar", "outside.tar", "backups/"):
                    with self.assertRaises(ValueError):
                        backup_file(name)
            finally:
                os.chdir(previous)

    def test_only_loopback(self):
        self.assertEqual(local_port("127.0.0.1:49152"), 49152)
        for address in ("0.0.0.0:1234", "localhost:3000", "127.0.0.1:65536", "127.0.0.1:0"):
            with self.assertRaises(ValueError):
                local_port(address)

    @patch("restore_drill.HTTPConnection")
    def test_no_redirect_or_proxy(self, connection):
        response = connection.return_value.getresponse.return_value
        response.status = 302
        with self.assertRaises(HTTPError) as raised:
            local_get(4000, "/readyz")
        raised.exception.close()
        connection.assert_called_once_with("127.0.0.1", 4000, timeout=5)
        connection.return_value.close.assert_called_once()

    @patch("builtins.print")
    @patch("restore_drill.HTTPConnection")
    @patch("restore_drill.subprocess.run")
    def test_restore_and_recover(self, run, connection, output):
        image = "sha256:" + "1" * 64
        portal = {"portalId": "test", "version": 1, "domains": ["localhost"]}
        data = json.dumps([{"config": portal}]).encode()
        digest = hashlib.sha256(data).hexdigest()
        ready = json.dumps({"ready": True, "portals": [portal]}).encode()

        def result(command, **kwargs):
            self.assertTrue(Path(command[0]).is_absolute())
            self.assertTrue(kwargs["check"])
            return Mock(stdout={"image": image, "run": "2" * 64, "port": "127.0.0.1:5000", "rm": ""}[command[1]])

        def response(status=200, body=b""):
            return Mock(status=status, reason="test", headers={}, read=lambda: body)

        run.side_effect = result
        healthy = [response(), response(body=ready), response(body=b"<h1>Hilfe")]
        connection.return_value.getresponse.side_effect = healthy + [response(), response(503)] + healthy
        with tempfile.TemporaryDirectory() as folder:
            previous = os.getcwd()
            os.chdir(folder)
            try:
                Path("backups").mkdir()
                archive = Path("backups/test.tar")
                with tarfile.open(archive, "w") as tar:
                    for name, body in {
                        "data/state/active.json": json.dumps({"active": digest}).encode(),
                        f"data/state/{digest}.json": data,
                        "data/policy/blocklist.json": b"{}",
                    }.items():
                        entry = tarfile.TarInfo(name)
                        entry.size = len(body)
                        tar.addfile(entry, io.BytesIO(body))
                plan = Path("backups/restore.plan")
                plan.write_text(f"{archive}\ninvalid\n{image}\n")
                with self.assertRaises(ValueError):
                    main()
                run.assert_not_called()
                checksum = hashlib.sha256(archive.read_bytes()).hexdigest()
                plan.write_text(f"{archive}\n{checksum}\n{image}\n")
                main()
                output.assert_any_call("recovery-drill", "rolled-back", flush=True)
            finally:
                os.chdir(previous)
