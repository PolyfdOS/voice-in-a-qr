# /// script
# dependencies = ["segno", "zxing-cpp", "pillow"]
# ///
"""Build assets/voice-qr.png: one QR code holding the page address and the whole voice.

Usage: uv run tools/build_qr.py https://your-site.example/
The voice text comes from voice/payload.txt. Build again whenever the page address changes.
"""
import sys
from pathlib import Path

import segno
import zxingcpp
from PIL import Image
from segno import consts

ROOT = Path(__file__).parent.parent
base = sys.argv[1].split("#")[0] + "#"
payload = (ROOT / "voice/payload.txt").read_text().strip()
# Two segments: the address as bytes, the voice as alphanumeric (5.5 bits per character).
qr = segno.make([(base, consts.MODE_BYTE), (payload, consts.MODE_ALPHANUMERIC)], version=40, error="l", boost_error=False, micro=False)
target = ROOT / "assets/voice-qr.png"
qr.save(target, scale=8, border=4)

found = zxingcpp.read_barcodes(Image.open(target))
text = found[0].text if found else ""
if text != base + payload:
    sys.exit("The QR does not read back correctly")
print(f"{target.name}: version {qr.designator}, {len(text)} characters, reads back exactly")
