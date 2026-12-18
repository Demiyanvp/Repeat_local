#!/usr/bin/env bash
# Build the current web-only app by replacing assets inside the v1.5 APK shell.
# This does not compile Java or Android resources; use build.sh for a full SDK build.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ARCHIVE="${REPET_BASE_ARCHIVE:-$ROOT/repet11_v1.5_1825.zip}"
OUTPUT="${1:-$ROOT/build/Repet11.apk}"
WORK="${REPET_APK_WORKDIR:-${TMPDIR:-/tmp}/repet11-web-apk-$$}"
TOOLS="${REPET_APK_TOOLS_DIR:-${TMPDIR:-/tmp}/repet11-apk-builder/npm}"

for command in python3 node npm; do
  command -v "$command" >/dev/null 2>&1 || {
    echo "Required command not found: $command" >&2
    exit 1
  }
done
if [[ ! -f "$ARCHIVE" ]]; then
  echo "Baseline APK archive not found: $ARCHIVE" >&2
  exit 1
fi

# Reuse the existing local keystore password convention unless explicitly overridden.
if [[ -z "${REPET_KEYSTORE_PASSWORD:-}" ]]; then
  REPET_KEYSTORE_PASSWORD="$(python3 - "$ROOT/build/build.sh" <<'PY'
import re
import sys
from pathlib import Path
text = Path(sys.argv[1]).read_text(encoding="utf-8")
match = re.search(r"-storepass\s+([^\s]+)", text)
if match:
    print(match.group(1))
PY
)"
fi
if [[ -z "$REPET_KEYSTORE_PASSWORD" ]]; then
  echo "Set REPET_KEYSTORE_PASSWORD; no default was found in build/build.sh." >&2
  exit 1
fi
export REPET_KEYSTORE_PASSWORD

if [[ "$OUTPUT" != /* ]]; then
  OUTPUT="$PWD/$OUTPUT"
fi
mkdir -p "$WORK" "$TOOLS" "$(dirname "$OUTPUT")"
trap 'rm -rf "$WORK"' EXIT

NODE_MAJOR="$(node -p 'Number(process.versions.node.split(".")[0])')"
if (( NODE_MAJOR < 18 )); then
  echo "Node.js 18 or newer is required (found $(node --version))." >&2
  exit 1
fi

npm install --prefix "$TOOLS" --no-save --no-package-lock --no-audit --no-fund apk_sign_ts@1.0.1

UNSIGNED="$WORK/unsigned.apk"
KEYSTORE="$WORK/release.keystore"
python3 "$ROOT/build/pack_web_apk.py" "$ARCHIVE" "$ROOT/app/assets/www" "$UNSIGNED" "$KEYSTORE"

APK_SIGNER_MODULE="$TOOLS/node_modules/apk_sign_ts/dist/index.js" \
  node "$ROOT/build/sign_web_apk.mjs" "$UNSIGNED" "$KEYSTORE" "$OUTPUT"

python3 - "$OUTPUT" "$ROOT/app/assets/www" <<'PY'
from pathlib import Path
from zipfile import ZipFile
import hashlib
import sys

apk_path, asset_dir = map(Path, sys.argv[1:])
with ZipFile(apk_path) as apk:
    broken = apk.testzip()
    if broken:
        raise SystemExit(f"Bad APK ZIP entry: {broken}")
    names = set(apk.namelist())
    if not {"META-INF/MANIFEST.MF", "META-INF/CERT.SF", "META-INF/CERT.RSA"}.issubset(names):
        raise SystemExit("APK v1 signature entries are missing")
    if b"APK Sig Block 42" not in apk_path.read_bytes():
        raise SystemExit("APK v2/v3 signing block is missing")
    source_files = [p for p in asset_dir.iterdir() if p.is_file()]
    embedded = {n.removeprefix("assets/www/") for n in names if n.startswith("assets/www/")}
    expected = {p.name for p in source_files}
    if embedded != expected:
        raise SystemExit(f"Web assets differ: missing={expected - embedded}, extra={embedded - expected}")
    for path in source_files:
        if hashlib.sha256(apk.read("assets/www/" + path.name)).digest() != hashlib.sha256(path.read_bytes()).digest():
            raise SystemExit(f"Web asset differs from source: {path.name}")
print(f"APK ZIP and web assets verified: {apk_path} ({apk_path.stat().st_size} bytes)")
PY
