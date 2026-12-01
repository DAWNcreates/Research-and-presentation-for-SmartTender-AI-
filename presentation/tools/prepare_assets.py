"""Crop the report's app screens for the pipeline pop-ups and bundle Lucide icons.

Usage: python tools/prepare_assets.py <dir with word/media images> <lucide-static icons dir>

image45 is deliberately absent: it shows a person's real name.
"""
import json
import re
import sys
from pathlib import Path

from PIL import Image

MEDIA = Path(sys.argv[1])
ICONS = Path(sys.argv[2])
OUT = Path("deck/assets/screens")
OUT.mkdir(parents=True, exist_ok=True)

# name: (source image, crop box in source pixels)
CROPS = {
    "scrape": ("image34.png", (372, 90, 1240, 1000)),
    "upload": ("image35.png", (372, 60, 1560, 800)),
    "tender-list": ("image32.png", (406, 726, 1566, 849)),
    "score": ("image33.png", (1264, 934, 2128, 1301)),
    "cv-import": ("image38.png", (1266, 235, 2160, 900)),
    "requirements": ("image40.png", (24, 376, 1312, 530)),
    "search": ("image39.png", (1296, 262, 2100, 1072)),
    "hybrid": ("image40.png", (24, 376, 1312, 700)),
    "shortlist": ("image41.png", (24, 120, 1330, 640)),
    "templates": ("image43.png", (296, 690, 1200, 932)),
    "dossier": ("image42.png", (24, 186, 1320, 690)),
    "dossiers": ("image44.png", (288, 0, 1290, 895)),
}

for name, (src, box) in CROPS.items():
    image = Image.open(MEDIA / src).convert("RGB").crop(box)
    image.save(OUT / f"{name}.png", optimize=True)
    print(name, image.size)

WANTED = [
    "radar", "shield-check", "copy-x", "database", "scan-text", "layers", "gauge", "bell",
    "file-up", "calendar-range", "split", "list-checks", "search", "scale", "list-ordered",
    "user-check", "file-code-2", "history", "cloud", "shield-alert", "file-check-2", "stamp",
    "package-check", "x", "arrow-left", "arrow-right", "lock", "eye-off", "timer", "globe",
    "file-text", "server", "cpu", "bot", "mail", "users", "git-branch", "workflow", "languages",
    "file-search", "file-lock-2", "key-round", "route", "repeat",
]
bundle = {}
for name in WANTED:
    path = ICONS / f"{name}.svg"
    if not path.exists():
        print("missing icon:", name)
        continue
    svg = path.read_text(encoding="utf8")
    inner = re.sub(r"<!--.*?-->", "", svg, flags=re.S)
    inner = re.search(r"<svg[^>]*>(.*)</svg>", inner, flags=re.S).group(1)
    bundle[name] = re.sub(r"\s+", " ", inner).strip()
Path("deck/assets/js/icons.js").write_text(
    "// Lucide icons (ISC licence), bundled for offline use.\nwindow.ICONS = "
    + json.dumps(bundle, indent=0)
    + ";\n",
    encoding="utf8",
)
print(len(bundle), "icons")
