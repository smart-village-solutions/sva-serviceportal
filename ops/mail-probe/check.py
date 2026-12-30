"""SP-011: isolated fixture, real local SMTP, no public recipients."""
from email.message import EmailMessage
from html import unescape
from http.client import HTTPConnection
import json
import os
from pathlib import Path
import re
from smtplib import SMTP
from subprocess import check_output
from tempfile import TemporaryDirectory
import time
from urllib.parse import parse_qs, urlsplit
from uuid import uuid4

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
FEEDBACK_EMAIL = "feedback@portal.example"


def get(port, path):
    conn = HTTPConnection("127.0.0.1", port, timeout=4)
    try:
        conn.request("GET", path)
        response = conn.getresponse()
        if response.status != 200:
            raise OSError(response.status)
        return response.read().decode()
    finally:
        conn.close()


def wait_for(read, label):
    end = time.monotonic() + 60
    while time.monotonic() < end:
        try:
            result = read()
            if result:
                print(label, flush=True)
                return result
        except OSError:
            pass
        time.sleep(1)
    raise TimeoutError(label)


def prepare(root):
    source = root / "source"
    env = dict(os.environ, PORTAL_STATE_DIR=str(root / "state"))
    cli = ["node", "scripts/portal-config.ts"]
    check_output([*cli, "init", "havelland", source], cwd=REPO, env=env)
    portal = source / "havelland" / "portal.json"
    data = json.loads(portal.read_text())
    portal.write_text(json.dumps(dict(data, feedbackEnabled=True, feedbackEmail=FEEDBACK_EMAIL)))
    check_output([*cli, "activate", source], cwd=REPO, env=env)
    (root / "state").chmod(0o755)
    for path in (root / "state").iterdir():
        path.chmod(0o444)
    (root / "monitor").mkdir()
    (root / "monitor").chmod(0o755)
    (root / "blocklist.json").write_text("{}")
    (root / "blocklist.json").chmod(0o444)


def feedback(page, smtp):
    link = re.search(r'href="(mailto:feedback@portal[.]example[?][^"]+)"', page)
    if not link:
        raise ValueError("Feedback fehlt")
    args = parse_qs(urlsplit(unescape(link[1])).query)
    msg = EmailMessage()
    msg["From"] = "test@portal.example"
    msg["To"] = FEEDBACK_EMAIL
    msg["Subject"] = args["subject"][0]
    msg.set_content(args["body"][0])
    with SMTP("127.0.0.1", smtp, timeout=5) as client:
        client.send_message(msg)


def probe(root):
    project = "mailtest-" + uuid4().hex[:12]

    def compose(*args):
        return check_output(["docker", "compose", "-p", project, "-f", HERE / "compose.yaml",
                             *args], env=dict(os.environ, PROBE_DIR=str(root)), text=True).strip()

    def port(service, number):
        address = compose("port", service, str(number))
        if not re.fullmatch(r"127[.]0[.]0[.]1:[1-9]\d{0,4}", address, re.ASCII):
            raise ValueError("Lokaler Port fehlt")
        return int(address.split(":")[1])

    def status(failed):
        path = root / "monitor" / "reference-status.json"
        tmp = path.with_suffix(".tmp")
        tmp.write_text(json.dumps({"timestamp": int(time.time()), "total": 5, "changed": 0, "failed": failed}))
        tmp.chmod(0o444)
        tmp.replace(path)

    def received(subject, target):
        def read():
            for mail in json.loads(get(api, "/api/v1/messages"))["messages"]:
                if mail["Subject"] == subject and mail["To"][0]["Address"] == target:
                    return json.loads(get(api, "/api/v1/message/" + mail["ID"]))
        return wait_for(read, subject)

    status(1)
    try:
        compose("up", "-d")
        api = port("mailbox", 8025)
        web = port("portal", 3000)
        page = wait_for(lambda: get(web, "/?area=10688&service=101688305"), "Leistung geladen")
        received("firing PortalReferenceFailed", "alarms@portal.example")
        status(0)
        feedback(page, port("mailbox", 1025))
        body = received("Fehler melden · 101688305", FEEDBACK_EMAIL)["Text"]
        if "Falkensee (10688)" not in body or "Wohngeld" not in body:
            raise ValueError("Falscher Orts- oder Leistungsbezug")
        received("resolved PortalReferenceFailed", "alarms@portal.example")
    finally:
        compose("down", "-v")


if __name__ == "__main__":
    with TemporaryDirectory() as folder:
        prepare(Path(folder))
        probe(Path(folder))
