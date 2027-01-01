"""Reject retired artwork, theme markers and development files in Android builds."""
from hashlib import sha256
from pathlib import Path
from sys import argv
from zipfile import ZipFile

retired = {
    "6754ce96fe188b2c0bc99ec86bd8bc91d35017116c48cb5640304f8c69b3ca98",
    "5e805a3e6d52200ba0d50cef6352bfd372379c76372b03f1e70206e439c97f41",
    "5b8ae44179f0af926407c9664acc5ee20c64de2b45e241288339312a9d785b40",
}
markers = (b"opening ledger" + bytes([226,128,166]), b"#722444", b"#c63e68", b"#b7315a",
           b"#c2f477", b"#63153f", b"#ffb2c3", b"#ffa95e")


def check(name, data):
    if sha256(data).hexdigest() in retired:
        raise SystemExit(f"Retired Ledger image in {name}")
    if not name.endswith((".png", ".webp", ".jpg")):
        for marker in markers:
            if marker in data.lower():
                raise SystemExit(f"Retired branding {marker!r} in {name}")


root = Path(__file__).resolve().parents[1]
for folder in ("src", "assets", "preview"):
    for path in (root / folder).rglob("*"):
        if path.is_file():
            check(str(path), path.read_bytes())
for apk in argv[1:]:
    with ZipFile(apk) as app:
        for name in app.namelist():
            if name.endswith((".jks", ".p12", ".keystore", ".env", ".map", "preview.html")):
                raise SystemExit(f"Unexpected file {name}")
            if name.endswith((".png", ".jpg", ".webp")):
                check(name, app.read(name))
        check(apk, app.read("assets/index.android.bundle"))
print("Ledger branding checks passed")
