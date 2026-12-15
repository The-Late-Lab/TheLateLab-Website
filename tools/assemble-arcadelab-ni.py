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

archive, site = map(Path, sys.argv[1:3])
manifest = json.loads(Path("betas/arcadelab-ni.release.json").read_text(encoding="utf-8"))
with archive.open("rb") as source:
    if hashlib.file_digest(source, "sha256").hexdigest() != manifest["sha256"]:
        raise ValueError("Arcade Lab release archive hash mismatch")

allowed = re.compile(
    r"index\.html|Build/[\w.-]+\.(?:js|unityweb)|TemplateData/[\w.-]+\.(?:png|jpg|ico|css|js)|TemplateData/recovery-locale\.json"
    r"|StreamingAssets/HomeRun-Play-Along\.mp4"
    r"|StreamingAssets/aa/[\w./() -]+\.(?:json|bin|bundle|hash)"
    r"|phone/(?:index\.html|favicon\.svg|assets/[\w.-]+\.(?:css|js|png|webp|svg|woff2?))"
)
release = manifest.get("release", "")
if not re.fullmatch(r"arcadelab-ni-webgl-[a-z0-9-]+", release):
    raise ValueError("Unexpected Arcade Lab release name")
destination = site / "betas/arcadelab-ni"
player = destination / "releases" / release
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
        root = destination if name.parts[0] == "phone" else player
        target = root.joinpath(*name.parts)
        target.parent.mkdir(parents=True, exist_ok=True)
        with build.open(entry) as source, target.open("xb") as output:
            shutil.copyfileobj(source, output)

# Keep the existing hashes available to old cached pages during an independent phone update.
if manifest.get("phone_release"):
    if len(sys.argv) != 4:
        raise ValueError("Pinned Arcade Lab phone update is missing")
    controller = Path(sys.argv[3]).read_bytes()
    if hashlib.sha256(controller).hexdigest() != manifest["phone_sha256"]:
        raise ValueError("Arcade Lab phone page hash mismatch")
    (destination / "phone/index.html").write_bytes(controller)

# A fresh release base keeps the loader, catalog, and scene bundles on the same revision.
# The controller path is stable so NI can keep using compact QR codes.
player_url = f"/betas/arcadelab-ni/releases/{release}/"
launcher_name = "arcadelab-launch" if os.name == "nt" else "ArcadeLab"
for launcher in (destination / "index.html", site / "betas" / launcher_name / "index.html"):
    launcher.write_text(f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="robots" content="noindex,nofollow">
<meta http-equiv="refresh" content="0;url={player_url}">
<title>Arcade Lab Playtest</title></head>
<body><a href="{player_url}">Open Arcade Lab</a></body></html>
""", encoding="utf-8")
