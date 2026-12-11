"""Publish only the pinned Arcade Lab player and its controller frontend."""
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import stat
import sys
import zipfile

archive, site = map(Path, sys.argv[1:])
manifest = json.loads(Path("betas/arcadelab-ni.release.json").read_text(encoding="utf-8"))
with archive.open("rb") as source:
    if hashlib.file_digest(source, "sha256").hexdigest() != manifest["sha256"]:
        raise ValueError("Arcade Lab release archive hash mismatch")

allowed = re.compile(
    r"index\.html|Build/[\w.-]+\.(?:js|unityweb)|TemplateData/[\w.-]+\.(?:png|jpg|ico|css|js)|TemplateData/recovery-locale\.json"
    r"|StreamingAssets/aa/[\w./() -]+\.(?:json|bin|bundle|hash)"
    r"|phone/(?:index\.html|favicon\.svg|assets/[\w.-]+\.(?:css|js|png|webp|svg|woff2?))"
)
destination = site / "betas/arcadelab-ni"
with zipfile.ZipFile(archive) as build:
    files = build.infolist()
    names = {entry.filename for entry in files}
    if len(names) != len(files) or not {"index.html", "phone/index.html"}.issubset(names):
        raise ValueError("Invalid Arcade Lab player archive entries")
    for entry in files:
        name = PurePosixPath(entry.filename)
        if (not allowed.fullmatch(entry.filename) or ".." in name.parts
                or stat.S_ISLNK(entry.external_attr >> 16)):
            raise ValueError(f"Unexpected Arcade Lab file: {entry.filename}")
        target = destination.joinpath(*name.parts)
        target.parent.mkdir(parents=True, exist_ok=True)
        with build.open(entry) as source, target.open("xb") as output:
            shutil.copyfileobj(source, output)

# Preserve the old TV bookmark while keeping the phone page at its own stable URL.
launcher_name = "arcadelab-launch" if os.name == "nt" else "ArcadeLab"
launcher = site / "betas" / launcher_name / "index.html"
launcher.write_text("""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="robots" content="noindex,nofollow">
<meta http-equiv="refresh" content="0;url=/betas/arcadelab-ni/">
<title>Arcade Lab Playtest</title></head>
<body><a href="/betas/arcadelab-ni/">Open Arcade Lab</a></body></html>
""", encoding="utf-8")
