"""Prüft lokale Markdown-Dateipfade in der Git-Auswahl ohne Netzwerkzugriff."""
import re
import subprocess
from pathlib import Path
from urllib.parse import unquote, urlsplit

root = Path(__file__).resolve().parents[1]
files = set(subprocess.check_output(
    ["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    cwd=root, text=True
).split("\0"))
files = {name for name in files if (root / name).is_file()}
directories = {str(parent) for name in files for parent in Path(name).parents}
errors = []
checked = 0
for name in sorted(files):
    if not name.endswith(".md"):
        continue
    source = root / name
    fenced = False
    for number, line in enumerate(source.read_text(encoding="utf-8").splitlines(), 1):
        if line.lstrip().startswith(("\x60\x60\x60", "~~~")):
            fenced = not fenced
            continue
        if fenced:
            continue
        for match in re.finditer(r"\]\((?:<([^>]+)>|([^\s)]+))", line):
            link = urlsplit(match[1] or match[2])
            if link.scheme or link.netloc or not link.path:
                continue
            checked += 1
            path = (source.parent / unquote(link.path)).resolve()
            if path.is_relative_to(root):
                target = str(path.relative_to(root))
                if target in files or target in directories:
                    continue
            errors.append(f"{name}:{number} – Ziel fehlt: {link.path}")
print(f"{checked} lokale Verweise geprüft")
if errors:
    raise SystemExit("\n".join(errors))
